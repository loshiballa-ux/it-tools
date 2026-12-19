// Dekrozo Betting Lab: an automatic scanner over the real pre-match prices (ESPN + up to 14 bookmakers from API-Football)
// that finds value bets (price above the no-vig consensus + model), arbitrage (sure-bets) and prices every match with a
// goals model; plus an AI analyst that explains a match or the day. Analysis only: the simulator stays play-money.
import { budgetUsed, peekAll, realOdds } from './apif.js';
import { fitGoals } from './book.js';
import { aiMode, callAnthropic, callWorkersAi } from './chat.js';
import { buildModel, findRow, soccerDay, tableOf } from './sports.js';

const DAY = 86400e3;
const r3 = x => Math.round(x * 1000) / 1000;
const r2 = x => Math.round(x * 100) / 100;
const d8 = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const TOP = ['premier', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'ucl', 'uel', 'uecl', 'eredivisie', 'portugal', 'championship', 'mls'];
const GROUPS = [['1', 'X', '2'], ['O', 'U'], ['BTTS_Y', 'BTTS_N']];
const KEYS = ['1', 'X', '2', 'O', 'U', 'BTTS_Y', 'BTTS_N'];

// Poisson grid: P(home win/draw/away win), P(over 2.5), P(both score), and the most likely scores
export function grid(lh, la) {
  const f = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  const p = (l, k) => Math.exp(-l) * l ** k / f[k];
  let h = 0;
  let d = 0;
  let a = 0;
  let o = 0;
  let b = 0;
  let tot = 0;
  for (let i = 0; i <= 9; i++) {
    for (let j = 0; j <= 9; j++) {
      const q = p(lh, i) * p(la, j);
      tot += q;
      if (i > j) {
        h += q;
      }
      else if (i === j) {
        d += q;
      }
      else {
        a += q;
      }
      if (i + j > 2.5) {
        o += q;
      }
      if (i > 0 && j > 0) {
        b += q;
      }
    }
  }
  return { '1': h / tot, 'X': d / tot, '2': a / tot, 'O': o / tot, 'U': 1 - o / tot, 'BTTS_Y': b / tot, 'BTTS_N': 1 - b / tot };
}

