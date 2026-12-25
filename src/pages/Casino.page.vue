<script setup lang="ts">
// Virtual casino, play money only. Results come from the server; this page only shows them.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useHead } from '@vueuse/head';
import { useMediaQuery } from '@vueuse/core';
import { useRouter } from 'vue-router';
import VideoSlot from '../components/casino/VideoSlot.vue';

interface Sum { balance: number; all: { rounds: number; wagered: number; returned: number; net: number }; day: { rounds: number; wagered: number; returned: number; net: number }; recent: { game: string; stake: number; payout: number; at: number }[]; bj: Hand | null; games: Record<string, { rtp: number; edge: number }> }
interface Hand { id: string; stake: number; player: string[]; dealer: string[]; pt: number; dt: number; doubled: boolean; canDouble: boolean; done: boolean; res: string | null; payout: number }
type Game = 'video' | 'roulette' | 'slots' | 'dice' | 'blackjack';

useHead({ title: 'Kazinoja virtuale · Dekrozo' });
const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const eur = (c: number) => `€${(c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const sum = ref<Sum | null>(null);
const game = ref<Game>('video');
const chip = ref(100);
const sStake = ref(100);
const dStake = ref(100);
const bStake = ref(500);
const err = ref('');
const busy = ref(false);
const sessionStart = Date.now();
const sessionNet = ref(0);
const mins = ref(0);
let tick: ReturnType<typeof setInterval>;

const ERR: Record<string, [string, string]> = {
  insufficient: ['Nuk ke mjaftueshëm para virtuale. Shto te Kuponët e mi.', 'Not enough play money. Add some in My bets.'],
  invalid_stake: ['Shuma për raund: nga €0.10 deri €1,000.', 'Stake per round: €0.10 to €1,000.'],
  limit_stake: ['Kjo kalon stake-un maksimal që ke vendosur te Kufijtë.', 'This is above the maximum stake you set in Limits.'],
  limit_loss: ['Do të kaloje kufirin e humbjes 24h që ke vendosur.', 'This would pass the 24h loss limit you set.'],
  paused: ['Je në pauzë që e vendose vetë. Kazinoja hapet kur të mbarojë.', 'You are on a break you set yourself. The casino opens when it ends.'],
  hand_open: ['Ke një dorë blackjack të hapur.', 'You have an open blackjack hand.'],
  invalid_input: ['Kontrollo bastin.', 'Check your bet.'],
};
const hand = ref<Hand | null>(null);
function fail(e?: string) {
  err.value = e && ERR[e] ? T(ERR[e][0], ERR[e][1]) : T('Ndodhi një gabim. Provo përsëri.', 'Something went wrong. Try again.');
}
async function call(path: string, body?: unknown) {
  err.value = '';
  try {
    const r = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      fail(d.error);
      if (d.hand) {
        hand.value = d.hand;
      }
      return null;
    }
    if (d.balance !== undefined) {
      const before = sum.value?.balance;
      sum.value = d as Sum;
      if (before !== undefined && body !== undefined) {
        sessionNet.value += d.balance - before;
      }
    }
    return d;
  }
  catch {
    fail('network');
    return null;
  }
}

// ---------------- chips (amounts in cents)
const CHIPS = [10, 100, 500, 2500, 10000];
const CHIP_CLASS: Record<number, string> = { 10: 'c10', 100: 'c100', 500: 'c500', 2500: 'c2500', 10000: 'c10000' };
const chipLabel = (c: number) => (c >= 100 ? (c >= 100000 ? `${c / 100000}K` : `${c / 100}`) : `.${String(c).padStart(2, '0')}`);
const chipClassFor = (amount: number) => CHIP_CLASS[[...CHIPS].reverse().find(c => amount >= c) ?? 10];
function pickChip(c: number) {
  chip.value = c;
  sStake.value = c;
  dStake.value = c;
  bStake.value = c;
}
const rtp = (g: string) => (sum.value?.games[g] ? `${(sum.value.games[g].rtp * 100).toFixed(1)}%` : '—');
const pctEdge = (g: string) => (sum.value?.games[g] ? `${(sum.value.games[g].edge * 100).toFixed(1)}%` : '');

// ---------------- roulette
const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (n: number) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');
const SEG = 360 / 37;
const POCKET_FILL: Record<string, string> = { red: '#a3202b', black: '#141414', green: '#12704a' };
// SVG wedge between two radii, centred on pocket i, measured clockwise from 12 o'clock.
function wedge(i: number, r1: number, r2: number) {
  const a0 = ((i * SEG - 90) * Math.PI) / 180;
  const a1 = (((i + 1) * SEG - 90) * Math.PI) / 180;
  const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
  return `M${p(r1, a0)} L${p(r2, a0)} A${r2} ${r2} 0 0 1 ${p(r2, a1)} L${p(r1, a1)} A${r1} ${r1} 0 0 0 ${p(r1, a0)} Z`;
}
const pockets = WHEEL.map((n, i) => ({ n, i, fill: POCKET_FILL[colorOf(n)], outer: wedge(i, 74, 93), inner: wedge(i, 60, 74), angle: i * SEG + SEG / 2 }));

const bets = ref<Record<string, number>>({});
const placed = ref<{ key: string; amount: number }[]>([]);
const lastBets = ref<Record<string, number>>({});
const rouletteTotal = computed(() => Object.values(bets.value).reduce((s, x) => s + x, 0));
const rot = ref(0);
const ballRolling = ref(false);
const lastN = ref<number | null>(null);
const rWin = ref<number | null>(null);
const history = ref<number[]>([]);
function place(key: string) {
  if (busy.value) {
    return;
  }
  rWin.value = null;
  bets.value = { ...bets.value, [key]: (bets.value[key] || 0) + chip.value };
  placed.value = [...placed.value, { key, amount: chip.value }];
}
function undo() {
  const last = placed.value[placed.value.length - 1];
  if (!last || busy.value) {
    return;
  }
  placed.value = placed.value.slice(0, -1);
  const left = (bets.value[last.key] || 0) - last.amount;
  const next = { ...bets.value };
  if (left > 0) {
    next[last.key] = left;
  }
  else {
    delete next[last.key];
  }
  bets.value = next;
}
function clearBets() {
  if (!busy.value) {
    bets.value = {};
    placed.value = [];
  }
}
function rebet() {
  if (!busy.value && Object.keys(lastBets.value).length) {
    bets.value = { ...lastBets.value };
    placed.value = Object.entries(lastBets.value).map(([key, amount]) => ({ key, amount }));
  }
}
function doubleBets() {
  if (busy.value || !rouletteTotal.value) {
    return;
  }
  placed.value = [...placed.value, ...Object.entries(bets.value).map(([key, amount]) => ({ key, amount }))];
  bets.value = Object.fromEntries(Object.entries(bets.value).map(([k, a]) => [k, a * 2]));
}
// Betting layout. Wide screens: 12 x 3 (3, 6 ... 36 on top). Phones: vertical 3 x 12, as on mobile casino tables.
const vertical = useMediaQuery('(max-width: 640px)');
const NUMBERS = Array.from({ length: 36 }, (_, i) => i + 1);
const at = (col: number | string, row: number | string) => ({ gridColumn: String(col), gridRow: String(row) });
function posZero() {
  return vertical.value ? at('3 / span 3', 1) : at(1, '1 / span 3');
}
function posNum(n: number) {
  const k = (n - 1) % 3; // 0 = column 1 (1, 4 ...), 2 = column 3 (3, 6 ...)
  const line = Math.ceil(n / 3);
  return vertical.value ? at(3 + k, line + 1) : at(line + 1, 3 - k);
}
function posColumn(k: number) {
  return vertical.value ? at(2 + k, 14) : at(14, 4 - k);
}
function posDozen(i: number) {
  return vertical.value ? at(1, `${2 + i * 4} / span 4`) : at(`${2 + i * 4} / span 4`, 4);
}
function posOutside(i: number) {
  return vertical.value ? at(2, `${2 + i * 2} / span 2`) : at(`${2 + i * 2} / span 2`, 5);
}
const OUTSIDE: [string, string, string][] = [['low', '1–18', '1–18'], ['even', 'ÇIFT', 'EVEN'], ['red', '', ''], ['black', '', ''], ['odd', 'TEK', 'ODD'], ['high', '19–36', '19–36']];
const DOZENS: [string, string, string][] = [['dozen:1', '1st 12', '1st 12'], ['dozen:2', '2nd 12', '2nd 12'], ['dozen:3', '3rd 12', '3rd 12']];
async function spin() {
  if (!rouletteTotal.value || busy.value) {
    return;
  }
  const list = Object.entries(bets.value).map(([k, a]) => {
    const [t, v] = k.split(':');
    return v === undefined ? { t, a } : { t, v: Number(v), a };
  });
  busy.value = true;
  rWin.value = null;
  lastN.value = null;
  const d = await call('/api/casino/roulette', { bets: list });
  if (!d) {
    busy.value = false;
    return;
  }
  lastBets.value = { ...bets.value };
  const n = d.result.n as number;
  const idx = WHEEL.indexOf(n);
  const target = 360 - (idx * SEG + SEG / 2);
  rot.value = rot.value - (rot.value % 360) + 360 * 5 + target;
  ballRolling.value = true;
  setTimeout(() => {
    ballRolling.value = false;
    lastN.value = n;
    rWin.value = d.result.payout;
    history.value = [n, ...history.value].slice(0, 16);
    busy.value = false;
    bets.value = {};
    placed.value = [];
  }, 4600);
}

// ---------------- slots (the server sends these symbols; the page draws them)
const SYMS = ['🍒', '🍋', '🍊', '🔔', '⭐', '💎', '7️⃣'];
const PAY3: Record<string, number> = { '🍒': 8, '🍋': 14, '🍊': 18, '🔔': 45, '⭐': 90, '💎': 450, '7️⃣': 4000 };
const PAY2: Record<string, number> = { '🍒': 1, '🍋': 1, '🍊': 1, '🔔': 2, '⭐': 4, '💎': 10, '7️⃣': 50 };
const SYM_NAME: Record<string, [string, string]> = { '🍒': ['Qershi', 'Cherry'], '🍋': ['Limon', 'Lemon'], '🍊': ['Portokall', 'Orange'], '🔔': ['Zile', 'Bell'], '⭐': ['Yll', 'Star'], '💎': ['Diamant', 'Diamond'], '7️⃣': ['Shtatë', 'Seven'] };
const SYM_SVG: Record<string, string> = {
  '🍒': '<svg viewBox="0 0 64 64"><path d="M30 10c-3 10-10 18-16 24M34 10c2 10 8 17 16 22" stroke="#2f6b3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 9c6-4 13-3 17 1-6 3-12 3-17-1z" fill="#3f8a4a"/><circle cx="18" cy="44" r="11" fill="url(#chr)"/><circle cx="46" cy="42" r="11" fill="url(#chr)"/><circle cx="14" cy="40" r="3" fill="#fff" opacity=".55"/><circle cx="42" cy="38" r="3" fill="#fff" opacity=".55"/><defs><radialGradient id="chr" cx=".35" cy=".35"><stop offset="0" stop-color="#e2434e"/><stop offset="1" stop-color="#7d0f19"/></radialGradient></defs></svg>',
  '🍋': '<svg viewBox="0 0 64 64"><defs><radialGradient id="lem" cx=".38" cy=".35"><stop offset="0" stop-color="#fff3a1"/><stop offset=".55" stop-color="#f2cc2f"/><stop offset="1" stop-color="#b38a0c"/></radialGradient></defs><path d="M8 32c0-11 11-20 24-20s24 9 24 20-11 20-24 20S8 43 8 32z" fill="url(#lem)"/><path d="M6 32l4-3v6zM58 32l-4-3v6z" fill="#c79d12"/><ellipse cx="24" cy="25" rx="7" ry="3" fill="#fff" opacity=".45"/></svg>',
  '🍊': '<svg viewBox="0 0 64 64"><defs><radialGradient id="org" cx=".38" cy=".35"><stop offset="0" stop-color="#ffc07a"/><stop offset=".6" stop-color="#f07f12"/><stop offset="1" stop-color="#a14a05"/></radialGradient></defs><circle cx="32" cy="36" r="20" fill="url(#org)"/><path d="M32 16c4-7 12-8 16-6-3 6-10 8-16 6z" fill="#3f8a4a"/><circle cx="32" cy="17" r="2" fill="#5a3a12"/><ellipse cx="25" cy="28" rx="6" ry="3" fill="#fff" opacity=".4"/></svg>',
  '🔔': '<svg viewBox="0 0 64 64"><defs><linearGradient id="bel" x1="0" x2="1"><stop offset="0" stop-color="#8a6415"/><stop offset=".45" stop-color="#f5d36b"/><stop offset="1" stop-color="#9a6f18"/></linearGradient></defs><path d="M32 8c-11 0-17 9-17 20 0 10-3 15-7 19h48c-4-4-7-9-7-19 0-11-6-20-17-20z" fill="url(#bel)"/><rect x="6" y="46" width="52" height="5" rx="2.5" fill="#b8892a"/><circle cx="32" cy="55" r="5" fill="#8a6415"/><circle cx="32" cy="7" r="3" fill="#b8892a"/><path d="M22 20c2-5 5-7 9-8" stroke="#fff6cf" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></svg>',
  '⭐': '<svg viewBox="0 0 64 64"><defs><linearGradient id="str" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".6" stop-color="#e8b52e"/><stop offset="1" stop-color="#a87410"/></linearGradient></defs><path d="M32 5l8.2 17.3 18.8 2.4-13.8 13 3.5 18.7L32 47.3 15.3 56.4l3.5-18.7L5 24.7l18.8-2.4z" fill="url(#str)" stroke="#8a5f0c" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  '💎': '<svg viewBox="0 0 64 64"><path d="M14 10h36l10 14-28 32L4 24z" fill="#3aa0d8"/><path d="M14 10l6 14h24l6-14z" fill="#8fd6f7"/><path d="M4 24h56L32 56z" fill="#1f73b0"/><path d="M20 24l12 32 12-32z" fill="#2b8bcb"/><path d="M14 10l6 14H4zM50 10l-6 14h16z" fill="#5fbbe8"/><path d="M20 24l12-14 12 14z" fill="#b7e8fb"/></svg>',
  '7️⃣': '<svg viewBox="0 0 64 64"><defs><linearGradient id="sev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a5f"/><stop offset="1" stop-color="#8a0c14"/></linearGradient></defs><path d="M10 8h44v9L32 58H18l21-38H10z" fill="url(#sev)" stroke="#e8b52e" stroke-width="3.5" stroke-linejoin="round"/></svg>',
};
const reels = ref(['7️⃣', '💎', '⭐']);
const spinning = ref([false, false, false]);
const sWin = ref<number | null>(null);
const neighbour = (s: string, step: number) => SYMS[(SYMS.indexOf(s) + step + SYMS.length * 2) % SYMS.length];
async function pull() {
  if (busy.value) {
    return;
  }
  busy.value = true;
  sWin.value = null;
  const d = await call('/api/casino/slots', { stake: sStake.value });
  if (!d) {
    busy.value = false;
    return;
  }
  spinning.value = [true, true, true];
  const iv = setInterval(() => {
    reels.value = reels.value.map((s, i) => (spinning.value[i] ? SYMS[Math.floor(Math.random() * SYMS.length)] : s));
  }, 80);
  [900, 1350, 1800].forEach((ms, i) => setTimeout(() => {
    spinning.value = spinning.value.map((x, k) => (k === i ? false : x));
    reels.value = reels.value.map((s, k) => (k === i ? d.result.reels[i] : s));
    if (i === 2) {
      clearInterval(iv);
      sWin.value = d.result.payout;
      busy.value = false;
    }
  }, ms));
}

// ---------------- dice
const chance = ref(50);
const mult = computed(() => Math.floor((99 / chance.value) * 10000) / 10000);
const roll = ref<number | null>(null);
const dWin = ref<boolean | null>(null);
const rolls = ref<{ r: number; w: boolean }[]>([]);
async function throwDice() {
  if (busy.value) {
    return;
  }
  busy.value = true;
  dWin.value = null;
  const d = await call('/api/casino/dice', { stake: dStake.value, chance: chance.value });
  if (!d) {
    busy.value = false;
    return;
  }
  const end = d.result.roll as number;
  let k = 0;
  const iv = setInterval(() => {
    roll.value = Math.round(Math.random() * 10000) / 100;
    if (++k > 14) {
      clearInterval(iv);
      roll.value = end;
      dWin.value = d.result.win;
      rolls.value = [{ r: end, w: d.result.win }, ...rolls.value].slice(0, 16);
      busy.value = false;
    }
  }, 45);
}

// ---------------- blackjack
const cardOf = (c: string) => ({ rank: c.slice(0, -1), suit: c.slice(-1), red: /[♥♦]/.test(c), face: /^[JQK]/.test(c), hidden: c === '??' });
async function bj(act: 'deal' | 'hit' | 'stand' | 'double') {
  if (busy.value) {
    return;
  }
  busy.value = true;
  const d = await call(`/api/casino/bj/${act}`, act === 'deal' ? { stake: bStake.value } : {});
  busy.value = false;
  if (d?.hand) {
    hand.value = d.hand;
  }
}
const RES: Record<string, [string, string]> = { blackjack: ['Blackjack · paguan 3:2', 'Blackjack · pays 3:2'], win: ['Fitove dorën', 'You win the hand'], push: ['Barazim · shuma kthehet', 'Push · stake returned'], lose: ['Fitoi dealer-i', 'Dealer wins'], bust: ['Kalove 21', 'Bust'] };

const net = (n: number) => `${n >= 0 ? '+' : '−'}${eur(Math.abs(n))}`;
const GNAME: Record<string, [string, string]> = { video: ['Golden Crown', 'Golden Crown'], roulette: ['Ruleta evropiane', 'European Roulette'], slots: ['Slot klasik', 'Classic Slot'], dice: ['Zari', 'Dice'], blackjack: ['Blackjack', 'Blackjack'] };
const GAMES: Game[] = ['video', 'roulette', 'blackjack', 'slots', 'dice'];
const timeOf = (at: number) => new Date(at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
onMounted(async () => {
  const d = await call('/api/casino');
  if (d?.bj) {
    hand.value = d.bj;
    game.value = 'blackjack';
  }
  tick = setInterval(() => {
    mins.value = Math.floor((Date.now() - sessionStart) / 60000);
  }, 30000);
});
onBeforeUnmount(() => clearInterval(tick));
</script>

<template>
  <div class="cz" data-no-translate>
    <!-- header -->
    <header class="cz-head">
      <div class="cz-brand">
        <span class="cz-mark">D</span>
        <div>
          <h1>Dekrozo <em>Casino</em></h1>
          <small>{{ T('Para virtuale · pa pagesa reale · 18+', 'Play money · no real payments · 18+') }}</small>
        </div>
      </div>
      <div class="cz-wallet">
        <div class="cz-bal">
          <small>{{ T('Balanca', 'Balance') }}</small>
          <b>{{ sum ? eur(sum.balance) : '—' }}</b>
        </div>
        <button type="button" class="cz-add" @click="router.push('/sports?tab=bets')">
          {{ T('Shto fonde', 'Add funds') }}
        </button>
      </div>
      <dl class="cz-stats">
        <div>
          <dt>{{ T('Sot', 'Today') }}</dt><dd :class="(sum?.day.net || 0) >= 0 ? 'up' : 'dn'">
            {{ sum ? net(sum.day.net) : '—' }}
          </dd>
        </div>
        <div>
          <dt>{{ T('Seanca', 'Session') }}</dt><dd :class="sessionNet >= 0 ? 'up' : 'dn'">
            {{ net(sessionNet) }}
          </dd>
        </div>
        <div><dt>{{ T('Koha', 'Time') }}</dt><dd>{{ mins }} min</dd></div>
      </dl>
    </header>

    <div v-if="mins >= 30" class="cz-rc" role="status">
      <b>{{ T('Kontroll realiteti', 'Reality check') }}</b>
      {{ T(`Po luan prej ${mins} minutash, me rezultat ${net(sessionNet)} këtë seancë. Ndoshta është koha për një pushim.`, `You have been playing for ${mins} minutes, ${net(sessionNet)} this session. Consider taking a break.`) }}
    </div>

    <!-- game selector -->
    <nav class="cz-games" :aria-label="T('Lojërat', 'Games')">
      <button v-for="g in GAMES" :key="g" type="button" :class="{ on: game === g }" @click="game = g; err = ''">
        <svg v-if="g === 'video'" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="13" rx="2" /><path d="M6 6v13M10 6v13M14 6v13M18 6v13M2 12.5h20" /><path d="M8 2.5l2 2 2-2.5 2 2.5 2-2" /></svg>
        <svg v-else-if="g === 'roulette'" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8" /></svg>
        <svg v-else-if="g === 'blackjack'" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="11" height="15" rx="1.8" transform="rotate(-10 8.5 12.5)" /><rect x="10" y="4" width="11" height="15" rx="1.8" transform="rotate(8 15.5 11.5)" /><path d="M15.6 9.2c-1.2 1.4-2.6 2.2-2.6 3.4 0 .9.8 1.5 1.6 1.2l-.4 1.4h2.8l-.4-1.4c.8.3 1.6-.3 1.6-1.2 0-1.2-1.4-2-2.6-3.4z" fill="currentColor" stroke="none" /></svg>
        <svg v-else-if="g === 'slots'" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M8.8 5v14M15.2 5v14M2.5 12h19" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5" /><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" /><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" /></svg>
        <span>{{ T(GNAME[g][0], GNAME[g][1]) }}</span>
        <small>RTP {{ rtp(g) }}</small>
      </button>
    </nav>

    <!-- chip rack -->
    <div v-if="game !== 'video'" class="cz-rack">
      <small>{{ game === 'roulette' ? T('Zgjidh fishën', 'Select chip') : T('Shuma për raund', 'Stake per round') }}</small>
      <div class="cz-chips">
        <button v-for="c in CHIPS" :key="c" type="button" class="chip" :class="[CHIP_CLASS[c], { on: chip === c }]" :aria-label="eur(c)" :aria-pressed="chip === c" @click="pickChip(c)">
          <span>{{ chipLabel(c) }}</span>
        </button>
      </div>
    </div>
    <p v-if="err" class="cz-err" role="alert">
      {{ err }}
    </p>

    <!-- VIDEO SLOT -->
    <VideoSlot v-if="game === 'video'" :call="call" :balance="sum ? sum.balance : null" :rtp="sum?.games.video?.rtp ?? null" @busy="busy = $event" />

    <!-- ROULETTE -->
    <section v-else-if="game === 'roulette'" class="cz-table felt">
      <div class="rt-top">
        <div class="rw-wrap">
          <div class="rw" :style="{ transform: `rotate(${rot}deg)` }">
            <svg viewBox="-100 -100 200 200" aria-hidden="true">
              <defs>
                <radialGradient id="rw-wood" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset=".9" stop-color="#4a2c14" /><stop offset=".96" stop-color="#7a4b24" /><stop offset="1" stop-color="#2e1a0b" /></radialGradient>
                <radialGradient id="rw-cone" cx="0" cy="0" r="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6b4a22" /><stop offset=".55" stop-color="#3a2410" /><stop offset="1" stop-color="#1d1208" /></radialGradient>
                <linearGradient id="rw-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc95" /><stop offset=".5" stop-color="#b88a2e" /><stop offset="1" stop-color="#f0d78a" /></linearGradient>
              </defs>
              <circle r="100" fill="url(#rw-wood)" />
              <circle r="94" fill="none" stroke="url(#rw-gold)" stroke-width="1.6" />
              <path v-for="p in pockets" :key="`o${p.i}`" :d="p.outer" :fill="p.fill" stroke="#c9a24b" stroke-width=".5" />
              <path v-for="p in pockets" :key="`i${p.i}`" :d="p.inner" :fill="p.fill" opacity=".78" stroke="#c9a24b" stroke-width=".6" />
              <g class="rw-nums">
                <text v-for="p in pockets" :key="`t${p.i}`" :transform="`rotate(${p.angle}) translate(0 -80.5)`" dominant-baseline="middle">{{ p.n }}</text>
              </g>
              <circle r="74" fill="none" stroke="url(#rw-gold)" stroke-width=".9" />
              <circle r="60" fill="url(#rw-cone)" stroke="url(#rw-gold)" stroke-width="1.4" />
              <g stroke="url(#rw-gold)" stroke-width="3" stroke-linecap="round">
                <path d="M0 -34V34M-34 0H34" />
              </g>
              <circle r="13" fill="url(#rw-gold)" />
              <circle r="6" fill="#7a5418" />
            </svg>
          </div>
          <div class="rw-ball" :class="{ rolling: ballRolling, show: ballRolling || lastN !== null }">
            <i />
          </div>
          <div class="rw-ptr" />
        </div>
        <div class="rt-side">
          <div class="rt-result" :class="lastN !== null && !busy ? `is-${colorOf(lastN)}` : ''">
            <small>{{ busy ? T('Topi po rrotullohet', 'Ball in play') : T('Numri i fundit', 'Last number') }}</small>
            <b>{{ lastN !== null && !busy ? lastN : '–' }}</b>
          </div>
          <p v-if="rWin !== null" class="cz-res" :class="rWin > 0 ? 'win' : 'lose'">
            {{ rWin > 0 ? T(`Fitim ${eur(rWin)}`, `Win ${eur(rWin)}`) : T('Pa fitim këtë raund', 'No win this round') }}
          </p>
          <div class="rt-hist">
            <small>{{ T('Historiku', 'History') }}</small>
            <div>
              <span v-for="(n, i) in history" :key="i" :class="colorOf(n)">{{ n }}</span>
              <em v-if="!history.length">{{ T('Ende pa rrotullime', 'No spins yet') }}</em>
            </div>
          </div>
        </div>
      </div>

      <div class="rl-scroll">
        <div class="rl" :class="{ vert: vertical }">
          <button type="button" class="rl-zero green" :class="{ hit: lastN === 0 && !busy }" :style="posZero()" @click="place('n:0')">
            <span>0</span>
            <i v-if="bets['n:0']" class="tchip" :class="chipClassFor(bets['n:0'])">{{ chipLabel(bets['n:0']) }}</i>
          </button>
          <button v-for="n in NUMBERS" :key="n" type="button" class="rl-num" :class="[colorOf(n), { hit: lastN === n && !busy }]" :style="posNum(n)" @click="place(`n:${n}`)">
            <span>{{ n }}</span>
            <i v-if="bets[`n:${n}`]" class="tchip" :class="chipClassFor(bets[`n:${n}`])">{{ chipLabel(bets[`n:${n}`]) }}</i>
          </button>
          <button v-for="k in 3" :key="`col${k}`" type="button" class="rl-col" :style="posColumn(k)" @click="place(`column:${k}`)">
            <span>2:1</span>
            <i v-if="bets[`column:${k}`]" class="tchip" :class="chipClassFor(bets[`column:${k}`])">{{ chipLabel(bets[`column:${k}`]) }}</i>
          </button>
          <button v-for="([k, sq, en], i) in DOZENS" :key="k" type="button" class="rl-out" :style="posDozen(i)" @click="place(k)">
            <span>{{ T(sq, en) }}</span>
            <i v-if="bets[k]" class="tchip" :class="chipClassFor(bets[k])">{{ chipLabel(bets[k]) }}</i>
          </button>
          <button v-for="([k, sq, en], i) in OUTSIDE" :key="k" type="button" class="rl-out" :style="posOutside(i)" :aria-label="k" @click="place(k)">
            <span v-if="k === 'red' || k === 'black'" class="rl-dia" :class="k" />
            <span v-else>{{ T(sq, en) }}</span>
            <i v-if="bets[k]" class="tchip" :class="chipClassFor(bets[k])">{{ chipLabel(bets[k]) }}</i>
          </button>
        </div>
      </div>

      <div class="cz-act">
        <div class="cz-total">
          <small>{{ T('Basti total', 'Total bet') }}</small>
          <b>{{ eur(rouletteTotal) }}</b>
        </div>
        <button type="button" class="btn ghost" :disabled="busy || !placed.length" @click="undo">
          {{ T('Zhbëj', 'Undo') }}
        </button>
        <button type="button" class="btn ghost" :disabled="busy || !rouletteTotal" @click="clearBets">
          {{ T('Pastro', 'Clear') }}
        </button>
        <button type="button" class="btn ghost" :disabled="busy || !rouletteTotal" @click="doubleBets">
          ×2
        </button>
        <button type="button" class="btn ghost" :disabled="busy || rouletteTotal > 0 || !Object.keys(lastBets).length" @click="rebet">
          {{ T('Përsërit', 'Rebet') }}
        </button>
        <button type="button" class="btn go" :disabled="busy || !rouletteTotal" @click="spin">
          {{ busy ? T('Duke rrotulluar…', 'Spinning…') : T('Rrotullo', 'Spin') }}
        </button>
      </div>
      <p class="cz-n">
        {{ T(`Ruletë evropiane me një zero. Numri paguan 35:1, ngjyra, tek/çift dhe 1–18/19–36 paguajnë 1:1, dhjetëshet dhe kolonat 2:1. Avantazhi i shtëpisë: ${pctEdge('roulette')} për çdo bast.`, `European single-zero roulette. Straight up pays 35:1; red/black, odd/even and 1–18/19–36 pay 1:1; dozens and columns pay 2:1. House edge: ${pctEdge('roulette')} on every bet.`) }}
      </p>
    </section>

    <!-- BLACKJACK -->
    <section v-else-if="game === 'blackjack'" class="cz-table felt bj">
      <svg class="bj-arc" viewBox="0 0 400 70" aria-hidden="true">
        <defs><path id="bj-curve" d="M20 10 Q200 75 380 10" /></defs>
        <text><textPath href="#bj-curve" startOffset="50%" text-anchor="middle">{{ T('BLACKJACK PAGUAN 3 ME 2', 'BLACKJACK PAYS 3 TO 2') }}</textPath></text>
      </svg>
      <p class="bj-rule">
        {{ T('Dealer-i duhet të ndalojë në 17', 'Dealer must stand on 17') }}
      </p>
      <div class="bj-row">
        <div class="bj-label">
          Dealer <b v-if="hand && hand.dealer.length">{{ hand.dt }}</b>
        </div>
        <div class="bj-cards">
          <div v-for="(c, i) in hand?.dealer || []" :key="`d${i}${c}`" class="pc" :class="{ red: cardOf(c).red, back: cardOf(c).hidden }" :style="{ animationDelay: `${i * 0.08}s` }">
            <template v-if="!cardOf(c).hidden">
              <span class="pc-c"><b>{{ cardOf(c).rank }}</b><i>{{ cardOf(c).suit }}</i></span>
              <span class="pc-m" :class="{ face: cardOf(c).face }">{{ cardOf(c).face ? cardOf(c).rank : cardOf(c).suit }}</span>
              <span class="pc-c pc-r"><b>{{ cardOf(c).rank }}</b><i>{{ cardOf(c).suit }}</i></span>
            </template>
          </div>
          <div v-if="!hand" class="pc slot" />
        </div>
      </div>
      <p v-if="hand?.done && hand.res" class="cz-res" :class="['win', 'blackjack'].includes(hand.res) ? 'win' : hand.res === 'push' ? 'push' : 'lose'">
        {{ T(RES[hand.res][0], RES[hand.res][1]) }}<template v-if="hand.payout">
          · {{ eur(hand.payout) }}
        </template>
      </p>
      <div class="bj-row">
        <div class="bj-label">
          {{ T('Ti', 'You') }} <b v-if="hand && hand.player.length">{{ hand.pt }}</b>
        </div>
        <div class="bj-cards">
          <div v-for="(c, i) in hand?.player || []" :key="`p${i}${c}`" class="pc" :class="{ red: cardOf(c).red }" :style="{ animationDelay: `${i * 0.08}s` }">
            <span class="pc-c"><b>{{ cardOf(c).rank }}</b><i>{{ cardOf(c).suit }}</i></span>
            <span class="pc-m" :class="{ face: cardOf(c).face }">{{ cardOf(c).face ? cardOf(c).rank : cardOf(c).suit }}</span>
            <span class="pc-c pc-r"><b>{{ cardOf(c).rank }}</b><i>{{ cardOf(c).suit }}</i></span>
          </div>
          <div v-if="!hand" class="pc slot" />
        </div>
        <div class="bj-spot">
          <i v-if="hand && !hand.done" class="tchip" :class="chipClassFor(hand.stake)">{{ chipLabel(hand.stake) }}</i>
        </div>
      </div>
      <div class="cz-act">
        <template v-if="!hand || hand.done">
          <div class="cz-total">
            <small>{{ T('Basti', 'Bet') }}</small>
            <b>{{ eur(bStake) }}</b>
          </div>
          <button type="button" class="btn go" :disabled="busy" @click="bj('deal')">
            {{ T('Shpërndaj', 'Deal') }}
          </button>
        </template>
        <template v-else>
          <div class="cz-total">
            <small>{{ T('Basti', 'Bet') }}</small>
            <b>{{ eur(hand.stake) }}</b>
          </div>
          <button v-if="hand.canDouble" type="button" class="btn ghost" :disabled="busy" @click="bj('double')">
            {{ T('Dyfisho', 'Double') }}
          </button>
          <button type="button" class="btn ghost" :disabled="busy" @click="bj('stand')">
            {{ T('Ndalo', 'Stand') }}
          </button>
          <button type="button" class="btn go" :disabled="busy" @click="bj('hit')">
            {{ T('Letër', 'Hit') }}
          </button>
        </template>
      </div>
      <p class="cz-n">
        {{ T('Një kuvertë e përzier për çdo dorë. Dealer-i ndalon në 17. Blackjack paguan 3:2, fitorja 1:1. Mund të dyfishosh me dy letrat e para. Me lojë perfekte avantazhi i shtëpisë është rreth 0.6%.', 'Fresh shuffle every hand. Dealer stands on 17. Blackjack pays 3:2, a win pays 1:1. You can double on your first two cards. With perfect basic strategy the house edge is about 0.6%.') }}
      </p>
    </section>

    <!-- SLOTS -->
    <section v-else-if="game === 'slots'" class="cz-table sl-cab">
      <div class="sl-top">
        <span>DEKROZO</span>
        <b>{{ T('3 rrota · 1 linjë', '3 reels · 1 line') }}</b>
      </div>
      <div class="sl-win">
        <div v-for="(s, i) in reels" :key="i" class="sl-reel" :class="{ spin: spinning[i] }">
          <div class="ghost sl-sym" v-html="SYM_SVG[neighbour(s, 1)]" />
          <div class="sl-sym" :class="{ hit: sWin !== null && sWin > 0 }" v-html="SYM_SVG[s]" />
          <div class="sl-sym ghost" v-html="SYM_SVG[neighbour(s, -1)]" />
        </div>
        <div class="sl-line" />
      </div>
      <div class="sl-led">
        <div><small>{{ T('Basti', 'Bet') }}</small><b>{{ eur(sStake) }}</b></div>
        <div><small>{{ T('Fitimi', 'Win') }}</small><b :class="{ lit: sWin !== null && sWin > 0 }">{{ sWin !== null ? eur(sWin) : '—' }}</b></div>
      </div>
      <div class="cz-act">
        <button type="button" class="btn go wide" :disabled="busy" @click="pull">
          {{ busy ? T('Duke rrotulluar…', 'Spinning…') : T('Rrotullo', 'Spin') }}
        </button>
      </div>
      <table class="sl-pay">
        <caption>{{ T('Tabela e pagesave (× basti)', 'Paytable (× bet)') }}</caption>
        <thead><tr><th>{{ T('Simboli', 'Symbol') }}</th><th>3 {{ T('në linjë', 'on line') }}</th><th>{{ T('2 të parët', 'First 2') }}</th></tr></thead>
        <tbody>
          <tr v-for="s in [...SYMS].reverse()" :key="s">
            <td><span class="sl-mini" v-html="SYM_SVG[s]" />{{ T(SYM_NAME[s][0], SYM_NAME[s][1]) }}</td><td>{{ PAY3[s] }}×</td><td>{{ PAY2[s] }}×</td>
          </tr>
        </tbody>
      </table>
      <p class="cz-n">
        {{ T(`Kthimi teorik (RTP) i kësaj makine: ${rtp('slots')}. Për çdo €100 të luajtura humbet mesatarisht rreth €${sum ? (sum.games.slots.edge * 100).toFixed(1) : ''}.`, `Theoretical return (RTP) of this machine: ${rtp('slots')}. For every €100 played you lose about €${sum ? (sum.games.slots.edge * 100).toFixed(1) : ''} on average.`) }}
      </p>
    </section>

    <!-- DICE -->
    <section v-else class="cz-table dice">
      <div class="dc-panel">
        <small>{{ T('Rezultati', 'Result') }}</small>
        <div class="dc-roll" :class="{ win: dWin === true, lose: dWin === false }">
          {{ roll === null ? '00.00' : roll.toFixed(2).padStart(5, '0') }}
        </div>
        <div class="dc-track">
          <i :style="{ width: `${chance}%` }" />
          <b v-if="roll !== null" :style="{ left: `${roll}%` }" :class="{ win: dWin === true, lose: dWin === false }">{{ roll.toFixed(0) }}</b>
          <span class="dc-ticks"><em>0</em><em>25</em><em>50</em><em>75</em><em>100</em></span>
        </div>
      </div>
      <input v-model.number="chance" type="range" min="2" max="95" step="1" class="dc-sl" :aria-label="T('Shansi', 'Chance')">
      <div class="dc-quick">
        <button v-for="q in [10, 25, 50, 75, 90]" :key="q" type="button" :class="{ on: chance === q }" @click="chance = q">
          {{ q }}%
        </button>
      </div>
      <div class="dc-kv">
        <div><small>{{ T('Fiton nën', 'Roll under') }}</small><b>{{ chance }}.00</b></div>
        <div><small>{{ T('Shansi', 'Win chance') }}</small><b>{{ chance }}%</b></div>
        <div><small>{{ T('Shumëzuesi', 'Multiplier') }}</small><b>{{ mult.toFixed(4) }}×</b></div>
      </div>
      <div class="cz-act">
        <div class="cz-total">
          <small>{{ T('Basti → fitimi', 'Bet → payout') }}</small>
          <b>{{ eur(dStake) }} → {{ eur(Math.floor(dStake * mult)) }}</b>
        </div>
        <button type="button" class="btn go" :disabled="busy" @click="throwDice">
          {{ busy ? '…' : T('Hidh', 'Roll') }}
        </button>
      </div>
      <div class="rt-hist dc-hist">
        <div>
          <span v-for="(r, i) in rolls" :key="i" :class="r.w ? 'won' : 'lost'">{{ r.r.toFixed(2) }}</span>
        </div>
      </div>
      <p class="cz-n">
        {{ T('Zgjidh shansin: sa më i vogël, aq më shumë paguan. Shtëpia mban 1% (paguan 99/shansi), ndaj në afat të gjatë humbet 1% të çdo basti.', 'Choose your chance: the lower it is, the more it pays. The house keeps 1% (it pays 99/chance), so in the long run you lose 1% of every bet.') }}
      </p>
    </section>

    <!-- recent rounds -->
    <section v-if="sum && sum.recent.length" class="cz-hist">
      <h3>{{ T('Raundet e fundit', 'Recent rounds') }}</h3>
      <table>
        <thead><tr><th>{{ T('Loja', 'Game') }}</th><th>{{ T('Ora', 'Time') }}</th><th>{{ T('Basti', 'Bet') }}</th><th>{{ T('Rezultati', 'Result') }}</th></tr></thead>
        <tbody>
          <tr v-for="(r, i) in sum.recent" :key="i">
            <td>{{ T(GNAME[r.game][0], GNAME[r.game][1]) }}</td>
            <td>{{ timeOf(r.at) }}</td>
            <td>{{ eur(r.stake) }}</td>
            <td :class="r.payout - r.stake >= 0 ? 'up' : 'dn'">
              {{ net(r.payout - r.stake) }}
            </td>
          </tr>
        </tbody>
      </table>
      <p class="cz-n">
        {{ T(`Gjithsej: ${sum.all.rounds} raunde, ${eur(sum.all.wagered)} të luajtura, rezultati ${net(sum.all.net)}.`, `Total: ${sum.all.rounds} rounds, ${eur(sum.all.wagered)} wagered, result ${net(sum.all.net)}.`) }}
      </p>
    </section>

    <footer class="cz-foot">
      <span class="cz-18">18+</span>
      <p>
        {{ T('Kazinoja e Dekrozo është vetëm me para virtuale: nuk ka pagesa, tërheqje apo çmime. Rezultatet hidhen në server me rastësi kriptografike. Çdo lojë ka avantazh shtëpie, prandaj në afat të gjatë shtëpia fiton gjithmonë; këtë mëson këtu pa humbur asgjë. Kufijtë dhe pauzat që vendos te Kuponët e mi vlejnë edhe këtu.', 'The Dekrozo casino uses play money only: no payments, withdrawals or prizes. Results are drawn on the server with cryptographic randomness. Every game has a house edge, so in the long run the house always wins; here you learn that without losing anything. The limits and breaks you set in My bets apply here too.') }}
        <a href="/responsible">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>
      </p>
    </footer>
  </div>
</template>

<style scoped>
.cz {
  --bg: #0b100e;
  --panel: #111815;
  --panel2: #16201b;
  --line: rgba(201, 162, 75, 0.22);
  --gold: #c9a24b;
  --gold2: #e9cf87;
  --text: #ece9e1;
  --muted: #94a099;
  --red: #a3202b;
  --blk: #141414;
  --grn: #12704a;
  max-width: 920px;
  margin: 0 auto;
  padding: 14px 12px 40px;
  color: var(--text);
  background: radial-gradient(120% 60% at 50% 0%, #15211b 0%, var(--bg) 60%);
  border-radius: 24px;
  font-variant-numeric: tabular-nums;
}

/* header */
.cz-head { display: grid; grid-template-columns: 1fr auto; gap: 14px; align-items: center; padding: 6px 4px 14px; border-bottom: 1px solid var(--line); margin-bottom: 14px; }
.cz-brand { display: flex; gap: 12px; align-items: center; }
.cz-mark { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font: 700 22px Georgia, 'Times New Roman', serif; color: #1a1306; background: linear-gradient(145deg, #f3dc95, #b88a2e 55%, #f0d78a); box-shadow: 0 0 0 2px #0b100e, 0 0 0 3px var(--gold); }
.cz-brand h1 { margin: 0; font: 600 24px/1.1 Georgia, 'Times New Roman', serif; letter-spacing: 0.02em; color: #f4efe2; }
.cz-brand h1 em { font-style: italic; color: var(--gold2); font-weight: 400; }
.cz-brand small { display: block; margin-top: 3px; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.cz-wallet { display: flex; align-items: center; gap: 10px; }
.cz-bal { text-align: right; }
.cz-bal small, .cz-stats dt, .cz-total small, .rt-hist small, .rt-result small, .dc-panel small, .cz-rack > small { display: block; font-size: 10.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
.cz-bal b { font-size: 22px; font-weight: 700; color: var(--gold2); }
.cz-add { border: 1px solid var(--gold); background: transparent; color: var(--gold2); border-radius: 8px; padding: 8px 12px; font-weight: 700; font-size: 12.5px; cursor: pointer; }
.cz-add:hover { background: rgba(201, 162, 75, 0.12); }
.cz-stats { grid-column: 1 / -1; display: flex; gap: 0; margin: 0; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.cz-stats div { flex: 1; padding: 7px 12px; border-right: 1px solid var(--line); }
.cz-stats div:last-child { border-right: 0; }
.cz-stats dd { margin: 2px 0 0; font-weight: 700; font-size: 14px; }
.up { color: #5fd39a; }
.dn { color: #ef7b7b; }
.cz-rc { border: 1px solid rgba(233, 207, 135, 0.45); background: rgba(201, 162, 75, 0.1); color: #f1e3b8; border-radius: 10px; padding: 10px 12px; font-size: 13px; margin-bottom: 12px; }
.cz-rc b { margin-right: 6px; color: var(--gold2); }

/* game selector */
.cz-games { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
.cz-games button { display: grid; justify-items: center; gap: 3px; padding: 10px 4px 8px; border-radius: 12px; border: 1px solid var(--line); background: var(--panel); color: var(--muted); cursor: pointer; transition: border-color 0.2s, color 0.2s, background 0.2s; }
.cz-games button svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.4; }
.cz-games button span { font-size: 12.5px; font-weight: 700; color: var(--text); text-align: center; line-height: 1.2; }
.cz-games button small { font-size: 10px; letter-spacing: 0.04em; }
.cz-games button:hover { border-color: rgba(201, 162, 75, 0.5); }
.cz-games button.on { border-color: var(--gold); color: var(--gold2); background: linear-gradient(180deg, #1b2620, #121a16); box-shadow: inset 0 -2px 0 var(--gold); }

/* chips */
.cz-rack { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); margin-bottom: 12px; overflow-x: auto; }
.cz-rack > small { flex: none; }
.cz-chips { display: flex; gap: 10px; }
.chip, .tchip { --c: #5b6b7a; --t: #fff; position: relative; border-radius: 50%; color: var(--t); font-weight: 800; background: radial-gradient(circle, var(--c) 0 56%, transparent 57%), repeating-conic-gradient(var(--c) 0 22.5deg, #f1ece0 22.5deg 33.75deg, var(--c) 33.75deg 45deg); box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.45), 0 3px 6px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.15); }
.chip { flex: none; width: 50px; height: 50px; border: 0; cursor: pointer; transition: transform 0.15s; }
.chip::after { content: ''; position: absolute; inset: 22%; border-radius: 50%; border: 1.5px dashed rgba(255, 255, 255, 0.55); }
.chip span { position: relative; z-index: 1; font-size: 12.5px; }
.chip.on { transform: translateY(-4px); box-shadow: 0 0 0 2px var(--gold2), 0 8px 14px rgba(0, 0, 0, 0.6); }
.c10 { --c: #55697c; }
.c100 { --c: #ece6d6; --t: #1a1a1a; }
.c100::after { border-color: rgba(0, 0, 0, 0.35); }
.c500 { --c: #a3202b; }
.c2500 { --c: #17734a; }
.c10000 { --c: #161616; --t: var(--gold2); }
.cz-err { color: #ff9b9b; background: rgba(163, 32, 43, 0.18); border: 1px solid rgba(239, 123, 123, 0.4); border-radius: 10px; padding: 8px 12px; font-weight: 600; font-size: 13px; margin: 0 0 12px; }

/* tables */
.cz-table { position: relative; border-radius: 18px; padding: 16px; margin-bottom: 14px; background: var(--panel); border: 1px solid var(--line); }
.felt { background: radial-gradient(110% 80% at 50% 0%, #1d5a40 0%, #123d2c 55%, #0b2a1e 100%); border: 1px solid #3a2a14; box-shadow: inset 0 0 0 5px #24160a, inset 0 0 0 6px rgba(201, 162, 75, 0.6), inset 0 0 60px rgba(0, 0, 0, 0.45), 0 18px 40px rgba(0, 0, 0, 0.45); }
.cz-res { margin: 10px 0; text-align: center; font: 600 17px Georgia, 'Times New Roman', serif; letter-spacing: 0.02em; }
.cz-res.win { color: var(--gold2); text-shadow: 0 0 16px rgba(233, 207, 135, 0.45); }
.cz-res.lose { color: var(--muted); }
.cz-res.push { color: var(--text); }
.cz-act { display: flex; gap: 8px; align-items: center; justify-content: flex-end; flex-wrap: wrap; margin-top: 14px; }
.cz-total { margin-right: auto; }
.cz-total b { font-size: 17px; color: #fff; }
.btn { border: 0; border-radius: 8px; padding: 11px 18px; font-weight: 700; font-size: 14px; cursor: pointer; letter-spacing: 0.02em; transition: filter 0.15s, transform 0.1s; }
.btn:active:not(:disabled) { transform: translateY(1px); }
.btn.go { min-width: 120px; color: #1a1306; background: linear-gradient(180deg, #f1d88d, #c9a24b 60%, #a8842f); box-shadow: 0 2px 0 #6e5418, 0 6px 16px rgba(201, 162, 75, 0.25); }
.btn.go:hover:not(:disabled) { filter: brightness(1.06); }
.btn.wide { flex: 1; padding: 14px; font-size: 16px; }
.btn.ghost { color: var(--text); background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); }
.btn.ghost:hover:not(:disabled) { background: rgba(255, 255, 255, 0.1); }
.btn:disabled { opacity: 0.4; cursor: default; }
.cz-n { font-size: 12px; color: rgba(236, 233, 225, 0.7); line-height: 1.5; margin: 12px 0 0; }

/* roulette */
.rt-top { display: grid; grid-template-columns: auto 1fr; gap: 18px; align-items: center; }
.rw-wrap { position: relative; width: 250px; height: 250px; }
.rw { width: 100%; height: 100%; border-radius: 50%; transition: transform 4.4s cubic-bezier(0.1, 0.65, 0.12, 1); box-shadow: 0 14px 30px rgba(0, 0, 0, 0.6); }
.rw svg { display: block; width: 100%; height: 100%; }
.rw svg .rw-nums text { font: 700 8px Georgia, 'Times New Roman', serif !important; fill: #f4efe2; text-anchor: middle; letter-spacing: 0 !important; }
.rw-ball { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
.rw-ball.show { opacity: 1; }
.rw-ball i { position: absolute; left: 50%; top: 13.2%; width: 4.6%; height: 4.6%; margin-left: -2.3%; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #cfcfcf 55%, #8a8a8a); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
.rw-ball.rolling { animation: ballroll 4.4s cubic-bezier(0.12, 0.6, 0.2, 1) both; }
.rw-ball.rolling i { animation: balldrop 4.4s ease-in both; }
@keyframes ballroll { from { transform: rotate(0deg); } to { transform: rotate(-2160deg); } }
@keyframes balldrop { 0%, 55% { top: 4.4%; } 80% { top: 11%; } 88% { top: 9.6%; } 100% { top: 13.2%; } }
.rw-ptr { position: absolute; top: -6px; left: 50%; width: 0; height: 0; margin-left: -7px; border-left: 7px solid transparent; border-right: 7px solid transparent; border-top: 12px solid var(--gold2); filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.6)); }
.rt-side { display: grid; gap: 12px; }
.rt-result { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 12px; background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(201, 162, 75, 0.35); }
.rt-result b { min-width: 54px; height: 54px; border-radius: 50%; display: grid; place-items: center; font: 700 26px Georgia, 'Times New Roman', serif; color: #fff; background: rgba(255, 255, 255, 0.06); }
.rt-result.is-red b { background: var(--red); }
.rt-result.is-black b { background: var(--blk); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.15); }
.rt-result.is-green b { background: var(--grn); }
.rt-side .cz-res { margin: 0; text-align: left; }
.rt-hist > div { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.rt-hist span { min-width: 28px; padding: 4px 6px; border-radius: 5px; font-size: 12px; font-weight: 700; text-align: center; color: #fff; }
.rt-hist span:first-child { box-shadow: 0 0 0 1.5px var(--gold2); }
.rt-hist em { font-size: 12px; color: var(--muted); font-style: normal; }
.red { background: var(--red); }
.black { background: var(--blk); }
.green { background: var(--grn); }

.rl-scroll { overflow-x: auto; margin: 16px -4px 0; padding: 8px 4px 4px; }
.rl { display: grid; grid-template-columns: 38px repeat(12, minmax(30px, 1fr)) 40px; grid-template-rows: repeat(3, 44px) 38px 38px; min-width: 560px; border: 1.5px solid rgba(241, 236, 224, 0.75); border-radius: 4px; }
.rl button { position: relative; border: 0; border-right: 1px solid rgba(241, 236, 224, 0.55); border-bottom: 1px solid rgba(241, 236, 224, 0.55); color: #f4efe2; font: 600 14px Georgia, 'Times New Roman', serif; cursor: pointer; padding: 0; background-color: transparent; transition: filter 0.12s; }
.rl button:hover { filter: brightness(1.25); }
.rl .rl-zero { background: var(--grn); font-size: 18px; }
.rl.vert { grid-template-columns: 46px 46px repeat(3, 1fr); grid-template-rows: 42px repeat(12, 38px) 38px; min-width: 0; }
.rl.vert .rl-out { font-size: 10.5px !important; letter-spacing: 0.02em; }
.rl.vert .rl-out span:not(.rl-dia) { writing-mode: vertical-rl; transform: rotate(180deg); }
.rl-num span { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; }
.rl-num.red, .rl-num.black { background: transparent; }
.rl-num.red span { background: var(--red); }
.rl-num.black span { background: var(--blk); }
.rl-col, .rl-out { font-size: 12.5px !important; letter-spacing: 0.04em; }
.rl-out { text-transform: uppercase; }
.rl .hit { box-shadow: inset 0 0 0 2px var(--gold2); animation: hitpulse 1s ease 3; }
@keyframes hitpulse { 50% { box-shadow: inset 0 0 0 4px var(--gold2), 0 0 18px rgba(233, 207, 135, 0.6); } }
.rl-dia { display: inline-block; width: 22px; height: 22px; transform: rotate(45deg) scale(0.85, 1.15); border: 1px solid rgba(255, 255, 255, 0.6); }
.rl-dia.red { background: var(--red); }
.rl-dia.black { background: var(--blk); }
.tchip { position: absolute; z-index: 2; top: 50%; left: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px; display: grid; place-items: center; font-size: 9px; font-style: normal; font-family: system-ui, sans-serif; animation: chipin 0.18s ease-out; }
@keyframes chipin { from { transform: translateY(-10px) scale(1.2); opacity: 0; } }

/* blackjack */
.bj { padding-top: 8px; }
.bj-arc { display: block; width: 100%; max-width: 440px; height: 56px; margin: 0 auto; }
.bj-arc text { font: 600 14px Georgia, 'Times New Roman', serif !important; letter-spacing: 0.12em; fill: rgba(233, 207, 135, 0.85); font-variant: normal; text-transform: none; }
.bj-rule { margin: -6px 0 8px; text-align: center; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(241, 236, 224, 0.55); }
.bj-row { position: relative; margin: 10px 0; }
.bj-label { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(241, 236, 224, 0.75); margin-bottom: 8px; }
.bj-label b { margin-left: 6px; padding: 2px 9px; border-radius: 99px; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(233, 207, 135, 0.5); color: var(--gold2); font-size: 13px; letter-spacing: 0; }
.bj-cards { display: flex; min-height: 116px; padding-left: 4px; }
.pc { position: relative; flex: none; width: 80px; height: 112px; margin-right: -22px; border-radius: 7px; background: linear-gradient(160deg, #ffffff, #f2efe7); color: #161616; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.15); animation: deal 0.35s ease-out both; }
.pc.red { color: #b0141f; }
.pc-c { position: absolute; top: 6px; left: 7px; display: grid; justify-items: center; line-height: 1; font-family: Georgia, 'Times New Roman', serif; }
.pc-c b { font-size: 17px; font-weight: 700; }
.pc-c i { font-style: normal; font-size: 14px; }
.pc-r { top: auto; left: auto; bottom: 6px; right: 7px; transform: rotate(180deg); }
.pc-m { position: absolute; inset: 0; display: grid; place-items: center; font-size: 40px; }
.pc-m.face { font: 700 34px Georgia, 'Times New Roman', serif; margin: 22px 16px; border: 1px solid currentColor; border-radius: 4px; opacity: 0.85; }
.pc.back { background: #18244a; background-image: repeating-linear-gradient(45deg, rgba(201, 162, 75, 0.35) 0 1px, transparent 1px 7px), repeating-linear-gradient(-45deg, rgba(201, 162, 75, 0.35) 0 1px, transparent 1px 7px); box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45), inset 0 0 0 4px #f2efe7, inset 0 0 0 5px rgba(201, 162, 75, 0.6); }
.pc.slot { background: transparent; border: 1.5px dashed rgba(241, 236, 224, 0.3); box-shadow: none; animation: none; }
@keyframes deal { from { transform: translate(60px, -40px) rotate(12deg); opacity: 0; } }
.bj-spot { position: absolute; right: 8px; bottom: 10px; width: 58px; height: 58px; border-radius: 50%; border: 1.5px solid rgba(241, 236, 224, 0.4); }
.bj-spot .tchip { width: 40px; height: 40px; margin: -20px 0 0 -20px; font-size: 11px; }

/* slots */
.sl-cab { background: linear-gradient(180deg, #1d1a14, #0e0d0a); border: 1px solid #3a2f18; box-shadow: inset 0 0 0 4px #24190b, inset 0 0 0 5px rgba(201, 162, 75, 0.7), 0 18px 40px rgba(0, 0, 0, 0.5); }
.sl-top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
.sl-top span { font: 700 18px Georgia, 'Times New Roman', serif; letter-spacing: 0.3em; color: var(--gold2); }
.sl-top b { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
.sl-win { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px; border-radius: 10px; background: #070605; box-shadow: inset 0 0 0 1px rgba(201, 162, 75, 0.5); }
.sl-reel { display: grid; grid-template-rows: 0.6fr 1fr 0.6fr; height: 220px; border-radius: 6px; overflow: hidden; background: linear-gradient(180deg, #8f8a7c 0%, #f5f2ea 22%, #ffffff 50%, #f5f2ea 78%, #8f8a7c 100%); }
.sl-sym { display: grid; place-items: center; padding: 6px; }
.sl-sym :deep(svg) { width: 100%; height: 100%; max-width: 88px; }
.sl-sym.ghost { opacity: 0.35; }
.sl-sym.ghost :deep(svg) { max-width: 52px; }
.sl-sym.hit { animation: symwin 0.6s ease 3; }
@keyframes symwin { 50% { transform: scale(1.1); filter: drop-shadow(0 0 10px rgba(233, 180, 46, 0.9)); } }
.sl-reel.spin .sl-sym { filter: blur(2px); animation: reelrun 0.16s linear infinite; }
@keyframes reelrun { from { transform: translateY(-14px); } to { transform: translateY(14px); } }
.sl-line { position: absolute; left: 4px; right: 4px; top: 50%; height: 2px; margin-top: -1px; background: linear-gradient(90deg, transparent, rgba(201, 60, 60, 0.85) 8%, rgba(201, 60, 60, 0.85) 92%, transparent); pointer-events: none; }
.sl-led { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.sl-led div { padding: 8px 12px; border-radius: 8px; background: #050504; border: 1px solid rgba(201, 162, 75, 0.3); }
.sl-led small { display: block; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.sl-led b { font: 700 20px ui-monospace, 'SFMono-Regular', Menlo, monospace; color: #e4b445; }
.sl-led b.lit { color: #ffd76a; text-shadow: 0 0 10px rgba(255, 200, 80, 0.8); }
.sl-pay { width: 100%; margin-top: 16px; border-collapse: collapse; font-size: 13px; }
.sl-pay caption { text-align: left; font-size: 10.5px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); padding-bottom: 6px; }
.sl-pay th { text-align: left; font-weight: 600; color: var(--muted); font-size: 11.5px; padding: 6px 8px; border-bottom: 1px solid var(--line); }
.sl-pay td { padding: 5px 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
.sl-pay td:first-child { display: flex; align-items: center; gap: 8px; }
.sl-pay td + td, .sl-pay th + th { text-align: right; }
.sl-mini { display: inline-block; width: 24px; height: 24px; }
.sl-mini :deep(svg) { width: 100%; height: 100%; }

/* dice */
.dc-panel { padding: 14px; border-radius: 12px; background: rgba(0, 0, 0, 0.3); border: 1px solid var(--line); }
.dc-roll { margin: 4px 0 14px; text-align: center; font: 700 56px/1 ui-monospace, 'SFMono-Regular', Menlo, monospace; letter-spacing: 0.04em; color: #f4efe2; }
.dc-roll.win { color: #5fd39a; }
.dc-roll.lose { color: #ef7b7b; }
.dc-track { position: relative; height: 10px; border-radius: 99px; background: rgba(163, 32, 43, 0.85); margin-bottom: 22px; }
.dc-track > i { display: block; height: 100%; border-radius: 99px 0 0 99px; background: #17734a; transition: width 0.15s; }
.dc-track > b { position: absolute; top: -26px; transform: translateX(-50%); padding: 2px 7px; border-radius: 6px; font-size: 12px; background: #f4efe2; color: #111; transition: left 0.25s; }
.dc-track > b::after { content: ''; position: absolute; left: 50%; bottom: -5px; margin-left: -5px; border: 5px solid transparent; border-bottom: 0; border-top-color: #f4efe2; }
.dc-track > b.win { background: #5fd39a; }
.dc-track > b.win::after { border-top-color: #5fd39a; }
.dc-track > b.lose { background: #ef7b7b; }
.dc-track > b.lose::after { border-top-color: #ef7b7b; }
.dc-ticks { position: absolute; left: 0; right: 0; top: 14px; display: flex; justify-content: space-between; }
.dc-ticks em { font-style: normal; font-size: 10px; color: var(--muted); }
.dc-sl { width: 100%; margin: 16px 0 8px; accent-color: var(--gold); }
.dc-quick { display: flex; gap: 6px; margin-bottom: 12px; }
.dc-quick button { flex: 1; padding: 7px 0; border-radius: 7px; border: 1px solid var(--line); background: var(--panel2); color: var(--text); font-weight: 600; font-size: 12.5px; cursor: pointer; }
.dc-quick button.on { border-color: var(--gold); color: var(--gold2); }
.dc-kv { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dc-kv div { padding: 9px 10px; border-radius: 10px; background: var(--panel2); border: 1px solid rgba(255, 255, 255, 0.06); }
.dc-kv small { display: block; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.dc-kv b { font-size: 17px; }
.dc-hist { margin-top: 12px; }
.dc-hist .won { background: rgba(23, 115, 74, 0.85); }
.dc-hist .lost { background: rgba(255, 255, 255, 0.08); color: var(--muted); }

/* history + footer */
.cz-hist { border-radius: 14px; padding: 14px; background: var(--panel); border: 1px solid var(--line); }
.cz-hist h3 { margin: 0 0 8px; font: 600 16px Georgia, 'Times New Roman', serif; color: #f4efe2; }
.cz-hist table { width: 100%; border-collapse: collapse; font-size: 13px; }
.cz-hist th { text-align: left; font-weight: 600; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); padding: 6px 4px; border-bottom: 1px solid var(--line); }
.cz-hist td { padding: 7px 4px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
.cz-hist th:last-child, .cz-hist td:last-child, .cz-hist th:nth-child(3), .cz-hist td:nth-child(3) { text-align: right; }
.cz-hist td:last-child { font-weight: 700; }
.cz-foot { display: flex; gap: 12px; align-items: flex-start; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }
.cz-18 { flex: none; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; border: 2px solid #ef7b7b; color: #ef7b7b; font-weight: 800; font-size: 12px; }
.cz-foot p { margin: 0; font-size: 11.5px; line-height: 1.55; color: var(--muted); }
.cz-foot a { color: var(--gold2); font-weight: 600; margin-left: 4px; }

@media (max-width: 640px) {
  .cz { padding: 12px 8px 32px; border-radius: 0; }
  .cz-head { grid-template-columns: 1fr; }
  .cz-wallet { justify-content: space-between; }
  .cz-bal { text-align: left; }
  .cz-games { grid-template-columns: repeat(2, 1fr); }
  .rt-top { grid-template-columns: 1fr; justify-items: center; }
  .rt-side { width: 100%; }
  .rw-wrap { width: 230px; height: 230px; }
  .pc { width: 68px; height: 96px; margin-right: -18px; }
  .pc-m { font-size: 32px; }
  .pc-m.face { font-size: 26px; margin: 20px 14px; }
  .bj-cards { min-height: 100px; }
  .sl-reel { height: 180px; }
  .dc-roll { font-size: 46px; }
  .cz-act .btn.go { flex: 1 0 100%; }
  .cz-act .cz-total { flex: 1 0 100%; }
  .cz-rack { flex-direction: column; align-items: flex-start; gap: 8px; }
  .cz-chips { gap: 8px; }
  .chip { width: 46px; height: 46px; }
  .cz-act .btn.ghost { flex: 1; padding: 10px 0; font-size: 13px; }
}
</style>
