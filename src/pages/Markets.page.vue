<script setup lang="ts">
// Prediction markets (Polymarket + Kalshi): what the crowd prices, read-only, with the source and time.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useHead } from '@vueuse/head';
import DkIcon from '../components/DkIcon.vue';

interface Out { name: string; p: number; h: string; ch?: number | null }
interface Mk { src: 'polymarket' | 'kalshi'; id: string; title: string; desc: string; cat: string; tags: string[]; image: string; outcomes: Out[]; more: number; multi: boolean; vol24: number; vol: number; liq: number; unit: 'usd' | 'contracts'; end: string | null; change: number | null; hist: string; url: string }

useHead({ title: 'Tregjet e parashikimit · Dekrozo' });
const { locale } = useI18n();
const en = () => locale.value === 'en';
const T = (sq: string, e: string) => (locale.value === 'en' ? e : sq);

const list = ref<Mk[]>([]);
const counts = ref<Record<string, number>>({});
const sources = ref<Record<string, number | null>>({});
const at = ref(0);
const state = ref<'load' | 'ok' | 'err'>('load');
const why = ref('');
const src = ref<'all' | 'polymarket' | 'kalshi'>('all');
const cat = ref('all');
const sort = ref<'vol' | 'move' | 'end'>('vol');
const q = ref('');
const limit = ref(30);
const sel = ref<Mk | null>(null);
const hist = ref<[number, number][] | null>(null);
const histState = ref<'idle' | 'load' | 'err'>('idle');
let timer: ReturnType<typeof setInterval>;

