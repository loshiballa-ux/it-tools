<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import DkIcon from './DkIcon.vue';

interface Side { name: string; score: string; logo?: string }
interface LiveM { id: string; date: string; state: string; clock: string; detail: string; league?: string; lid?: string; country?: string; sport?: string; sets?: string; home: Side; away: Side; [k: string]: unknown }

const emit = defineEmits<{ (e: 'open', m: LiveM): void; (e: 'count', n: number): void }>();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const list = ref<LiveM[]>([]);
const counts = ref<Record<string, number>>({});
const state = ref<'load' | 'ok' | 'err'>('load');
const partial = ref(false);
const at = ref(0);
const sport = ref('all');
const q = ref('');
let timer: ReturnType<typeof setInterval>;

const SPORTS: [string, string, string, string][] = [
  ['all', 'live', 'Të gjitha', 'All'], ['football', 'football', 'Futboll', 'Football'], ['basketball', 'basketball', 'Basketboll', 'Basketball'],
  ['tennis', 'tennis', 'Tenis', 'Tennis'], ['hockey', 'hockey', 'Hokej', 'Hockey'], ['american-football', 'american-football', 'NFL', 'NFL'],
];
const icon = (s?: string) => (SPORTS.find(x => x[0] === s)?.[1] || 'football');
async function load() {
  try {
    const r = await fetch('/api/live?all=1');
    if (!r.ok) {
      throw new Error(String(r.status));
    }
    const d = await r.json();
    list.value = Array.isArray(d.matches) ? d.matches : [];
    counts.value = d.counts || {};
    partial.value = !!d.partial;
    at.value = Date.now();
    state.value = 'ok';
    emit('count', list.value.length);
  }
  catch {
    if (!list.value.length) {
      state.value = 'err';
    }
  }
}
const shown = computed(() => {
  const s = q.value.trim().toLowerCase();
  return list.value.filter(m => (sport.value === 'all' || m.sport === sport.value) && (!s || `${m.home.name} ${m.away.name} ${m.league || ''} ${m.country || ''}`.toLowerCase().includes(s)));
});
const groups = computed(() => {
  const g: { key: string; name: string; sport?: string; list: LiveM[] }[] = [];
  for (const m of shown.value) {
    const key = `${m.sport}|${m.league || ''}`;
    let x = g.find(y => y.key === key);
    if (!x) {
      x = { key, name: `${m.league || ''}${m.country && !(m.league || '').includes(m.country) ? ` · ${m.country}` : ''}`, sport: m.sport, list: [] };
      g.push(x);
    }
    x.list.push(m);
  }
  return g;
});
const minute = (m: LiveM) => m.detail || m.clock || 'LIVE';
const canOpen = (m: LiveM) => m.sport !== 'tennis' && /^\d+$/.test(m.id);
onMounted(() => {
  void load();
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      void load();
    }
  }, 20000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="lv">
    <div class="lv-top">
      <b><i class="lv-pulse" /> {{ list.length }} {{ T('ndeshje LIVE tani', 'matches LIVE now') }}</b>
      <small>{{ T('rifreskohet çdo 20 sek', 'refreshes every 20 s') }}</small>
    </div>
    <div class="lv-chips">
      <button v-for="s in SPORTS.filter(x => x[0] === 'all' || counts[x[0]])" :key="s[0]" type="button" :class="{ on: sport === s[0] }" @click="sport = s[0]">
        <DkIcon :name="s[1]" /> {{ locale === 'en' ? s[3] : s[2] }} <span>{{ s[0] === 'all' ? list.length : counts[s[0]] }}</span>
      </button>
    </div>
    <input v-model="q" class="lv-q" type="search" :placeholder="T('Kërko skuadër, lojtar ose kampionat…', 'Search team, player or league…')">
    <p v-if="state === 'load'" class="lv-n">
      …
    </p>
    <p v-else-if="state === 'err'" class="lv-n">
      {{ T('Ndeshjet live nuk u ngarkuan. Provo përsëri pas pak.', 'Could not load live matches. Try again shortly.') }}
      <button type="button" @click="load">
        {{ T('Provo', 'Retry') }}
      </button>
    </p>
    <p v-else-if="!list.length" class="lv-n">
      {{ T('Asnjë ndeshje nuk po luhet tani. Shiko te Rezultate se çfarë fillon së shpejti.', 'No match is being played right now. Check Scores for what starts soon.') }}
    </p>
    <div v-for="g in groups" :key="g.key" class="lv-g">
      <h4><DkIcon :name="icon(g.sport)" /> {{ g.name }} <span>{{ g.list.length }}</span></h4>
      <div v-for="m in g.list" :key="`${m.lid}-${m.id}`" class="lv-m" :class="{ click: canOpen(m) }" role="button" :tabindex="canOpen(m) ? 0 : -1" @click="canOpen(m) && emit('open', m)" @keydown.enter="canOpen(m) && emit('open', m)">
        <span class="lv-min">{{ minute(m) }}</span>
        <div class="lv-t">
          <div><img v-if="m.home.logo" :src="m.home.logo" alt="" loading="lazy"><span>{{ m.home.name }}</span><b>{{ m.home.score }}</b></div>
          <div><img v-if="m.away.logo" :src="m.away.logo" alt="" loading="lazy"><span>{{ m.away.name }}</span><b>{{ m.away.score }}</b></div>
          <small v-if="m.sets">{{ m.sets }}</small>
        </div>
      </div>
    </div>
    <p v-if="partial" class="lv-n">
      {{ T('Disa burime nuk u përgjigjën tani; lista mund të mos jetë e plotë.', 'Some sources did not answer right now; the list may be incomplete.') }}
    </p>
    <p class="lv-n">
      {{ T('Burimi: ESPN (futboll nga të gjitha vendet që mbulon, NBA, NHL, NFL, tenis ATP/WTA). Kampionatet e Shqipërisë, Kroacisë, Serbisë dhe Polonisë vijnë nga një burim tjetër pa rezultate live.', 'Source: ESPN (football from every country it covers, NBA, NHL, NFL, ATP/WTA tennis). The Albanian, Croatian, Serbian and Polish leagues come from another source without live scores.') }}
    </p>
  </div>
