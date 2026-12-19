export interface Hsl { h: number; s: number; l: number }

export function normalizeHex(input: string): string | null {
  const text = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(text)) {
    return `#${text.split('').map(c => c + c).join('').toLowerCase()}`;
  }
  return /^[0-9a-f]{6}$/i.test(text) ? `#${text.toLowerCase()}` : null;
}

export function hexToHsl(hex: string): Hsl {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) {
      h = ((g - b) / d) % 6;
    }
    else if (max === g) {
      h = (b - r) / d + 2;
    }
    else {
      h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) {
      h += 360;
    }
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const light = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let rgb: [number, number, number];
  if (hue < 60) {
    rgb = [c, x, 0];
  }
  else if (hue < 120) {
    rgb = [x, c, 0];
  }
  else if (hue < 180) {
    rgb = [0, c, x];
  }
  else if (hue < 240) {
    rgb = [0, x, c];
  }
  else if (hue < 300) {
    rgb = [x, 0, c];
  }
  else {
    rgb = [c, 0, x];
  }
  return `#${rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function readableTextColor(hex: string): string {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#111111' : '#ffffff';
}

export interface Harmony { name: string; colors: string[] }

export function harmonies(hex: string): Harmony[] {
  const base = hexToHsl(hex);
  const rotate = (deg: number) => hslToHex({ ...base, h: base.h + deg });
  return [
    { name: 'Plotësuese', colors: [hex, rotate(180)] },
    { name: 'Analoge', colors: [rotate(-30), hex, rotate(30)] },
    { name: 'Triadike', colors: [hex, rotate(120), rotate(240)] },
    { name: 'Tetradike', colors: [hex, rotate(90), rotate(180), rotate(270)] },
    { name: 'Plotësuese e ndarë', colors: [hex, rotate(150), rotate(210)] },
    {
      name: 'Monokromatike',
      colors: [20, 35, 50, 65, 80].map(l => hslToHex({ ...base, l })),
    },
  ];
}
