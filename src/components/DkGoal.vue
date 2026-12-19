<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { detectGoals, scorerOf } from '../utils/dk-goal';
import type { GoalEvt, LiveItem } from '../utils/dk-goal';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const SHOW_MS = 3000;
const cur = ref<GoalEvt | null>(null);
const run = ref(0);
const queue: GoalEvt[] = [];
const prev = new Map<string, [number, number]>();
let lastAt = 0;
let poller: ReturnType<typeof setInterval> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let alive = true;

function next() {
  if (!alive || cur.value || !queue.length) {
    return;
  }
  cur.value = queue.shift()!;
  run.value++;
  try {
    navigator.vibrate?.([60, 40, 90]);
  }
  catch {}
  hideTimer = setTimeout(() => {
    cur.value = null;
    setTimeout(next, 250);
  }, SHOW_MS);
}

// who scored: ask the match feed, but never wait long (the overlay is only 3 seconds)
async function addScorer(g: GoalEvt) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 1500);
  try {
    const res = await fetch(`/api/sports/match?league=${encodeURIComponent(g.lid)}&event=${encodeURIComponent(g.id)}`, { signal: ctl.signal });
    if (res.ok) {
      const d = await res.json() as { events?: { goal: boolean; text: string; team: string; min: string }[] };
      const last = (d.events || []).filter(e => e.goal).at(-1);
      if (last) {
        g.scorer = scorerOf(last.text) || last.team || '';
        g.minute = last.min || g.minute;
      }
    }
  }
  catch {}
  finally {
    clearTimeout(t);
  }
}

async function poll() {
  if (document.visibilityState !== 'visible') {
    return;
  }
  try {
    const res = await fetch('/api/live');
    if (!res.ok) {
      return;
    }
    const d = await res.json() as { mode?: string; matches?: LiveItem[] };
    const stale = lastAt && Date.now() - lastAt > 4 * 60000; // the tab slept: do not replay old goals
    lastAt = Date.now();
    const goals = detectGoals(prev, d.mode === 'live' && Array.isArray(d.matches) ? d.matches : []);
    if (stale) {
      return;
    }
    for (const g of goals.slice(0, 3)) {
      await addScorer(g);
      if (queue.length < 3) {
        queue.push(g);
      }
    }
    next();
  }
  catch {}
}

