// Dekrozo virtual betting. PLAY MONEY ONLY: nothing here touches real money; there is no payment provider, no deposit or withdrawal of real funds.
// Money is stored in cents. Odds are European (decimal) and come from the server's own copy of the bookmaker feed, never from the browser.
import { realOdds } from './apif.js';
import { buildBook, comboOdds, findSel, fitGoals, legProb, lineOf, MAX_COMBO } from './book.js';
import { aiMode, callAnthropic, callWorkersAi } from './chat.js';
import { lessonFor, statsOf } from './coach.js';
import { LEAGUES, otherDay, soccerDay } from './sports.js';

export const CAP = 1000000; // balance ceiling in cents (10,000 EUR)
const MIN_STAKE = 100;
const MAX_LEGS = 20;
const MAX_OPEN = 50;
const MAX_TOTAL_ODDS = 10000;
const MAX_WIN = 100000000; // 1,000,000 EUR
const MAIN_PICKS = new Set(['1', 'X', '2', 'O', 'U', 'H', 'A']);
const PICK_RE = /^[A-Za-z0-9:_.+-]{1,24}$/;
const sportOf = lid => (Object.hasOwn(LEAGUES, lid) ? LEAGUES[lid].sport : 'football');

// The price (and line, for totals and handicaps) of one selection, from the match's market set. null = that market does not exist.
export function legOdds(o, pick, sport = 'football', names = {}, book = null) {
  if (!o) {
    return null;
  }
  if (!MAIN_PICKS.has(pick)) {
    const f = findSel(book || buildBook(o, sport, names), pick);
    return f && f.odds ? { odds: f.odds, line: f.line, lab: { en: `${f.mt.en}: ${f.l.en}`, sq: `${f.mt.sq}: ${f.l.sq}` } } : null;
  }
  switch (pick) {
    case '1': return o.h ? { odds: o.h, line: null } : null;
    case 'X': return o.d ? { odds: o.d, line: null } : null;
    case '2': return o.a ? { odds: o.a, line: null } : null;
    case 'O': return o.ou ? { odds: o.ou.o, line: o.ou.line } : null;
    case 'U': return o.ou ? { odds: o.ou.u, line: o.ou.line } : null;
    case 'H': return o.hc ? { odds: o.hc.h, line: o.hc.line } : null;
    case 'A': return o.hc ? { odds: o.hc.a, line: -o.hc.line } : null;
    default: return null;
  }
}

// All side markets of a match: real API-Football prices where we have them, calculated ones for the rest.
export async function bookFor(env, m) {
  const sport = sportOf(m.lid || '');
  const names = { home: m.home.name, away: m.away.name };
  if (sport !== 'football') {
    return { book: buildBook(m.odds, sport, names), real: false, note: 'sport' };
  }
  const r = await realOdds(env, m);
  return { book: buildBook(m.odds, sport, names, r.map || null), real: !!r.map, bm: r.bm || '', note: r.none || '', msg: r.msg || '' };
}

const lamOf = (m) => {
  if (!m.odds || !m.odds.d || sportOf(m.lid || '') !== 'football') {
    return {};
  }
  const { lh, la } = fitGoals(m.odds);
  return { lam: [Math.round(lh * 1000) / 1000, Math.round(la * 1000) / 1000] };
};

const own = lid => (Object.hasOwn(LEAGUES, lid) ? LEAGUES[lid] : null);
const isFootball = lid => !own(lid) || own(lid).sport === 'football';
const cmp = (x, y) => (x > y ? 'won' : x < y ? 'lost' : 'void'); // equal = push, stake returned

// Result of one selection once the final score (h-a) is known.
export function judge(leg, h, a) {
  const ball = isFootball(leg.lid);
  switch (leg.pick) {
    case '1': return h > a ? 'won' : h < a ? 'lost' : (ball ? 'lost' : 'void');
    case '2': return a > h ? 'won' : a < h ? 'lost' : (ball ? 'lost' : 'void');
    case 'X': return h === a ? 'won' : 'lost';
    case 'O': return cmp(h + a, leg.line);
    case 'U': return cmp(leg.line, h + a);
    case 'H': return cmp(h + leg.line, a);
    case 'A': return cmp(a + leg.line, h);
    case 'BB': {
      const rs = (leg.subs || []).map(x => judge({ lid: leg.lid, pick: x.pick, line: x.line }, h, a));
      return rs.length && rs.every(x => x === 'won') ? 'won' : rs.includes('lost') ? 'lost' : 'void';
    }
    default: return judgeBook(leg, h, a);
  }
}

// calculated side markets (see book.js)
function judgeBook(leg, h, a) {
  const [t, a1, a2] = String(leg.pick).split(':');
  const L = leg.line;
  switch (t) {
    case 'DC1X': return h >= a ? 'won' : 'lost';
    case 'DC12': return h !== a ? 'won' : 'lost';
    case 'DCX2': return h <= a ? 'won' : 'lost';
    case 'DNB1': return h > a ? 'won' : h < a ? 'lost' : 'void';
    case 'DNB2': return a > h ? 'won' : a < h ? 'lost' : 'void';
    case 'BTTS_Y': return h > 0 && a > 0 ? 'won' : 'lost';
    case 'BTTS_N': return h > 0 && a > 0 ? 'lost' : 'won';
    case 'WN1': return h > a && a === 0 ? 'won' : 'lost';
    case 'WN2': return a > h && h === 0 ? 'won' : 'lost';
    case 'OU': return a2 === 'O' ? cmp(h + a, L) : cmp(L, h + a);
    case 'TH': return a2 === 'O' ? cmp(h, L) : cmp(L, h);
    case 'TA': return a2 === 'O' ? cmp(a, L) : cmp(L, a);
    case 'AH': return a2 === 'H' ? cmp(h + L, a) : cmp(a + L, h);
    case 'CS': return a1 === `${h}-${a}` ? 'won' : 'lost';
    case 'OE': return a1 === ((h + a) % 2 === 1 ? 'O' : 'E') ? 'won' : 'lost';
    case 'C': {
      const res = h > a ? '1' : h < a ? '2' : 'X';
      return res === a1 && (a2 === 'O' ? h + a > 2.5 : h + a < 2.5) ? 'won' : 'lost';
    }
    default: return 'void';
  }
}
const DAY = 86400000;