// one match: consensus, model, Dekrozo estimate, best prices, value picks, arbitrage
export function analyze(m, extra, rows) {
  const books = [];
  const e = m.odds;
  const eo = { '1': e.h, 'X': e.d, '2': e.a };
  if (e.ou && e.ou.line === 2.5) {
    eo.O = e.ou.o;
    eo.U = e.ou.u;
  }
  books.push({ name: e.p || 'ESPN', o: eo });
  for (const b of extra?.all || []) {
    if (!books.some(x => x.name.toLowerCase() === b.name.toLowerCase())) {
      books.push(b);
    }
  }
  // no-vig consensus per market (average of every bookmaker that prices the whole market)
  const fair = {};
  const fairN = {};
  for (const g of GROUPS) {
    const per = books.filter(b => g.every(k => b.o[k] > 1)).map((b) => {
      const inv = g.map(k => 1 / b.o[k]);
      const s = inv.reduce((x, y) => x + y, 0);
      return inv.map(x => x / s);
    });
    if (per.length) {
      g.forEach((k, i) => {
        fair[k] = per.reduce((s, v) => s + v[i], 0) / per.length;
      });
      fairN[g[0]] = per.length;
    }
  }
  // goals: market fit + table model
  const fit = fitGoals(e);
  let model = null;
  const hr = rows?.length ? findRow(rows, m.home.name) : null;
  const ar = rows?.length ? findRow(rows, m.away.name) : null;
  if (hr && ar) {
    const bm = buildModel(hr, ar, rows, null, null);
    model = { lh: bm.lh, la: bm.la, p: grid(bm.lh, bm.la) };
  }
  const wM = model ? 0.3 : 0;
  const lh = model ? fit.lh * (1 - wM) + model.lh * wM : fit.lh;
  const la = model ? fit.la * (1 - wM) + model.la * wM : fit.la;
  const pg = grid(lh, la);
  const dk = {};
  for (const k of KEYS) {
    const base = fair[k] ?? pg[k];
    dk[k] = model ? base * (1 - wM) + model.p[k] * wM : base;
  }
  for (const g of GROUPS) {
    const s = g.reduce((x, k) => x + dk[k], 0);
    g.forEach((k) => {
      dk[k] /= s;
    });
  }
  // best price per selection
  const best = {};
  for (const b of books) {
    for (const k of KEYS) {
      const x = b.o[k];
      if (x > 1 && (!best[k] || x > best[k].odds)) {
        best[k] = { odds: x, bm: b.name };
      }
    }
  }
  const picks = [];
  for (const k of KEYS) {
    const bp = best[k];
    if (!bp) {
      continue;
    }
    const p = dk[k];
    const ev = p * bp.odds - 1;
    const kelly = ev > 0 ? ev / (bp.odds - 1) : 0;
    if (ev >= 0.025 && p >= 0.12 && bp.odds <= 8) {
      picks.push({ key: k, odds: bp.odds, bm: bp.bm, p: r3(p), ev: r3(ev), kelly: r3(Math.min(0.05, kelly / 4)), fairOdds: r2(1 / p) });
    }
  }
  picks.sort((x, y) => y.ev - x.ev);
  // arbitrage: the best prices of a market, each from its own bookmaker, adding up to less than 100%
  const markets = [];
  for (const g of GROUPS) {
    if (!g.every(k => best[k])) {
      continue;
    }
    const inv = g.reduce((s, k) => s + 1 / best[k].odds, 0);
    const bms = new Set(g.map(k => best[k].bm));
    markets.push({ market: g[0] === '1' ? '1X2' : g[0] === 'O' ? 'OU2.5' : 'BTTS', sum: r3(inv), arb: inv < 1 && bms.size > 1, profit: r2((1 / inv - 1) * 100), legs: g.map(k => ({ key: k, odds: best[k].odds, bm: best[k].bm, share: r3((1 / best[k].odds) / inv) })) });
  }
  const conf = (books.length >= 3 ? 1 : 0) + (books.length >= 6 ? 1 : 0) + (model ? 1 : 0);
  return {
    id: m.id,
    lid: m.lid || '',
    league: m.league || '',
    date: m.date,
    home: m.home.name,
    away: m.away.name,
    books: books.length,
    bookNames: books.map(b => b.name),
    table: books.map(b => ({ name: b.name, o: b.o })),
    fair: Object.fromEntries(Object.entries(fair).map(([k, v]) => [k, r3(v)])),
    model: model ? { lh: model.lh, la: model.la, p: Object.fromEntries(KEYS.map(k => [k, r3(model.p[k])])) } : null,
    dk: Object.fromEntries(KEYS.map(k => [k, r3(dk[k])])),
    xg: { h: r2(lh), a: r2(la) },
    best,
    picks,
    markets,
    conf: conf >= 3 ? 'high' : conf >= 1 ? 'medium' : 'low',
  };
}

