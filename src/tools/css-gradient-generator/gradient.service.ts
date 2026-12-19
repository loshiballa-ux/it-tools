export type GradientType = 'linear' | 'radial' | 'conic';

export interface GradientStop { color: string; position: number }

export function buildGradient(type: GradientType, angle: number, stops: GradientStop[]): string {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const list = sorted.map(stop => `${stop.color} ${Math.round(stop.position)}%`).join(', ');
  if (type === 'radial') {
    return `radial-gradient(circle at center, ${list})`;
  }
  if (type === 'conic') {
    return `conic-gradient(from ${Math.round(angle)}deg at 50% 50%, ${list})`;
  }
  return `linear-gradient(${Math.round(angle)}deg, ${list})`;
}

export function randomHex(): string {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return `#${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`;
}