let ready = false;
export async function ensure(env) {
  if (ready) {
    return;
  }
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS bet_wallet (email TEXT PRIMARY KEY, balance INTEGER NOT NULL DEFAULT 0, deposited INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL DEFAULT 0)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS bet_tickets (id TEXT PRIMARY KEY, email TEXT NOT NULL, stake INTEGER NOT NULL, odds REAL NOT NULL, potential INTEGER NOT NULL, status TEXT NOT NULL, payout INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, settled_at INTEGER NOT NULL DEFAULT 0, legs TEXT NOT NULL, settle_key TEXT NOT NULL DEFAULT \'\')').bind().run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS bet_tickets_user ON bet_tickets (email, status, created_at)').bind().run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS bet_tickets_settled ON bet_tickets (status, settled_at)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS bet_prefs (email TEXT PRIMARY KEY, hidden INTEGER NOT NULL DEFAULT 0, notify INTEGER NOT NULL DEFAULT 0, lang TEXT NOT NULL DEFAULT \'sq\', max_stake INTEGER NOT NULL DEFAULT 0, daily_loss INTEGER NOT NULL DEFAULT 0, p_max_stake INTEGER, p_daily_loss INTEGER, p_at INTEGER NOT NULL DEFAULT 0, pause_until INTEGER NOT NULL DEFAULT 0)').bind().run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS bet_coach (id TEXT PRIMARY KEY, email TEXT NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL)').bind().run();
  ready = true;
}

const wallet = async (env, email) => {
  await env.DB.prepare('INSERT OR IGNORE INTO bet_wallet (email, balance, deposited, updated_at) VALUES (?, 0, 0, ?)').bind(email, Date.now()).run();
  return env.DB.prepare('SELECT balance, deposited FROM bet_wallet WHERE email = ?').bind(email).first();
};

const d8 = ms => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');
export const parseLegs = (s) => {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  }
  catch {
    return [];
  }
};

// The match as the server sees it right now (same feed as the match list). undefined = feed unreachable, null = not found.
async function findMatch(ctx, id, dateIso, memo, lid = '') {
  const other = own(lid) && own(lid).sport !== 'football' ? lid : '';
  const t = Date.parse(dateIso);
  if (!Number.isFinite(t)) {
    return null;
  }
  let failed = false;
  for (const off of [0, -1, 1]) {
    const day = d8(t + off * DAY);
    const mk = `${other || 'soccer'}/${day}`;
    if (!memo.has(mk)) {
      memo.set(mk, (other ? otherDay(ctx, other, day) : soccerDay(ctx, day)).catch(() => null));
    }
    const list = await memo.get(mk);
    if (!list) {
      failed = true;
      continue;
    }
    const m = list.find(x => x.id === id);
    if (m) {
      return m;
    }
  }
  return failed ? undefined : null;
}

const VOID_RE = /postpon|cancel|abandon|forfeit|walkover/i;
const EXTRA_RE = /\bAET\b|\bPens\b|penalt|extra time|\bET\b/i;

// Decide one leg once its match is over. 1X2 is the 90-minute result; matches decided in extra time are voided (stake returned for that leg).
function resolveLeg(leg, m, now) {
  if (!m) {
    return now > Date.parse(leg.date) + 4 * DAY ? { res: 'void', score: '' } : null;
  }
  const detail = String(m.detail || '');
  if (m.state !== 'in' && VOID_RE.test(detail)) {
    return { res: 'void', score: '' };
  }
  if (m.state !== 'post') {
    return now > Date.parse(leg.date) + 4 * DAY ? { res: 'void', score: '' } : null;
  }
  const h = Number.parseInt(m.home?.score, 10);
  const a = Number.parseInt(m.away?.score, 10);
  if (!Number.isFinite(h) || !Number.isFinite(a)) {
    return null;
  }
  const score = `${h}-${a}`;
  if (isFootball(leg.lid) && EXTRA_RE.test(detail)) {
    return { res: 'void', score };
  }
  return { res: judge(leg, h, a), score };
}

export function ticketOutcome(stake, legs) {
  if (legs.some(l => l.res === 'lost')) {
    return { status: 'lost', payout: 0 };
  }
  if (legs.some(l => !l.res)) {
    return null;
  }
  const live = legs.filter(l => l.res === 'won');
  if (!live.length) {
    return { status: 'void', payout: stake };
  }
  const total = Math.round(live.reduce((p, l) => p * l.odds, 1) * 100) / 100; // same rounding as the total shown on the slip
  return { status: 'won', payout: Math.round(stake * total) };
}

