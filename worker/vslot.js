// "Golden Crown": a 5-reel, 3-row, 10-line video slot (PLAY MONEY ONLY). Original design.
// Each cell is drawn on its own from the weights of its reel; WILD (reels 2-4 only) stands in for every symbol except the scatter.
// 3+ scatters anywhere pay x total bet and start 8 free spins where every win counts double (no retrigger).
// The return to player (RTP) is computed exactly from these tables (see vslotRtp), not estimated.

export const VS_SYMS = ['10', 'J', 'Q', 'K', 'A', 'bell', 'bar', 'seven', 'crown', 'wild', 'scat'];
const BASE = { 10: 22, J: 21, Q: 19, K: 17, A: 15, bell: 9, bar: 7, seven: 5, crown: 3, scat: 3 };
// per reel: wild only on the middle three reels
export const VS_WEIGHTS = [0, 1, 2, 3, 4].map(r => ({ ...BASE, wild: r >= 1 && r <= 3 ? 5 : 0 }));
// pays per line bet for 3, 4, 5 of a kind from the left
export const VS_PAY = {
  10: [13, 40, 150],
  J: [13, 40, 150],
  Q: [15, 50, 180],
  K: [20, 60, 250],
  A: [20, 75, 300],
  bell: [40, 125, 500],
  bar: [50, 180, 750],
  seven: [75, 300, 1500],
  crown: [125, 600, 3750],
};
export const VS_SCAT = { 3: 3, 4: 15, 5: 100 }; // x total bet
export const VS_FREE = 8;
export const VS_FREE_MULT = 2;
export const VS_LINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [1, 0, 1, 2, 1],
];

const sumW = w => Object.values(w).reduce((a, b) => a + b, 0);

// pay of one line (5 symbols, left to right) in line bets, and how many symbols count
export function linePay(seq) {
  let sym = null;
  let n = 0;
  for (const s of seq) {
    if (s === 'scat') {
      break;
    }
    if (s === 'wild') {
      n++;
      continue;
    }
    if (sym === null) {
      sym = s;
      n++;
      continue;
    }
    if (s !== sym) {
      break;
    }
    n++;
  }
  if (!sym || n < 3) {
    return { pay: 0, n: 0, sym: null };
  }
  return { pay: VS_PAY[sym][n - 3], n, sym };
}

// grid[reel][row] -> wins; mult is the total win in multiples of the TOTAL bet (10 lines)
export function evalGrid(grid) {
  const wins = [];
  let lineSum = 0;
  VS_LINES.forEach((rows, li) => {
    const r = linePay(rows.map((row, reel) => grid[reel][row]));
    if (r.pay) {
      wins.push({ line: li, n: r.n, sym: r.sym, pay: r.pay });
      lineSum += r.pay;
    }
  });
  const scat = grid.flat().filter(s => s === 'scat').length;
  const scatPay = VS_SCAT[Math.min(scat, 5)] || 0;
  return { wins, scat, scatPay, mult: lineSum / VS_LINES.length + scatPay, free: scat >= 3 ? VS_FREE : 0 };
}

export function spinGrid(rint) {
  return VS_WEIGHTS.map((w) => {
    const total = sumW(w);
    return [0, 1, 2].map(() => {
      let k = rint(total);
      for (const s of VS_SYMS) {
        if (k < (w[s] || 0)) {
          return s;
        }
        k -= w[s] || 0;
      }
      return '10';
    });
  });
}

// one paid spin plus, when triggered, its free spins. Returns the grids and the total multiple of the bet.
export function playVideo(rint) {
  const spins = [];
  const g0 = spinGrid(rint);
  const e0 = evalGrid(g0);
  spins.push({ grid: g0, ...e0, x: 1 });
  let total = e0.mult;
  if (e0.free) {
    for (let i = 0; i < e0.free; i++) {
      const g = spinGrid(rint);
      const e = evalGrid(g);
      spins.push({ grid: g, ...e, free: 0, x: VS_FREE_MULT }); // no retrigger
      total += e.mult * VS_FREE_MULT;
    }
  }
  return { spins, mult: total };
}

// exact RTP: line EV by enumerating every left-to-right symbol sequence, scatter EV from the binomial distribution
let rtpMemo = null;
export function vslotRtp() {
  if (rtpMemo) {
    return rtpMemo;
  }
  const P = VS_WEIGHTS.map((w) => {
    const t = sumW(w);
    return VS_SYMS.map(s => (w[s] || 0) / t);
  });
  let lineEv = 0;
  const S = VS_SYMS.length;
  const seq = new Array(5);
  const rec = (reel, p) => {
    if (p === 0) {
      return;
    }
    if (reel === 5) {
      lineEv += p * linePay(seq).pay;
      return;
    }
    for (let i = 0; i < S; i++) {
      seq[reel] = VS_SYMS[i];
      rec(reel + 1, p * P[reel][i]);
    }
  };
  rec(0, 1);
  // scatter count over 15 independent cells (3 per reel, reel-specific chance)
  let dist = [1];
  for (let reel = 0; reel < 5; reel++) {
    const q = P[reel][VS_SYMS.indexOf('scat')];
    for (let c = 0; c < 3; c++) {
      const nd = new Array(dist.length + 1).fill(0);
      dist.forEach((v, k) => {
        nd[k] += v * (1 - q);
        nd[k + 1] += v * q;
      });
      dist = nd;
    }
  }
  const scatEv = dist.reduce((a, v, k) => a + v * (VS_SCAT[Math.min(k, 5)] || 0), 0);
  const pFree = dist.slice(3).reduce((a, v) => a + v, 0);
  const spinEv = lineEv + scatEv; // lineEv per line bet = per total bet when all 10 lines are played
  rtpMemo = { rtp: spinEv * (1 + pFree * VS_FREE * VS_FREE_MULT), pFree, lineEv, scatEv };
  return rtpMemo;
}
