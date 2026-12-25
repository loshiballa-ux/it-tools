// Virtual casino (PLAY MONEY ONLY): roulette, slots, dice and blackjack on the same virtual wallet as the betting simulator.
// Every result is drawn on the server with crypto randomness; the house edge of each game is shown openly.
// The self-set limits (max stake, 24h loss, breaks) apply here too.
import { ensure as ensureBets, limitError } from './bets.js';
import { playVideo, vslotRtp } from './vslot.js';

const MIN = 10; // €0.10
const MAX = 100000; // €1,000 per round
const rint = (n) => { // uniform integer in [0, n)
  const lim = Math.floor(0x100000000 / n) * n;
  const a = new Uint32Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= lim);
  return a[0] % n;
};

// ---- roulette (European, one zero)
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export function rouletteWin(b, n) {
  switch (b.t) {
    case 'n': return n === b.v ? 36 : 0;
    case 'red': return n && REDS.has(n) ? 2 : 0;
    case 'black': return n && !REDS.has(n) ? 2 : 0;
    case 'odd': return n && n % 2 ? 2 : 0;
    case 'even': return n && !(n % 2) ? 2 : 0;
    case 'low': return n >= 1 && n <= 18 ? 2 : 0;
    case 'high': return n >= 19 ? 2 : 0;
    case 'dozen': return n && Math.ceil(n / 12) === b.v ? 3 : 0;
    case 'column': return n && ((n - 1) % 3) + 1 === b.v ? 3 : 0;
    default: return 0;
  }
}
const validBet = b => b && Number.isInteger(b.a) && b.a >= MIN && (
  (b.t === 'n' && Number.isInteger(b.v) && b.v >= 0 && b.v <= 36)
  || (['red', 'black', 'odd', 'even', 'low', 'high'].includes(b.t))
  || (['dozen', 'column'].includes(b.t) && [1, 2, 3].includes(b.v)));

// ---- slots (3 reels, one line); RTP computed from the table below
export const SYM = [['🍒', 30], ['🍋', 25], ['🍊', 20], ['🔔', 12], ['⭐', 8], ['💎', 4], ['7️⃣', 1]];
export const PAY3 = { '🍒': 8, '🍋': 14, '🍊': 18, '🔔': 45, '⭐': 90, '💎': 450, '7️⃣': 4000 };
export const PAY2 = { '🍒': 1, '🍋': 1, '🍊': 1, '🔔': 2, '⭐': 4, '💎': 10, '7️⃣': 50 }; // first two reels match, third does not
const W = SYM.reduce((s, x) => s + x[1], 0);
export const SLOT_RTP = SYM.reduce((r, [s, w]) => { const p = w / W; return r + p ** 3 * PAY3[s] + p * p * (1 - p) * PAY2[s]; }, 0);
const spinReel = () => {
  let k = rint(W);
  for (const [s, w] of SYM) {
    if (k < w) {
      return s;
    }
    k -= w;
  }
  return SYM[0][0];
};
export function slotMult(r) {
  if (r[0] === r[1] && r[1] === r[2]) {
    return PAY3[r[0]];
  }
  if (r[0] === r[1]) {
    return PAY2[r[0]];
  }
  return 0;
}

// ---- blackjack (infinite shoe, dealer stands on soft 17, blackjack pays 3:2, double on two cards, no split)
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const draw = () => `${RANKS[rint(13)]}${SUITS[rint(4)]}`;
export function total(hand) {
  let t = 0;
  let aces = 0;
  for (const c of hand) {
    const r = c.slice(0, -1);
    if (r === 'A') {
      aces++;
      t += 11;
    }
    else {
      t += ['J', 'Q', 'K'].includes(r) ? 10 : Number(r);
    }
  }
  while (t > 21 && aces) {
    t -= 10;
    aces--;
  }
  return { t, soft: aces > 0 };
}
const isBJ = h => h.length === 2 && total(h).t === 21;
export function dealerPlay(d, next = draw) {
  const h = [...d];
  while (total(h).t < 17) {
    h.push(next());
  }
  return h;
}
export function bjResult(p, d, doubled) { // -> multiple of the ORIGINAL stake returned
  const k = doubled ? 2 : 1;
  const pt = total(p).t;
  const dt = total(d).t;
  if (pt > 21) {
    return { res: 'bust', mult: 0 };
  }
  if (isBJ(p) && !isBJ(d)) {
    return { res: 'blackjack', mult: 2.5 };
  }
  if (isBJ(d) && !isBJ(p)) {
    return { res: 'lose', mult: 0 };
  }
  if (dt > 21 || pt > dt) {
    return { res: 'win', mult: 2 * k };
  }
  if (pt === dt) {
    return { res: 'push', mult: k };
  }
  return { res: 'lose', mult: 0 };
}