export async function settleOpen(env, ctx, email, memo = new Map(), done = null) {
  const open = (await env.DB.prepare('SELECT id, stake, legs FROM bet_tickets WHERE email = ? AND status = ? ORDER BY created_at LIMIT 30').bind(email, 'open').all()).results || [];
  const now = Date.now();
  let settled = 0;
  for (const t of open) {
    const legs = parseLegs(t.legs);
    let changed = false;
    for (const leg of legs) {
      if (leg.res || now < Date.parse(leg.date) + 60 * 60000) {
        continue;
      }
      const m = await findMatch(ctx, leg.id, leg.date, memo, leg.lid);
      if (m === undefined) {
        continue;
      }
      const r = resolveLeg(leg, m, now);
      if (r) {
        leg.res = r.res;
        leg.score = r.score;
        changed = true;
      }
    }
    if (!changed) {
      continue;
    }
    const out = ticketOutcome(t.stake, legs);
    if (!out) {
      await env.DB.prepare('UPDATE bet_tickets SET legs = ? WHERE id = ? AND status = ?').bind(JSON.stringify(legs), t.id, 'open').run();
      continue;
    }
    const key = crypto.randomUUID();
    const res = await env.DB.batch([
      env.DB.prepare('UPDATE bet_tickets SET status = ?1, payout = ?2, settled_at = ?3, legs = ?4, settle_key = ?5 WHERE id = ?6 AND status = ?7').bind(out.status, out.payout, now, JSON.stringify(legs), key, t.id, 'open'),
      // credited only by the run that really closed the ticket (settle_key matches), so a double settle can never pay twice
      env.DB.prepare('UPDATE bet_wallet SET balance = balance + ?1, updated_at = ?2 WHERE email = ?3 AND ?1 > 0 AND EXISTS (SELECT 1 FROM bet_tickets WHERE id = ?4 AND settle_key = ?5)').bind(out.payout, now, email, t.id, key),
    ]);
    if (res?.[0]?.meta?.changes === 1) {
      settled++;
      done?.push({ id: t.id, status: out.status, payout: out.payout, stake: t.stake, legs: legs.length });
    }
  }
  return settled;
}

async function overview(env, email) {
  const w = await wallet(env, email);
  const rows = (await env.DB.prepare('SELECT id, stake, odds, potential, status, payout, created_at, settled_at, legs FROM bet_tickets WHERE email = ? ORDER BY created_at DESC LIMIT 60').bind(email).all()).results || [];
  const tickets = rows.map(r => ({ id: r.id, stake: r.stake, odds: r.odds, potential: r.potential, status: r.status, payout: r.payout, created: r.created_at, settled: r.settled_at, legs: parseLegs(r.legs) }));
  const stat = { open: 0, won: 0, lost: 0, void: 0, cashed: 0 };
  for (const t of tickets) {
    stat[t.status] = (stat[t.status] || 0) + 1;
  }
  return { balance: w.balance, deposited: w.deposited, cap: CAP, minStake: MIN_STAKE, maxLegs: MAX_LEGS, stat, tickets };
}


