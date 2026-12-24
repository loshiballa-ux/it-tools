<script setup lang="ts">
import { computed, ref } from 'vue';
import DkLabBar from '../../components/DkLabBar.vue';
import type { LabMarket } from '../../utils/dk-lab';
import { MARKET_NAME, kickoff, lab, matchOf, money, pct, shortKey } from '../../utils/dk-lab';

const { locale } = useI18n();
const en = () => locale.value === 'en';
const T = (sq: string, en2: string) => (locale.value === 'en' ? en2 : sq);

interface Leg { name: string; odds: string; bm: string }
const legs = ref<Leg[]>([{ name: '1', odds: '2.10', bm: '' }, { name: '2', odds: '2.05', bm: '' }]);
const total = ref('100');
const round = ref(0);
const picked = ref('');
const mName = (m: string) => (MARKET_NAME[m] ? (en() ? MARKET_NAME[m][1] : MARKET_NAME[m][0]) : m);

function useMarket(k: LabMarket) {
  picked.value = `${k.id}${k.market}`;
  legs.value = k.legs.map(l => ({ name: shortKey(l.key), odds: l.odds.toFixed(2), bm: l.bm }));
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}
const calc = computed(() => {
  const o = legs.value.map(l => Number(String(l.odds).replace(',', '.')));
  const S = Number(String(total.value).replace(',', '.'));
  if (o.some(x => !(x > 1)) || !(S > 0)) {
    return null;
  }
  const inv = o.reduce((s, x) => s + 1 / x, 0);
  const stakes = o.map((x) => {
    const raw = S * (1 / x) / inv;
    return round.value ? Math.max(round.value, Math.round(raw / round.value) * round.value) : Math.round(raw * 100) / 100;
  });
  const spent = stakes.reduce((a, b) => a + b, 0);
  const returns = stakes.map((s, i) => s * o[i]);
  const worst = Math.min(...returns) - spent;
  return { inv, arb: inv < 1, stakes, spent, returns, worst, best: Math.max(...returns) - spent };
});
</script>

