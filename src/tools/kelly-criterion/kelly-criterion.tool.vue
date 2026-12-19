<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import DkLabBar from '../../components/DkLabBar.vue';
import { keyLabel, lab, matchOf, money, pct, quantile, rng } from '../../utils/dk-lab';
import { refreshWallet, wallet } from '../../utils/dk-bets';

const { locale } = useI18n();
const en = () => locale.value === 'en';
const T = (sq: string, en2: string) => (locale.value === 'en' ? en2 : sq);

const bank = ref('1000');
const frac = ref(0.25);
const cap = ref(0.05);
const FR = [[1, 'Kelly i plotë', 'Full Kelly'], [0.5, '½ Kelly', '½ Kelly'], [0.25, '¼ Kelly', '¼ Kelly'], [0.125, '⅛ Kelly', '⅛ Kelly']] as const;
const B = computed(() => Number(String(bank.value).replace(',', '.')) || 0);
async function useWallet() {
  await refreshWallet();
  if (wallet.value) {
    bank.value = String(wallet.value.balance / 100);
  }
}
const kel = (p: number, o: number) => Math.max(0, (p * o - 1) / (o - 1));
const stakeOf = (p: number, o: number) => Math.min(cap.value, kel(p, o) * frac.value);
const rows = computed(() => (lab.value?.value || []).slice(0, 12).map((v) => {
  const f = stakeOf(v.p, v.odds);
  return { ...v, f, eur: B.value * f };
}));
const exposure = computed(() => rows.value.reduce((s, r) => s + r.f, 0));

// manual
const mo = ref('2.20');
const mp = ref('50');
const man = computed(() => {
  const o = Number(mo.value.replace(',', '.'));
  const p = Number(mp.value.replace(',', '.')) / 100;
  return o > 1 && p > 0 && p < 1 ? { o, p, full: kel(p, o), f: stakeOf(p, o), ev: p * o - 1 } : null;
});

// Monte Carlo: same bet repeated N times with each Kelly fraction
const nBets = ref(250);
const sim = ref<{ f: number; med: number; p10: number; p90: number; halve: number; path: number[] }[] | null>(null);
function simulate() {
  const o = man.value?.o || 2.2;
  const p = man.value?.p || 0.5;
  const out = [];
  for (const [f] of FR) {
    const r = rng(7);
    const finals: number[] = [];
    let halve = 0;
    const sum = Array.from({ length: nBets.value + 1 }, () => 0);
    const runs = 1000;
    for (let k = 0; k < runs; k++) {
      let b = 1;
      let min = 1;
      sum[0] += 1;
      for (let i = 1; i <= nBets.value; i++) {
        const s = b * Math.min(1, kel(p, o) * f);
        b += r() < p ? s * (o - 1) : -s;
        min = Math.min(min, b);
        sum[i] += Math.log(Math.max(b, 1e-6));
      }
      finals.push(b);
      if (min <= 0.5) {
        halve++;
      }
    }
    out.push({ f, med: quantile(finals, 0.5), p10: quantile(finals, 0.1), p90: quantile(finals, 0.9), halve: halve / runs, path: sum.map((x, i) => (i === 0 ? 1 : Math.exp(x / runs))) });
  }
  sim.value = out;
}
const COL = ['#d64545', '#e09b1c', '#1f9d55', '#4a7bd0'];
const chart = computed(() => {
  if (!sim.value) {
    return [];
  }
  const all = sim.value.flatMap(s => s.path);
  const hi = Math.max(1.2, ...all);
  const lo = Math.min(0.8, ...all);
  const y = (v: number) => 110 - ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 100;
  return sim.value.map((s, i) => ({ c: COL[i], d: `M${s.path.map((v, k) => `${((k / (s.path.length - 1)) * 300).toFixed(1)},${y(v).toFixed(1)}`).join(' L')}` }));
});
onMounted(() => {
  void refreshWallet().then(() => {
    if (wallet.value) {
      bank.value = String(wallet.value.balance / 100);
    }
  });
});
</script>

