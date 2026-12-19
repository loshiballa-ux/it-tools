// Virtual betting store (PLAY MONEY ONLY). Shared by the Scores page, the bet slip and the "My bets" tab.
import { computed, ref } from 'vue';

export interface MarketOdds { h: number; d: number | null; a: number; p?: string; ou?: { line: number; o: number; u: number } | null; hc?: { line: number; h: number; a: number } | null }
export type BetPick = string; // '1' 'X' '2' 'O' 'U' 'H' 'A' or a calculated market key such as 'BTTS_Y', 'OU:1.5:O', 'CS:2-1'
const PICK_RE = /^[A-Za-z0-9:_.+-]{1,24}$/;
export interface SubPick { pick: string; line: number | null }
export interface SlipLeg { subs?: SubPick[]; id: string; lid: string; league: string; home: string; away: string; date: string; pick: BetPick; line?: number | null; odds: number; lab?: { en: string; sq: string } }
export interface TicketLeg extends SlipLeg { res: 'won' | 'lost' | 'void' | null; score: string }
export interface Ticket { id: string; stake: number; odds: number; potential: number; status: 'open' | 'won' | 'lost' | 'void' | 'cashed'; payout: number; created: number; settled: number; legs: TicketLeg[] }
export interface Wallet { balance: number; deposited: number; cap: number; minStake: number; maxLegs: number; stat: Record<string, number>; tickets: Ticket[]; settled?: number }
export interface MatchLike { id: string; lid?: string; league?: string; date: string; state: string; odds?: MarketOdds | null; home: { name: string }; away: { name: string } }

const KEY = 'dk_slip_v1';
function loadSlip(): SlipLeg[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(l => l && typeof l.id === 'string' && PICK_RE.test(String(l.pick)) && Number(l.odds) > 1).slice(0, 20) : [];
  }
  catch {
    return [];
  }
}

export const slip = ref<SlipLeg[]>(loadSlip());
export const wallet = ref<Wallet | null>(null);
export const slipOpen = ref(false);
export const walletError = ref(false);
export const wantBoardTab = ref(0); // incremented to ask the Scores page to open the Ranking tab
export const wantBetsTab = ref(0); // incremented to ask the Scores page to open the My bets tab

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(slip.value));
  }
  catch {}
}

