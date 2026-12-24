<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { MarketOdds } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';
import { useToolStore } from '@/tools/tools.store';
import { type Entry, stats } from '@/tools/bet-journal/journal.service';

const router = useRouter();
const toolStore = useToolStore();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const scene = ref<HTMLElement | null>(null);
let raf = 0;
let tx = 0;
let ty = 0;
let cx = 0;
let cy = 0;

function onMove(e: PointerEvent) {
  const el = scene.value;
  if (!el) {
    return;
  }
  const r = el.getBoundingClientRect();
  tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
  ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
}

function loop() {
  cx += (tx - cx) * 0.06;
  cy += (ty - cy) * 0.06;
  if (scene.value) {
    scene.value.style.setProperty('--rx', `${(-cy * 10).toFixed(2)}deg`);
    scene.value.style.setProperty('--ry', `${(cx * 14).toFixed(2)}deg`);
  }
  raf = requestAnimationFrame(loop);
}

const entries = ref<Entry[]>([]);
const bankroll = ref(1000);
let feedTimer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  window.addEventListener('pointermove', onMove, { passive: true });
  raf = requestAnimationFrame(loop);
  try {
    entries.value = JSON.parse(localStorage.getItem('dk_journal') || '[]') as Entry[];
    bankroll.value = Number(localStorage.getItem('dk_bankroll')) || 1000;
  }
  catch {}
  void loadLive();
  feedTimer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      void loadLive();
    }
  }, 60000);
});
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onMove);
  cancelAnimationFrame(raf);
  clearInterval(feedTimer);
});

function go(path: string) {
  router.push(path);
}
// Open exactly the tapped match on the Scores page (not just the list).
function openM(m: LiveM) {
  if (!m.lid || m.lid === 'tennis') {
    router.push('/sports');
    return;
  }
  const d = new Date(m.date);
  const key = Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  router.push({ path: '/sports', query: { league: m.lid, match: m.id, ...(key ? { date: key } : {}) } });
}
// ---- real data only: everything that is live right now (swipe through it) + the user's own journal ----
interface HSide { name: string; score: string; logo?: string }
interface LiveM { id: string; date: string; state: 'pre' | 'in' | 'post'; clock: string; detail: string; league?: string; lid?: string; sport?: string; sets?: string; odds?: MarketOdds | null; home: HSide; away: HSide }
const lives = ref<LiveM[]>([]);
const liveTotal = ref(0);
const mode = ref<'live' | 'upcoming' | 'recent' | 'none'>('none');
const loaded = ref(false);
const idx = ref(0);
const track = ref<HTMLElement | null>(null);
async function loadLive() {
  try {
    const res = await fetch('/api/live');
    if (!res.ok) {
      throw new Error('bad');
    }
    const d = await res.json() as { mode: typeof mode.value; matches: LiveM[]; total?: number };
    lives.value = Array.isArray(d.matches) ? d.matches : [];
    liveTotal.value = d.total ?? 0;
    mode.value = d.mode || 'none';
    if (idx.value >= lives.value.length) {
      idx.value = 0;
    }
  }
  catch {
    lives.value = [];
    mode.value = 'none';
  }
  finally {
    loaded.value = true;
  }
}
function onScroll() {
  const el = track.value;
  if (el && el.clientWidth) {
    idx.value = Math.round(el.scrollLeft / el.clientWidth);
  }
}
function step(d: number) {
  const el = track.value;
  if (el) {
    el.scrollBy({ left: d * el.clientWidth, behavior: 'smooth' });
  }
}
const modeLabel = computed(() => {
  const n = liveTotal.value || lives.value.length;
  return mode.value === 'live' ? `LIVE · ${n}` : mode.value === 'upcoming' ? T('Së shpejti', 'Starting soon') : mode.value === 'recent' ? T('Të fundit', 'Latest results') : T('Rezultate', 'Scores');
});
const sportIcon = (m: LiveM) => (['basketball', 'tennis', 'hockey', 'american-football'].includes(m.sport || '') ? m.sport as string : 'football');
function slideLabel(m: LiveM) {
  if (m.state === 'in') {
    return `LIVE · ${m.detail || m.clock || ''}`.trim();
  }
  const d = new Date(m.date);
  if (m.state === 'pre' && !Number.isNaN(d.getTime())) {
    const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? `${T('Sot', 'Today')} ${t}` : `${d.getDate()}/${d.getMonth() + 1} ${t}`;
  }
  return T('Përfundoi', 'Full time');
}

