export interface CompoundInput {
  principal: number
  monthly: number
  annualRate: number
  years: number
  compoundsPerYear: number
}

export interface CompoundRow {
  year: number
  contributions: number
  interest: number
  balance: number
}

export function compound({ principal, monthly, annualRate, years, compoundsPerYear }: CompoundInput): CompoundRow[] | null {
  if (!(principal >= 0) || !(monthly >= 0) || !(annualRate >= 0) || !(years > 0 && years <= 100) || !(compoundsPerYear >= 1)) {
    return null;
  }
  const effectiveMonthly = (1 + annualRate / 100 / compoundsPerYear) ** (compoundsPerYear / 12) - 1;
  const rows: CompoundRow[] = [];
  let balance = principal;
  let contributions = principal;
  const months = Math.round(years * 12);
  for (let month = 1; month <= months; month++) {
    balance = balance * (1 + effectiveMonthly) + monthly;
    contributions += monthly;
    if (month % 12 === 0 || month === months) {
      rows.push({ year: Math.ceil(month / 12), contributions, interest: balance - contributions, balance });
    }
  }
  return rows;
}