<template>
  <div class="lab">
    <DkLabBar icon="target" :title="T('Stake i zgjuar (Kelly)', 'Smart stake (Kelly)')" :sub="T('Merr value bets nga skaneri dhe llogarit sa të vësh nga kapitali yt, me një pjesë të sigurt të Kelly dhe kufi maksimal për bast.', 'Takes value bets from the scanner and works out how much of your bankroll to stake, with a safe Kelly fraction and a cap per bet.')" />

    <div class="card">
      <span class="lbl">{{ T('Kapitali (€)', 'Bankroll (€)') }}</span>
      <div class="row">
        <input v-model="bank" class="inp" style="width: 140px" inputmode="decimal">
        <button type="button" class="btn" @click="useWallet">
          <DkIcon name="briefcase" /> {{ T('Balanca virtuale', 'Virtual balance') }}<template v-if="wallet">
            ({{ money(wallet.balance / 100) }})
          </template>
        </button>
      </div>
      <span class="lbl" style="margin-top: 10px">{{ T('Pjesa e Kelly', 'Kelly fraction') }}</span>
      <div class="chips">
        <button v-for="f in FR" :key="f[0]" type="button" class="chip" :class="{ on: frac === f[0] }" @click="frac = f[0]">
          {{ en() ? f[2] : f[1] }}
        </button>
      </div>
      <span class="lbl" style="margin-top: 10px">{{ T('Maksimumi për një bast', 'Maximum per bet') }}</span>
      <div class="chips">
        <button v-for="c in [0.02, 0.05, 0.1]" :key="c" type="button" class="chip" :class="{ on: cap === c }" @click="cap = c">
          {{ pct(c, 0) }}
        </button>
      </div>
    </div>

    <div class="card">
      <h3><DkIcon name="notebook" /> {{ T('Stake për value bets e skanerit', 'Stakes for the scanner\'s value bets') }}</h3>
      <p v-if="!rows.length" class="muted">
        {{ T('Skaneri nuk ka value bets tani. Përdor llogaritësin manual më poshtë.', 'The scanner has no value bets right now. Use the manual calculator below.') }}
      </p>
      <div v-else class="scroll">
        <table class="tbl">
          <tr><th>{{ T('Zgjedhja', 'Selection') }}</th><th>{{ T('Kuota', 'Odds') }}</th><th>{{ T('Shansi', 'Chance') }}</th><th>%</th><th>€</th></tr>
          <tr v-for="r in rows" :key="`${r.id}${r.key}`">
            <td>{{ keyLabel(r.key, matchOf(r.id), en()) }}<br><small class="muted">{{ matchOf(r.id)?.home }} – {{ matchOf(r.id)?.away }}</small></td>
            <td>{{ r.odds.toFixed(2) }}</td><td>{{ pct(r.p, 0) }}</td><td>{{ pct(r.f) }}</td><td><b>{{ money(r.eur) }}</b></td>
          </tr>
        </table>
        <p class="muted" :class="{ dn: exposure > 0.2 }">
          {{ T(`Ekspozimi total: ${pct(exposure)} e kapitalit (${money(B * exposure)}).`, `Total exposure: ${pct(exposure)} of bankroll (${money(B * exposure)}).`) }}
          <template v-if="exposure > 0.2">
            {{ T('Shumë njëherësh: zgjidh më pak ose ul pjesën e Kelly.', 'Too much at once: pick fewer or lower the Kelly fraction.') }}
          </template>
        </p>
      </div>
    </div>

    <div class="card">
      <h3><DkIcon name="math" /> {{ T('Bast i vetëm', 'Single bet') }}</h3>
      <div class="grid2">
        <label><span class="lbl">{{ T('Kuota', 'Odds') }}</span><input v-model="mo" class="inp" inputmode="decimal"></label>
        <label><span class="lbl">{{ T('Shansi i vërtetë (%)', 'True chance (%)') }}</span><input v-model="mp" class="inp" inputmode="decimal"></label>
      </div>
      <div v-if="man" class="grid3" style="margin-top: 10px">
        <div class="stat">
          <small>EV</small><b :class="man.ev >= 0 ? 'up' : 'dn'">{{ (man.ev * 100).toFixed(1) }}%</b>
        </div>
        <div class="stat">
          <small>{{ T('Kelly i plotë', 'Full Kelly') }}</small><b>{{ pct(man.full) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Vër', 'Stake') }}</small><b>{{ money(B * man.f) }}</b>
        </div>
      </div>
      <p v-if="man && man.ev <= 0" class="muted">
        {{ T('Pa avantazh: Kelly thotë mos vër asgjë.', 'No edge: Kelly says stake nothing.') }}
      </p>
    </div>

    <div class="card">
      <h3><DkIcon name="dice" /> {{ T('Simulatori: çfarë ndodh pas shumë bastesh?', 'Simulator: what happens after many bets?') }}</h3>
      <p class="muted">
        {{ T('1000 lojtarë virtualë vënë të njëjtin bast me kuotën dhe shansin e mësipërm, secili me një pjesë tjetër të Kelly.', '1,000 virtual players repeat the bet above with these odds and chance, each with a different Kelly fraction.') }}
      </p>
      <div class="row">
        <div class="chips">
          <button v-for="n in [100, 250, 500]" :key="n" type="button" class="chip" :class="{ on: nBets === n }" @click="nBets = n">
            {{ n }} {{ T('baste', 'bets') }}
          </button>
        </div>
        <button type="button" class="btn pri" @click="simulate">
          ▶ {{ T('Simulo', 'Simulate') }}
        </button>
      </div>
      <template v-if="sim">
        <svg viewBox="0 0 300 115" class="ks-c" preserveAspectRatio="none" role="img" :aria-label="T('Rritja tipike e kapitalit', 'Typical bankroll growth')">
          <path v-for="(c, i) in chart" :key="i" :d="c.d" fill="none" :stroke="c.c" stroke-width="2.5" vector-effect="non-scaling-stroke" />
        </svg>
        <div class="scroll">
          <table class="tbl">
            <tr><th /><th>{{ T('Tipike', 'Typical') }}</th><th>{{ T('10% më të këqij', 'Worst 10%') }}</th><th>{{ T('10% më të mirë', 'Best 10%') }}</th><th>{{ T('Përgjysmohet', 'Halved') }}</th></tr>
            <tr v-for="(s, i) in sim" :key="s.f">
              <td><i class="dot" :style="{ background: COL[i] }" /> {{ en() ? FR[i][2] : FR[i][1] }}</td>
              <td>{{ money(B * s.med) }}</td><td>{{ money(B * s.p10) }}</td><td>{{ money(B * s.p90) }}</td>
              <td :class="s.halve > 0.3 ? 'dn' : ''">
                {{ pct(s.halve, 0) }}
              </td>
            </tr>
          </table>
        </div>
        <p class="muted">
          {{ T('Kelly i plotë rritet më shpejt në teori, por shpesh e përgjysmon kapitalin rrugës; ¼ Kelly rritet më ngadalë dhe shumë më qetë. Dhe nëse shansi yt është gabim, edhe Kelly humb.', 'Full Kelly grows fastest in theory but often halves the bankroll on the way; ¼ Kelly grows slower and much more smoothly. And if your chance estimate is wrong, Kelly loses too.') }}
        </p>
      </template>
    </div>
    <p class="note">
      {{ T('Vegël mësimi, jo këshillë financiare. Në Dekrozo praktikohet me para virtuale. 18+.', 'A learning tool, not financial advice. Dekrozo uses play money. 18+.') }}
    </p>
  </div>
</template>

<style scoped src="../../utils/dk-lab.css"></style>

<style scoped>
.ks-c { width: 100%; height: 130px; display: block; margin: 10px 0; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; }
</style>