// ---------------------------------------------------------------- limits, pauses and preferences (all self-set)
const HOUR = 3600e3;
const DEFAULT_PREFS = { hidden: 0, notify: 0, lang: 'sq', max_stake: 0, daily_loss: 0, p_max_stake: null, p_daily_loss: null, p_at: 0, pause_until: 0 };
async function getPrefs(env, email) {
  let r = await env.DB.prepare('SELECT * FROM bet_prefs WHERE email = ?').bind(email).first();
  if (!r) {
    return { ...DEFAULT_PREFS, email };
  }
  if (r.p_at > 0 && Date.now() >= r.p_at) {
    // a loosened limit takes effect only after the 24 hour wait
    await env.DB.prepare('UPDATE bet_prefs SET max_stake = COALESCE(p_max_stake, max_stake), daily_loss = COALESCE(p_daily_loss, daily_loss), p_max_stake = NULL, p_daily_loss = NULL, p_at = 0 WHERE email = ? AND p_at > 0 AND p_at <= ?').bind(email, Date.now()).run();
    r = await env.DB.prepare('SELECT * FROM bet_prefs WHERE email = ?').bind(email).first();
  }
  return r;
}
const prefsOut = p => ({
  hidden: !!p.hidden, notify: !!p.notify, lang: p.lang, maxStake: p.max_stake, dailyLoss: p.daily_loss,
  pending: p.p_at > 0 ? { maxStake: p.p_max_stake, dailyLoss: p.p_daily_loss, at: p.p_at } : null,
  pauseUntil: p.pause_until > Date.now() ? p.pause_until : 0,
});
const centsOrNull = (v) => {
  if (v === null || v === undefined || v === '' || v === 0 || v === '0') {
    return 0;
  }
  const c = Math.round(Number(v) * 100);
  return Number.isFinite(c) && c >= 100 && c <= CAP * 100 ? c : undefined;
};
async function savePrefs(env, email, body) {
  const p = await getPrefs(env, email);
  const now = Date.now();
  const next = { ...p };
  if (typeof body.hidden === 'boolean') {
    next.hidden = body.hidden ? 1 : 0;
  }
  if (typeof body.notify === 'boolean') {
    next.notify = body.notify ? 1 : 0;
  }
  if (body.lang === 'en' || body.lang === 'sq') {
    next.lang = body.lang;
  }
  let pendMax = p.p_max_stake;
  let pendLoss = p.p_daily_loss;
  let pendAt = p.p_at;
  const lim = (field, cur, pendField) => {
    const c = centsOrNull(body[field]);
    if (c === undefined) {
      return { bad: true };
    }
    // tightening (a lower limit, or setting one where there was none) is immediate; loosening waits 24 hours
    const tighter = cur === 0 ? c > 0 : (c > 0 && c < cur);
    if (c === cur) {
      return { cur, pend: null, clear: true };
    }
    return tighter ? { cur: c, pend: null, clear: true } : { cur, pend: c, clear: false };
  };
  if ('maxStake' in body) {
    const r = lim('maxStake', p.max_stake);
    if (r.bad) {
      return null;
    }
    next.max_stake = r.cur;
    pendMax = r.clear ? null : r.pend;
  }
  if ('dailyLoss' in body) {
    const r = lim('dailyLoss', p.daily_loss);
    if (r.bad) {
      return null;
    }
    next.daily_loss = r.cur;
    pendLoss = r.clear ? null : r.pend;
  }
  pendAt = pendMax !== null || pendLoss !== null ? (p.p_at > now ? p.p_at : now + 24 * HOUR) : 0;
  if (body.pause !== undefined) {
    const d = Number(body.pause);
    if (![1, 7, 30].includes(d)) {
      return null;
    }
    next.pause_until = Math.max(p.pause_until, now + d * 24 * HOUR); // a pause can be extended, never shortened
  }
  await env.DB.prepare('INSERT INTO bet_prefs (email, hidden, notify, lang, max_stake, daily_loss, p_max_stake, p_daily_loss, p_at, pause_until) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) ON CONFLICT(email) DO UPDATE SET hidden = ?2, notify = ?3, lang = ?4, max_stake = ?5, daily_loss = ?6, p_max_stake = ?7, p_daily_loss = ?8, p_at = ?9, pause_until = ?10')
    .bind(email, next.hidden, next.notify, next.lang, next.max_stake, next.daily_loss, pendMax, pendLoss, pendAt, next.pause_until).run();
  return getPrefs(env, email);
}
// null = fine, otherwise the error to answer with
export async function limitError(env, email, stake) {
  const p = await getPrefs(env, email);
  const now = Date.now();
  if (p.pause_until > now) {
    return [{ error: 'paused', until: p.pause_until }, 403];
  }
  if (p.max_stake && stake > p.max_stake) {
    return [{ error: 'limit_stake', limit: p.max_stake }, 400];
  }
  if (p.daily_loss) {
    const r = await env.DB.prepare('SELECT COALESCE(SUM(stake), 0) AS s, COALESCE(SUM(CASE WHEN status IN (\'won\', \'cashed\', \'void\') THEN payout ELSE 0 END), 0) AS p FROM bet_tickets WHERE email = ? AND created_at >= ?').bind(email, now - 24 * HOUR).first();
    let cas = 0;
    try {
      const c = await env.DB.prepare('SELECT COALESCE(SUM(stake - payout), 0) AS n FROM casino_rounds WHERE email = ? AND created_at >= ? AND status = \'done\'').bind(email, now - 24 * HOUR).first();
      cas = c?.n || 0;
    }
    catch {}
    const used = Math.max(0, (r?.s || 0) - (r?.p || 0) + cas); // the virtual casino counts toward the same 24h loss limit
    if (used + stake > p.daily_loss) {
      return [{ error: 'limit_loss', limit: p.daily_loss, used }, 400];
    }
  }
  return null;
}

// ---------------------------------------------------------------- bet builder helpers
const sgn = n => (n > 0 ? `+${n}` : String(n));
function mainLabel(key, line, m) {
  const h = m.home.name;
  const a = m.away.name;
  switch (key) {
    case '1': return { en: h, sq: h };
    case '2': return { en: a, sq: a };
    case 'X': return { en: 'Draw', sq: 'Barazim' };
    case 'O': return { en: `Over ${line}`, sq: `Mbi ${line}` };
    case 'U': return { en: `Under ${line}`, sq: `Nën ${line}` };
    case 'H': return { en: `${h} (${sgn(line)})`, sq: `${h} (${sgn(line)})` };
    case 'A': return { en: `${a} (${sgn(line)})`, sq: `${a} (${sgn(line)})` };
    default: return null;
  }
}
// -> { picks:[{pick,line}], lab:{en,sq}, price } | { error } for one football match
function comboFor(m, keys) {
  if (!m.odds || !m.odds.d || sportOf(m.lid || '') !== 'football') {
    return { error: 'no_market' };
  }
  if (!Array.isArray(keys) || keys.length < 2 || keys.length > MAX_COMBO) {
    return { error: 'invalid_input' };
  }
  const book = buildBook(m.odds, 'football', { home: m.home.name, away: m.away.name });
  const picks = [];
  const en = [];
  const sq = [];
  for (const k of keys) {
    const key = String(k);
    if (!PICK_RE.test(key) || key === 'BB' || key.startsWith('DNB')) {
      return { error: 'no_market' };
    }
    const line = lineOf(m.odds, key);
    const lab = MAIN_PICKS.has(key) ? (line === null && 'OUHA'.includes(key) ? null : mainLabel(key, line, m)) : (findSel(book, key)?.l || null);
    if (!lab) {
      return { error: 'no_market' };
    }
    picks.push({ pick: key, line });
    en.push(lab.en);
    sq.push(lab.sq);
  }
  const c = comboOdds(m.odds, picks);
  if (!c) {
    return { error: 'no_market' };
  }
  return { picks, lab: { en: en.join(' + '), sq: sq.join(' + ') }, price: c };
}

