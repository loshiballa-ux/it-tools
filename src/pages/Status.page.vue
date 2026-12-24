<script setup lang="ts">
// Public status page: is each data source answering right now? Reads GET /api/status (cached for a minute).
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useHead } from '@vueuse/head';

useHead({ title: 'Statusi i të dhënave · Dekrozo' });
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

interface Src { ok: boolean; n?: number; ms?: number; error?: string; configured?: boolean }
type Status = Record<string, Src> & { at?: number };
const st = ref<Status | null>(null);
const failed = ref(false);
let timer: ReturnType<typeof setInterval>;

async function load() {
  try {
    const r = await fetch('/api/status');
    if (!r.ok) {
      throw new Error('x');
    }
    st.value = await r.json();
    failed.value = false;
  }
  catch {
    failed.value = true;
  }
}
onMounted(() => {
  void load();
  timer = setInterval(load, 60000);
});
onBeforeUnmount(() => clearInterval(timer));

const ROWS: { k: string; name: string; what: [string, string]; count?: [string, string] }[] = [
  { k: 'espn', name: 'ESPN', what: ['Futbolli në botë: ndeshjet, rezultatet live, kuotat kryesore', 'World football: fixtures, live scores, main odds'], count: ['ndeshje sot', 'matches today'] },
  { k: 'espnNba', name: 'ESPN · NBA, NHL, NFL', what: ['Basketbolli, hokeji dhe futbolli amerikan', 'Basketball, hockey and American football'], count: ['ndeshje NBA sot', 'NBA games today'] },
  { k: 'thesportsdb', name: 'TheSportsDB', what: ['Shqipëria, Kosova, Ballkani, Gjiri, Afrika e Veriut', 'Albania, Kosovo, the Balkans, the Gulf, North Africa'], count: ['ndeshjet e ardhshme (Kategoria Superiore)', 'upcoming (Kategoria Superiore)'] },
  { k: 'footballData', name: 'football-data.org', what: ['Rezervë për kampionatet e mëdha evropiane', 'Backup for the big European leagues'] },
  { k: 'polymarket', name: 'Polymarket', what: ['Tregjet e parashikimit', 'Prediction markets'], count: ['tregje', 'markets'] },
  { k: 'kalshi', name: 'Kalshi', what: ['Tregjet e parashikimit (SHBA)', 'Prediction markets (US)'], count: ['tregje', 'markets'] },
  { k: 'ai', name: 'Cloudflare AI', what: ['Analizat dhe shpjegimet me AI', 'AI analysis and explanations'] },
];

const rows = computed(() => ROWS.map((r) => {
  const s = st.value?.[r.k] as Src | undefined;
  const state = !s ? 'unk' : s.ok ? (r.count && s.n === 0 ? 'quiet' : 'ok') : (r.k === 'footballData' ? 'off' : 'bad');
  return { ...r, s, state };
}));
const allOk = computed(() => rows.value.every(r => r.state !== 'bad'));
const when = computed(() => (st.value?.at ? new Date(st.value.at).toLocaleTimeString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { hour: '2-digit', minute: '2-digit' }) : ''));
const LABEL: Record<string, [string, string]> = {
  ok: ['Punon', 'Working'],
  quiet: ['Punon · asgjë sot', 'Working · nothing today'],
  bad: ['Nuk përgjigjet', 'Not answering'],
  off: ['Jo aktiv', 'Not enabled'],
  unk: ['…', '…'],
};
</script>

<template>
  <div class="st">
    <h1>{{ T('Statusi i të dhënave', 'Data status') }}</h1>
    <p class="st-sub">
      {{ T('Nga vijnë ndeshjet, kuotat dhe tregjet e Dekrozo, dhe nëse po përgjigjen tani. Rifreskohet çdo minutë.', 'Where Dekrozo\'s matches, odds and markets come from, and whether they are answering now. Refreshes every minute.') }}
    </p>
    <div v-if="st" class="st-all" :class="allOk ? 'ok' : 'bad'">
      {{ allOk ? T('Të gjitha burimet punojnë', 'All sources are working') : T('Disa burime kanë probleme: disa faqe mund të jenë bosh për pak kohë', 'Some sources have problems: some pages may be empty for a while') }}
      <small v-if="when"> · {{ T('kontrolluar', 'checked') }} {{ when }}</small>
    </div>
    <p v-if="failed" class="st-all bad">
      {{ T('Statusi nuk u lexua. Provo përsëri pas pak.', 'Could not read the status. Try again shortly.') }}
    </p>
    <div class="st-list">
      <div v-for="r in rows" :key="r.k" class="st-row">
        <span class="st-dot" :class="r.state" />
        <div class="st-main">
          <b>{{ r.name }}</b>
          <small>{{ T(...r.what) }}</small>
        </div>
        <div class="st-r">
          <span class="st-lab" :class="r.state">{{ T(...LABEL[r.state]) }}</span>
          <small v-if="r.count && r.s?.ok">{{ r.s.n }} {{ T(...r.count) }}</small>
        </div>
      </div>
    </div>
    <p class="st-note">
      {{ T('Ditët e festave dhe pushimet ndërkombëtare kanë pak ndeshje: atëherë faqja e rezultateve shfaq ditët në vijim.', 'Holidays and international breaks have few matches: then the scores page shows the following days.') }}
    </p>
  </div>
</template>

<style scoped>
.st { max-width: 760px; margin: 0 auto; padding: 8px 4px 40px; }
.st h1 { margin: 0; font-size: 28px; }
.st-sub { opacity: 0.75; margin: 4px 0 16px; }
.st-all { border-radius: 12px; padding: 12px 14px; font-weight: 700; margin-bottom: 14px; }
.st-all.ok { background: rgba(18, 145, 107, 0.1); border: 1px solid rgba(18, 145, 107, 0.35); }
.st-all.bad { background: rgba(192, 57, 43, 0.08); border: 1px solid rgba(192, 57, 43, 0.35); }
.st-all small { font-weight: 500; opacity: 0.7; }
.st-list { border: 1px solid var(--dk-line, #e5e9f0); background: var(--dk-surface, #fff); border-radius: 14px; overflow: hidden; }
.st-row { display: flex; align-items: center; gap: 12px; padding: 13px 16px; }
.st-row + .st-row { border-top: 1px solid var(--dk-line, #e5e9f0); }
.st-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: #9aa8b8; }
.st-dot.ok { background: #12916b; }
.st-dot.quiet { background: #d4a017; }
.st-dot.bad { background: #c0392b; }
.st-main { flex: 1; min-width: 0; }
.st-main b { display: block; }
.st-main small, .st-r small { opacity: 0.7; font-size: 12.5px; }
.st-r { text-align: right; }
.st-r small { display: block; }
.st-lab { font-weight: 700; font-size: 13px; }
.st-lab.ok { color: #0c7a5a; }
.st-lab.bad { color: #b03a2e; }
.dark .st-lab.ok { color: #4fd1a5; }
.dark .st-lab.bad { color: #f08b80; }
.st-note { font-size: 13px; opacity: 0.7; margin-top: 14px; }
</style>