const memo = new Map();
export async function scan(env, ctx, days) {
  const mk = `s${days}`;
  const hit = memo.get(mk);
  if (hit && Date.now() - hit.t < 120000) {
    return hit.v;
  }
  const now = Date.now();
  const lists = await Promise.allSettled(Array.from({ length: days + 1 }, (_, i) => soccerDay(ctx, d8(now + i * DAY))));
  const seen = new Set();
  let all = [];
  for (const r of lists) {
    for (const m of r.status === 'fulfilled' ? r.value : []) {
      const t = Date.parse(m.date);
      if (seen.has(m.id) || m.state !== 'pre' || !(t > now + 5 * 60e3) || t > now + days * DAY || !m.odds?.h || !m.odds?.d || !m.odds?.a) {
        continue;
      }
      seen.add(m.id);
      all.push(m);
    }
  }
  all = all.sort((x, y) => Date.parse(x.date) - Date.parse(y.date)).slice(0, 150);
  // spend a little of the daily API-Football budget on the most important matches that are not priced yet
  let cache = await peekAll(env);
  const used = await budgetUsed(env);
  if (env.API_FOOTBALL_KEY && used < 60) {
    const need = all.filter(m => !cache.has(m.id) && TOP.includes(m.lid)).sort((x, y) => TOP.indexOf(x.lid) - TOP.indexOf(y.lid)).slice(0, 4);
    for (const m of need) {
      await realOdds(env, m).catch(() => null);
    }
    if (need.length) {
      cache = await peekAll(env);
    }
  }
  const lids = [...new Set(all.map(m => m.lid).filter(Boolean))].slice(0, 16);
  const tables = new Map(await Promise.all(lids.map(async l => [l, await tableOf(ctx, l)])));
  const matches = all.map(m => analyze(m, cache.get(m.id), tables.get(m.lid) || []));
  const value = matches.flatMap(x => x.picks.map(p => ({ ...p, id: x.id }))).sort((a, b) => b.ev - a.ev).slice(0, 40);
  const arbs = matches.flatMap(x => x.markets.filter(k => k.arb).map(k => ({ ...k, id: x.id }))).sort((a, b) => b.profit - a.profit);
  const near = matches.flatMap(x => x.markets.filter(k => !k.arb && x.books >= 2).map(k => ({ ...k, id: x.id }))).sort((a, b) => a.sum - b.sum).slice(0, 12);
  const v = { matches, value, arbs, near, budget: { key: !!env.API_FOOTBALL_KEY, used: await budgetUsed(env), cap: 90 }, multi: matches.filter(x => x.books > 1).length, at: Date.now() };
  memo.set(mk, { t: Date.now(), v });
  return v;
}

