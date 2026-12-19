// Real pre-match prices from API-Football (api-sports.io), free plan: 100 requests per day.
// The key lives ONLY as the Cloudflare Worker secret API_FOOTBALL_KEY. Every answer is cached in D1 and a daily budget counter
// stops us well below the quota, so the site never gets stuck: with no key, no budget or no match, the calculated book is used.
const BASE = 'https://v3.football.api-sports.io';
const DAILY_CAP = 90; // the free plan allows 100
const FIXTURES_TTL = 6 * 3600e3;
const ODDS_TTL = 12 * 3600e3; // API-Football refreshes pre-match odds about once a day
const NEG_TTL = 30 * 60e3;
const MAP_TTL = 6 * 3600e3;
const PREFER = ['bet365', 'bwin', 'unibet', '1xbet', 'pinnacle', 'william hill', '888sport'];

let ready = false;
async function ensure(env) {
  if (ready) {
    return;
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS apif_cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS apif_budget (day TEXT PRIMARY KEY, n INTEGER NOT NULL)').bind().run();
  ready = true;
}
async function cget(env, k, ttl) {
  const r = await env.DB.prepare('SELECT v, t FROM apif_cache WHERE k = ?').bind(k).first();
  if (!r || Date.now() - r.t > (r.v.startsWith('{"neg"') ? NEG_TTL : ttl)) {
    return undefined;
  }
  try {
    return JSON.parse(r.v);
  }
  catch {
    return undefined;
  }
}
const cput = (env, k, v) => env.DB.prepare('INSERT INTO apif_cache (k, v, t) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, t = ?3').bind(k, JSON.stringify(v), Date.now()).run();

// one request from today's budget; false when the budget is spent
async function reserve(env) {
  const day = new Date().toISOString().slice(0, 10);
  const r = await env.DB.prepare('INSERT INTO apif_budget (day, n) VALUES (?1, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1 WHERE n < ?2').bind(day, DAILY_CAP).run();
  return r?.meta?.changes === 1;
}
async function api(env, path) {
  if (!(await reserve(env))) {
    return { err: 'budget' };
  }
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { headers: { 'x-apisports-key': String(env.API_FOOTBALL_KEY), accept: 'application/json' } });
  }
  catch {
    return { err: 'network' };
  }
  const left = Number(res.headers.get('x-ratelimit-requests-remaining'));
  if (Number.isFinite(left) && res.headers.get('x-ratelimit-requests-remaining') !== null && left < 100) {
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare('UPDATE apif_budget SET n = MAX(n, ?1) WHERE day = ?2').bind(100 - left, day).run();
  }
  if (!res.ok) {
    return { err: `http_${res.status}` };
  }
  let d;
  try {
    d = await res.json();
  }
  catch {
    return { err: 'bad_json' };
  }
  const e = d && d.errors;
  const msg = Array.isArray(e) ? e.join(' ') : e && typeof e === 'object' ? Object.entries(e).map(([k, v]) => `${k}: ${v}`).join(' ') : '';
  if (msg) {
    return { err: /plan|season/i.test(msg) ? 'plan' : /request|limit|quota/i.test(msg) ? 'budget' : 'api', msg: msg.slice(0, 160) };
  }
  return { data: Array.isArray(d?.response) ? d.response : [] };
}

// ---- matching an ESPN match with an API-Football fixture
const STOP = new Set(['fc', 'cf', 'sc', 'ac', 'afc', 'fk', 'sk', 'cd', 'ud', 'club', 'de', 'the', 'sv', 'if', 'bk', 'ssc', 'as', 'us', 'rc', 'ca', 'cs', 'sd']);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const toks = s => norm(s).split(' ').filter(t => t && !STOP.has(t));
const marks = s => (norm(s).match(/\b(u\d\d|ii|women|reserves)\b/g) || []).join(',');
const tokMatch = (t, u) => t === u || (Math.min(t.length, u.length) >= 3 && (t.startsWith(u) || u.startsWith(t)));
export function similar(a, b) {
  if (marks(a) !== marks(b)) {
    return false;
  }
  const ta = toks(a);
  const tb = toks(b);
  if (!ta.length || !tb.length) {
    return false;
  }
  const [s, l] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return s.every(t => l.some(u => tokMatch(t, u)));
}
export function pickFixture(list, m) {
  const t = Date.parse(m.date);
  let best = null;
  for (const f of list) {
    const ft = Date.parse(f?.fixture?.date);
    if (!Number.isFinite(ft) || Math.abs(ft - t) > 30 * 60e3) {
      continue;
    }
    if (similar(f.teams?.home?.name, m.home.name) && similar(f.teams?.away?.name, m.away.name)) {
      const d = Math.abs(ft - t);
      if (!best || d < best.d) {
        best = { d, id: f.fixture.id };
      }
    }
  }
  return best ? best.id : null;
}

