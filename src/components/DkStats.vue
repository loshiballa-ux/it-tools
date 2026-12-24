<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { eur, getJson, pickText, postJson } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';

interface Lesson { sq: string; en: string }
interface Recent { id: string; status: string; stake: number; payout: number; odds: number; legs: { home: string; away: string; lab: { en: string; sq: string } | null; pick: string; line: number | null; res: string | null }[]; lesson: Lesson[] }
interface Insight { id: string; level: string; sq: string; en: string }
interface Stats { settled: number; open: number; won: number; lost: number; staked: number; returned: number; net: number; hit: number; roi: number; avgOdds: number; avgLegs: number; biggest: number; streak: number; bestWin: number; bestLoss: number; chase: number; curve: number[]; byType: { k: string; n: number; won: number; staked: number; net: number }[]; byMarket: { k: string; n: number; won: number }[]; byOdds: { k: string; n: number; won: number }[]; insights: Insight[] }

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const en = () => locale.value === 'en';
const stats = ref<Stats | null>(null);
const recent = ref<Recent[]>([]);
const state = ref<'load' | 'ok' | 'err'>('load');
const ai = ref<Record<string, string | null>>({});
const aiBusy = ref('');

const MK: Record<string, [string, string]> = {
  '1x2': ['Rezultati 1X2', 'Match result 1X2'],
  'goals': ['Gola (total)', 'Goals (totals)'],
  'handicap': ['Handikap', 'Handicap'],
  'chance': ['Shansa e dyfishtë', 'Double chance / DNB'],
  'btts': ['Të dyja shënojnë', 'Both teams to score'],
  'score': ['Rezultati i saktë', 'Correct score'],
  'other': ['Të tjera', 'Other'],
  'combo': ['Bet builder', 'Bet builder'],
};
const mkName = (k: string) => (MK[k] ? (en() ? MK[k][1] : MK[k][0]) : k);
const TYPE: Record<string, [string, string]> = { single: ['Single (1 ndeshje)', 'Singles (1 match)'], small: ['Multi 2–3', 'Multi 2–3'], long: ['Multi 4+', 'Multi 4+'] };
const BAND: Record<string, [string, string]> = { low: ['Kuota nën 1.50', 'Odds under 1.50'], mid: ['1.50 – 2.49', '1.50 – 2.49'], high: ['2.50 – 3.99', '2.50 – 3.99'], long: ['4.00 e lart', '4.00 and up'] };
const pctOf = (w: number, n: number) => (n ? Math.round((w / n) * 100) : 0);

const path = computed(() => {
  const c = stats.value?.curve || [];
  if (c.length < 2) {
    return '';
  }
  const lo = Math.min(0, ...c);
  const hi = Math.max(0, ...c);
  const span = hi - lo || 1;
  const pts = c.map((v, i) => `${((i / (c.length - 1)) * 300).toFixed(1)},${(70 - ((v - lo) / span) * 64 - 3).toFixed(1)}`);
  return `M${pts.join(' L')}`;
});
const zeroY = computed(() => {
  const c = stats.value?.curve || [];
  const lo = Math.min(0, ...c);
  const hi = Math.max(0, ...c);
  return (70 - ((0 - lo) / (hi - lo || 1)) * 64 - 3).toFixed(1);
});

async function load() {
  const d = await getJson<{ stats: Stats; recent: Recent[] }>('/api/bets/stats');
  if (!d) {
    state.value = 'err';
    return;
  }
  stats.value = d.stats;
  recent.value = d.recent;
  state.value = 'ok';
}
async function explain(id: string) {
  aiBusy.value = id;
  const r = await postJson('/api/bets/coach', { id, lang: en() ? 'en' : 'sq' });
  aiBusy.value = '';
  ai.value = { ...ai.value, [id]: r.ok && r.data?.text ? String(r.data.text) : '' };
}
const legName = (l: Recent['legs'][number]) => (l.lab ? (en() ? l.lab.en : l.lab.sq) : pickText({ pick: l.pick, home: l.home, away: l.away, line: l.line }, en()));
onMounted(load);
</script>

