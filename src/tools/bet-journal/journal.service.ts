export type EntryKind = 'bet' | 'trade';
export type EntryResult = 'won' | 'lost' | 'void' | 'pending';

export interface Entry {
  id: string
  date: string
  label: string
  kind: EntryKind
  stake: number
  odds: number // decimal odds (bets)
  pnl: number // direct profit/loss (trades)
  result: EntryResult
}

export function profitOf(e: Entry): number {
  if (e.kind === 'trade') {
    return e.result === 'pending' ? 0 : e.pnl;
  }
  if (e.result === 'won') {
    return e.stake * (e.odds - 1);
  }
  if (e.result === 'lost') {
    return -e.stake;
  }
  return 0;
}

export function stats(entries: Entry[], startBankroll: number) {
  const settled = entries
    .filter(e => e.result !== 'pending' && e.result !== 'void')
    .sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
  let profit = 0;
  let staked = 0;
  let wins = 0;
  let losses = 0;
  let peak = startBankroll;
  let maxDrawdown = 0;
  let oddsSum = 0;
  let oddsCount = 0;
  const curve: number[] = [startBankroll];
  for (const e of settled) {
    const p = profitOf(e);
    profit += p;
    staked += e.stake;
    if (p > 0) {
      wins++;
    }
    else if (p < 0) {
      losses++;
    }
    if (e.kind === 'bet') {
      oddsSum += e.odds;
      oddsCount++;
    }
    const balance = startBankroll + profit;
    curve.push(balance);
    peak = Math.max(peak, balance);
    maxDrawdown = Math.max(maxDrawdown, peak - balance);
  }
  return {
    count: settled.length,
    pending: entries.filter(e => e.result === 'pending').length,
    profit,
    staked,
    roi: staked > 0 ? profit / staked : 0,
    hitRate: wins + losses > 0 ? wins / (wins + losses) : 0,
    wins,
    losses,
    avgOdds: oddsCount ? oddsSum / oddsCount : 0,
    maxDrawdown,
    balance: startBankroll + profit,
    curve,
  };
}

export function toCsv(entries: Entry[]): string {
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['date', 'type', 'description', 'stake', 'odds', 'pnl', 'result', 'profit'];
  const rows = entries.map(e => [e.date, e.kind, e.label, e.stake, e.odds, e.pnl, e.result, profitOf(e).toFixed(2)].map(q).join(','));
  return [head.join(','), ...rows].join('\n');
}
