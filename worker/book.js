// Extra betting markets for a match, CALCULATED (not quoted by a bookmaker) from the real prices ESPN gives us:
// the 1X2 and the main total are turned into a goals model (independent Poisson), and every other market is priced from it
// with a built-in margin, the same way a bookmaker prices a side market. Play money only: these prices are labelled "calculated" in the app.
const MAXG = 12;
const sgn = n => (n > 0 ? `+${n}` : String(n));
const r2 = x => Math.round(x * 100) / 100;

const pmf = (l) => {
  const a = [Math.exp(-l)];
  for (let k = 1; k <= MAXG; k++) {
    a.push(a[k - 1] * l / k);
  }
  return a;
};
function makeGrid(ph, pa) {
  const g = [];
  let tot = 0;
  for (let i = 0; i <= MAXG; i++) {
    g.push([]);
    for (let j = 0; j <= MAXG; j++) {
      const p = ph[i] * pa[j];
      g[i].push(p);
      tot += p;
    }
  }
  for (const row of g) {
    for (let j = 0; j <= MAXG; j++) {
      row[j] /= tot;
    }
  }
  return g;
}
const sum = (g, f) => {
  let s = 0;
  for (let i = 0; i <= MAXG; i++) {
    for (let j = 0; j <= MAXG; j++) {
      if (f(i, j)) {
        s += g[i][j];
      }
    }
  }
  return s;
};

// find the two goal rates whose Poisson model reproduces the real 1X2 (margin removed) and the real over/under
export function fitGoals(odds) {
  const raw = [1 / odds.h, 1 / odds.d, 1 / odds.a];
  const tot = raw[0] + raw[1] + raw[2];
  const [p1, px, p2] = raw.map(x => x / tot);
  let po = null;
  let line = null;
  if (odds.ou) {
    po = (1 / odds.ou.o) / ((1 / odds.ou.o) + (1 / odds.ou.u));
    line = odds.ou.line;
  }
  const lams = [];
  for (let l = 0.1; l <= 4.6; l += 0.05) {
    lams.push(l);
  }
  const cache = new Map();
  const get = (l) => {
    const k = Math.round(l * 1000);
    if (!cache.has(k)) {
      cache.set(k, pmf(l));
    }
    return cache.get(k);
  };
  let best = { e: Infinity, lh: 1.4, la: 1.1 };
  const test = (lh, la) => {
    if (lh < 0.05 || la < 0.05) {
      return;
    }
    const g = makeGrid(get(lh), get(la));
    let e = (sum(g, (i, j) => i > j) - p1) ** 2 + (sum(g, (i, j) => i === j) - px) ** 2 + (sum(g, (i, j) => i < j) - p2) ** 2;
    if (po !== null) {
      e += (sum(g, (i, j) => i + j > line) - po) ** 2;
    }
    if (e < best.e) {
      best = { e, lh, la };
    }
  };
  for (const lh of lams) {
    for (const la of lams) {
      test(lh, la);
    }
  }
  const c = best;
  for (let dh = -0.05; dh <= 0.0501; dh += 0.01) {
    for (let da = -0.05; da <= 0.0501; da += 0.01) {
      test(c.lh + dh, c.la + da);
    }
  }
  return { lh: best.lh, la: best.la, err: best.e, p: [p1, px, p2] };
}

const price = (p, m) => {
  const x = p * m;
  return x > 0.005 && x < 0.985 ? Math.min(500, Math.max(1.01, r2(1 / x))) : null;
};
const phi = (z) => {
  // standard normal CDF (Abramowitz-Stegun)
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};

const mk = (id, en, sq, sels) => ({ id, t: { en, sq }, sels: sels.filter(s => s.odds !== null) });
const sel = (k, en, sq, p, m, line = null) => ({ k, l: { en, sq }, odds: price(p, m), line });