<template>
  <div class="st">
    <p v-if="state === 'err'" class="st-n">
      {{ T('Statistikat nuk u ngarkuan.', 'Could not load statistics.') }}
      <button type="button" @click="load">
        {{ T('Provo', 'Retry') }}
      </button>
    </p>
    <p v-else-if="state === 'load'" class="st-n">
      …
    </p>
    <template v-else-if="stats">
      <p v-if="!stats.settled" class="st-n">
        {{ T('Ende nuk ke kupona të mbyllur. Statistikat shfaqen pasi mbarojnë ndeshjet e para.', 'You have no closed tickets yet. Statistics appear once your first matches finish.') }}
      </p>
      <template v-else>
        <div class="st-g">
          <div><small>{{ T('Fitim/humbje', 'Profit / loss') }}</small><b :class="stats.net >= 0 ? 'up' : 'dn'">{{ stats.net >= 0 ? '+' : '−' }}{{ eur(Math.abs(stats.net)) }}</b></div>
          <div><small>ROI</small><b :class="stats.roi >= 0 ? 'up' : 'dn'">{{ stats.roi }}%</b></div>
          <div><small>{{ T('Kupona të fituar', 'Tickets won') }}</small><b>{{ stats.hit }}%</b></div>
          <div><small>{{ T('Kuota mesatare', 'Average odds') }}</small><b>{{ stats.avgOdds.toFixed(2) }}</b></div>
          <div><small>{{ T('Fitorja më e madhe', 'Biggest win') }}</small><b>{{ eur(stats.biggest) }}</b></div>
          <div><small>{{ T('Seri', 'Streak') }}</small><b><DkIcon :name="stats.streak > 0 ? 'flame' : 'snowflake'" /> {{ Math.abs(stats.streak) }}</b></div>
        </div>
        <div v-if="path" class="st-c">
          <small>{{ T('Kurba e fitimit (kupon pas kuponi)', 'Profit curve (ticket by ticket)') }}</small>
          <svg viewBox="0 0 300 70" preserveAspectRatio="none" role="img" :aria-label="T('Kurba e fitimit', 'Profit curve')">
            <line x1="0" x2="300" :y1="zeroY" :y2="zeroY" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="4 4" />
            <path :d="path" fill="none" :stroke="stats.net >= 0 ? '#12916b' : '#d64545'" stroke-width="2.5" vector-effect="non-scaling-stroke" />
          </svg>
        </div>
        <div v-for="i in stats.insights" :key="i.id" class="st-i" :class="i.level">
          {{ en() ? i.en : i.sq }}
        </div>
        <h4>{{ T('Sipas llojit të kuponit', 'By ticket type') }}</h4>
        <div v-for="x in stats.byType.filter(v => v.n)" :key="x.k" class="st-r">
          <span>{{ en() ? TYPE[x.k][1] : TYPE[x.k][0] }} · {{ x.n }}</span><span>{{ pctOf(x.won, x.n) }}% · <b :class="x.net >= 0 ? 'up' : 'dn'">{{ x.net >= 0 ? '+' : '−' }}{{ eur(Math.abs(x.net)) }}</b></span>
        </div>
        <h4>{{ T('Sipas tregut (zgjedhje)', 'By market (selections)') }}</h4>
        <div v-for="x in stats.byMarket" :key="x.k" class="st-r">
          <span>{{ mkName(x.k) }} · {{ x.n }}</span><span>{{ pctOf(x.won, x.n) }}% {{ T('fituar', 'won') }}</span>
        </div>
        <h4>{{ T('Sipas kuotës', 'By odds') }}</h4>
        <div v-for="x in stats.byOdds.filter(v => v.n)" :key="x.k" class="st-r">
          <span>{{ en() ? BAND[x.k][1] : BAND[x.k][0] }} · {{ x.n }}</span><span>{{ pctOf(x.won, x.n) }}% {{ T('fituar', 'won') }}</span>
        </div>
        <h4>{{ T('Mësime nga kuponët e fundit', 'Lessons from your latest tickets') }}</h4>
        <div v-for="r in recent" :key="r.id" class="st-t" :class="r.status">
          <div class="st-th">
            <b>{{ r.legs.length > 1 ? `Multi · ${r.legs.length}` : 'Single' }} · {{ r.odds.toFixed(2) }}</b>
            <span>{{ r.status === 'lost' ? `−${eur(r.stake)}` : `+${eur(r.payout - r.stake)}` }}</span>
          </div>
          <div v-for="(l, k) in r.legs" :key="k" class="st-l">
            {{ r.legs[k].res === 'won' ? '✓' : r.legs[k].res === 'lost' ? '✗' : '↩' }} {{ l.home }} – {{ l.away }}: {{ legName(l) }}
          </div>
          <ul>
            <li v-for="(b, k) in r.lesson" :key="k">
              {{ en() ? b.en : b.sq }}
            </li>
          </ul>
          <button v-if="ai[r.id] === undefined" type="button" class="st-ai" :disabled="aiBusy === r.id" @click="explain(r.id)">
            <DkIcon name="robot" /> {{ T('Shpjego me AI', 'Explain with AI') }}
          </button>
          <p v-else-if="ai[r.id]" class="st-aitx">
            <DkIcon name="robot" /> {{ ai[r.id] }}
          </p>
          <p v-else class="st-n">
            {{ T('Shpjegimi me AI nuk është i disponueshëm tani.', 'AI explanation is not available right now.') }}
          </p>
        </div>
        <p class="st-n">
          {{ T('Të gjitha janë para virtuale. Statistikat të mësojnë të vëzhgosh sjelljen tënde, jo të parashikosh të ardhmen.', 'All of this is play money. Stats help you watch your own behaviour, they do not predict the future.') }}
        </p>
      </template>
    </template>
  </div>