const CATS: Record<string, [string, string, string]> = {
  sport: ['football', 'Sport', 'Sports'],
  politics: ['bank', 'Politikë', 'Politics'],
  economy: ['trend', 'Ekonomi', 'Economy'],
  crypto: ['bitcoin', 'Kripto', 'Crypto'],
  tech: ['rocket', 'Teknologji', 'Tech & science'],
  culture: ['movie', 'Kulturë', 'Culture'],
  world: ['world', 'Botë', 'World'],
  weather: ['weather', 'Moti', 'Weather'],
  other: ['sparkles', 'Të tjera', 'Other'],
};
const catName = (c: string) => (CATS[c] ? (en() ? CATS[c][2] : CATS[c][1]) : c);
const outName = (n: string) => (n === 'Yes' ? T('Po', 'Yes') : n === 'No' ? T('Jo', 'No') : n);
const pct = (p: number) => `${p < 0.01 ? (p * 100).toFixed(1) : Math.round(p * 100)}%`;
const odds = (p: number) => (p > 0.005 ? (1 / p).toFixed(2) : '—');
function vol(m: Mk) {
  const v = m.vol24;
  const s = v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}k` : String(v);
  return m.unit === 'usd' ? `$${s}` : `${s} ${T('kontrata', 'contracts')}`;
}
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(en() ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'short', year: new Date(iso).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '—');
const clock = (ms: number) => new Date(ms).toLocaleTimeString(en() ? 'en-GB' : 'sq-AL', { hour: '2-digit', minute: '2-digit' });
const srcName = (s: string) => (s === 'kalshi' ? 'Kalshi' : 'Polymarket');

async function load() {
  try {
    const r = await fetch('/api/markets');
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      why.value = d.errors ? Object.entries(d.errors).map(([k, v]) => `${srcName(k)}: ${v}`).join(' · ') : `HTTP ${r.status}`;
      throw new Error(why.value);
    }
    why.value = d.errors && Object.keys(d.errors).length ? Object.entries(d.errors).map(([k, v]) => `${srcName(k)}: ${v}`).join(' · ') : '';
    list.value = d.markets || [];
    counts.value = d.counts || {};
    sources.value = d.sources || {};
    at.value = d.at || Date.now();
    state.value = 'ok';
    if (sel.value) {
      sel.value = list.value.find(m => m.id === sel.value!.id) || sel.value;
    }
  }
  catch {
    if (!list.value.length) {
      state.value = 'err';
    }
  }
}
const shown = computed(() => {
  const s = q.value.trim().toLowerCase();
  const now = Date.now();
  const f = list.value.filter(m => (src.value === 'all' || m.src === src.value) && (cat.value === 'all' || m.cat === cat.value)
    && (!s || `${m.title} ${m.outcomes.map(o => o.name).join(' ')} ${m.tags.join(' ')}`.toLowerCase().includes(s)));
  const by = sort.value === 'move'
    ? (a: Mk, b: Mk) => Math.abs(b.change || 0) - Math.abs(a.change || 0)
    : sort.value === 'end'
      ? (a: Mk, b: Mk) => (Date.parse(a.end || '') || 9e15) - (Date.parse(b.end || '') || 9e15)
      : (a: Mk, b: Mk) => (b.unit === 'usd' ? b.vol24 : b.vol24 * 0.5) - (a.unit === 'usd' ? a.vol24 : a.vol24 * 0.5);
  return f.filter(m => sort.value !== 'end' || !m.end || Date.parse(m.end) > now).sort(by);
});
const catList = computed(() => Object.keys(CATS).filter(c => counts.value[c]));

async function open(m: Mk) {
  sel.value = m;
  hist.value = null;
  histState.value = 'load';
  try {
    const r = await fetch(`/api/markets/history?src=${m.src}&h=${encodeURIComponent(m.hist)}`);
    const d = await r.json();
    hist.value = r.ok ? d.points || [] : null;
    histState.value = r.ok ? 'idle' : 'err';
  }
  catch {
    histState.value = 'err';
  }
}
const chart = computed(() => {
  const p = hist.value || [];
  if (p.length < 2) {
    return null;
  }
  const t0 = p[0][0];
  const t1 = p[p.length - 1][0];
  const lo = Math.max(0, Math.min(...p.map(x => x[1])) - 0.05);
  const hi = Math.min(1, Math.max(...p.map(x => x[1])) + 0.05);
  const X = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * 300;
  const Y = (v: number) => 110 - ((v - lo) / Math.max(0.01, hi - lo)) * 100;
  const d = `M${p.map(x => `${X(x[0]).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' L')}`;
  return { d, area: `${d} L300,112 L0,112 Z`, lo, hi, first: p[0][1], last: p[p.length - 1][1] };
});
function close() {
  sel.value = null;
}
watch([src, cat, sort, q], () => {
  limit.value = 30;
});
onMounted(() => {
  void load();
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      void load();
    }
  }, 60000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="pm" data-no-translate>
    <section class="pm-hero">
      <span class="pm-orb"><DkIcon name="crystal" size="1em" /></span>
      <h1>{{ T('Tregjet e parashikimit', 'Prediction markets') }}</h1>
      <p>{{ T('Çfarë mendon bota se do të ndodhë, me çmimet live nga Polymarket dhe Kalshi. Çdo çmim është probabilitet: $0.42 = 42% shans, që në kuotë do të ishte 2.38.', 'What the world thinks will happen, with live prices from Polymarket and Kalshi. Every price is a probability: $0.42 = a 42% chance, which as odds would be 2.38.') }}</p>
      <small v-if="state === 'ok'">{{ list.length }} {{ T('tregje', 'markets') }} · Polymarket {{ sources.polymarket ?? '—' }} · Kalshi {{ sources.kalshi ?? '—' }} · {{ T('lexuar', 'read at') }} {{ clock(at) }}</small>
    </section>

    <div class="pm-bar">
      <input v-model="q" type="search" :placeholder="T('Kërko: Bitcoin, Fed, Trump, Champions League…', 'Search: Bitcoin, Fed, Trump, Champions League…')">
    </div>
    <div class="pm-chips">
      <button v-for="s in (['all', 'polymarket', 'kalshi'] as const)" :key="s" type="button" :class="{ on: src === s }" @click="src = s">
        {{ s === 'all' ? T('Të gjitha', 'All') : srcName(s) }}
      </button>
      <span class="pm-sep" />
      <button v-for="s in (['vol', 'move', 'end'] as const)" :key="s" type="button" :class="{ on: sort === s }" @click="sort = s">
        <DkIcon :name="s === 'vol' ? 'flame' : s === 'move' ? 'chart' : 'hourglass'" /> {{ s === 'vol' ? T('Më aktive', 'Most active') : s === 'move' ? T('Lëvizjet 24h', '24h movers') : T('Mbyllen së shpejti', 'Closing soon') }}
      </button>
    </div>
    <div class="pm-chips">
      <button type="button" :class="{ on: cat === 'all' }" @click="cat = 'all'">
        {{ T('Të gjitha kategoritë', 'All categories') }}
      </button>
      <button v-for="c in catList" :key="c" type="button" :class="{ on: cat === c }" @click="cat = c">
        <DkIcon v-if="CATS[c]" :name="CATS[c][0]" /> {{ catName(c) }} <span>{{ counts[c] }}</span>
      </button>
    </div>

    <p v-if="state === 'load'" class="pm-n">
      …
    </p>
    <p v-else-if="state === 'err'" class="pm-n">
      {{ T('Tregjet nuk u ngarkuan. Provo përsëri pas pak.', 'Could not load the markets. Try again shortly.') }} <small v-if="why">({{ why }})</small>
      <button type="button" @click="load">
        {{ T('Provo', 'Retry') }}
      </button>
    </p>
    <p v-if="state === 'ok' && why" class="pm-n">
      <DkIcon name="alert" /> {{ T('Një burim nuk u përgjigj', 'One source did not answer') }}: {{ why }}
    </p>
    <p v-if="state === 'ok' && !shown.length" class="pm-n">
      {{ T('Asnjë treg me këto filtra.', 'No market with these filters.') }}
    </p>

    <div class="pm-grid">
      <article v-for="m in shown.slice(0, limit)" :key="m.id" class="pm-c" role="button" tabindex="0" @click="open(m)" @keydown.enter="open(m)">
        <div class="pm-ch">
          <img v-if="m.image" :src="m.image" alt="" loading="lazy">
          <span v-else class="pm-ic"><DkIcon :name="CATS[m.cat]?.[0] || 'sparkles'" /></span>
          <b>{{ m.title }}</b>
        </div>
        <div v-for="o in m.outcomes.slice(0, m.multi ? 3 : 2)" :key="o.name" class="pm-o">
          <div class="pm-ol">
            <span>{{ outName(o.name) }}</span>
            <b>{{ pct(o.p) }}</b>
          </div>
          <div class="pm-bar2">
            <i :style="{ width: `${Math.max(2, o.p * 100)}%` }" :class="{ no: o.name === 'No' }" />
          </div>
        </div>
        <div class="pm-meta">
          <span class="pm-src" :class="m.src">{{ srcName(m.src) }}</span>
          <span v-if="m.change && Math.abs(m.change) >= 0.005" :class="m.change > 0 ? 'up' : 'dn'">{{ m.change > 0 ? '▲' : '▼' }} {{ Math.abs(Math.round(m.change * 100)) }}pp</span>
          <span>{{ vol(m) }}</span>
          <span><DkIcon name="hourglass" /> {{ when(m.end) }}</span>
        </div>
      </article>
    </div>
    <button v-if="shown.length > limit" type="button" class="pm-more" @click="limit += 30">
      {{ T('Shfaq më shumë', 'Show more') }} ({{ shown.length - limit }})
    </button>
    <p class="pm-n">
      {{ T('Burimi: Polymarket dhe Kalshi (të dhëna publike, mund të vonojnë disa minuta). Dekrozo nuk lidhet me këto platforma, nuk pranon baste dhe nuk jep këshilla. Tregjet me para reale nuk janë të ligjshme në çdo vend. 18+.', 'Source: Polymarket and Kalshi (public data, may lag a few minutes). Dekrozo is not connected to these platforms, takes no bets and gives no advice. Real-money markets are not legal everywhere. 18+.') }}
    </p>

    <div v-if="sel" class="pm-modal" @click.self="close">
      <div class="pm-sheet">
        <button type="button" class="pm-x" :aria-label="T('Mbyll', 'Close')" @click="close">
          ✕
        </button>
        <span class="pm-src" :class="sel.src">{{ srcName(sel.src) }}</span> <small class="pm-n">{{ catName(sel.cat) }} · {{ T('mbyllet', 'closes') }} {{ when(sel.end) }}</small>
        <h2>{{ sel.title }}</h2>
        <div v-if="chart" class="pm-chart">
          <small>{{ outName(sel.outcomes[0]?.name || '') }} · 7 {{ T('ditët e fundit', 'days') }}: {{ pct(chart.first) }} → <b>{{ pct(chart.last) }}</b></small>
          <svg viewBox="0 0 300 112" preserveAspectRatio="none" role="img" :aria-label="T('Historiku i çmimit', 'Price history')">
            <path :d="chart.area" fill="rgba(47, 143, 106, 0.15)" />
            <path :d="chart.d" fill="none" stroke="#2f8f6a" stroke-width="2.5" vector-effect="non-scaling-stroke" />
          </svg>
          <div class="pm-ax">
            <span>{{ pct(chart.hi) }}</span><span>{{ pct(chart.lo) }}</span>
          </div>
        </div>
        <p v-else-if="histState === 'load'" class="pm-n">
          …
        </p>
        <table class="pm-t">
          <tr><th>{{ T('Rezultati', 'Outcome') }}</th><th>{{ T('Shansi', 'Chance') }}</th><th>{{ T('Si kuotë', 'As odds') }}</th><th>24h</th></tr>
          <tr v-for="o in sel.outcomes" :key="o.name">
            <td>{{ outName(o.name) }}</td><td><b>{{ pct(o.p) }}</b></td><td>{{ odds(o.p) }}</td>
            <td :class="(o.ch ?? 0) > 0 ? 'up' : (o.ch ?? 0) < 0 ? 'dn' : ''">
              {{ o.ch && Math.abs(o.ch) >= 0.005 ? `${o.ch > 0 ? '+' : ''}${Math.round(o.ch * 100)}pp` : '—' }}
            </td>
          </tr>
        </table>
        <p v-if="sel.more" class="pm-n">
          + {{ sel.more }} {{ T('rezultate të tjera me shans shumë të vogël', 'more outcomes with a very small chance') }}
        </p>
        <div class="pm-kv">
          <div><small>{{ T('Vëllimi 24h', '24h volume') }}</small><b>{{ vol(sel) }}</b></div>
          <div v-if="sel.unit === 'usd'">
            <small>{{ T('Vëllimi total', 'Total volume') }}</small><b>${{ (sel.vol / 1e6).toFixed(2) }}M</b>
          </div>
        </div>
        <details v-if="sel.desc" class="pm-d">
          <summary>{{ T('Rregullat e tregut (anglisht)', 'Market rules') }}</summary>
          <p>{{ sel.desc }}</p>
        </details>
        <div class="pm-learn">
          <DkIcon name="bulb" /> {{ T('Si ta lexosh: nëse e beson më shumë se çmimi, tregu të duket "i lirë"; nëse më pak, "i shtrenjtë". Kjo është e njëjta ide si value bets në sport: avantazh afatgjatë, jo siguri.', 'How to read it: if you believe it more than the price, the market looks "cheap"; if less, "expensive". It is the same idea as value bets in sport: a long-run edge, not certainty.') }}
        </div>
        <p class="pm-n">
          {{ T('Burimi', 'Source') }}: <a :href="sel.url" target="_blank" rel="noopener nofollow">{{ srcName(sel.src) }} ↗</a> · {{ T('lexuar', 'read at') }} {{ clock(at) }}. {{ T('Vetëm për informim; Dekrozo nuk pranon baste me para reale.', 'For information only; Dekrozo takes no real-money bets.') }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pm { max-width: 1000px; margin: 0 auto; padding-bottom: 40px; }
.pm-hero { position: relative; overflow: hidden; border-radius: 24px; padding: 20px 18px; margin-bottom: 12px; color: #fff; background: radial-gradient(120% 140% at 0% 0%, #5b4d8a 0%, #2f4a3c 60%, #1d2f26 100%); }
.pm-orb { position: absolute; right: -6px; top: -10px; font-size: 90px; opacity: 0.25; }
.pm-hero h1 { margin: 0 0 6px; font-size: 26px; }
.pm-hero p { margin: 0 0 8px; font-size: 14px; line-height: 1.5; opacity: 0.9; max-width: 640px; }
.pm-hero small { font-size: 11.5px; opacity: 0.8; }
.pm-bar input { width: 100%; box-sizing: border-box; border: 1.5px solid rgba(134, 187, 160, 0.8); border-radius: 14px; padding: 11px 14px; font-size: 16px; background: #fff; color: #1f2d26; margin-bottom: 8px; }
.pm-chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 4px; scrollbar-width: none; align-items: center; }
.pm-chips button { flex: none; border: 1.5px solid rgba(134, 187, 160, 0.7); background: #fff; color: #2f4a3c; border-radius: 999px; padding: 6px 12px; font-weight: 800; font-size: 13px; cursor: pointer; }
.pm-chips button.on { background: #2f4a3c; border-color: #2f4a3c; color: #fff; }
.pm-chips button span { opacity: 0.6; margin-left: 2px; }
.pm-sep { width: 1px; height: 22px; background: rgba(134, 187, 160, 0.6); flex: none; }
.dark .pm-chips button:not(.on), .dark .pm-c, .dark .pm-sheet { background: #24322b; color: #e3f1e9; }
.pm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 10px; margin-top: 6px; }
.pm-c { border-radius: 18px; padding: 14px; background: #fff; border: 1.5px solid rgba(134, 187, 160, 0.5); color: #1f2d26; cursor: pointer; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 4px 14px rgba(47, 74, 60, 0.06); }
.pm-ch { display: flex; gap: 10px; align-items: center; }
.pm-ch img, .pm-ic { width: 38px; height: 38px; border-radius: 10px; object-fit: cover; flex: none; background: rgba(134, 187, 160, 0.2); display: flex; align-items: center; justify-content: center; font-size: 20px; }
.pm-ch b { font-size: 14.5px; line-height: 1.3; }
.pm-ol { display: flex; justify-content: space-between; font-size: 13px; gap: 8px; }
.pm-ol span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-bar2 { height: 7px; border-radius: 99px; background: rgba(134, 187, 160, 0.2); overflow: hidden; margin-top: 3px; }
.pm-bar2 i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #7fd6a5, #2f8f6a); }
.pm-bar2 i.no { background: linear-gradient(90deg, #f0b2b2, #d64545); }
.pm-meta { display: flex; flex-wrap: wrap; gap: 8px; font-size: 11.5px; opacity: 0.85; align-items: center; margin-top: auto; }
.pm-src { font-weight: 900; font-size: 10.5px; border-radius: 99px; padding: 2px 8px; color: #fff; background: #5b4d8a; text-transform: uppercase; letter-spacing: 0.04em; }
.pm-src.kalshi { background: #1f7a5a; }
.up { color: #1f9d55; font-weight: 800; }
.dn { color: #d64545; font-weight: 800; }
.pm-more { display: block; margin: 12px auto; border: 1.5px solid #2f4a3c; background: #fff; color: #2f4a3c; border-radius: 999px; padding: 9px 18px; font-weight: 800; cursor: pointer; }
.pm-n { font-size: 12px; opacity: 0.75; line-height: 1.45; }
.pm-n button { text-decoration: underline; border: 0; background: transparent; color: inherit; font-weight: 700; cursor: pointer; }
.pm-modal { position: fixed; inset: 0; z-index: 210; background: rgba(15, 25, 20, 0.55); display: flex; align-items: flex-end; justify-content: center; }
.pm-sheet { position: relative; width: 100%; max-width: 640px; max-height: 88vh; overflow-y: auto; background: #fff; color: #1f2d26; border-radius: 24px 24px 0 0; padding: 18px 16px 30px; box-sizing: border-box; }
.pm-x { position: absolute; right: 12px; top: 12px; border: 0; background: rgba(134, 187, 160, 0.25); width: 34px; height: 34px; border-radius: 50%; font-size: 16px; cursor: pointer; color: inherit; }
.pm-sheet h2 { margin: 8px 40px 10px 0; font-size: 19px; line-height: 1.3; }
.pm-chart small { font-size: 12px; opacity: 0.8; }
.pm-chart svg { width: 100%; height: 130px; display: block; margin-top: 4px; }
.pm-ax { display: flex; justify-content: space-between; font-size: 10.5px; opacity: 0.6; }
.pm-t { width: 100%; border-collapse: collapse; font-size: 13.5px; margin: 12px 0 4px; }
.pm-t th, .pm-t td { padding: 7px 4px; text-align: right; border-bottom: 1px dashed rgba(0, 0, 0, 0.12); }
.pm-t th:first-child, .pm-t td:first-child { text-align: left; }
.pm-kv { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 10px 0; }
.pm-kv div { border-radius: 12px; padding: 8px 10px; background: rgba(134, 187, 160, 0.16); }
.pm-kv small { display: block; font-size: 11px; opacity: 0.7; }
.pm-d summary { cursor: pointer; font-weight: 800; font-size: 13px; }
.pm-d p { font-size: 12.5px; line-height: 1.5; white-space: pre-wrap; opacity: 0.85; }
.pm-learn { margin: 12px 0 8px; padding: 10px 12px; border-radius: 14px; background: #eef6f1; color: #1f3329; font-size: 13px; line-height: 1.45; }
</style>
