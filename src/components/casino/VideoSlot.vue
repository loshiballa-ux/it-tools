<script setup lang="ts">
// Golden Crown: 5 reels, 3 rows, 10 fixed lines (play money). The server draws every result (worker/vslot.js);
// this component only animates the reels to the grid it receives and shows the wins.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SlotSymbol from './SlotSymbol.vue';

interface Win { line: number; n: number; sym: string; pay: number }
interface Spin { grid: string[][]; wins: Win[]; scat: number; scatPay: number; free: number; x: number; win: number }
const props = defineProps<{ call: (path: string, body?: unknown) => Promise<any>; balance: number | null; rtp: number | null }>();
const emit = defineEmits<{ (e: 'busy', v: boolean): void }>();

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const eur = (c: number) => `€${(c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const FILL = ['10', 'J', 'Q', 'K', 'A', '10', 'J', 'Q', 'K', 'A', 'bell', 'bar', 'seven', 'crown', 'wild', 'scat'];
const LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [1, 0, 1, 2, 1]];
const LINE_COLORS = ['#ffd24a', '#ff5d5d', '#4fd1ff', '#7dff7a', '#ff8cf0', '#ffa84a', '#a78bff', '#4affc3', '#ff4a8d', '#e8ff4a'];
const PAY: Record<string, number[]> = { 10: [13, 40, 150], J: [13, 40, 150], Q: [15, 50, 180], K: [20, 60, 250], A: [20, 75, 300], bell: [40, 125, 500], bar: [50, 180, 750], seven: [75, 300, 1500], crown: [125, 600, 3750] };
// line numbers on the left edge, at the row where each line starts (spread apart when several start on the same row)
const MARKERS = (() => {
  const used: Record<number, number> = {};
  return LINES.map((l) => {
    const k = used[l[0]] = (used[l[0]] ?? -1) + 1;
    return [16.6, 50, 83.3][l[0]] + [0, -9, 9, -18, 18][k];
  });
})();
const BETS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const STRIP = 22; // random symbols that pass by before the reel stops

const rand = () => FILL[Math.floor(Math.random() * FILL.length)];
const randomGrid = () => [0, 1, 2, 3, 4].map(() => [rand(), rand(), rand()]);

const grid = ref<string[][]>([['A', 'crown', 'K'], ['seven', 'wild', 'Q'], ['bell', 'crown', 'J'], ['bar', 'scat', '10'], ['K', 'seven', 'A']]);
// each reel is a strip; during a spin it holds [result x3, ...random, previous x3] and slides down from the bottom to the top
const strips = ref<string[][]>(grid.value.map(c => [...c]));
const offset = ref<number[]>([0, 0, 0, 0, 0]); // in % of the strip height
const dur = ref<number[]>([0, 0, 0, 0, 0]);
const spinning = ref(false);
const betIdx = ref(3);
const bet = computed(() => BETS[betIdx.value]);
const lastWin = ref(0);
const shownWin = ref(0);
const roundWins = ref<Win[]>([]);
const scatHit = ref(false);
const showLine = ref<number | null>(null);
const freeLeft = ref(0);
const freeTotal = ref(0);
const inFree = ref(false);
const auto = ref(0);
const showPay = ref(false);
const banner = ref('');
const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let cycle: ReturnType<typeof setInterval> | undefined;
let counter: ReturnType<typeof setInterval> | undefined;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const winCells = computed(() => {
  const set = new Set<string>();
  const list = showLine.value === null ? roundWins.value : roundWins.value.filter(w => w.line === showLine.value);
  for (const w of list) {
    for (let r = 0; r < w.n; r++) {
      set.add(`${r}-${LINES[w.line][r]}`);
    }
  }
  if (scatHit.value && showLine.value === null) {
    grid.value.forEach((col, r) => col.forEach((s, row) => s === 'scat' && set.add(`${r}-${row}`)));
  }
  return set;
});
const lineLabel = computed(() => {
  if (showLine.value === null) {
    return '';
  }
  const w = roundWins.value.find(x => x.line === showLine.value);
  return w ? T(`Linja ${w.line + 1} · ${w.n}× ${name(w.sym)} · ${eur(Math.round((bet.value / 10) * w.pay * (inFree.value ? 2 : 1)))}`, `Line ${w.line + 1} · ${w.n}× ${name(w.sym)} · ${eur(Math.round((bet.value / 10) * w.pay * (inFree.value ? 2 : 1)))}`) : '';
});
function name(s: string) {
  const N: Record<string, [string, string]> = { bell: ['Zile', 'Bell'], bar: ['BAR', 'BAR'], seven: ['Shtatë', 'Seven'], crown: ['Kurorë', 'Crown'], wild: ['Wild', 'Wild'], scat: ['Scatter', 'Scatter'] };
  return N[s] ? T(N[s][0], N[s][1]) : s;
}
// polyline through the centres of the cells of a line, in a 500 x 300 box
const linePath = (li: number) => LINES[li].map((row, r) => `${r * 100 + 50},${row * 100 + 50}`).join(' ');

function stopPresenting() {
  clearInterval(cycle);
  clearInterval(counter);
  showLine.value = null;
  roundWins.value = [];
  scatHit.value = false;
}
function countUp(to: number) {
  clearInterval(counter);
  const from = shownWin.value;
  if (to <= from || reduce) {
    shownWin.value = to;
    return;
  }
  const steps = 24;
  let k = 0;
  counter = setInterval(() => {
    k++;
    shownWin.value = Math.round(from + ((to - from) * k) / steps);
    if (k >= steps) {
      clearInterval(counter);
    }
  }, 35);
}

async function animate(target: string[][]) {
  const prev = grid.value;
  strips.value = target.map((col, r) => [...col, ...Array.from({ length: STRIP + r * 4 }, rand), ...prev[r]]);
  // start: the previous symbols (at the bottom of the strip) are in view
  dur.value = [0, 0, 0, 0, 0];
  offset.value = strips.value.map(s => -((s.length - 3) / s.length) * 100);
  await wait(30);
  const base = reduce ? 250 : 900;
  dur.value = [0, 1, 2, 3, 4].map(r => base + r * (reduce ? 60 : 260));
  offset.value = [0, 0, 0, 0, 0];
  await wait(dur.value[4] + 120);
  grid.value = target;
  strips.value = target.map(c => [...c]);
  dur.value = [0, 0, 0, 0, 0];
}

async function present(sp: Spin) {
  roundWins.value = sp.wins;
  scatHit.value = sp.scat >= 3;
  if (!sp.wins.length) {
    return;
  }
  // show every winning line in turn, then all together
  let i = 0;
  const order = sp.wins.map(w => w.line);
  showLine.value = null;
  clearInterval(cycle);
  cycle = setInterval(() => {
    showLine.value = i < order.length ? order[i] : null;
    i = (i + 1) % (order.length + 1);
  }, 1100);
}

async function spin() {
  if (spinning.value) {
    return;
  }
  if (props.balance !== null && props.balance < bet.value) {
    banner.value = T('Nuk ke mjaftueshëm kredit për këtë bast.', 'Not enough credit for this bet.');
    auto.value = 0;
    return;
  }
  stopPresenting();
  banner.value = '';
  spinning.value = true;
  emit('busy', true);
  shownWin.value = 0;
  const d = await props.call('/api/casino/video', { stake: bet.value });
  if (!d) {
    spinning.value = false;
    emit('busy', false);
    auto.value = 0;
    return;
  }
  const spins = d.result.spins as Spin[];
  await animate(spins[0].grid);
  await present(spins[0]);
  let total = spins[0].win;
  countUp(total);
  if (spins.length > 1) {
    auto.value = 0;
    await wait(1400);
    stopPresenting();
    inFree.value = true;
    freeLeft.value = spins.length - 1;
    freeTotal.value = total;
    banner.value = T(`${spins.length - 1} RROTULLIME FALAS · ÇDO FITIM ×2`, `${spins.length - 1} FREE SPINS · ALL WINS ×2`);
    await wait(1800);
    for (let k = 1; k < spins.length; k++) {
      freeLeft.value = spins.length - 1 - k;
      stopPresenting();
      await animate(spins[k].grid);
      await present(spins[k]);
      total += spins[k].win;
      freeTotal.value = total;
      countUp(total);
      await wait(spins[k].wins.length ? 1600 : 500);
    }
    stopPresenting();
    banner.value = T(`Rrotullimet falas mbaruan · fitim ${eur(total)}`, `Free spins over · total win ${eur(total)}`);
    inFree.value = false;
  }
  lastWin.value = d.result.payout;
  shownWin.value = d.result.payout;
  spinning.value = false;
  emit('busy', false);
  if (auto.value > 0) {
    auto.value--;
    if (auto.value > 0) {
      await wait(spins[0].wins.length ? 1500 : 450);
      if (auto.value > 0) {
        void spin();
      }
    }
  }
}
function toggleAuto() {
  if (auto.value > 0) {
    auto.value = 0;
    return;
  }
  auto.value = 10;
  void spin();
}
function onKey(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement)?.tagName;
  if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
    e.preventDefault();
    void spin();
  }
}
onMounted(() => {
  grid.value = randomGrid().map((c, r) => (r === 2 ? ['bell', 'crown', 'J'] : c));
  strips.value = grid.value.map(c => [...c]);
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  stopPresenting();
  auto.value = 0;
  window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <section class="vs" :class="{ spinning, free: inFree }">
    <!-- marquee -->
    <header class="vs-marq">
      <div class="vs-bulbs" aria-hidden="true">
        <i v-for="n in 26" :key="n" />
      </div>
      <div class="vs-title">
        <SlotSymbol s="crown" class="vs-crown" />
        <div>
          <b>GOLDEN CROWN</b>
          <small>{{ T('5 rrota · 10 linja · rrotullime falas', '5 reels · 10 lines · free spins') }}</small>
        </div>
      </div>
      <div class="vs-top">
        <small>{{ T('Fitimi maksimal', 'Top win') }}</small>
        <b>{{ eur(Math.round((bet / 10) * 3750 * 2)) }}</b>
      </div>
    </header>

    <!-- reels -->
    <div class="vs-glass">
      <div class="vs-reels">
        <div v-for="(strip, r) in strips" :key="r" class="vs-reel">
          <div
            class="vs-strip"
            :style="{ height: `${(strip.length / 3) * 100}%`, transform: `translateY(${offset[r]}%)`, transition: dur[r] ? `transform ${dur[r]}ms cubic-bezier(.2,.62,.28,1.06)` : 'none' }"
          >
            <div
              v-for="(s, k) in strip" :key="k" class="vs-cell"
              :class="{ hit: !spinning && strip.length === 3 && winCells.has(`${r}-${k}`), dim: !spinning && strip.length === 3 && winCells.size > 0 && !winCells.has(`${r}-${k}`) }"
              :style="{ height: `${100 / strip.length}%` }"
            >
              <SlotSymbol :s="s" />
            </div>
          </div>
        </div>
        <svg class="vs-lines" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            v-for="w in (spinning ? [] : roundWins.filter(x => showLine === null || x.line === showLine))" :key="w.line"
            :points="linePath(w.line)" :stroke="LINE_COLORS[w.line]" fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div class="vs-markers left" aria-hidden="true">
        <span v-for="(c, i) in LINE_COLORS" :key="i" :style="{ background: c, top: `${MARKERS[i]}%` }">{{ i + 1 }}</span>
      </div>
      <div v-if="banner" class="vs-banner">
        {{ banner }}
      </div>
      <div v-if="lineLabel" class="vs-linelabel">
        {{ lineLabel }}
      </div>
    </div>

    <!-- LED displays -->
    <div class="vs-leds">
      <div><small>{{ T('Kredit', 'Credit') }}</small><b>{{ balance === null ? '—' : eur(balance) }}</b></div>
      <div><small>{{ T('Basti', 'Bet') }}</small><b>{{ eur(bet) }}</b><em>{{ T('10 linja ×', '10 lines ×') }} {{ eur(bet / 10) }}</em></div>
      <div class="win" :class="{ lit: shownWin > 0 }">
        <small>{{ inFree ? T(`Falas · mbeten ${freeLeft}`, `Free · ${freeLeft} left`) : T('Fitimi', 'Win') }}</small>
        <b>{{ eur(inFree ? freeTotal : shownWin) }}</b>
      </div>
    </div>

    <!-- control deck -->
    <div class="vs-deck">
      <button type="button" class="vs-key" :disabled="spinning" @click="showPay = !showPay">
        {{ T('Tabela', 'Paytable') }}
      </button>
      <div class="vs-bet">
        <button type="button" class="vs-key sm" :disabled="spinning || betIdx === 0" :aria-label="T('Ul bastin', 'Lower bet')" @click="betIdx--">
          −
        </button>
        <span>{{ eur(bet) }}</span>
        <button type="button" class="vs-key sm" :disabled="spinning || betIdx === BETS.length - 1" :aria-label="T('Rrit bastin', 'Raise bet')" @click="betIdx++">
          +
        </button>
      </div>
      <button type="button" class="vs-key" :class="{ on: auto > 0 }" :disabled="spinning && auto === 0" @click="toggleAuto">
        {{ auto > 0 ? T(`Ndalo (${auto})`, `Stop (${auto})`) : T('Auto ×10', 'Auto ×10') }}
      </button>
      <button type="button" class="vs-spin" :disabled="spinning" :aria-label="T('Rrotullo', 'Spin')" @click="spin">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        <span>{{ T('RROTULLO', 'SPIN') }}</span>
      </button>
    </div>

    <!-- paytable -->
    <div v-if="showPay" class="vs-pay">
      <div class="vs-pay-grid">
        <div v-for="s in ['crown', 'seven', 'bar', 'bell', 'A', 'K', 'Q', 'J', '10']" :key="s" class="vs-pay-row">
          <span class="vs-pay-sym"><SlotSymbol :s="s" /></span>
          <dl>
            <div><dt>5×</dt><dd>{{ eur(Math.round((bet / 10) * PAY[s][2])) }}</dd></div>
            <div><dt>4×</dt><dd>{{ eur(Math.round((bet / 10) * PAY[s][1])) }}</dd></div>
            <div><dt>3×</dt><dd>{{ eur(Math.round((bet / 10) * PAY[s][0])) }}</dd></div>
          </dl>
        </div>
      </div>
      <div class="vs-pay-special">
        <div><span class="vs-pay-sym"><SlotSymbol s="wild" /></span><p>{{ T('Zëvendëson çdo simbol përveç Scatter. Shfaqet vetëm në rrotat 2, 3 dhe 4.', 'Substitutes for every symbol except Scatter. Appears on reels 2, 3 and 4 only.') }}</p></div>
        <div><span class="vs-pay-sym"><SlotSymbol s="scat" /></span><p>{{ T(`Paguan kudo: 3× = ${eur(bet * 3)}, 4× = ${eur(bet * 15)}, 5× = ${eur(bet * 100)}. 3 ose më shumë japin 8 rrotullime falas ku çdo fitim dyfishohet.`, `Pays anywhere: 3× = ${eur(bet * 3)}, 4× = ${eur(bet * 15)}, 5× = ${eur(bet * 100)}. 3 or more award 8 free spins where every win is doubled.`) }}</p></div>
      </div>
      <svg class="vs-pay-lines" viewBox="0 0 540 70" aria-hidden="true">
        <g v-for="(l, i) in LINES" :key="i" :transform="`translate(${i * 54} 0)`">
          <rect x="1" y="1" width="50" height="32" rx="3" fill="none" stroke="rgba(255,255,255,.25)" />
          <polyline :points="l.map((row, r) => `${6 + r * 10},${7 + row * 10}`).join(' ')" :stroke="LINE_COLORS[i]" stroke-width="2.4" fill="none" />
          <text x="26" y="50" text-anchor="middle" style="font-size:12px" fill="rgba(255,255,255,.7)">{{ i + 1 }}</text>
        </g>
      </svg>
      <p class="vs-pay-note">
        {{ T('Linjat paguajnë nga e majta në të djathtë, vetëm fitimi më i lartë për linjë. Fitimet e linjave të ndryshme mblidhen.', 'Lines pay left to right, highest win per line only. Wins on different lines are added.') }}
      </p>
    </div>

    <p class="vs-rtp">
      {{ T(`RTP ${rtp ? (rtp * 100).toFixed(1) : '…'}% (e llogaritur saktë nga tabelat). Mesatarisht humbet rreth €${rtp ? ((1 - rtp) * 100).toFixed(2) : '…'} për çdo €100 të luajtura. Hapësira = rrotullo.`, `RTP ${rtp ? (rtp * 100).toFixed(1) : '…'}% (computed exactly from the tables). On average you lose about €${rtp ? ((1 - rtp) * 100).toFixed(2) : '…'} for every €100 played. Space = spin.`) }}
    </p>
  </section>
</template>

<style scoped>
.vs { --gold: #e9c25a; --gold-d: #8a6414; border-radius: 22px; padding: 14px; color: #f3efe4; background: linear-gradient(180deg, #2a2d35 0%, #15171c 40%, #0c0d10 100%); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 0 0 3px #0a0b0d, inset 0 0 0 5px #5c4a1e, inset 0 0 0 6px rgba(233, 194, 90, 0.55), 0 22px 50px rgba(0, 0, 0, 0.45); user-select: none; }
.vs-marq { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-radius: 14px; background: radial-gradient(120% 140% at 50% 0%, #4a1a6e 0%, #1c0b2e 60%, #0f0718 100%); box-shadow: inset 0 0 0 2px rgba(233, 194, 90, 0.6), inset 0 -10px 24px rgba(0, 0, 0, 0.45); overflow: hidden; }
.vs-bulbs { position: absolute; inset: 4px; display: flex; justify-content: space-between; pointer-events: none; }
.vs-bulbs i { width: 6px; height: 6px; border-radius: 50%; background: #ffe7a1; box-shadow: 0 0 6px 2px rgba(255, 205, 90, 0.75); opacity: 0.35; }
.spinning .vs-bulbs i, .free .vs-bulbs i { animation: bulb 0.6s infinite; }
.vs-bulbs i:nth-child(2n) { animation-delay: 0.3s; }
@keyframes bulb { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
.vs-title { display: flex; align-items: center; gap: 10px; position: relative; }
.vs-crown { width: 46px; height: 46px; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.6)); }
.vs-title b { display: block; font: 900 24px/1 Georgia, 'Times New Roman', serif; letter-spacing: 0.08em; background: linear-gradient(180deg, #fff4c2, #f1c54a 45%, #a7720f 70%, #f6d77a); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 0 rgba(0, 0, 0, 0.6)); }
.vs-title small { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.75; }
.vs-top { position: relative; text-align: right; }
.vs-top small { display: block; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.7; }
.vs-top b { font: 700 18px ui-monospace, Menlo, monospace; color: #ffd76a; text-shadow: 0 0 10px rgba(255, 190, 60, 0.6); }

.vs-glass { position: relative; margin: 12px 0; padding: 10px 10px 10px 28px; border-radius: 14px; background: linear-gradient(180deg, #3a3e47, #1a1c21); box-shadow: inset 0 0 0 2px #000, inset 0 2px 0 rgba(255, 255, 255, 0.12); }
.vs-reels { position: relative; display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; aspect-ratio: 5 / 3.05; }
.vs-reel { position: relative; overflow: hidden; border-radius: 6px; background: linear-gradient(180deg, #b9b4a6 0%, #f4f1e9 18%, #ffffff 50%, #f4f1e9 82%, #b9b4a6 100%); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.6); }
.vs-reel::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0) 22%, rgba(0, 0, 0, 0) 78%, rgba(0, 0, 0, 0.42) 100%), linear-gradient(100deg, rgba(255, 255, 255, 0) 30%, rgba(255, 255, 255, 0.28) 45%, rgba(255, 255, 255, 0) 60%); }
.vs-strip { position: absolute; left: 0; right: 0; top: 0; will-change: transform; }
.spinning .vs-strip { filter: blur(0.6px); }
.vs-cell { display: flex; align-items: center; justify-content: center; padding: 8%; box-sizing: border-box; transition: opacity 0.25s, filter 0.25s; }
.vs-cell.dim { opacity: 0.38; filter: grayscale(0.5); }
.vs-cell.hit { animation: hit 0.9s ease-in-out infinite; }
@keyframes hit { 0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(255, 210, 80, 0)); } 50% { transform: scale(1.08); filter: drop-shadow(0 0 10px rgba(255, 200, 60, 0.95)); } }
.vs-lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.9)); }
.vs-markers { position: absolute; top: 10px; bottom: 10px; width: 20px; }
.vs-markers.left { left: 4px; }
.vs-markers span { position: absolute; left: 0; width: 18px; height: 14px; margin-top: -7px; border-radius: 3px; font: 800 9px/14px Arial, sans-serif; color: #111; text-align: center; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
.vs-banner { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 12px 22px; border-radius: 12px; background: rgba(20, 8, 34, 0.92); box-shadow: 0 0 0 2px var(--gold), 0 10px 30px rgba(0, 0, 0, 0.6); font: 900 18px/1.25 Georgia, serif; letter-spacing: 0.06em; text-align: center; color: #ffe08a; max-width: 86%; }
.vs-linelabel { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); padding: 5px 12px; border-radius: 999px; background: rgba(0, 0, 0, 0.78); font-size: 13px; font-weight: 700; white-space: nowrap; }

.vs-leds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.vs-leds > div { padding: 8px 12px; border-radius: 10px; background: #050506; box-shadow: inset 0 0 0 1px rgba(233, 194, 90, 0.35), inset 0 2px 8px rgba(0, 0, 0, 0.8); }
.vs-leds small { display: block; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: #9a9384; }
.vs-leds b { font: 700 20px ui-monospace, 'SFMono-Regular', Menlo, monospace; color: #f0b43c; text-shadow: 0 0 6px rgba(240, 160, 40, 0.45); }
.vs-leds em { display: block; font-style: normal; font-size: 10.5px; color: #8f897c; }
.vs-leds .win.lit b { color: #ffe27a; text-shadow: 0 0 12px rgba(255, 210, 80, 0.95); }

.vs-deck { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 12px; border-radius: 14px; background: linear-gradient(180deg, #23262d, #121317); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), inset 0 0 0 1px #000; }
.vs-key { border: 0; border-radius: 10px; padding: 11px 14px; font-weight: 800; font-size: 13px; letter-spacing: 0.04em; color: #e9e4d8; cursor: pointer; background: linear-gradient(180deg, #4a4f5a, #2b2f37); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 3px 0 #0c0d10, 0 5px 10px rgba(0, 0, 0, 0.4); }
.vs-key:active:not(:disabled) { transform: translateY(2px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 1px 0 #0c0d10; }
.vs-key:disabled { opacity: 0.45; cursor: default; }
.vs-key.on { background: linear-gradient(180deg, #c0392b, #7d1d14); }
.vs-key.sm { width: 38px; padding: 9px 0; font-size: 18px; }
.vs-bet { display: flex; align-items: center; gap: 8px; }
.vs-bet span { min-width: 74px; text-align: center; font: 700 16px ui-monospace, Menlo, monospace; color: #f0b43c; }
.vs-spin { margin-left: auto; width: 86px; height: 86px; border-radius: 50%; border: 0; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #fff; font: 900 12px/1 Arial, sans-serif; letter-spacing: 0.1em; background: radial-gradient(circle at 50% 35%, #3fe0a0 0%, #12916b 55%, #0a5a42 100%); box-shadow: 0 0 0 4px #0b0c0f, 0 0 0 6px var(--gold), 0 6px 0 #063a2b, 0 10px 22px rgba(0, 0, 0, 0.5), inset 0 2px 6px rgba(255, 255, 255, 0.45); }
.vs-spin svg { width: 26px; height: 26px; }
.vs-spin:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 0 0 4px #0b0c0f, 0 0 0 6px var(--gold), 0 2px 0 #063a2b, inset 0 2px 6px rgba(255, 255, 255, 0.45); }
.vs-spin:disabled { filter: grayscale(0.6) brightness(0.8); cursor: default; }
.spinning .vs-spin svg { animation: rot 0.7s linear infinite; }
@keyframes rot { to { transform: rotate(360deg); } }

.vs-pay { margin-top: 12px; padding: 14px; border-radius: 14px; background: #0d0e12; box-shadow: inset 0 0 0 1px rgba(233, 194, 90, 0.3); }
.vs-pay-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.vs-pay-row { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); }
.vs-pay-sym { flex: none; width: 48px; height: 48px; border-radius: 8px; background: #f4f1e9; padding: 4px; box-sizing: border-box; }
.vs-pay-row dl { margin: 0; flex: 1; font-size: 12.5px; }
.vs-pay-row dl div { display: flex; justify-content: space-between; }
.vs-pay-row dt { opacity: 0.65; }
.vs-pay-row dd { margin: 0; font-family: ui-monospace, Menlo, monospace; color: #f0c25a; }
.vs-pay-special { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
.vs-pay-special > div { display: flex; gap: 10px; align-items: center; padding: 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); }
.vs-pay-special p { margin: 0; font-size: 12.5px; opacity: 0.85; }
.vs-pay-lines { width: 100%; margin-top: 12px; }
.vs-pay-note { font-size: 12px; opacity: 0.65; margin: 6px 0 0; }
.vs-rtp { margin: 12px 2px 0; font-size: 12px; color: #a29b8c; }

@media (max-width: 640px) {
  .vs { padding: 10px; border-radius: 16px; }
  .vs-marq { padding: 12px; }
  .vs-title b { font-size: 17px; white-space: nowrap; }
  .vs-title small { display: none; }
  .vs-crown { width: 34px; height: 34px; }
  .vs-top b { font-size: 14px; }
  .vs-glass { padding-left: 24px; }
  .vs-leds b { font-size: 15px; }
  .vs-leds em { display: none; }
  .vs-deck { display: grid; grid-template-columns: 1fr 1fr auto; grid-template-areas: 'bet bet spin' 'pay auto spin'; gap: 8px; align-items: center; }
  .vs-bet { grid-area: bet; justify-content: space-between; }
  .vs-deck > .vs-key:first-child { grid-area: pay; }
  .vs-deck > .vs-key:nth-child(3) { grid-area: auto; }
  .vs-spin { grid-area: spin; width: 76px; height: 76px; margin: 0; }
  .vs-markers span { width: 15px; height: 12px; margin-top: -6px; font-size: 8px; line-height: 12px; }
  .vs-pay-grid { grid-template-columns: 1fr 1fr; }
  .vs-pay-special { grid-template-columns: 1fr; }
  .vs-banner { font-size: 14px; }
}
</style>