export function buildBook(odds, sport = 'football', names = {}, real = null) {
  if (!odds || !odds.h || !odds.a) {
    return [];
  }
  const H = names.home || 'Home';
  const A = names.away || 'Away';
  if (sport === 'football') {
    const R = real || {};
    // a selection takes the real bookmaker price when we have one (flagged r:1), the calculated price otherwise
    const sel2 = (k, en, sq, p, m, line = null) => {
      const x = sel(k, en, sq, p, m, line);
      if (Number.isFinite(R[k]) && R[k] > 1) {
        x.odds = R[k];
        x.r = 1;
      }
      return x;
    };
    const realLines = (pre) => Object.keys(R).filter(k => k.startsWith(`${pre}:`)).map(k => Number(k.split(':')[1])).filter(Number.isFinite);
    const uniq = (a) => [...new Set(a)].sort((x, y) => x - y);
    if (!odds.d) {
      return [];
    }
    const { lh, la } = fitGoals(odds);
    const g = makeGrid(pmf(lh), pmf(la));
    const P = f => sum(g, f);
    const out = [];
    out.push(mk('dc', 'Double chance', 'Shansa e dyfishtë', [
      sel2('DC1X', `${H} or Draw`, `${H} ose barazim`, P((i, j) => i >= j), 1.05),
      sel2('DC12', `${H} or ${A}`, `${H} ose ${A}`, P((i, j) => i !== j), 1.05),
      sel2('DCX2', `Draw or ${A}`, `Barazim ose ${A}`, P((i, j) => i <= j), 1.05),
    ]));
    const nd = 1 - P((i, j) => i === j);
    out.push(mk('dnb', 'Draw no bet (stake back on a draw)', 'Pa barazim (stake kthehet nëse barazon)', [
      sel2('DNB1', H, H, P((i, j) => i > j) / nd, 1.05),
      sel2('DNB2', A, A, P((i, j) => i < j) / nd, 1.05),
    ]));
    out.push(mk('btts', 'Both teams to score', 'Të dyja ekipet shënojnë', [
      sel2('BTTS_Y', 'Yes', 'Po', P((i, j) => i > 0 && j > 0), 1.06),
      sel2('BTTS_N', 'No', 'Jo', P((i, j) => i === 0 || j === 0), 1.06),
    ]));
    const main = odds.ou ? odds.ou.line : null;
    for (const L of uniq([0.5, 1.5, 2.5, 3.5, 4.5, 5.5, ...realLines('OU')])) {
      if (L === main) {
        continue;
      }
      out.push(mk(`ou${L}`, `Total goals ${L}`, `Gola gjithsej ${L}`, [
        sel2(`OU:${L}:O`, `Over ${L}`, `Mbi ${L}`, P((i, j) => i + j > L), 1.06, L),
        sel2(`OU:${L}:U`, `Under ${L}`, `Nën ${L}`, P((i, j) => i + j < L), 1.06, L),
      ]));
    }
    for (const [k, nm, f] of [['TH', H, (i) => i], ['TA', A, (i, j) => j]]) {
      for (const L of uniq([0.5, 1.5, 2.5, ...realLines(k)])) {
        out.push(mk(`${k}${L}`, `${nm} total goals ${L}`, `Gola të ${nm} ${L}`, [
          sel2(`${k}:${L}:O`, `${nm} over ${L}`, `${nm} mbi ${L}`, P((i, j) => f(i, j) > L), 1.06, L),
          sel2(`${k}:${L}:U`, `${nm} under ${L}`, `${nm} nën ${L}`, P((i, j) => f(i, j) < L), 1.06, L),
        ]));
      }
    }
    const mh = odds.hc ? odds.hc.line : null;
    for (const L of uniq([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, ...realLines('AH')])) {
      if (L === mh) {
        continue;
      }
      out.push(mk(`ah${L}`, `Handicap ${H} ${sgn(L)}`, `Handikap ${H} ${sgn(L)}`, [
        sel2(`AH:${L}:H`, `${H} ${sgn(L)}`, `${H} ${sgn(L)}`, P((i, j) => i + L > j), 1.06, L),
        sel2(`AH:${L}:A`, `${A} ${sgn(-L)}`, `${A} ${sgn(-L)}`, P((i, j) => j - L > i), 1.06, -L),
      ]));
    }
    out.push(mk('oe', 'Total goals odd / even', 'Gola gjithsej tek / çift', [
      sel2('OE:O', 'Odd', 'Tek', P((i, j) => (i + j) % 2 === 1), 1.06),
      sel2('OE:E', 'Even', 'Çift', P((i, j) => (i + j) % 2 === 0), 1.06),
    ]));
    out.push(mk('combo', 'Result and total goals 2.5', 'Rezultati dhe gola 2.5', [
      sel2('C:1:O', `${H} & Over 2.5`, `${H} & Mbi 2.5`, P((i, j) => i > j && i + j > 2.5), 1.1),
      sel2('C:1:U', `${H} & Under 2.5`, `${H} & Nën 2.5`, P((i, j) => i > j && i + j < 2.5), 1.1),
      sel2('C:X:O', 'Draw & Over 2.5', 'Barazim & Mbi 2.5', P((i, j) => i === j && i + j > 2.5), 1.1),
      sel2('C:X:U', 'Draw & Under 2.5', 'Barazim & Nën 2.5', P((i, j) => i === j && i + j < 2.5), 1.1),
      sel2('C:2:O', `${A} & Over 2.5`, `${A} & Mbi 2.5`, P((i, j) => i < j && i + j > 2.5), 1.1),
      sel2('C:2:U', `${A} & Under 2.5`, `${A} & Nën 2.5`, P((i, j) => i < j && i + j < 2.5), 1.1),
    ]));
    out.push(mk('wtn', 'Win to nil', 'Fiton pa pësuar gol', [
      sel2('WN1', `${H} wins to nil`, `${H} fiton pa pësuar`, P((i, j) => i > j && j === 0), 1.08),
      sel2('WN2', `${A} wins to nil`, `${A} fiton pa pësuar`, P((i, j) => j > i && i === 0), 1.08),
    ]));
    const cs = [];
    const seenCs = new Set();
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 4; j++) {
        cs.push([i, j, g[i][j]]);
        seenCs.add(`${i}-${j}`);
      }
    }
    for (const k of Object.keys(R)) {
      const m = /^CS:(\d)-(\d)$/.exec(k);
      if (m && !seenCs.has(`${m[1]}-${m[2]}`)) {
        cs.push([Number(m[1]), Number(m[2]), g[Number(m[1])][Number(m[2])]]);
      }
    }
    cs.sort((x, y) => y[2] - x[2]);
    const csSels = cs.slice(0, 16).map(([i, j, p]) => sel2(`CS:${i}-${j}`, `${i}-${j}`, `${i}-${j}`, p, 1.15));
    const have = new Set(csSels.map(x => x.k));
    for (const [i, j, p] of cs.slice(16)) {
      if (Number.isFinite(R[`CS:${i}-${j}`]) && !have.has(`CS:${i}-${j}`)) {
        csSels.push(sel2(`CS:${i}-${j}`, `${i}-${j}`, `${i}-${j}`, p, 1.15));
      }
    }
    out.push(mk('cs', 'Correct score', 'Rezultati i saktë', csSels.filter(x => x.odds !== null).sort((x, y) => x.odds - y.odds).slice(0, 24)));
    return out.filter(m => m.sels.length);
  }
  if (sport === 'basketball' || sport === 'hockey' || sport === 'american-football') {
    // two-way sports: margin of victory and the total are modelled as normal around the real main lines
    const sd = { basketball: [12, 17], hockey: [1.8, 1.9], 'american-football': [13, 13] }[sport];
    const out = [];
    if (odds.ou) {
      const step = sport === 'basketball' || sport === 'american-football' ? 3 : 1;
      const lines = [-3, -2, -1, 1, 2, 3].map(k => odds.ou.line + k * step).filter(l => l > 0);
      for (const L of lines) {
        const pOver = 1 - phi((L - odds.ou.line) / sd[1]);
        out.push(mk(`ou${L}`, `Total ${L}`, `Total ${L}`, [
          sel(`OU:${L}:O`, `Over ${L}`, `Mbi ${L}`, pOver, 1.05, L),
          sel(`OU:${L}:U`, `Under ${L}`, `Nën ${L}`, 1 - pOver, 1.05, L),
        ]));
      }
    }
    if (odds.hc) {
      const step = sport === 'basketball' || sport === 'american-football' ? 2 : 1;
      for (const k of [-3, -2, -1, 1, 2, 3]) {
        const L = odds.hc.line + k * step;
        const mu = -odds.hc.line; // expected home margin
        const pHome = 1 - phi((-L - mu) / sd[0]); // P(margin + L > 0)
        out.push(mk(`ah${L}`, `Handicap ${H} ${sgn(L)}`, `Handikap ${H} ${sgn(L)}`, [
          sel(`AH:${L}:H`, `${H} ${sgn(L)}`, `${H} ${sgn(L)}`, pHome, 1.05, L),
          sel(`AH:${L}:A`, `${A} ${sgn(-L)}`, `${A} ${sgn(-L)}`, 1 - pHome, 1.05, -L),
        ]));
      }
    }
    return out.filter(m => m.sels.length);
  }
  return [];
}