</template>

<style scoped>
.st-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
.st-g div { border-radius: 14px; padding: 8px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.6); text-align: center; }
.dark .st-g div, .dark .st-t { background: #26303e; }
.st-g small { display: block; font-size: 11px; opacity: 0.7; }
.st-g b { font-size: 17px; }
.up { color: #12916b; }
.dn { color: #d64545; }
.st-c { margin-bottom: 12px; }
.st-c small { opacity: 0.7; font-size: 12px; }
.st-c svg { width: 100%; height: 80px; display: block; color: inherit; }
.st-i { border-radius: 12px; padding: 9px 12px; margin-bottom: 8px; font-size: 13px; line-height: 1.4; background: #e7ebf0; color: #1a2638; }
.st-i.warn { background: #fff0cf; color: #5c3d00; }
h4 { margin: 14px 0 6px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.75; }
.st-r { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-bottom: 1px dashed rgba(0, 0, 0, 0.15); font-size: 14px; }
.st-t { border-radius: 14px; padding: 10px; margin-bottom: 10px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.5); }
.st-th { display: flex; justify-content: space-between; font-size: 14px; }
.st-l { font-size: 12.5px; opacity: 0.85; margin-top: 3px; }
.st-t ul { margin: 8px 0 0; padding-left: 18px; font-size: 13px; line-height: 1.4; }
.st-ai { margin-top: 8px; border: 1.5px solid #455978; border-radius: 999px; padding: 6px 12px; font-weight: 800; cursor: pointer; background: #273852; color: #fff; }
.st-ai:disabled { opacity: 0.5; }
.st-aitx { font-size: 13px; line-height: 1.45; margin: 8px 0 0; padding: 8px 10px; border-radius: 10px; background: #e7ebf0; color: #1a2638; white-space: pre-wrap; }
.st-n { font-size: 12px; opacity: 0.75; line-height: 1.4; }
.st-n button { text-decoration: underline; border: 0; background: transparent; color: inherit; cursor: pointer; font-weight: 700; }
</style>