export const eur = (cents: number) => `€${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// Price and line of one selection, or null when that market does not exist for the match.
export function legOf(o: MarketOdds, p: BetPick): { odds: number; line: number | null } | null {
  const r = p === '1'
    ? (o.h ? { odds: o.h, line: null } : null)
    : p === 'X'
      ? (o.d ? { odds: o.d, line: null } : null)
      : p === '2'
        ? (o.a ? { odds: o.a, line: null } : null)
        : p === 'O'
          ? (o.ou ? { odds: o.ou.o, line: o.ou.line } : null)
          : p === 'U'
            ? (o.ou ? { odds: o.ou.u, line: o.ou.line } : null)
            : p === 'H'
              ? (o.hc ? { odds: o.hc.h, line: o.hc.line } : null)
              : (o.hc ? { odds: o.hc.a, line: -o.hc.line } : null);
  return r;
}
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
export function pickText(l: { pick: string; home: string; away: string; line?: number | null; lab?: { en: string; sq: string } }, en: boolean) {
  if (l.lab) {
    return en ? l.lab.en : l.lab.sq;
  }
  switch (l.pick) {
    case '1': return l.home;
    case '2': return l.away;
    case 'X': return en ? 'Draw' : 'Barazim';
    case 'O': return `${en ? 'Over' : 'Mbi'} ${l.line}`;
    case 'U': return `${en ? 'Under' : 'Nën'} ${l.line}`;
    case 'H': return `${l.home} (${sign(l.line ?? 0)})`;
    default: return `${l.away} (${sign(l.line ?? 0)})`;
  }
}
export const totalOdds = computed(() => Math.round(slip.value.reduce((p, l) => p * l.odds, 1) * 100) / 100);
export const inSlip = (id: string, p: BetPick) => slip.value.some(l => l.id === id && l.pick === p);

export function toggleLeg(m: MatchLike, pick: BetPick) {
  if (m.state !== 'pre' || !m.odds) {
    return;
  }
  const same = slip.value.findIndex(l => l.id === m.id);
  const lo = legOf(m.odds, pick);
  if (!lo) {
    return;
  }
  if (same >= 0 && slip.value[same].pick === pick) {
    slip.value.splice(same, 1);
  }
  else {
    const leg: SlipLeg = { id: m.id, lid: m.lid || '', league: m.league || '', home: m.home.name, away: m.away.name, date: m.date, pick, line: lo.line, odds: lo.odds };
    if (same >= 0) {
      slip.value.splice(same, 1, leg);
    }
    else if (slip.value.length < 20) {
      slip.value.push(leg);
    }
  }
  save();
}
export interface BookSel { r?: number; k: string; l: { en: string; sq: string }; odds: number; line: number | null }
export interface BookMarket { id: string; t: { en: string; sq: string }; sels: BookSel[] }
// add / remove a calculated side-market selection (see /api/book)
export function toggleBook(m: MatchLike, s: BookSel, market: { en: string; sq: string }) {
  if (m.state !== 'pre') {
    return;
  }
  const same = slip.value.findIndex(l => l.id === m.id);
  if (same >= 0 && slip.value[same].pick === s.k) {
    slip.value.splice(same, 1);
  }
  else {
    const leg: SlipLeg = { id: m.id, lid: m.lid || '', league: m.league || '', home: m.home.name, away: m.away.name, date: m.date, pick: s.k, line: s.line, odds: s.odds, lab: { en: `${market.en}: ${s.l.en}`, sq: `${market.sq}: ${s.l.sq}` } };
    if (same >= 0) {
      slip.value.splice(same, 1, leg);
    }
    else if (slip.value.length < 20) {
      slip.value.push(leg);
    }
  }
  save();
}
// bet builder: several selections of ONE match priced together (see /api/book/combo)
export function setCombo(m: MatchLike, subs: SubPick[], odds: number, lab: { en: string; sq: string }) {
  const leg: SlipLeg = { id: m.id, lid: m.lid || '', league: m.league || '', home: m.home.name, away: m.away.name, date: m.date, pick: 'BB', line: null, odds, lab, subs };
  const same = slip.value.findIndex(l => l.id === m.id);
  if (same >= 0) {
    slip.value.splice(same, 1, leg);
  }
  else if (slip.value.length < 20) {
    slip.value.push(leg);
  }
  save();
}
export function removeLeg(id: string) {
  slip.value = slip.value.filter(l => l.id !== id);
  save();
}
export function clearSlip() {
  slip.value = [];
  save();
}

async function call(path: string, body?: unknown) {
  const res = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let data: any = null;
  try {
    data = await res.json();
  }
  catch {}
  return { ok: res.ok, status: res.status, data };
}

export async function refreshWallet() {
  try {
    const r = await call('/api/bets');
    if (r.ok) {
      wallet.value = r.data as Wallet;
      walletError.value = false;
      return r.data as Wallet;
    }
    walletError.value = true;
  }
  catch {
    walletError.value = true;
  }
  return null;
}

export async function deposit(amount: number): Promise<{ ok: boolean; error?: string; room?: number }> {
  try {
    const r = await call('/api/bets/deposit', { amount });
    if (r.ok) {
      wallet.value = r.data as Wallet;
      return { ok: true };
    }
    return { ok: false, error: r.data?.error || 'error', room: r.data?.room };
  }
  catch {
    return { ok: false, error: 'network' };
  }
}

export async function placeBet(stake: number): Promise<{ ok: boolean; error?: string; id?: string }> {
  try {
    const r = await call('/api/bets/place', { stake, legs: slip.value.map(l => ({ id: l.id, lid: l.lid, pick: l.pick, line: l.line ?? null, odds: l.odds, date: l.date, ...(l.subs ? { subs: l.subs } : {}) })) });
    if (r.ok) {
      wallet.value = r.data as Wallet;
      clearSlip();
      return { ok: true, id: r.data.placed };
    }
    const d = r.data || {};
    if (d.error === 'odds_changed' && Array.isArray(d.legs)) {
      for (const c of d.legs) {
        const l = slip.value.find(x => x.id === c.id);
        if (l && (c.pick === l.pick || l.pick === 'BB') && Number(c.odds) > 1) {
          l.odds = Number(c.odds);
          l.line = c.line ?? l.line ?? null;
        }
        else if (l) {
          removeLeg(l.id);
        }
      }
      save();
    }
    if (d.error === 'unavailable') {
      removeLeg(String(d.id));
    }
    return { ok: false, error: d.error || 'error' };
  }
  catch {
    return { ok: false, error: 'network' };
  }
}

// ---- extra endpoints: limits, statistics, ranking, cash-out, coach ----
export interface Prefs { hidden: boolean; notify: boolean; lang: string; maxStake: number; dailyLoss: number; pending: { maxStake: number | null; dailyLoss: number | null; at: number } | null; pauseUntil: number }
export async function getJson<T = any>(path: string): Promise<T | null> {
  try {
    const r = await call(path);
    return r.ok ? (r.data as T) : null;
  }
  catch {
    return null;
  }
}
export async function postJson(path: string, body: unknown) {
  try {
    return await call(path, body);
  }
  catch {
    return { ok: false, status: 0, data: null as any };
  }
}
export async function cashOut(id: string, value: number) {
  const r = await postJson('/api/bets/cashout', { id, value });
  if (r.ok) {
    wallet.value = r.data as Wallet;
  }
  return r;
}
