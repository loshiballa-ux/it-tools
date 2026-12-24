<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DkLabBar from '../../components/DkLabBar.vue';
import { askAi, goalsDist, keyLabel, kickoff, lab, matchOf, pct, scoreGrid, shortKey, sportsLink } from '../../utils/dk-lab';

const { locale } = useI18n();
const route = useRoute();
const router = useRouter();
const en = () => locale.value === 'en';
const T = (sq: string, en2: string) => (locale.value === 'en' ? en2 : sq);
const sel = ref(String(route.query.id || ''));
const q = ref('');
const ai = ref('');
const aiBusy = ref(false);

const m = computed(() => matchOf(sel.value));
const options = computed(() => {
  const s = q.value.trim().toLowerCase();
  const list = lab.value?.matches || [];
  return (s ? list.filter(x => `${x.home} ${x.away} ${x.league}`.toLowerCase().includes(s)) : [...list].sort((a, b) => b.books - a.books || b.picks.length - a.picks.length)).slice(0, 24);
});
watch(sel, (v) => {
  ai.value = '';
  void router.replace({ query: v ? { id: v } : {} });
});
const KEYS = ['1', 'X', '2', 'O', 'U', 'BTTS_Y', 'BTTS_N'];
const rows = computed(() => (m.value
  ? KEYS.filter(k => m.value!.dk[k]).map((k) => {
    const p = m.value!.dk[k];
    const b = m.value!.best[k];
    return { k, p, fair: 1 / p, best: b?.odds || 0, bm: b?.bm || '', ev: b ? p * b.odds - 1 : null };
  })
  : []));
const heat = computed(() => (m.value ? scoreGrid(m.value.xg.h, m.value.xg.a, 5) : []));
const heatMax = computed(() => Math.max(0.0001, ...heat.value.flat()));
const tops = computed(() => {
  const out: { s: string; p: number }[] = [];
  heat.value.forEach((r, i) => r.forEach((p, j) => out.push({ s: `${i}-${j}`, p })));
  return out.sort((a, b) => b.p - a.p).slice(0, 4);
});
const dist = computed(() => (m.value ? goalsDist(m.value.xg.h, m.value.xg.a) : []));
const triple = computed(() => {
  const x = m.value;
  if (!x) {
    return [];
  }
  const out = [{ n: T('Tregu (pa marzh)', 'Market (no margin)'), p: [x.fair['1'], x.fair.X, x.fair['2']] }];
  if (x.model) {
    out.push({ n: T('Modeli i tabelës', 'Table model'), p: [x.model.p['1'], x.model.p.X, x.model.p['2']] });
  }
  out.push({ n: 'Dekrozo', p: [x.dk['1'], x.dk.X, x.dk['2']] });
  return out;
});
async function analyse() {
  if (!m.value) {
    return;
  }
  aiBusy.value = true;
  const r = await askAi(m.value.id, en());
  aiBusy.value = false;
  ai.value = r.text || (r.reason === 'limit' ? T('Ke arritur limitin ditor të AI.', 'Daily AI limit reached.') : r.reason === 'noai' ? T('AI nuk është aktiv në server.', 'AI is not enabled on the server.') : T('AI nuk u përgjigj, provo përsëri.', 'AI did not answer, try again.'));
}
</script>