export const GAMES = {
  roulette: { rtp: 36 / 37, edge: 1 / 37 },
  slots: { rtp: SLOT_RTP, edge: 1 - SLOT_RTP },
  video: { rtp: vslotRtp().rtp, edge: 1 - vslotRtp().rtp },
  dice: { rtp: 0.99, edge: 0.01 },
  blackjack: { rtp: 0.994, edge: 0.006 },
};

let ready = false;
async function ensure(env) {
  if (ready) {
    return;
  }
  await ensureBets(env);
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS casino_rounds (id TEXT PRIMARY KEY, email TEXT NOT NULL, game TEXT NOT NULL, stake INTEGER NOT NULL, payout INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, detail TEXT NOT NULL DEFAULT \'{}\', created_at INTEGER NOT NULL)').bind().run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS casino_rounds_user ON casino_rounds (email, created_at)').bind().run();
  ready = true;
}
const balanceOf = async (env, email) => {
  await env.DB.prepare('INSERT OR IGNORE INTO bet_wallet (email, balance, deposited, updated_at) VALUES (?, 0, 0, ?)').bind(email, Date.now()).run();
  return (await env.DB.prepare('SELECT balance FROM bet_wallet WHERE email = ?').bind(email).first())?.balance || 0;
};
// takes the stake and books the round in one step (nothing happens if the balance is too small)
async function open(env, email, game, stake, status, detail, payout = 0) {
  const id = crypto.randomUUID();
  const now = Date.now();
  const res = await env.DB.batch([
    env.DB.prepare('INSERT INTO casino_rounds (id, email, game, stake, payout, status, detail, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE (SELECT balance FROM bet_wallet WHERE email = ?2) >= ?4')
      .bind(id, email, game, stake, payout, status, JSON.stringify(detail), now),
    env.DB.prepare('UPDATE bet_wallet SET balance = balance - ?1 + ?2, updated_at = ?3 WHERE email = ?4 AND EXISTS (SELECT 1 FROM casino_rounds WHERE id = ?5)').bind(stake, payout, now, email, id),
  ]);
  return res?.[0]?.meta?.changes === 1 ? id : null;
}

async function summary(env, email) {
  const now = Date.now();
  const s = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(stake), 0) AS w, COALESCE(SUM(payout), 0) AS p FROM casino_rounds WHERE email = ? AND status = \'done\'').bind(email).first();
  const d = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(stake), 0) AS w, COALESCE(SUM(payout), 0) AS p FROM casino_rounds WHERE email = ? AND status = \'done\' AND created_at >= ?').bind(email, now - 86400e3).first();
  const recent = (await env.DB.prepare('SELECT game, stake, payout, created_at FROM casino_rounds WHERE email = ? AND status = \'done\' ORDER BY created_at DESC LIMIT 15').bind(email).all()).results || [];
  const bj = await env.DB.prepare('SELECT id, stake, detail FROM casino_rounds WHERE email = ? AND game = \'blackjack\' AND status = \'open\' ORDER BY created_at DESC LIMIT 1').bind(email).first();
  return {
    balance: await balanceOf(env, email),
    all: { rounds: s.n, wagered: s.w, returned: s.p, net: s.p - s.w },
    day: { rounds: d.n, wagered: d.w, returned: d.p, net: d.p - d.w },
    recent: recent.map(r => ({ game: r.game, stake: r.stake, payout: r.payout, at: r.created_at })),
    bj: bj ? bjView(bj.id, bj.stake, JSON.parse(bj.detail), false) : null,
    games: GAMES,
  };
}
const bjView = (id, stake, d, done) => ({ id, stake, player: d.p, dealer: done ? d.d : [d.d[0], '??'], pt: total(d.p).t, dt: done ? total(d.d).t : total([d.d[0]]).t, doubled: !!d.x, canDouble: !done && d.p.length === 2 && !d.x, done, res: d.res || null, payout: d.pay || 0 });

