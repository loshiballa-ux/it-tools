export interface ShadowInput {
  x: number
  y: number
  blur: number
  spread: number
  color: string
  opacity: number
  inset: boolean
}

export function hexToRgba(hex: string, opacity: number): string {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(opacity) / 100})`;
}

export function buildShadow(input: ShadowInput): string {
  const parts = [input.inset ? 'inset' : '', `${input.x}px`, `${input.y}px`, `${input.blur}px`, `${input.spread}px`, hexToRgba(input.color, input.opacity)];
  return parts.filter(Boolean).join(' ');
}