function demo() {
  queue.push({ key: `demo${Date.now()}`, id: '0', lid: 'premier', league: 'Premier League', minute: '67\'', side: 'home', home: { name: 'Man City', score: '2' }, away: { name: 'Liverpool', score: '1' }, hs: 2, as: 1, scorer: 'E. Haaland', demo: true });
  next();
}
// the flag is read once at start-up (the router may drop the query afterwards) and the Scores page has a button for it
const wantDemo = typeof location !== 'undefined' && /goaltest/i.test(location.href);
onMounted(() => {
  void poll();
  poller = setInterval(() => {
    void poll();
  }, 30000);
  window.addEventListener('dk-goaltest', demo);
  if (wantDemo) {
    setTimeout(demo, 1200);
  }
});
onBeforeUnmount(() => {
  window.removeEventListener('dk-goaltest', demo);
  alive = false;
  clearInterval(poller);
  clearTimeout(hideTimer);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="cur" :key="run" class="gl" role="status" aria-live="polite">
      <div class="gl-card">
        <div class="gl-lg">
          {{ cur.league }}<template v-if="cur.demo">
            · DEMO
          </template>
        </div>
        <svg class="gl-scene" viewBox="0 -24 320 194" aria-hidden="true">
          <defs>
            <linearGradient id="gl-grass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#3f9d63" />
              <stop offset="1" stop-color="#1f6b40" />
            </linearGradient>
            <pattern id="gl-net" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0H9M0 0V9" stroke="rgba(255,255,255,.75)" stroke-width="1" fill="none" />
            </pattern>
            <radialGradient id="gl-ball" cx="35%" cy="30%" r="75%">
              <stop offset="0" stop-color="#fff" />
              <stop offset="1" stop-color="#c9d3cd" />
            </radialGradient>
          </defs>
          <rect x="0" y="146" width="320" height="24" fill="url(#gl-grass)" />
          <path d="M0 146H320" stroke="rgba(255,255,255,.55)" stroke-width="2" />
          <!-- goal: net bulges when the ball hits it -->
          <g class="gl-netg">
            <rect x="228" y="62" width="82" height="84" fill="url(#gl-net)" opacity=".85" />
          </g>
          <path d="M228 146V62H310" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
          <circle class="gl-flash" cx="262" cy="118" r="10" fill="#fff" />
          <!-- the player: standing leg, body, then the kicking leg -->
          <g class="gl-body">
            <path d="M50 50V78" stroke="#f3f6f4" stroke-width="16" stroke-linecap="round" />
            <path d="M50 76V136" stroke="#1f7a45" stroke-width="11" stroke-linecap="round" />
            <ellipse cx="56" cy="142" rx="15" ry="6" fill="#14201a" />
            <rect x="44" y="12" width="32" height="44" rx="13" fill="#ffd54a" />
            <path d="M52 24L60 40L68 24" fill="none" stroke="#e0a800" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="60" cy="-2" r="12" fill="#f1c9a5" />
            <path d="M48 -4C50 -14 70 -14 72 -4C66 -8 54 -8 48 -4Z" fill="#3b2a20" />
          </g>
          <g class="gl-leg">
            <path d="M0 0V44" stroke="#f3f6f4" stroke-width="16" stroke-linecap="round" />
            <path d="M0 40V82" stroke="#1f7a45" stroke-width="11" stroke-linecap="round" />
            <path d="M-6 80H20C28 80 30 92 22 94H-8Z" fill="#14201a" />
            <path d="M-3 86H19" stroke="#fff" stroke-width="2" stroke-linecap="round" />
          </g>
          <g class="gl-ball">
            <circle r="9" fill="url(#gl-ball)" stroke="#33423a" stroke-width="1" />
            <path d="M0-4L4-1L2.5 3.5H-2.5L-4-1Z" fill="#33423a" />
          </g>
        </svg>
        <i v-for="n in 14" :key="n" class="gl-p" :style="{ '--x': `${Math.round(Math.cos(n * 0.449) * (150 + (n % 4) * 36))}px`, '--y': `${Math.round(Math.sin(n * 0.449) * (110 + (n % 3) * 30))}px`, '--c': ['#ffd54a', '#fff', '#8dffb8', '#ff7a59'][n % 4], 'animationDelay': `${1.0 + (n % 3) * 0.03}s` }" />
        <div class="gl-txt">
          {{ T('GOL!', 'GOAL!') }}
        </div>
        <div class="gl-score">
          <span class="gl-t" :class="{ on: cur.side === 'home' }">
            <img v-if="cur.home.logo" :src="cur.home.logo" alt="">{{ cur.home.name }}
          </span>
          <b><em :class="{ on: cur.side === 'home' }">{{ cur.hs }}</em> – <em :class="{ on: cur.side === 'away' }">{{ cur.as }}</em></b>
          <span class="gl-t r" :class="{ on: cur.side === 'away' }">
            {{ cur.away.name }}<img v-if="cur.away.logo" :src="cur.away.logo" alt="">
          </span>
        </div>
        <div v-if="cur.scorer || cur.minute" class="gl-by">
          <DkIcon name="football" /> <b>{{ cur.scorer }}</b> <small>{{ cur.minute }}</small>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* total animation length = 3s; the overlay never blocks touches, so the client keeps working underneath */
.gl { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; pointer-events: none; background: radial-gradient(circle at 50% 45%, rgba(18, 52, 36, 0.82), rgba(5, 14, 10, 0.9)); animation: gl-bg 3s ease both; }
.gl-card { position: relative; width: min(430px, 94vw); padding: 18px 16px 20px; text-align: center; color: #fff; }
.gl-lg { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.75; }
.gl-scene { width: 100%; height: auto; overflow: visible; margin-top: 4px; }
.gl-leg { transform-box: view-box; transform-origin: 0 0; transform: translate(60px, 52px) rotate(35deg); animation: gl-kick 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.15s both; }
.gl-ball { transform-box: view-box; transform-origin: 0 0; transform: translate(112px, 137px); animation: gl-fly 0.62s cubic-bezier(0.2, 0.7, 0.4, 1) 0.5s both; }
.gl-netg { transform-box: fill-box; transform-origin: 0 50%; animation: gl-net 0.7s ease-out 1s both; }
.gl-flash { opacity: 0; transform-box: fill-box; transform-origin: center; animation: gl-flash 0.5s ease-out 1s forwards; }
.gl-p { position: absolute; left: 50%; top: 33%; width: 8px; height: 8px; border-radius: 2px; background: var(--c); opacity: 0; animation: gl-pop 1.2s ease-out forwards; }
.gl-txt { font-size: clamp(54px, 18vw, 82px); font-weight: 900; line-height: 1; letter-spacing: 2px; margin: 6px 0 10px; text-shadow: 0 0 22px rgba(255, 220, 90, 0.9), 0 4px 0 rgba(0, 0, 0, 0.35); opacity: 0; animation: gl-text 0.55s cubic-bezier(0.2, 1.6, 0.4, 1) 1s both; }
.gl-score { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center; padding: 12px 10px; border-radius: 18px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.25); backdrop-filter: blur(6px); opacity: 0; animation: gl-up 0.45s ease-out 1.2s both; }
.gl-score b { font-size: 34px; font-weight: 900; }
.gl-score em { font-style: normal; display: inline-block; }
.gl-score em.on { color: #ffd54a; animation: gl-beat 0.6s ease-out 1.5s 2; }
.gl-t { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 15px; text-align: left; min-width: 0; opacity: 0.8; }
.gl-t.r { justify-content: flex-end; text-align: right; }
.gl-t.on { opacity: 1; }
.gl-t img { width: 26px; height: 26px; object-fit: contain; }
.gl-by { margin-top: 12px; font-size: 16px; opacity: 0; animation: gl-up 0.4s ease-out 1.5s both; }
.gl-by small { opacity: 0.7; margin-left: 4px; }
@keyframes gl-bg { 0% { opacity: 0; } 8% { opacity: 1; } 88% { opacity: 1; } 100% { opacity: 0; } }
@keyframes gl-kick { 0% { transform: translate(60px, 52px) rotate(35deg); } 45% { transform: translate(60px, 52px) rotate(-42deg); } 100% { transform: translate(60px, 52px) rotate(-60deg); } }
@keyframes gl-fly { 0% { transform: translate(112px, 137px) rotate(0); } 55% { transform: translate(200px, 92px) rotate(560deg); } 100% { transform: translate(262px, 124px) rotate(980deg); } }
@keyframes gl-net { 0% { transform: scaleX(1); } 35% { transform: scaleX(1.16); } 65% { transform: scaleX(0.97); } 100% { transform: scaleX(1); } }
@keyframes gl-flash { 0% { opacity: 0.95; transform: scale(0.4); } 100% { opacity: 0; transform: scale(5); } }
@keyframes gl-pop { 0% { opacity: 1; transform: translate(0, 0) rotate(0) scale(1); } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(300deg) scale(0.4); } }
@keyframes gl-text { 0% { opacity: 0; transform: scale(0.3); } 100% { opacity: 1; transform: scale(1); } }
@keyframes gl-up { 0% { opacity: 0; transform: translateY(14px); } 100% { opacity: 1; transform: none; } }
@keyframes gl-beat { 50% { transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) {
  .gl-leg, .gl-ball, .gl-netg, .gl-flash, .gl-p { animation: none; }
  .gl-ball { transform: translate(262px, 124px); }
}
</style>