<template>
  <div class="lab">
    <DkLabBar icon="scale" :title="T('Skaneri i arbitrazhit', 'Arbitrage scanner')" :sub="T('Merr çmimin më të mirë për çdo rezultat nga bookmaker të ndryshëm. Nëse shuma e shanseve bie nën 100%, ke surebet: fitim në çdo rezultat.', 'Takes the best price for each outcome from different bookmakers. When the chances add up to less than 100% it is a sure-bet: profit whatever happens.')" />

    <div v-if="lab" class="card">
      <h3>✅ {{ T('Surebets të gjetura', 'Sure-bets found') }} ({{ lab.arbs.length }})</h3>
      <p v-if="!lab.arbs.length" class="muted">
        {{ T('Asnjë surebet tani. Janë të rralla dhe zgjasin pak minuta. Më poshtë janë tregjet më afër arbitrazhit: sa më afër 100%, aq më i vogël marzhi.', 'No sure-bet right now. They are rare and last minutes. Below are the markets closest to arbitrage: the nearer to 100%, the smaller the margin.') }}
      </p>
      <div v-for="k in lab.arbs" :key="`${k.id}${k.market}`" class="ar" :class="{ sel: picked === `${k.id}${k.market}` }" @click="useMarket(k)">
        <div class="sp row">
          <b>{{ matchOf(k.id)?.home }} – {{ matchOf(k.id)?.away }}</b>
          <span class="badge good">+{{ k.profit.toFixed(2) }}%</span>
        </div>
        <span class="muted">{{ mName(k.market) }} · {{ kickoff(matchOf(k.id)?.date || '', en()) }}</span>
        <div class="ar-l">
          <span v-for="l in k.legs" :key="l.key"><b>{{ shortKey(l.key) }}</b> {{ l.odds.toFixed(2) }} <small>{{ l.bm }}</small></span>
        </div>
      </div>
    </div>

    <div v-if="lab && lab.near.length" class="card">
      <h3><DkIcon name="trend-down" /> {{ T('Më afër arbitrazhit', 'Closest to arbitrage') }}</h3>
      <div v-for="k in lab.near" :key="`${k.id}${k.market}`" class="ar" :class="{ sel: picked === `${k.id}${k.market}` }" @click="useMarket(k)">
        <div class="row sp">
          <b>{{ matchOf(k.id)?.home }} – {{ matchOf(k.id)?.away }}</b>
          <span class="badge" :class="k.sum < 1.02 ? 'medium' : 'low'">{{ pct(k.sum) }}</span>
        </div>
        <span class="muted">{{ mName(k.market) }}</span>
        <div class="ar-l">
          <span v-for="l in k.legs" :key="l.key"><b>{{ shortKey(l.key) }}</b> {{ l.odds.toFixed(2) }} <small>{{ l.bm }}</small></span>
        </div>
      </div>
    </div>
    <p v-else-if="lab && !lab.budget.key" class="card muted">
      {{ T('Për arbitrazh duhen kuota nga disa bookmaker. Me vetëm ESPN skaneri nuk krahason dot; llogaritësi poshtë punon me kuotat që shkruan vetë.', 'Arbitrage needs prices from several bookmakers. With ESPN only the scanner cannot compare; the calculator below works with prices you type.') }}
    </p>

    <div class="card">
      <h3><DkIcon name="math" /> {{ T('Ndarja e stake-ut', 'Stake split') }}</h3>
      <p class="muted">
        {{ T('Prek një rresht më lart për ta mbushur automatikisht, ose shkruaj kuotat vetë.', 'Tap a row above to fill it in, or type the prices yourself.') }}
      </p>
      <div v-for="(l, i) in legs" :key="i" class="row ar-in">
        <input v-model="l.name" class="inp" style="width: 70px" :aria-label="T('Rezultati', 'Outcome')">
        <input v-model="l.odds" class="inp" style="width: 100px" inputmode="decimal" :aria-label="T('Kuota', 'Odds')">
        <input v-model="l.bm" class="inp" style="flex: 1; min-width: 100px" :placeholder="T('Bookmaker', 'Bookmaker')">
        <button v-if="legs.length > 2" type="button" class="btn" @click="legs.splice(i, 1)">
          ✕
        </button>
      </div>
      <button v-if="legs.length < 3" type="button" class="btn" @click="legs.push({ name: 'X', odds: '3.50', bm: '' })">
        + {{ T('Shto rezultat', 'Add outcome') }}
      </button>
      <span class="lbl" style="margin-top: 12px">{{ T('Shuma totale', 'Total stake') }}</span>
      <div class="row">
        <input v-model="total" class="inp" style="width: 120px" inputmode="decimal">
        <div class="chips">
          <button v-for="v in [50, 100, 250, 500, 1000]" :key="v" type="button" class="chip" :class="{ on: Number(total) === v }" @click="total = String(v)">
            €{{ v }}
          </button>
        </div>
      </div>
      <span class="lbl" style="margin-top: 10px">{{ T('Rrumbullakos (që të duket si bast normal)', 'Round (so it looks like a normal bet)') }}</span>
      <div class="chips">
        <button v-for="v in [0, 1, 5]" :key="v" type="button" class="chip" :class="{ on: round === v }" @click="round = v">
          {{ v ? `€${v}` : T('Saktë', 'Exact') }}
        </button>
      </div>
      <template v-if="calc">
        <div class="ar-res" :class="calc.arb ? 'ok' : 'no'">
          {{ calc.arb ? T(`Surebet: shuma e shanseve ${pct(calc.inv)}`, `Sure-bet: chances add up to ${pct(calc.inv)}`) : T(`Nuk ka arbitrazh: shuma ${pct(calc.inv)} (marzh ${pct(calc.inv - 1)})`, `No arbitrage: total ${pct(calc.inv)} (margin ${pct(calc.inv - 1)})`) }}
        </div>
        <table class="tbl">
          <tr><th>{{ T('Rezultati', 'Outcome') }}</th><th>{{ T('Vër', 'Stake') }}</th><th>{{ T('Kthen', 'Returns') }}</th><th>{{ T('Fitimi', 'Profit') }}</th></tr>
          <tr v-for="(l, i) in legs" :key="i">
            <td>{{ l.name }} <small class="muted">{{ l.bm }}</small></td><td><b>{{ money(calc.stakes[i]) }}</b></td><td>{{ money(calc.returns[i]) }}</td>
            <td :class="calc.returns[i] - calc.spent >= 0 ? 'up' : 'dn'">
              {{ money(calc.returns[i] - calc.spent) }}
            </td>
          </tr>
        </table>
        <p class="muted">
          {{ T('Gjithsej', 'Total') }} {{ money(calc.spent) }} · {{ T('fitimi më i keq', 'worst case') }} <b :class="calc.worst >= 0 ? 'up' : 'dn'">{{ money(calc.worst) }}</b>
        </p>
      </template>
    </div>
    <p class="note">
      {{ T('Arbitrazhi në jetën reale ka rreziqe: kuotat ndryshojnë para se të vendosësh të dyja anët, bookmaker-ët kufizojnë llogaritë që e bëjnë, dhe një bast mund të anulohet. Këtu është vegël mësimi; në Dekrozo luhet vetëm me para virtuale. 18+.', 'Real-life arbitrage has risks: prices move before you place both sides, bookmakers limit accounts that do it, and a bet can be voided. This is a learning tool; Dekrozo uses play money only. 18+.') }}
    </p>
  </div>
</template>

<style scoped src="../../utils/dk-lab.css"></style>

<style scoped>
.ar { padding: 10px; border-radius: 14px; margin-top: 8px; cursor: pointer; background: rgba(148, 163, 184, 0.12); border: 1.5px solid transparent; }
.ar.sel { border-color: #0f8664; }
.ar-l { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 6px; font-size: 13px; }
.ar-l small { opacity: 0.65; }
.ar-in { margin-bottom: 6px; flex-wrap: nowrap; }
.ar-res { margin: 12px 0 8px; padding: 10px; border-radius: 12px; font-weight: 900; }
.ar-res.ok { background: #12916b; color: #fff; }
.ar-res.no { background: #fff0cf; color: #5c3d00; }
</style>