export const findSel = (book, key) => {
  for (const m of book) {
    for (const s of m.sels) {
      if (s.k === key) {
        return { ...s, mt: m.t };
      }
    }
  }
  return null;
};

// ======================================================================
// Same-game combos ("bet builder"), cash-out and in-play probabilities, all from one goal model
// ======================================================================
const isHalf = L => Number.isFinite(L) && Math.abs(L * 2 - Math.round(L * 2)) < 1e-9 && Math.abs(Math.round(L * 2)) % 2 === 1;

// (home goals, away goals) => won?   Returns null for a pick that cannot be evaluated exactly (pushes, integer lines, unknown key).
export function pickPred(key, line = null) {
  const k = String(key);
  switch (k) {
    case '1': return (i, j) => i > j;
    case 'X': return (i, j) => i === j;
    case '2': return (i, j) => i < j;
    case 'O': return isHalf(line) ? (i, j) => i + j > line : null;
    case 'U': return isHalf(line) ? (i, j) => i + j < line : null;
    case 'H': return isHalf(line) ? (i, j) => i + line > j : null;
    case 'A': return isHalf(line) ? (i, j) => j + line > i : null; // line = the away team's own line
    case 'DC1X': return (i, j) => i >= j;
    case 'DC12': return (i, j) => i !== j;
    case 'DCX2': return (i, j) => i <= j;
    case 'BTTS_Y': return (i, j) => i > 0 && j > 0;
    case 'BTTS_N': return (i, j) => i === 0 || j === 0;
    case 'WN1': return (i, j) => i > j && j === 0;
    case 'WN2': return (i, j) => j > i && i === 0;
    default: break;
  }
  const [t, a, b] = k.split(':');
  const L = Number(a);
  if ((t === 'OU' || t === 'TH' || t === 'TA') && isHalf(L) && (b === 'O' || b === 'U')) {
    const val = t === 'OU' ? (i, j) => i + j : t === 'TH' ? i => i : (i, j) => j;
    return b === 'O' ? (i, j) => val(i, j) > L : (i, j) => val(i, j) < L;
  }
  if (t === 'AH' && isHalf(L) && (b === 'H' || b === 'A')) {
    return b === 'H' ? (i, j) => i + L > j : (i, j) => j - L > i;
  }
  if (t === 'OE' && (a === 'O' || a === 'E')) {
    return (i, j) => ((i + j) % 2 === 1) === (a === 'O');
  }
  if (t === 'C' && ['1', 'X', '2'].includes(a) && (b === 'O' || b === 'U')) {
    return (i, j) => (i > j ? '1' : i < j ? '2' : 'X') === a && (b === 'O' ? i + j > 2.5 : i + j < 2.5);
  }
  if (t === 'CS' && /^\d-\d$/.test(a || '')) {
    const [x, y] = a.split('-').map(Number);
    return (i, j) => i === x && j === y;
  }
  return null;
}
// DNB is the only pick with a push (draw); everything else is win/lose
export function pickWinPush(key) {
  if (key === 'DNB1') {
    return { win: (i, j) => i > j, push: (i, j) => i === j };
  }
  if (key === 'DNB2') {
    return { win: (i, j) => i < j, push: (i, j) => i === j };
  }
  return null;
}

