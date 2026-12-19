export interface RiskInput {
  account: number
  riskPercent: number
  entry: number
  stop: number
  target: number | null
}

export interface RiskResult {
  direction: 'long' | 'short'
  riskAmount: number
  riskPerUnit: number
  units: number
  positionValue: number
  leverage: number
  rewardRatio: number | null
  potentialProfit: number | null
  breakEvenWinRate: number | null
  targetOnWrongSide: boolean
}

export function positionSize({ account, riskPercent, entry, stop, target }: RiskInput): RiskResult | null {
  if (!(account > 0) || !(riskPercent > 0 && riskPercent <= 100) || !(entry > 0) || !(stop > 0) || entry === stop) {
    return null;
  }
  const direction = entry > stop ? 'long' : 'short';
  const riskPerUnit = Math.abs(entry - stop);
  const riskAmount = (account * riskPercent) / 100;
  const units = riskAmount / riskPerUnit;
  const positionValue = units * entry;

  let rewardRatio: number | null = null;
  let potentialProfit: number | null = null;
  let breakEvenWinRate: number | null = null;
  let targetOnWrongSide = false;
  if (target !== null && target > 0) {
    const reward = direction === 'long' ? target - entry : entry - target;
    if (reward > 0) {
      rewardRatio = reward / riskPerUnit;
      potentialProfit = reward * units;
      breakEvenWinRate = (1 / (1 + rewardRatio)) * 100;
    }
    else {
      targetOnWrongSide = true;
    }
  }

  return {
    direction,
    riskAmount,
    riskPerUnit,
    units,
    positionValue,
    leverage: positionValue / account,
    rewardRatio,
    potentialProfit,
    breakEvenWinRate,
    targetOnWrongSide,
  };
}
