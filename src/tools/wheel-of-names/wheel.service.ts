export function parseNames(raw: string): string[] {
  return raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean).slice(0, 60);
}

export function randomIndex(length: number): number {
  if (length <= 0) {
    return -1;
  }
  const limit = Math.floor(4294967296 / length) * length;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] as number;
  } while (value >= limit);
  return value % length;
}

export const WHEEL_COLORS = ['#86bba0', '#f2c98a', '#a9c8d9', '#d9b3bf', '#b7cdb0', '#e6b48f'];