// The line a pick uses, given the real main markets of the match (for the plain picks O U H A) or the key itself.
export function lineOf(odds, key) {
  if (key === 'O' || key === 'U') {
    return odds?.ou ? odds.ou.line : null;
  }
  if (key === 'H') {
    return odds?.hc ? odds.hc.line : null;
  }
  if (key === 'A') {
    return odds?.hc ? -odds.hc.line : null;
  }
  const p = String(key).split(':');
  return ['OU', 'TH', 'TA', 'AH'].includes(p[0]) ? Number(p[1]) : null;
}

export const MAX_COMBO = 6;
export const comboMargin = n => Math.min(1.25, 1.08 + 0.03 * (n - 1));

// Price of several picks of ONE football match that all have to win. keys: [{ pick, line }]. null = not priceable.
export function comboOdds(odds, picks) {
  if (!odds || !odds.d || !Array.isArray(picks) || picks.length < 2 || picks.length > MAX_COMBO) {
    return null;
  }
  const preds = [];
  const seen = new Set();
  for (const p of picks) {
    const f = pickPred(p.pick, p.line);
    if (!f || seen.has(p.pick)) {
      return null;
    }
    seen.add(p.pick);
    preds.push(f);
  }
  const { lh, la } = fitGoals(odds);
  const g = makeGrid(pmf(lh), pmf(la));
  const p = sum(g, (i, j) => preds.every(f => f(i, j)));
  if (p < 0.004 || p > 0.97) {
    return null;
  }
  return { p, odds: Math.min(300, Math.max(1.05, r2(1 / (p * comboMargin(picks.length))))), lam: [lh, la] };
}