// ---- turning API-Football bets into our selection keys (the same keys book.js and judge() use)
const num = x => {
  const n = Number(x);
  return Number.isFinite(n) && n > 1 && n < 1000 ? Math.round(n * 100) / 100 : null;
};
const half = L => Number.isFinite(L) && Math.abs(L * 2 - Math.round(L * 2)) < 1e-9 && Math.abs(L * 2) % 2 === 1 && Math.abs(L) <= 8.5;
export function parseBets(bets) {
  const out = {};
  const put = (k, v) => {
    const o = num(v);
    if (o !== null) {
      out[k] = o;
    }
  };
  for (const b of bets || []) {
    const n = String(b.name || '').toLowerCase().trim();
    for (const v of b.values || []) {
      const val = String(v.value || '').trim();
      const lv = val.toLowerCase();
      let m;
      if (n === 'double chance') {
        put({ 'home/draw': 'DC1X', 'home/away': 'DC12', 'draw/away': 'DCX2' }[lv] || '_', v.odd);
      }
      else if (n === 'home/away') {
        put({ home: 'DNB1', away: 'DNB2' }[lv] || '_', v.odd);
      }
      else if (n === 'both teams score') {
        put({ yes: 'BTTS_Y', no: 'BTTS_N' }[lv] || '_', v.odd);
      }
      else if (n === 'goals over/under' && (m = /^(over|under) (\d+(?:\.\d+)?)$/.exec(lv)) && half(Number(m[2]))) {
        put(`OU:${Number(m[2])}:${m[1] === 'over' ? 'O' : 'U'}`, v.odd);
      }
      else if ((n === 'total - home' || n === 'total - away') && (m = /^(over|under) (\d+(?:\.\d+)?)$/.exec(lv)) && half(Number(m[2]))) {
        put(`${n.endsWith('home') ? 'TH' : 'TA'}:${Number(m[2])}:${m[1] === 'over' ? 'O' : 'U'}`, v.odd);
      }
      else if (n === 'exact score' && (m = /^(\d):(\d)$/.exec(lv))) {
        put(`CS:${m[1]}-${m[2]}`, v.odd);
      }
      else if (n === 'odd/even') {
        put({ odd: 'OE:O', even: 'OE:E' }[lv] || '_', v.odd);
      }
      else if (n === 'result/total goals' && (m = /^(home|draw|away)\/(over|under) 2\.5$/.exec(lv))) {
        put(`C:${{ home: '1', draw: 'X', away: '2' }[m[1]]}:${m[2] === 'over' ? 'O' : 'U'}`, v.odd);
      }
      else if (n === 'asian handicap' && (m = /^(home|away) ([+-]\d+(?:\.\d+)?)$/.exec(lv)) && half(Number(m[2]))) {
        const L = m[1] === 'home' ? Number(m[2]) : -Number(m[2]); // always the HOME line
        put(`AH:${L}:${m[1] === 'home' ? 'H' : 'A'}`, v.odd);
      }
      else if (/^win to nil - (home|away)$/.test(n) && lv === 'yes') {
        put(n.endsWith('home') ? 'WN1' : 'WN2', v.odd);
      }
    }
  }
  delete out._;
  return out;
}
// the few markets every bookmaker prices, kept per bookmaker for the odds comparison / value / arbitrage scanner
export function mainOf(bets) {
  const o = {};
  for (const b of bets || []) {
    const n = String(b.name || '').toLowerCase().trim();
    for (const v of b.values || []) {
      const lv = String(v.value || '').toLowerCase().trim();
      const k = n === 'match winner' ? { home: '1', draw: 'X', away: '2' }[lv]
        : n === 'goals over/under' ? { 'over 2.5': 'O', 'under 2.5': 'U' }[lv]
          : n === 'both teams score' ? { yes: 'BTTS_Y', no: 'BTTS_N' }[lv] : undefined;
      const x = num(v.odd);
      if (k && x !== null) {
        o[k] = x;
      }
    }
  }
  return o;
}
function allBooks(list) {
  return (list || []).map(bk => ({ name: String(bk.name || '').slice(0, 30), o: mainOf(bk.bets) })).filter(b => b.name && Object.keys(b.o).length).slice(0, 14);
}
// cached odds only, never spends a request (for the scanner)
export async function peekOdds(env, id) {
  if (!env.API_FOOTBALL_KEY || !env.DB) {
    return null;
  }
  try {
    await ensure(env);
    const hit = await cget(env, `odds:${id}`, ODDS_TTL);
    return hit && !hit.neg ? hit : null;
  }
  catch {
    return null;
  }
}
// every cached multi-bookmaker price list (one query)
export async function peekAll(env) {
  const out = new Map();
  if (!env.API_FOOTBALL_KEY || !env.DB) {
    return out;
  }
  try {
    await ensure(env);
    const rows = (await env.DB.prepare('SELECT k, v FROM apif_cache WHERE k LIKE \'odds:%\' AND t > ?').bind(Date.now() - ODDS_TTL).all()).results || [];
    for (const r of rows) {
      try {
        const v = JSON.parse(r.v);
        if (v && !v.neg) {
          out.set(r.k.slice(5), v);
        }
      }
      catch {}
    }
  }
  catch {}
  return out;
}
export async function budgetUsed(env) {
  if (!env.DB) {
    return 0;
  }
  try {
    await ensure(env);
    const r = await env.DB.prepare('SELECT n FROM apif_budget WHERE day = ?').bind(new Date().toISOString().slice(0, 10)).first();
    return r?.n || 0;
  }
  catch {
    return 0;
  }
}
function bestBookmaker(list) {
  let best = null;
  for (const bk of list || []) {
    const map = parseBets(bk.bets);
    const n = Object.keys(map).length;
    const pref = PREFER.indexOf(String(bk.name || '').toLowerCase());
    const score = n * 10 + (pref >= 0 ? PREFER.length - pref : 0);
    if (n && (!best || score > best.score)) {
      best = { score, name: String(bk.name || ''), map };
    }
  }
  return best;
}