</template>

<style scoped>
.lv-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.lv-top b { font-size: 17px; display: flex; align-items: center; gap: 8px; }
.lv-top small { opacity: 0.65; font-size: 11.5px; }
.lv-pulse { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #e53935; box-shadow: 0 0 0 0 rgba(229, 57, 53, 0.6); animation: lvp 1.5s infinite; }
@keyframes lvp { 70% { box-shadow: 0 0 0 9px rgba(229, 57, 53, 0); } 100% { box-shadow: 0 0 0 0 rgba(229, 57, 53, 0); } }
.lv-chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 8px; }
.lv-chips button { flex: none; border: 1.5px solid rgba(148, 163, 184, 0.7); background: #fff; color: #273852; border-radius: 999px; padding: 6px 12px; font-weight: 800; font-size: 13px; cursor: pointer; }
.lv-chips button.on { background: #c62828; border-color: #c62828; color: #fff; }
.lv-chips span { opacity: 0.7; margin-left: 2px; }
.lv-q { width: 100%; box-sizing: border-box; border: 1.5px solid rgba(148, 163, 184, 0.8); border-radius: 12px; padding: 9px 12px; font-size: 16px; margin-bottom: 10px; background: #fff; color: #1c2430; }
.lv-g h4 { margin: 14px 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.03em; opacity: 0.8; display: flex; gap: 6px; }
.lv-g h4 span { margin-left: auto; opacity: 0.6; }
.lv-m { display: flex; gap: 10px; align-items: center; padding: 10px; margin-bottom: 6px; border-radius: 14px; background: #fff; border: 1.5px solid rgba(229, 57, 53, 0.25); }
.dark .lv-m, .dark .lv-chips button:not(.on) { background: #26303e; color: #e4e9f0; }
.lv-m.click { cursor: pointer; }
.lv-min { flex: none; min-width: 52px; text-align: center; font-weight: 900; font-size: 12px; color: #c62828; background: rgba(229, 57, 53, 0.1); border-radius: 8px; padding: 6px 4px; }
.lv-t { flex: 1; min-width: 0; }
.lv-t div { display: flex; align-items: center; gap: 6px; font-size: 14px; }
.lv-t img { width: 18px; height: 18px; object-fit: contain; }
.lv-t span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lv-t b { font-size: 16px; }
.lv-t small { opacity: 0.7; font-size: 11.5px; }
.lv-n { font-size: 12px; opacity: 0.75; line-height: 1.4; }
.lv-n button { text-decoration: underline; border: 0; background: transparent; color: inherit; cursor: pointer; font-weight: 700; }
</style>