// Win and push probability of one leg of an OPEN ticket. state: pre -> whole match ahead; in -> score h-a after `minute` minutes.
// lam = the goal rates to use (fitted when the bet was placed); minute is clamped so a late goal never looks impossible.
export function legProb(leg, lam, state = null) {
  const [lh, la] = lam;
  let h = 0;
  let a = 0;
  let r = 1;
  if (state && state.live) {
    h = state.h;
    a = state.a;
    r = Math.max(0.03, Math.min(1, (90 - Math.min(90, state.minute)) / 90));
  }
  const g = makeGrid(pmf(lh * r), pmf(la * r));
  const keys = leg.pick === 'BB' ? (leg.subs || []).map(s => ({ pick: s.pick, line: s.line })) : [{ pick: leg.pick, line: leg.line }];
  let win = 0;
  let push = 0;
  const wp = keys.length === 1 ? pickWinPush(keys[0].pick) : null;
  const preds = keys.map(k => pickPred(k.pick, k.line));
  if (!wp && preds.some(f => !f)) {
    return null;
  }
  for (let x = 0; x <= MAXG; x++) {
    for (let y = 0; y <= MAXG; y++) {
      const p = g[x][y];
      const i = h + x;
      const j = a + y;
      if (wp) {
        win += wp.win(i, j) ? p : 0;
        push += wp.push(i, j) ? p : 0;
      }
      else if (preds.every(f => f(i, j))) {
        win += p;
      }
    }
  }
  return { win, push };
}