<template>
  <div class="lab">
    <DkLabBar icon="chart" :title="T('Analizuesi i ndeshjeve', 'Match analyzer')" :sub="T('Zgjidh një ndeshje: probabilitetet e drejta, modeli, golat e pritur, rezultatet më të mundshme, kuotat e çdo bookmaker-i dhe analiza me AI.', 'Pick a match: fair probabilities, the model, expected goals, likeliest scores, every bookmaker\'s price and an AI analysis.')" />

    <div class="card">
      <input v-model="q" class="inp" type="search" :placeholder="T('Kërko skuadër ose kampionat…', 'Search team or league…')">
      <div class="ma-list">
        <button v-for="x in options" :key="x.id" type="button" class="ma-o" :class="{ on: sel === x.id }" @click="sel = x.id">
          <b>{{ x.home }} – {{ x.away }}</b>
          <small>{{ x.league }} · {{ kickoff(x.date, en()) }} · {{ x.books }} bm<template v-if="x.picks.length"> · <DkIcon name="diamond" /> {{ x.picks.length }}</template></small>
        </button>
        <p v-if="lab && !options.length" class="muted">
          {{ T('Asnjë ndeshje.', 'No match.') }}
        </p>
      </div>
    </div>

    <template v-if="m">
      <div class="card ma-h">
        <div class="row sp">
          <span class="muted">{{ m.league }} · {{ kickoff(m.date, en()) }}</span>
          <span class="badge" :class="m.conf">{{ m.books }} bookmaker · {{ m.model ? T('me model', 'with model') : T('pa model', 'no model') }}</span>
        </div>
        <div class="ma-t">
          <span>{{ m.home }}</span><b>{{ m.xg.h.toFixed(2) }} : {{ m.xg.a.toFixed(2) }}</b><span>{{ m.away }}</span>
        </div>
        <p class="muted" style="text-align: center">
          {{ T('Golat e pritur (xG nga tregu + modeli)', 'Expected goals (xG from market + model)') }}
        </p>
        <div class="row">
          <button type="button" class="btn gold" :disabled="aiBusy" @click="analyse">
            <DkIcon name="robot" /> {{ aiBusy ? T('AI po analizon…', 'AI is analysing…') : T('Analiza me AI', 'AI analysis') }}
          </button>
          <button type="button" class="btn pri" @click="router.push(sportsLink(m))">
            <DkIcon name="ticket" /> {{ T('Provo me para virtuale', 'Try with play money') }}
          </button>
        </div>
        <div v-if="ai" class="ai">
          {{ ai }}
        </div>
      </div>

      <div class="card">
        <h3><DkIcon name="target" /> {{ T('Probabilitetet 1 X 2', 'Probabilities 1 X 2') }}</h3>
        <div v-for="t in triple" :key="t.n" class="ma-tr">
          <small>{{ t.n }}</small>
          <div class="ma-st">
            <i :style="{ flex: t.p[0] }">{{ pct(t.p[0], 0) }}</i><i :style="{ flex: t.p[1] }">{{ pct(t.p[1], 0) }}</i><i :style="{ flex: t.p[2] }">{{ pct(t.p[2], 0) }}</i>
          </div>
        </div>
        <p class="muted">
          1 = {{ m.home }} · X = {{ T('barazim', 'draw') }} · 2 = {{ m.away }}
        </p>
      </div>

      <div class="card">
        <h3><DkIcon name="cash" /> {{ T('Kuota e drejtë kundër kuotës më të mirë', 'Fair odds vs best price') }}</h3>
        <div class="scroll">
          <table class="tbl">
            <tr><th>{{ T('Zgjedhja', 'Selection') }}</th><th>{{ T('Shansi', 'Chance') }}</th><th>{{ T('E drejtë', 'Fair') }}</th><th>{{ T('Më e mira', 'Best') }}</th><th>EV</th></tr>
            <tr v-for="r in rows" :key="r.k">
              <td>{{ keyLabel(r.k, m, en()) }}</td><td>{{ pct(r.p, 0) }}</td><td>{{ r.fair.toFixed(2) }}</td>
              <td>{{ r.best ? r.best.toFixed(2) : '—' }} <small class="muted">{{ r.bm }}</small></td>
              <td :class="r.ev === null ? '' : r.ev > 0.02 ? 'best' : r.ev < 0 ? 'dn' : ''">
                {{ r.ev === null ? '—' : `${r.ev > 0 ? '+' : ''}${(r.ev * 100).toFixed(1)}%` }}
              </td>
            </tr>
          </table>
        </div>
      </div>

      <div class="card">
        <h3><DkIcon name="flame" /> {{ T('Rezultati i saktë', 'Correct score') }}</h3>
        <div class="ma-hm">
          <span />
          <span v-for="j in 6" :key="`h${j}`" class="ma-ax">{{ j - 1 }}</span>
          <template v-for="(r, i) in heat" :key="i">
            <span class="ma-ax">{{ i }}</span>
            <span v-for="(p, j) in r" :key="j" class="ma-c" :style="{ background: `rgba(18, 145, 107, ${0.08 + 0.92 * p / heatMax})`, color: p / heatMax > 0.55 ? '#fff' : 'inherit' }">{{ (p * 100).toFixed(p < 0.1 ? 1 : 0) }}</span>
          </template>
        </div>
        <p class="muted">
          {{ T('Rreshtat: golat e', 'Rows: goals of') }} {{ m.home }} · {{ T('kolonat', 'columns') }}: {{ m.away }} · {{ T('Më të mundshmet', 'Likeliest') }}: <b v-for="t in tops" :key="t.s">{{ t.s }} ({{ pct(t.p, 0) }}) </b>
        </p>
        <h3 style="margin-top: 12px">
          <DkIcon name="football" /> {{ T('Gola gjithsej', 'Total goals') }}
        </h3>
        <div class="ma-gd">
          <div v-for="(p, i) in dist" :key="i">
            <i :style="{ height: `${Math.max(4, p / Math.max(...dist) * 80)}px` }" />
            <b>{{ i === 6 ? '6+' : i }}</b><small>{{ pct(p, 0) }}</small>
          </div>
        </div>
      </div>

      <div class="card">
        <h3><DkIcon name="bank" /> {{ T('Kuotat e çdo bookmaker-i', 'Every bookmaker\'s price') }}</h3>
        <div class="scroll">
          <table class="tbl">
            <tr>
              <th>Bookmaker</th><th v-for="k in KEYS" :key="k">
                {{ shortKey(k) }}
              </th>
            </tr>
            <tr v-for="b in m.table" :key="b.name">
              <td>{{ b.name }}</td>
              <td v-for="k in KEYS" :key="k" :class="{ best: b.o[k] && m.best[k] && b.o[k] === m.best[k].odds && m.books > 1 }">
                {{ b.o[k] ? b.o[k].toFixed(2) : '—' }}
              </td>
            </tr>
          </table>
        </div>
        <p v-if="m.books < 2" class="muted">
          {{ T('Vetëm një bookmaker për këtë ndeshje tani.', 'Only one bookmaker for this match right now.') }}
        </p>
      </div>
    </template>
    <p v-else-if="lab" class="card muted">
      {{ T('Zgjidh një ndeshje nga lista më lart.', 'Pick a match from the list above.') }}
    </p>
    <p class="note">
      {{ T('Probabilitetet janë vlerësime statistikore nga kuotat dhe tabela, jo siguri. Në Dekrozo luhet vetëm me para virtuale. 18+.', 'Probabilities are statistical estimates from prices and the table, not certainties. Dekrozo uses play money only. 18+.') }}
    </p>
  </div>