// ---------------------------------------------------------------- cash-out (calculated by Dekrozo, football only)
const CASHOUT_MARGIN = 0.95;
function minuteOf(m) {
  const txt = `${m.clock || ''} ${m.detail || ''}`;
  if (/half.?time|\bHT\b|halftime/i.test(txt)) {
    return 45;
  }
  const x = /(\d{1,3})/.exec(txt);
  return x ? Math.min(120, Number(x[1])) : 45;
}
async function quoteCashout(ctx, t, memo) {
  if (t.status !== 'open') {
    return { reason: 'closed' };
  }
  let fair = t.stake;
  const now = Date.now();
  let pending = 0;
  for (const leg of t.legs) {
    if (leg.res === 'won') {
      fair *= leg.odds;
      continue;
    }
    if (leg.res === 'void') {
      continue;
    }
    if (leg.res === 'lost') {
      return { reason: 'closed' };
    }
    if (!isFootball(leg.lid)) {
      return { reason: 'sport' };
    }
    pending++;
    const m = await findMatch(ctx, leg.id, leg.date, memo, leg.lid);
    if (!m) {
      return { reason: 'nodata' };
    }
    if (m.state === 'post' || (m.state !== 'in' && VOID_RE.test(String(m.detail || '')))) {
      return { reason: 'finishing' };
    }
    if (m.state === 'pre' && Date.parse(m.date) <= now) {
      return { reason: 'finishing' };
    }
    let lam = null;
    let st = null;
    if (m.state === 'pre') {
      lam = m.odds && m.odds.d ? (({ lh, la }) => [lh, la])(fitGoals(m.odds)) : leg.lam;
    }
    else {
      lam = leg.lam || (m.odds && m.odds.d ? (({ lh, la }) => [lh, la])(fitGoals(m.odds)) : null);
      const h = Number.parseInt(m.home?.score, 10);
      const a = Number.parseInt(m.away?.score, 10);
      if (!Number.isFinite(h) || !Number.isFinite(a)) {
        return { reason: 'nodata' };
      }
      st = { live: true, h, a, minute: minuteOf(m) };
    }
    if (!lam) {
      return { reason: 'nodata' };
    }
    const pr = legProb(leg, lam, st);
    if (!pr) {
      return { reason: 'nodata' };
    }
    fair *= pr.win * leg.odds + pr.push;
  }
  if (!pending) {
    return { reason: 'finishing' };
  }
  const value = Math.min(t.potential, Math.floor(fair * CASHOUT_MARGIN));
  if (value < 1) {
    return { reason: 'worthless' };
  }
  return { value, fair: Math.round(fair) };
}
async function loadTicket(env, email, id) {
  const r = await env.DB.prepare('SELECT id, stake, odds, potential, status, payout, created_at, settled_at, legs FROM bet_tickets WHERE id = ? AND email = ?').bind(String(id), email).first();
  return r ? { id: r.id, stake: r.stake, odds: r.odds, potential: r.potential, status: r.status, payout: r.payout, created: r.created_at, settled: r.settled_at, legs: parseLegs(r.legs) } : null;
}