const js = computed(() => stats(entries.value, bankroll.value));
const money = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
const spark = computed(() => {
  const c = js.value.curve;
  if (!c || c.length < 2) {
    return '';
  }
  const lo = Math.min(...c);
  const hi = Math.max(...c);
  return c.map((v, i) => `${i === 0 ? 'M' : 'L'}${(2 + i * (116 / (c.length - 1))).toFixed(1)} ${(32 - (hi === lo ? 14 : ((v - lo) / (hi - lo)) * 28)).toFixed(1)}`).join(' ');
});

const faces = ['notebook', 'target', 'football', 'trend', 'photo', 'braces'];
</script>

<template>
  <section class="hero3" data-no-translate>
    <div class="hero3-copy">
      <span class="hero3-pill">
        <i />{{ T('Para virtuale • kuota reale • 18+', 'Play money • real odds • 18+') }}
      </span>
      <h1>
        {{ T('Mëso bastet,', 'Learn betting,') }}
        <em>{{ T('para se të humbasësh para', 'before you lose real money') }}</em>
      </h1>
      <p>
        {{ T('Ndeshje LIVE nga çdo sport, kupona me €10,000 virtuale, gjetës value bets dhe analizues ndeshjesh me AI, plus', 'LIVE matches from every sport, tickets with €10,000 in play money, an AI value bet finder and match analyzer, plus') }}
        {{ toolStore.tools.length }}
        {{ T('vegla të tjera.', 'other tools.') }}
      </p>
      <div class="hero3-cta">
        <!-- Ordered by what people come for: bet first, then live, then their own tickets. -->
        <button class="h3-btn h3-main" @click="go('/sports')">
          <DkIcon name="football" /> {{ T('Vendos një bast', 'Place a bet') }}
        </button>
        <button class="h3-btn" @click="go('/sports?tab=live')">
          <DkIcon name="live" /> {{ T('LIVE tani', 'LIVE now') }}<template v-if="mode === 'live' && (liveTotal || lives.length)">
            ({{ liveTotal || lives.length }})
          </template>
        </button>
        <button class="h3-btn" @click="go('/sports?tab=bets')">
          <DkIcon name="ticket" /> {{ T('Kuponët e mi', 'My bets') }}
        </button>
        <button class="h3-btn h3-ghost" @click="go('/value-bet-calculator')">
          <DkIcon name="diamond" /> Value AI
        </button>
      </div>
      <ul class="hero3-trust">
        <li><b>€10k</b> {{ T('virtuale falas', 'free play money') }}</li>
        <li><b>40+</b> {{ T('liga sportive', 'sports leagues') }}</li>
        <li><b>AI</b> {{ T('analiza', 'analysis') }}</li>
        <li><b>100%</b> {{ T('falas', 'free') }}</li>
      </ul>
    </div>

    <div ref="scene" class="hero3-scene">
      <div class="h3-stage" aria-hidden="true">
        <div class="h3-floor" />
        <div class="h3-cube">
          <div v-for="(f, i) in faces" :key="i" class="h3-face" :class="`f${i}`">
            <DkIcon :name="f" size="1em" />
          </div>
        </div>
        <div class="c2 h3-card" @click="go('/bet-journal')">
          <small>{{ T('Ditari im', 'My journal') }}</small>
          <b v-if="entries.length" :class="js.profit >= 0 ? 'g' : 'r'">{{ money(js.profit) }}</b>
          <b v-else class="g">{{ T('Fillo këtu', 'Start here') }}</b>
          <svg v-if="spark" viewBox="0 0 120 36"><path :d="spark" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>
          <small v-else>{{ T('Shto basti e parë', 'Add your first bet') }}</small>
        </div>
        <div class="h3-card c3" @click="go('/value-bet-calculator')">
          <small>EV</small>
          <b class="g f">p × odds − 1</b>
          <small>{{ T('Kalkulator vlere', 'Value calculator') }}</small>
        </div>
        <div class="h3-code">
          <span /><span /><span /><span /><span />
        </div>
        <i class="o1 h3-orb" /><i class="h3-orb o2" /><i class="h3-orb o3" />
      </div>
      <div class="h3-card c1">
        <div class="lv-head">
          <small :class="{ live: mode === 'live' }"><DkIcon v-if="mode === 'live'" name="live" /> {{ modeLabel }}</small>
          <span v-if="lives.length > 1" class="lv-nav">
            <button type="button" :aria-label="T('Para', 'Previous')" @click="step(-1)">‹</button>
            <small class="lv-hint">{{ idx + 1 }}/{{ lives.length }}</small>
            <button type="button" :aria-label="T('Pas', 'Next')" @click="step(1)">›</button>
          </span>
        </div>
        <button v-if="mode === 'live'" type="button" class="lv-all" @click="router.push('/sports?tab=live')">
          <DkIcon name="live" /> {{ T('Shiko të gjitha ndeshjet LIVE', 'See every LIVE match') }} ({{ liveTotal || lives.length }}) →
        </button>
        <div v-if="lives.length" ref="track" class="lv-track" @scroll.passive="onScroll">
          <div v-for="m in lives" :key="`${m.lid}-${m.id}`" class="lv-slide" @click="openM(m)">
            <small :class="{ live: m.state === 'in' }"><DkIcon :name="sportIcon(m)" /> {{ slideLabel(m) }}</small>
            <b>{{ m.home.name }} <u v-if="m.state !== 'pre'">{{ m.home.score }}</u></b>
            <b>{{ m.away.name }} <u v-if="m.state !== 'pre'">{{ m.away.score }}</u></b>
            <small v-if="m.sets" class="lg">{{ m.sets }}</small>
            <small v-if="m.league" class="lg">{{ m.league }}</small>
            <DkOdds v-if="m.odds && m.state !== 'post'" :m="m" full ro compact />
            <small v-if="m.odds && m.state === 'in'" class="lg">{{ T('Kuotat para ndeshjes', 'Pre-match odds') }}</small>
            <small v-else-if="!m.odds && m.state !== 'post'" class="lg">{{ T('Pa kuota për këtë ndeshje', 'No odds for this match') }}</small>
          </div>
        </div>
        <div v-else class="lv-slide" @click="go('/sports')">
          <b>{{ loaded ? T('Nuk ka ndeshje tani', 'No matches right now') : '…' }}</b>
          <small class="lg">{{ T('Hap Rezultate & Lajme', 'Open Scores & News') }}</small>
        </div>
        <div v-if="lives.length > 1" class="lv-dots">
          <i v-for="(m, i) in lives.slice(0, 12)" :key="i" :class="{ on: i === idx }" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero3 {
  display: grid;
  grid-template-columns: 1.2fr 0.9fr;
  gap: 24px;
  align-items: center;
  padding: 34px 34px 26px;
  border-radius: 22px;
  color: #fff;
  background: radial-gradient(700px 380px at 88% 0%, rgba(52, 197, 151, 0.22), transparent 62%), linear-gradient(150deg, #101c2e 0%, #152a42 58%, #123f3a 100%);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18);
  overflow: hidden;
  position: relative;
  margin-bottom: 28px;
}
.hero3-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.25);
}
.hero3-pill i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #8dffb8;
  box-shadow: 0 0 0 0 rgba(141, 255, 184, 0.7);
  animation: pulse 1.8s infinite;
}
.hero3 h1 {
  margin: 16px 0 12px;
  font-size: clamp(30px, 4.4vw, 52px);
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -0.02em;
  text-wrap: balance;
}
.hero3 h1 em {
  font-style: normal;
  background: linear-gradient(90deg, #9be8c9, #34c597);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hero3 p {
  margin: 0 0 20px;
  max-width: 540px;
  font-size: 16px;
  line-height: 1.55;
  opacity: 0.88;
}
.hero3-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.h3-btn {
  border: 0;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  padding: 12px 17px;
  border-radius: 10px;
  color: #0f1b2d;
  background: #fff;
  box-shadow: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: background-color 0.15s, transform 0.15s;
}
.h3-btn:hover {
  background: #eef2f6;
}
.h3-btn:active {
  transform: translateY(1px);
}
.h3-main {
  color: #fff;
  background: #12916b;
  padding: 12px 20px;
}
.h3-main:hover {
  background: #0f8664;
}
.h3-ghost:hover {
  background: rgba(255, 255, 255, 0.08);
}
.h3-ghost {
  color: #fff;
  background: transparent;
  box-shadow: none;
  border: 1px solid rgba(255, 255, 255, 0.3);
}
.hero3-trust {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  list-style: none;
  padding: 0;
  margin: 22px 0 0;
  font-size: 13.5px;
  opacity: 0.92;
}
.hero3-trust b {
  font-size: 18px;
  margin-right: 4px;
}

/* ---- 3D scene ---- */
.hero3-scene {
  perspective: 1100px;
  height: 380px;
  position: relative;
}
.h3-stage {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transform: rotateX(calc(var(--rx, 0deg) + 8deg)) rotateY(var(--ry, 0deg));
}
.h3-floor {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 6%;
  height: 120px;
  transform: translateZ(-60px) rotateX(70deg);
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.45), transparent);
}
.h3-cube {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 130px;
  height: 130px;
  margin: -65px 0 0 -65px;
  transform-style: preserve-3d;
  animation: spin 16s linear infinite;
}
.h3-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 54px;
  font-weight: 800;
  color: #273852;
  border-radius: 22px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(185, 232, 207, 0.85));
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 0 40px rgba(185, 232, 207, 0.35) inset;
  backface-visibility: hidden;
}
.f0 { transform: translateZ(65px); }
.f1 { transform: rotateY(90deg) translateZ(65px); }
.f2 { transform: rotateY(180deg) translateZ(65px); }
.f3 { transform: rotateY(-90deg) translateZ(65px); }
.f4 { transform: rotateX(90deg) translateZ(65px); }
.f5 { transform: rotateX(-90deg) translateZ(65px); }
.h3-card {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 132px;
  padding: 12px 14px;
  border-radius: 16px;
  color: #222a35;
  font-size: 13px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid #fff;
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.3);
}
.h3-card small {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  opacity: 0.6;
}
.h3-card b {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}
.h3-card .g {
  color: #0f8664;
  font-size: 22px;
}
.h3-card svg {
  width: 100%;
  height: 28px;
  color: #0f8664;
}
.c1 { left: 2%; top: 4%; z-index: 5; width: min(272px, 80vw); padding: 10px 0 8px; animation: none; }
.lv-head { display: flex; justify-content: space-between; align-items: center; padding: 0 14px 4px; }
.lv-hint { opacity: 0.6; }
.lv-nav { display: flex; align-items: center; gap: 6px; }
.lv-nav button { border: 0; width: 26px; height: 26px; border-radius: 50%; font-size: 18px; line-height: 1; cursor: pointer; color: #273852; background: rgba(148, 163, 184, 0.35); }
.lv-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; touch-action: pan-x pan-y; -webkit-overflow-scrolling: touch; }
.lv-track::-webkit-scrollbar { display: none; }
.lv-slide { flex: 0 0 100%; scroll-snap-align: start; box-sizing: border-box; display: flex; flex-direction: column; gap: 3px; padding: 2px 14px 4px; min-width: 0; }
.lv-slide b { display: flex; justify-content: space-between; gap: 8px; }
.lv-slide b u { text-decoration: none; }
.lv-dots { display: flex; justify-content: center; gap: 5px; padding-top: 4px; }
.lv-dots i { width: 6px; height: 6px; border-radius: 50%; background: rgba(0, 0, 0, 0.2); }
.lv-dots i.on { background: #273852; width: 16px; border-radius: 4px; }
.c2 { right: 0; top: 24%; transform: translateZ(150px); animation: bob 6s ease-in-out -1.5s infinite; }
.c3 { left: 8%; bottom: 12%; transform: translateZ(90px); animation: bob 5.5s ease-in-out -3s infinite; }
.h3-card { cursor: pointer; }
.h3-card small.live { color: #d33; opacity: 1; }
.h3-card small.lg { text-transform: none; letter-spacing: 0; font-weight: 600; }
.h3-card .r { color: #d0505a; font-size: 22px; }
.h3-card .f { font-size: 16px; }
.h3-code {
  position: absolute;
  right: 6%;
  bottom: 8%;
  width: 150px;
  padding: 12px;
  border-radius: 14px;
  transform: translateZ(40px);
  background: rgba(18, 24, 34, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.18);
  overflow: hidden;
}
.h3-code span {
  display: block;
  height: 7px;
  margin: 7px 0;
  border-radius: 4px;
  background: linear-gradient(90deg, #8dffb8, #f2e2c6);
  animation: code 2.6s ease-in-out infinite;
}
.h3-code span:nth-child(2) { animation-delay: 0.3s; width: 70%; }
.h3-code span:nth-child(3) { animation-delay: 0.6s; width: 85%; }
.h3-code span:nth-child(4) { animation-delay: 0.9s; width: 55%; }
.h3-code span:nth-child(5) { animation-delay: 1.2s; width: 75%; }
.h3-orb {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #fff, #b9e8cf 60%, #12916b);
  opacity: 0.9;
}
.o1 { width: 26px; height: 26px; left: 44%; top: 4%; transform: translateZ(170px); animation: bob 4s ease-in-out infinite; }
.o2 { width: 16px; height: 16px; right: 22%; bottom: 30%; transform: translateZ(120px); animation: bob 3.4s ease-in-out -1s infinite; }
.o3 { width: 20px; height: 20px; left: 26%; bottom: 40%; transform: translateZ(140px); animation: bob 4.6s ease-in-out -2s infinite; }
@keyframes spin { to { transform: rotateX(-18deg) rotateY(360deg); } }
@keyframes bob { 50% { margin-top: -12px; } }
@keyframes code { 0%, 100% { opacity: 0.35; transform: translateX(-6px); } 50% { opacity: 1; transform: none; } }
@keyframes pulse { 70% { box-shadow: 0 0 0 9px rgba(141, 255, 184, 0); } }
@media (max-width: 860px) {
  .hero3 { grid-template-columns: 1fr; padding: 24px 18px 8px; border-radius: 26px; }
  .hero3-scene { height: 350px; }
  .h3-code { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .h3-cube, .h3-card, .h3-orb, .h3-code span, .hero3-pill i { animation: none; }
}
.lv-all { display: block; width: 100%; margin: 6px 0 8px; border: 0; border-radius: 999px; padding: 8px 12px; font-weight: 900; font-size: 13px; cursor: pointer; color: #fff; background: linear-gradient(180deg, #e53935, #b71c1c); box-shadow: none; }
</style>
