export type OddsFormat = 'decimal' | 'fractional' | 'american' | 'implied';

export interface OddsView {
  decimal: number
  fractional: string
  american: string
  implied: number
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function toFraction(value: number, maxDenominator = 100): string {
  let best = { n: Math.round(value), d: 1, err: Math.abs(value - Math.round(value)) };
  for (let d = 1; d <= maxDenominator; d++) {
    const n = Math.round(value * d);
    const err = Math.abs(value - n / d);
    if (err < best.err - 1e-9) {
      best = { n, d, err };
    }
  }
  const g = gcd(best.n, best.d) || 1;
  return `${best.n / g}/${best.d / g}`;
}

export function parseOdds(format: OddsFormat, raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (text === '') {
    return null;
  }
  if (format === 'fractional') {
    const match = text.match(/^(\d+(?:\.\d+)?)\s*[/-]\s*(\d+(?:\.\d+)?)$/);
    if (!match) {
      return null;
    }
    const num = Number(match[1]);
    const den = Number(match[2]);
    return den > 0 && num > 0 ? 1 + num / den : null;
  }
  const value = Number(text.replace('%', ''));
  if (!Number.isFinite(value)) {
    return null;
  }
  if (format === 'decimal') {
    return value > 1 ? value : null;
  }
  if (format === 'american') {
    if (Math.abs(value) < 100) {
      return null;
    }
    return value > 0 ? 1 + value / 100 : 1 + 100 / Math.abs(value);
  }
  return value > 0 && value < 100 ? 100 / value : null;
}

export function describeOdds(decimal: number): OddsView {
  const profit = decimal - 1;
  const american = decimal >= 2 ? `+${Math.round(profit * 100)}` : `-${Math.round(100 / profit)}`;
  return {
    decimal,
    fractional: toFraction(profit),
    american,
    implied: (1 / decimal) * 100,
  };
}

export function overround(decimals: number[]) {
  const sum = decimals.reduce((total, d) => total + 1 / d, 0);
  return {
    sum,
    margin: (sum - 1) * 100,
    fairOdds: decimals.map(d => d * sum),
    fairProbabilities: decimals.map(d => (1 / d / sum) * 100),
  };
}

export function parseDecimalList(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map(part => Number(part.replace(',', '.')))
    .filter(value => Number.isFinite(value) && value > 1);
}

export function payout(stake: number, decimal: number) {
  return { returns: stake * decimal, profit: stake * (decimal - 1) };
}