// ---------------------------------------------------------------- AI coach (optional; the rule-based lesson always works)
async function aiLesson(env, email, t, lang) {
  const hit = await env.DB.prepare('SELECT text FROM bet_coach WHERE id = ?').bind(t.id).first();
  if (hit) {
    return hit.text;
  }
  if (aiMode(env) === 'none') {
    return null;
  }
  const since = Date.now() - 24 * HOUR;
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM bet_coach WHERE email = ? AND created_at >= ?').bind(email, since).first();
  if ((n?.n || 0) >= 15) {
    return null;
  }
  const facts = { result: t.status, stake_eur: t.stake / 100, payout_eur: t.payout / 100, total_odds: t.odds, selections: t.legs.map(l => ({ match: `${l.home} - ${l.away}`, pick: l.lab ? l.lab.en : l.pick, odds: l.odds, result: l.res, score: l.score })) };
  const system = `You are a friendly betting-education coach inside a play-money simulator (no real money exists here). In ${lang === 'en' ? 'English' : 'Albanian'}, explain in 3 to 4 short sentences what this closed virtual ticket teaches about probability, odds, variance and the bookmaker margin. Be concrete about THIS ticket. Never encourage betting with real money, never promise profit, no markdown, no lists.`;
  const messages = [{ role: 'user', content: JSON.stringify(facts) }];
  const attempts = [];
  if (env.ANTHROPIC_API_KEY) {
    attempts.push(() => callAnthropic(env, system, messages, 350));
  }
  if (env.AI && typeof env.AI.run === 'function') {
    attempts.push(() => callWorkersAi(env, '@cf/meta/llama-3.1-8b-instruct', system, messages, 350));
  }
  for (const run of attempts) {
    try {
      const text = String(await run()).replace(/[*_#`]/g, '').trim().slice(0, 900);
      if (text.length > 30) {
        await env.DB.prepare('INSERT OR IGNORE INTO bet_coach (id, email, text, created_at) VALUES (?, ?, ?, ?)').bind(t.id, email, text, Date.now()).run();
        return text;
      }
    }
    catch {}
  }
  return null;
}

// ---------------------------------------------------------------- leaderboard
const periodStart = (p) => {
  const d = new Date();
  if (p === 'all') {
    return 0;
  }
  if (p === 'month') {
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  }
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
};
const MIN_BOARD_TICKETS = 5;
const MIN_BOARD_STAKED = 5000; // 50 EUR
async function leaderboard(env, email, period) {
  const since = periodStart(period);
  const rows = (await env.DB.prepare(`SELECT t.email AS email, u.first_name AS fn, u.last_name AS ln, COALESCE(p.hidden, 0) AS hidden, COUNT(*) AS n, SUM(t.stake) AS staked, SUM(t.payout) AS paid,
      SUM(CASE WHEN t.payout > t.stake THEN 1 ELSE 0 END) AS wins
    FROM bet_tickets t JOIN users u ON u.email = t.email LEFT JOIN bet_prefs p ON p.email = t.email
    WHERE t.status IN ('won', 'lost', 'cashed') AND t.settled_at >= ?1
    GROUP BY t.email HAVING n >= ?2 AND staked >= ?3 ORDER BY (paid - staked) DESC LIMIT 500`).bind(since, MIN_BOARD_TICKETS, MIN_BOARD_STAKED).all()).results || [];
  const shape = (r, rank) => ({ rank, name: `${String(r.fn || '').split(' ')[0]} ${String(r.ln || '').slice(0, 1)}.`.trim(), n: r.n, net: r.paid - r.staked, roi: Math.round((r.paid - r.staked) / r.staked * 1000) / 10, hit: Math.round(r.wins / r.n * 1000) / 10, me: r.email === email });
  const visible = rows.filter(r => !r.hidden || r.email === email);
  const top = visible.slice(0, 20).map((r) => shape(r, rows.indexOf(r) + 1));
  const mine = rows.find(r => r.email === email);
  const own = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(stake), 0) AS staked FROM bet_tickets WHERE email = ? AND status IN (\'won\', \'lost\', \'cashed\') AND settled_at >= ?').bind(email, since).first();
  return { period, since, minTickets: MIN_BOARD_TICKETS, minStaked: MIN_BOARD_STAKED, top, me: mine ? shape(mine, rows.indexOf(mine) + 1) : null, mine: { n: own?.n || 0, staked: own?.staked || 0 }, players: rows.length };
}

// ---------------------------------------------------------------- scheduled settlement (cron) with optional e-mail
export async function settleAll(env, ctx, mail) {
  await ensure(env);
  const now = Date.now();
  const rows = (await env.DB.prepare('SELECT email, legs FROM bet_tickets WHERE status = ? ORDER BY created_at LIMIT 300').bind('open').all()).results || [];
  const due = new Set();
  for (const r of rows) {
    if (parseLegs(r.legs).some(l => !l.res && now >= Date.parse(l.date) + HOUR)) {
      due.add(r.email);
    }
  }
  const memo = new Map();
  let users = 0;
  let mails = 0;
  let settled = 0;
  for (const email of due) {
    if (memo.size > 24 || users >= 12) {
      break;
    }
    users++;
    const done = [];
    try {
      settled += await settleOpen(env, ctx, email, memo, done);
    }
    catch {
      continue;
    }
    if (done.length && mail && mails < 10) {
      const p = await getPrefs(env, email);
      if (p.notify) {
        mails++;
        try {
          await mail(email, done, p.lang);
        }
        catch {}
      }
    }
  }
  return { users, settled, mails };
}

// POST/GET /api/book/combo  ->  price of several markets of one match that must all win
export async function handleCombo(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const u = new URL(request.url);
  const id = u.searchParams.get('id') || '';
  const lid = u.searchParams.get('lid') || '';
  const date = u.searchParams.get('date') || '';
  const keys = (u.searchParams.get('picks') || '').split(',').filter(Boolean);
  if (!/^\d{1,12}$/.test(id) || !/^[a-z0-9._-]{0,40}$/i.test(lid) || !Number.isFinite(Date.parse(date)) || keys.length > MAX_COMBO) {
    return json({ error: 'invalid_input' }, 400);
  }
  const m = await findMatch(ctx, id, date, new Map(), lid);
  if (m === undefined) {
    return json({ error: 'upstream' }, 502);
  }
  const reply = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (!m || m.state !== 'pre' || !m.odds) {
    return reply({ ok: false, reason: 'closed' });
  }
  const c = comboFor(m, keys);
  if (c.error) {
    return reply({ ok: false, reason: c.error });
  }
  return reply({ ok: true, odds: c.price.odds, prob: Math.round(c.price.p * 1000) / 10, lab: c.lab, calculated: true });
}

const readBody = async (request) => {
  try {
    const b = await request.json();
    return b && typeof b === 'object' ? b : null;
  }
  catch {
    return null;
  }
};

export async function handleBets(request, env, ctx, session, json, pathname) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const email = session.email;
  try {
    await ensure(env);
  }
  catch {
    return json({ error: 'db' }, 500);
  }
  const reply = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

  if (pathname === '/api/bets' && request.method === 'GET') {
    await wallet(env, email);
    let settled = 0;
    try {
      settled = await settleOpen(env, ctx, email);
    }
    catch {}
    return reply({ ...(await overview(env, email)), settled });
  }
  if (request.method === 'GET') {
    if (pathname === '/api/bets/leaderboard') {
      const period = new URL(request.url).searchParams.get('period') || 'week';
      return reply(await leaderboard(env, email, ['week', 'month', 'all'].includes(period) ? period : 'week'));
    }
    if (pathname === '/api/bets/prefs') {
      return reply(prefsOut(await getPrefs(env, email)));
    }
    if (pathname === '/api/bets/stats') {
      try {
        await settleOpen(env, ctx, email);
      }
      catch {}
      const rows = (await env.DB.prepare('SELECT id, stake, odds, potential, status, payout, created_at, settled_at, legs FROM bet_tickets WHERE email = ? ORDER BY created_at DESC LIMIT 500').bind(email).all()).results || [];
      const tickets = rows.map(r => ({ id: r.id, stake: r.stake, odds: r.odds, potential: r.potential, status: r.status, payout: r.payout, created: r.created_at, settled: r.settled_at, legs: parseLegs(r.legs) }));
      const recent = tickets.filter(t => ['won', 'lost', 'cashed'].includes(t.status)).slice(0, 6).map(t => ({ id: t.id, status: t.status, stake: t.stake, payout: t.payout, odds: t.odds, created: t.created, legs: t.legs.slice(0, 4).map(l => ({ home: l.home, away: l.away, lab: l.lab || null, pick: l.pick, line: l.line ?? null, res: l.res })), lesson: lessonFor(t) }));
      return reply({ stats: statsOf(tickets), recent });
    }
    if (pathname === '/api/bets/cashout') {
      const t = await loadTicket(env, email, new URL(request.url).searchParams.get('id') || '');
      if (!t) {
        return json({ error: 'not_found' }, 404);
      }
      return reply({ id: t.id, calculated: true, ...(await quoteCashout(ctx, t, new Map())) });
    }
    return json({ error: 'not_found' }, 404);
  }
  if (request.method !== 'POST') {
    return json({ error: 'not_found' }, 404);
  }
  const body = await readBody(request);
  if (!body) {
    return json({ error: 'invalid_input' }, 400);
  }

  if (pathname === '/api/bets/deposit') {
    const cents = Math.round(Number(body.amount) * 100);
    if (!Number.isFinite(cents) || cents < 100 || cents > CAP) {
      return json({ error: 'invalid_amount' }, 400);
    }
    const w = await wallet(env, email);
    const res = await env.DB.prepare('UPDATE bet_wallet SET balance = balance + ?1, deposited = deposited + ?1, updated_at = ?2 WHERE email = ?3 AND balance + ?1 <= ?4').bind(cents, Date.now(), email, CAP).run();
    if (res?.meta?.changes !== 1) {
      return reply({ error: 'cap', room: Math.max(0, CAP - w.balance), cap: CAP }, 400);
    }
    return reply(await overview(env, email));
  }

  if (pathname === '/api/bets/prefs') {
    const p = await savePrefs(env, email, body);
    return p ? reply(prefsOut(p)) : json({ error: 'invalid_input' }, 400);
  }
  if (pathname === '/api/bets/coach') {
    const t = await loadTicket(env, email, body.id);
    if (!t || t.status === 'open') {
      return json({ error: 'not_found' }, 404);
    }
    const p = await getPrefs(env, email);
    const lang = body.lang === 'en' || body.lang === 'sq' ? body.lang : p.lang;
    return reply({ id: t.id, text: await aiLesson(env, email, t, lang) });
  }
  if (pathname === '/api/bets/cashout') {
    const t = await loadTicket(env, email, body.id);
    if (!t || t.status !== 'open') {
      return reply({ error: 'closed' }, 409);
    }
    const q = await quoteCashout(ctx, t, new Map());
    if (!q.value) {
      return reply({ error: 'cashout_unavailable', reason: q.reason }, 409);
    }
    const expect = Math.round(Number(body.value));
    if (!Number.isFinite(expect) || Math.abs(q.value - expect) > Math.max(2, Math.round(expect * 0.01))) {
      return reply({ error: 'cashout_changed', value: q.value }, 409);
    }
    const now = Date.now();
    const key = crypto.randomUUID();
    const res = await env.DB.batch([
      env.DB.prepare('UPDATE bet_tickets SET status = ?1, payout = ?2, settled_at = ?3, settle_key = ?4 WHERE id = ?5 AND email = ?6 AND status = ?7').bind('cashed', q.value, now, key, t.id, email, 'open'),
      env.DB.prepare('UPDATE bet_wallet SET balance = balance + ?1, updated_at = ?2 WHERE email = ?3 AND EXISTS (SELECT 1 FROM bet_tickets WHERE id = ?4 AND settle_key = ?5)').bind(q.value, now, email, t.id, key),
    ]);
    if (res?.[0]?.meta?.changes !== 1) {
      return reply({ error: 'closed' }, 409);
    }
    return reply({ ...(await overview(env, email)), cashed: t.id, value: q.value });
  }

  if (pathname === '/api/bets/place') {
    const stake = Math.round(Number(body.stake) * 100);
    const input = Array.isArray(body.legs) ? body.legs : [];
    if (!Number.isFinite(stake) || stake < MIN_STAKE || stake > CAP * 100 || !input.length || input.length > MAX_LEGS) {
      return json({ error: 'invalid_input' }, 400);
    }
    const seen = new Set();
    for (const l of input) {
      if (!l || (l.pick === 'BB' && !Array.isArray(l.subs)) || !/^\d{1,12}$/.test(String(l.id)) || !PICK_RE.test(String(l.pick)) || !/^[a-z0-9]{0,20}$/i.test(String(l.lid ?? '')) || !Number.isFinite(Date.parse(l.date)) || seen.has(String(l.id))) {
        return json({ error: 'invalid_input' }, 400);
      }
      seen.add(String(l.id));
    }
    const w = await wallet(env, email);
    if (stake > w.balance) {
      return reply({ error: 'insufficient', balance: w.balance }, 402);
    }
    const lim = await limitError(env, email, stake);
    if (lim) {
      return reply(lim[0], lim[1]);
    }
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM bet_tickets WHERE email = ? AND status = ?').bind(email, 'open').first();
    if ((cnt?.n || 0) >= MAX_OPEN) {
      return json({ error: 'too_many_open' }, 400);
    }
    const memo = new Map();
    const legs = [];
    const changed = [];
    for (const l of input) {
      const m = await findMatch(ctx, String(l.id), String(l.date), memo, String(l.lid || ''));
      if (m === undefined) {
        return json({ error: 'upstream' }, 502);
      }
      if (!m || m.state !== 'pre' || !(Date.parse(m.date) > Date.now()) || !m.odds) {
        return reply({ error: 'unavailable', id: String(l.id), reason: !m ? 'not_found' : m.state !== 'pre' || !(Date.parse(m.date) > Date.now()) ? 'started' : 'no_odds' }, 409);
      }
      const pk = String(l.pick);
      if (pk === 'BB') {
        const c = comboFor(m, l.subs.map(x => (x && typeof x === 'object' ? x.pick : '')));
        if (c.error === 'invalid_input') {
          return json({ error: 'invalid_input' }, 400);
        }
        if (c.error) {
          return reply({ error: 'unavailable', id: String(l.id), reason: 'no_market' }, 409);
        }
        if (Math.abs(Number(l.odds) - c.price.odds) > 0.005) {
          changed.push({ id: m.id, pick: 'BB', odds: c.price.odds, line: null });
        }
        legs.push({ id: m.id, lid: m.lid || '', league: m.league || '', home: m.home.name, away: m.away.name, date: m.date, pick: 'BB', subs: c.picks, line: null, odds: c.price.odds, lab: c.lab, lam: c.price.lam.map(x => Math.round(x * 1000) / 1000), res: null, score: '' });
        continue;
      }
      const bk = MAIN_PICKS.has(pk) ? null : (await bookFor(env, m)).book;
      const lo = legOdds(m.odds, pk, sportOf(m.lid || ''), { home: m.home.name, away: m.away.name }, bk);
      if (!lo) {
        return reply({ error: 'unavailable', id: String(l.id), reason: 'no_market' }, 409);
      }
      const lineSame = lo.line === null ? (l.line === undefined || l.line === null) : Math.abs(Number(l.line) - lo.line) < 1e-9;
      if (Math.abs(Number(l.odds) - lo.odds) > 0.005 || !lineSame) {
        changed.push({ id: m.id, pick: String(l.pick), odds: lo.odds, line: lo.line });
      }
      legs.push({ id: m.id, lid: m.lid || '', league: m.league || '', home: m.home.name, away: m.away.name, date: m.date, pick: String(l.pick), line: lo.line, odds: lo.odds, ...(lo.lab ? { lab: lo.lab } : {}), ...(lamOf(m)), res: null, score: '' });
    }
    if (changed.length) {
      return reply({ error: 'odds_changed', legs: changed }, 409);
    }
    const total = Math.round(legs.reduce((p, l) => p * l.odds, 1) * 100) / 100;
    const potential = Math.round(stake * total);
    if (total > MAX_TOTAL_ODDS || potential > MAX_WIN) {
      return reply({ error: 'too_high', maxOdds: MAX_TOTAL_ODDS }, 400);
    }
    const id = crypto.randomUUID();
    const now = Date.now();
    const res = await env.DB.batch([
      env.DB.prepare('INSERT INTO bet_tickets (id, email, stake, odds, potential, status, payout, created_at, settled_at, legs, settle_key) SELECT ?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, 0, ?8, \'\' WHERE (SELECT balance FROM bet_wallet WHERE email = ?2) >= ?3').bind(id, email, stake, total, potential, 'open', now, JSON.stringify(legs)),
      env.DB.prepare('UPDATE bet_wallet SET balance = balance - ?1, updated_at = ?2 WHERE email = ?3 AND EXISTS (SELECT 1 FROM bet_tickets WHERE id = ?4)').bind(stake, now, email, id),
    ]);
    if (res?.[0]?.meta?.changes !== 1) {
      return reply({ error: 'insufficient', balance: (await wallet(env, email)).balance }, 402);
    }
    return reply({ ...(await overview(env, email)), placed: id });
  }
  return json({ error: 'not_found' }, 404);
}

// GET /api/book?id=&lid=&date=  ->  the calculated side markets of one match that has not started
export async function handleBook(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const u = new URL(request.url);
  const id = u.searchParams.get('id') || '';
  const lid = u.searchParams.get('lid') || '';
  const date = u.searchParams.get('date') || '';
  if (!/^\d{1,12}$/.test(id) || !/^[a-z0-9._-]{0,40}$/i.test(lid) || !Number.isFinite(Date.parse(date))) {
    return json({ error: 'invalid_input' }, 400);
  }
  const m = await findMatch(ctx, id, date, new Map(), lid);
  if (m === undefined) {
    return json({ error: 'upstream' }, 502);
  }
  const reply = o => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (!m || m.state !== 'pre' || !m.odds) {
    return reply({ markets: [], open: false });
  }
  const b = await bookFor(env, m);
  return reply({ open: true, calculated: true, real: b.real, bookmaker: b.bm || '', note: b.note || '', markets: b.book });
}