// ---- AI analyst
const KEYNAME = { '1': 'home win', 'X': 'draw', '2': 'away win', 'O': 'over 2.5 goals', 'U': 'under 2.5 goals', 'BTTS_Y': 'both teams score', 'BTTS_N': 'not both teams score' };
async function ensureAi(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS lab_ai (k TEXT PRIMARY KEY, text TEXT NOT NULL, t INTEGER NOT NULL)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS lab_ai_log (email TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (email, day))').bind().run();
}
async function aiText(env, email, key, system, facts) {
  await ensureAi(env);
  const hit = await env.DB.prepare('SELECT text, t FROM lab_ai WHERE k = ?').bind(key).first();
  if (hit && Date.now() - hit.t < 3 * 3600e3) {
    return { text: hit.text };
  }
  if (aiMode(env) === 'none' && !(env.AI && typeof env.AI.run === 'function')) {
    return { text: null, reason: 'noai' };
  }
  const day = new Date().toISOString().slice(0, 10);
  const lim = await env.DB.prepare('INSERT INTO lab_ai_log (email, day, n) VALUES (?1, ?2, 1) ON CONFLICT(email, day) DO UPDATE SET n = n + 1 WHERE n < 20').bind(email, day).run();
  if (lim?.meta?.changes !== 1) {
    return { text: null, reason: 'limit' };
  }
  const messages = [{ role: 'user', content: JSON.stringify(facts) }];
  const attempts = [];
  if (env.ANTHROPIC_API_KEY) {
    attempts.push(() => callAnthropic(env, system, messages, 700));
  }
  if (env.AI && typeof env.AI.run === 'function') {
    attempts.push(() => callWorkersAi(env, '@cf/meta/llama-3.3-70b-instruct-fp8-fast', system, messages, 700));
    attempts.push(() => callWorkersAi(env, '@cf/meta/llama-3.1-8b-instruct', system, messages, 700));
  }
  for (const run of attempts) {
    try {
      const text = String(await run()).replace(/[*_#`]/g, '').trim().slice(0, 1800);
      if (text.length > 40) {
        await env.DB.prepare('INSERT INTO lab_ai (k, text, t) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET text = ?2, t = ?3').bind(key, text, Date.now()).run();
        return { text };
      }
    }
    catch {}
  }
  return { text: null, reason: 'failed' };
}
const factsOf = x => ({
  match: `${x.home} vs ${x.away}`,
  league: x.league,
  kickoff: x.date,
  bookmakers_compared: x.books,
  no_vig_consensus_pct: Object.fromEntries(Object.entries(x.fair).map(([k, v]) => [KEYNAME[k], Math.round(v * 1000) / 10])),
  table_model_pct: x.model ? Object.fromEntries(Object.entries(x.model.p).map(([k, v]) => [KEYNAME[k], Math.round(v * 1000) / 10])) : null,
  dekrozo_estimate_pct: Object.fromEntries(Object.entries(x.dk).map(([k, v]) => [KEYNAME[k], Math.round(v * 1000) / 10])),
  expected_goals: x.xg,
  best_prices: Object.fromEntries(Object.entries(x.best).map(([k, v]) => [KEYNAME[k], `${v.odds} (${v.bm})`])),
  value_selections: x.picks.map(p => `${KEYNAME[p.key]} @ ${p.odds} (${p.bm}), expected value ${Math.round(p.ev * 1000) / 10}%`),
  sure_bets: x.markets.filter(k => k.arb).map(k => `${k.market}: +${k.profit}%`),
});

export async function handleLab(request, env, ctx, session, json, pathname) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  if (pathname === '/api/lab/scan' && request.method === 'GET') {
    const days = Math.min(3, Math.max(1, Math.round(Number(new URL(request.url).searchParams.get('days')) || 2)));
    try {
      return json(await scan(env, ctx, days));
    }
    catch {
      return json({ error: 'upstream' }, 502);
    }
  }
  if (pathname === '/api/lab/ai' && request.method === 'POST') {
    let b;
    try {
      b = await request.json();
    }
    catch {
      return json({ error: 'invalid_input' }, 400);
    }
    const lang = b?.lang === 'en' ? 'en' : 'sq';
    const L = lang === 'en' ? 'English' : 'Albanian (shqip)';
    const data = await scan(env, ctx, 3).catch(() => null);
    if (!data) {
      return json({ error: 'upstream' }, 502);
    }
    if (b?.id) {
      const x = data.matches.find(y => y.id === String(b.id));
      if (!x) {
        return json({ error: 'not_found' }, 404);
      }
      const system = `You are the betting analyst of Dekrozo, a site where people learn betting with virtual money. Write in ${L}, plain text, no markdown, 6-8 sentences. Use ONLY the numbers given: compare the bookmakers' no-vig consensus with the table model and the Dekrozo estimate, comment on the expected goals, say which selection (if any) shows value and why, name the main risk, and end with one sentence reminding that value is a long-run edge, not a sure win. Do not invent injuries, line-ups or news.`;
      return json({ id: x.id, ...(await aiText(env, session.email, `m:${x.id}:${lang}`, system, factsOf(x))) });
    }
    const top = data.value.slice(0, 8).map((p) => {
      const x = data.matches.find(y => y.id === p.id);
      return `${x.home} vs ${x.away} (${x.league}): ${KEYNAME[p.key]} @ ${p.odds} at ${p.bm}, estimated chance ${Math.round(p.p * 100)}%, expected value ${Math.round(p.ev * 1000) / 10}%`;
    });
    const system = `You are the betting analyst of Dekrozo, a site where people learn betting with virtual money. Write in ${L}, plain text, no markdown. Give a short daily briefing (7-10 sentences): how many matches were scanned, the 3 most interesting value selections and why the numbers point to them, whether any sure-bet (arbitrage) exists, and one practical lesson about staking (small fractions, never chase losses). Use only the data given.`;
    const facts = { matches_scanned: data.matches.length, with_several_bookmakers: data.multi, value_selections: top, sure_bets: data.arbs.length, closest_to_arbitrage: data.near.slice(0, 3).map(k => `${k.market} total ${Math.round(k.sum * 1000) / 10}%`) };
    const hour = new Date().toISOString().slice(0, 13);
    return json({ id: null, ...(await aiText(env, session.email, `brief:${hour}:${lang}`, system, facts)) });
  }
  return json({ error: 'not_found' }, 404);
}