export async function handleCasino(request, env, ctx, session, json, pathname, logActivity) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  await ensure(env);
  const email = session.email;
  if (request.method === 'GET' && pathname === '/api/casino') {
    return json(await summary(env, email));
  }
  if (request.method !== 'POST') {
    return json({ error: 'not_found' }, 404);
  }
  let b;
  try {
    b = await request.json();
  }
  catch {
    return json({ error: 'invalid_input' }, 400);
  }
  const check = async (stake) => {
    if (!Number.isInteger(stake) || stake < MIN || stake > MAX) {
      return [{ error: 'invalid_stake', min: MIN, max: MAX }, 400];
    }
    const le = await limitError(env, email, stake);
    if (le) {
      return le;
    }
    if ((await balanceOf(env, email)) < stake) {
      return [{ error: 'insufficient' }, 402];
    }
    return null;
  };
  const done = async (extra) => json({ ...extra, ...(await summary(env, email)) });
  const big = (stake, payout, game) => {
    if (payout >= stake * 20 && payout >= 10000) {
      ctx.waitUntil(logActivity(env, email, 'casino', `${game} ${payout / 100}€`));
    }
  };

  if (pathname === '/api/casino/roulette') {
    const bets = Array.isArray(b?.bets) ? b.bets.slice(0, 20).map(x => ({ t: String(x?.t || ''), v: x?.v === undefined ? undefined : Number(x.v), a: Number(x?.a) })) : [];
    if (!bets.length || !bets.every(validBet)) {
      return json({ error: 'invalid_input' }, 400);
    }
    const stake = bets.reduce((s, x) => s + x.a, 0);
    const bad = await check(stake);
    if (bad) {
      return json(...bad);
    }
    const n = rint(37);
    const wins = bets.map(x => x.a * rouletteWin(x, n));
    const payout = wins.reduce((s, x) => s + x, 0);
    if (!(await open(env, email, 'roulette', stake, 'done', { n, bets }, payout))) {
      return json({ error: 'insufficient' }, 402);
    }
    big(stake, payout, 'roulette');
    return done({ result: { n, color: n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black', stake, payout, wins } });
  }
  if (pathname === '/api/casino/slots') {
    const stake = Number(b?.stake);
    const bad = await check(stake);
    if (bad) {
      return json(...bad);
    }
    const reels = [spinReel(), spinReel(), spinReel()];
    const mult = slotMult(reels);
    const payout = Math.round(stake * mult);
    if (!(await open(env, email, 'slots', stake, 'done', { reels }, payout))) {
      return json({ error: 'insufficient' }, 402);
    }
    big(stake, payout, 'slots');
    return done({ result: { reels, mult, stake, payout } });
  }
  if (pathname === '/api/casino/video') {
    const stake = Number(b?.stake);
    const bad = await check(stake);
    if (bad) {
      return json(...bad);
    }
    const play = playVideo(rint);
    const payout = Math.round(stake * play.mult);
    // only what the page needs to replay the round is stored
    if (!(await open(env, email, 'video', stake, 'done', { grids: play.spins.map(x => x.grid), mult: play.mult }, payout))) {
      return json({ error: 'insufficient' }, 402);
    }
    big(stake, payout, 'video');
    return done({ result: { stake, payout, mult: play.mult, spins: play.spins.map(x => ({ grid: x.grid, wins: x.wins, scat: x.scat, scatPay: x.scatPay, free: x.free, x: x.x, win: Math.round(stake * x.mult * x.x) })) } });
  }
  if (pathname === '/api/casino/dice') {
    const stake = Number(b?.stake);
    const chance = Number(b?.chance);
    if (!Number.isInteger(chance) || chance < 2 || chance > 95) {
      return json({ error: 'invalid_input' }, 400);
    }
    const bad = await check(stake);
    if (bad) {
      return json(...bad);
    }
    const roll = rint(10000) / 100; // 0.00 - 99.99
    const mult = Math.floor((99 / chance) * 10000) / 10000;
    const payout = roll < chance ? Math.floor(stake * mult) : 0;
    if (!(await open(env, email, 'dice', stake, 'done', { roll, chance }, payout))) {
      return json({ error: 'insufficient' }, 402);
    }
    big(stake, payout, 'dice');
    return done({ result: { roll, chance, mult, win: payout > 0, stake, payout } });
  }
  if (pathname.startsWith('/api/casino/bj/')) {
    const act = pathname.slice('/api/casino/bj/'.length);
    const cur = await env.DB.prepare('SELECT id, stake, detail FROM casino_rounds WHERE email = ? AND game = \'blackjack\' AND status = \'open\' ORDER BY created_at DESC LIMIT 1').bind(email).first();
    const finish = async (id, stake, d) => {
      d.d = dealerPlay(d.d);
      const r = bjResult(d.p, d.d, d.x);
      d.res = r.res;
      d.pay = Math.round(stake * r.mult);
      const res = await env.DB.batch([
        env.DB.prepare('UPDATE casino_rounds SET status = \'done\', payout = ?1, stake = ?2, detail = ?3 WHERE id = ?4 AND status = \'open\'').bind(d.pay, d.x ? stake * 2 : stake, JSON.stringify(d), id),
        env.DB.prepare('UPDATE bet_wallet SET balance = balance + ?1, updated_at = ?2 WHERE email = ?3 AND changes() = 1').bind(d.pay, Date.now(), email),
      ]);
      if (res?.[0]?.meta?.changes !== 1) {
        return json({ error: 'closed' }, 409);
      }
      big(stake, d.pay, 'blackjack');
      return done({ hand: bjView(id, stake, d, true) });
    };
    if (act === 'deal') {
      if (cur) {
        return json({ error: 'hand_open', hand: bjView(cur.id, cur.stake, JSON.parse(cur.detail), false) }, 409);
      }
      const stake = Number(b?.stake);
      const bad = await check(stake);
      if (bad) {
        return json(...bad);
      }
      const d = { p: [draw(), draw()], d: [draw(), draw()], x: false };
      const id = await open(env, email, 'blackjack', stake, 'open', d);
      if (!id) {
        return json({ error: 'insufficient' }, 402);
      }
      if (isBJ(d.p) || isBJ(d.d)) {
        return finish(id, stake, d); // natural: settled at once
      }
      return done({ hand: bjView(id, stake, d, false) });
    }
    if (!cur) {
      return json({ error: 'no_hand' }, 409);
    }
    const d = JSON.parse(cur.detail);
    if (act === 'hit') {
      d.p.push(draw());
      if (total(d.p).t >= 21) {
        return finish(cur.id, cur.stake, d);
      }
      await env.DB.prepare('UPDATE casino_rounds SET detail = ? WHERE id = ? AND status = \'open\'').bind(JSON.stringify(d), cur.id).run();
      return done({ hand: bjView(cur.id, cur.stake, d, false) });
    }
    if (act === 'stand') {
      return finish(cur.id, cur.stake, d);
    }
    if (act === 'double') {
      if (d.p.length !== 2 || d.x) {
        return json({ error: 'invalid_input' }, 400);
      }
      const le = await limitError(env, email, cur.stake);
      if (le) {
        return json(...le);
      }
      const r = await env.DB.prepare('UPDATE bet_wallet SET balance = balance - ?1, updated_at = ?2 WHERE email = ?3 AND balance >= ?1').bind(cur.stake, Date.now(), email).run();
      if (r?.meta?.changes !== 1) {
        return json({ error: 'insufficient' }, 402);
      }
      d.x = true;
      d.p.push(draw());
      return finish(cur.id, cur.stake, d);
    }
    return json({ error: 'not_found' }, 404);
  }
  return json({ error: 'not_found' }, 404);
}