</template>

<style scoped src="../../utils/dk-lab.css"></style>

<style scoped>
.ma-list { display: grid; gap: 6px; margin-top: 8px; max-height: 260px; overflow-y: auto; }
.ma-o { text-align: left; border: 1.5px solid rgba(148, 163, 184, 0.5); border-radius: 12px; padding: 8px 10px; background: transparent; color: inherit; cursor: pointer; }
.ma-o.on { border-color: #0f8664; background: rgba(18, 145, 107, 0.12); }
.ma-o small { display: block; opacity: 0.7; font-size: 11.5px; }
.ma-t { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; margin: 12px 0 2px; font-weight: 900; font-size: 16px; }
.ma-t span:last-child { text-align: right; }
.ma-t b { font-size: 26px; padding: 4px 12px; border-radius: 14px; background: #273852; color: #fff; }
.ma-tr { margin-bottom: 8px; }
.ma-tr small { font-size: 12px; opacity: 0.75; }
.ma-st { display: flex; height: 26px; border-radius: 10px; overflow: hidden; font-size: 12px; font-weight: 900; }
.ma-st i { font-style: normal; display: flex; align-items: center; justify-content: center; color: #fff; min-width: 34px; }
.ma-st i:nth-child(1) { background: #0f8664; }
.ma-st i:nth-child(2) { background: #9b9fa5; }
.ma-st i:nth-child(3) { background: #4a7bd0; }
.ma-hm { display: grid; grid-template-columns: 22px repeat(6, 1fr); gap: 3px; font-size: 12px; }
.ma-c { text-align: center; padding: 8px 0; border-radius: 6px; font-weight: 800; }
.ma-ax { text-align: center; opacity: 0.6; font-weight: 800; align-self: center; }
.ma-gd { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; align-items: end; text-align: center; }
.ma-gd i { display: block; border-radius: 6px 6px 2px 2px; background: linear-gradient(180deg, #7fd6a5, #0f8664); margin: 0 auto 4px; width: 70%; }
.ma-gd b { display: block; font-size: 13px; }
.ma-gd small { font-size: 10.5px; opacity: 0.7; }
</style>
