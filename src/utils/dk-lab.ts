// Dekrozo Betting Lab: shared state for the scanner tools (value bets, arbitrage, stakes, bankroll, match analyzer).
import { ref } from 'vue';

export interface LabPick { key: string; odds: number; bm: string; p: number; ev: number; kelly: number; fairOdds: number; id?: string }
export interface LabLeg { key: string; odds: number; bm: string; share: number }
export interface LabMarket { market: string; sum: number; arb: boolean; profit: number; legs: LabLeg[]; id?: string }
export interface LabMatch {
  id: string; lid: string; league: string; date: string; home: string; away: string; books: number; bookNames: string[];
  table: { name: string; o: Record<string, number> }[]; fair: Record<string, number>; model: { lh: number; la: number; p: Record<string, number> } | null;
  dk: Record<string, number>; xg: { h: number; a: number }; best: Record<string, { odds: number; bm: string }>; picks: LabPick[]; markets: LabMarket[]; conf: 'low' | 'medium' | 'high';
}
export interface LabScan { matches: LabMatch[]; value: LabPick[]; arbs: LabMarket[]; near: LabMarket[]; budget: { key: boolean; used: number; cap: number }; multi: number; at: number }

export const lab = ref<LabScan | null>(null);
export const labState = ref<'idle' | 'load' | 'ok' | 'err'>('idle');
export const labDays = ref(2);
let last = 0;
let lastDays = 0;

export async function runScan(force = false) {
  if (!force && lab.value && lastDays === labDays.value && Date.now() - last < 120000) {
    return;
  }
  labState.value = 'load';
  try {
    const r = await fetch(`/api/lab/scan?days=${labDays.value}`);
    if (!r.ok) {
      throw new Error(String(r.status));
    }
    lab.value = await r.json();
    last = Date.now();
    lastDays = labDays.value;
    labState.value = 'ok';
  }
  catch {
    labState.value = 'err';
  }
}
export const matchOf = (id?: string) => lab.value?.matches.find(m => m.id === id) || null;

export async function askAi(id: string | null, en: boolean): Promise<{ text: string | null; reason?: string }> {
  try {
    const r = await fetch('/api/lab/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, lang: en ? 'en' : 'sq' }) });
    const d = await r.json();
    return { text: d?.text || null, reason: d?.reason || (r.ok ? '' : 'error') };
  }
  catch {
    return { text: null, reason: 'error' };
  }
}

export function keyLabel(k: string, m: { home: string; away: string } | null, en: boolean) {
  const h = m?.home || (en ? 'Home' : 'Shtëpia');
  const a = m?.away || (en ? 'Away' : 'Mysafiri');
  const L: Record<string, [string, string]> = {
    '1': [`${h} fiton`, `${h} to win`],
    'X': ['Barazim', 'Draw'],
    '2': [`${a} fiton`, `${a} to win`],
    'O': ['Mbi 2.5 gola', 'Over 2.5 goals'],
    'U': ['Nën 2.5 gola', 'Under 2.5 goals'],
    'BTTS_Y': ['Të dyja shënojnë: Po', 'Both teams score: Yes'],
    'BTTS_N': ['Të dyja shënojnë: Jo', 'Both teams score: No'],
  };
  return L[k] ? (en ? L[k][1] : L[k][0]) : k;
}
export const shortKey = (k: string) => ({ BTTS_Y: 'GG', BTTS_N: 'NG', O: 'O2.5', U: 'U2.5' } as Record<string, string>)[k] || k;
export const MARKET_NAME: Record<string, [string, string]> = { '1X2': ['Rezultati 1X2', 'Match result 1X2'], 'OU2.5': ['Mbi/Nën 2.5', 'Over/Under 2.5'], 'BTTS': ['Të dyja shënojnë', 'Both teams score'] };
export const pct = (p: number, d = 1) => `${(p * 100).toFixed(d)}%`;
export const money = (x: number) => `€${(Math.round(x * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const kickoff = (iso: string, en: boolean) => new Date(iso).toLocaleString(en ? 'en-GB' : 'sq-AL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function sportsLink(m: { lid: string; id: string; date: string }) {
  const d = new Date(m.date);
  const key = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `/sports?league=${encodeURIComponent(m.lid)}&match=${m.id}&date=${key}`;
}

// Poisson score grid (probabilities, rows = home goals)
export function scoreGrid(lh: number, la: number, max = 5) {
  const f = (n: number): number => (n < 2 ? 1 : n * f(n - 1));
  const p = (l: number, k: number) => Math.exp(-l) * l ** k / f(k);
  return Array.from({ length: max + 1 }, (_, i) => Array.from({ length: max + 1 }, (_, j) => p(lh, i) * p(la, j)));
}
export function goalsDist(lh: number, la: number) {
  const g = scoreGrid(lh, la, 9);
  const out = Array.from({ length: 7 }, () => 0);
  g.forEach((row, i) => row.forEach((q, j) => {
    out[Math.min(6, i + j)] += q;
  }));
  return out;
}

// seeded random so a simulation can be re-run with the same numbers
export function rng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const quantile = (arr: number[], q: number) => {
  const s = [...arr].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))))];
};