// -> { map, bm } | { none: reason }
export async function realOdds(env, m) {
  if (!env.API_FOOTBALL_KEY) {
    return { none: 'nokey' };
  }
  if (!env.DB) {
    return { none: 'nodb' };
  }
  const t = Date.parse(m.date);
  if (!Number.isFinite(t) || t < Date.now() || t > Date.now() + 4 * 86400e3) {
    return { none: 'range' };
  }
  try {
    await ensure(env);
    const ok = `odds:${m.id}`;
    const hit = await cget(env, ok, ODDS_TTL);
    if (hit) {
      return hit.neg ? { none: hit.neg } : hit;
    }
    // 1) which fixture is this?
    let fid = await cget(env, `map:${m.id}`, MAP_TTL);
    if (fid === undefined) {
      const day = new Date(t).toISOString().slice(0, 10);
      let list = await cget(env, `fx:${day}`, FIXTURES_TTL);
      if (list === undefined) {
        const r = await api(env, `/fixtures?date=${day}`);
        if (r.err) {
          await cput(env, `fx:${day}`, { neg: r.err, msg: r.msg || '' });
          return { none: r.err, msg: r.msg };
        }
        list = r.data.map(f => ({ fixture: { id: f.fixture?.id, date: f.fixture?.date }, teams: { home: { name: f.teams?.home?.name }, away: { name: f.teams?.away?.name } } }));
        await cput(env, `fx:${day}`, list);
      }
      if (list.neg) {
        return { none: list.neg, msg: list.msg };
      }
      fid = pickFixture(list, m);
      await cput(env, `map:${m.id}`, fid ?? 0);
    }
    if (!fid) {
      return { none: 'nomatch' };
    }
    // 2) its odds: one request, shared by everybody for 12 hours
    const r = await api(env, `/odds?fixture=${fid}`);
    if (r.err) {
      await cput(env, ok, { neg: r.err });
      return { none: r.err, msg: r.msg };
    }
    const bk = bestBookmaker(r.data[0]?.bookmakers);
    if (!bk) {
      await cput(env, ok, { neg: 'noodds' });
      return { none: 'noodds' };
    }
    const out = { map: bk.map, bm: bk.name, all: allBooks(r.data[0]?.bookmakers) };
    await cput(env, ok, out);
    return out;
  }
  catch {
    return { none: 'error' };
  }
}
