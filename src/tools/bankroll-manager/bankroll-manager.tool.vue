<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getJson, refreshWallet, wallet } from '../../utils/dk-bets';
import { money, pct, quantile, rng } from '../../utils/dk-lab';

interface St { settled: number; won: number; lost: number; staked: number; net: number; hit: number; roi: number; avgOdds: number; streak: number; curve: number[] }
const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en2: string) => (locale.value === 'en' ? en2 : sq);
const st = ref<St | null>(null);
const loaded = ref(false);

const bank = ref('1000');
const unit = ref(0.02);
const hit = ref('45');
const odds = ref('2.20');
const B = computed(() => Number(String(bank.value).replace(',', '.')) || 0);

const dd = computed(() => {
  const c = st.value?.curve || [];
  let peak = 0;
  let worst = 0;
  let run = 0;
  let longest = 0;
  for (let i = 0; i < c.length; i++) {
    peak = Math.max(peak, c[i]);
    worst = Math.min(worst, c[i] - peak);
    if (i && c[i] < c[i - 1]) {
      run++;
      longest = Math.max(longest, run);
    }
    else {
      run = 0;
    }
  }
  return { worst: -worst / 100, longest };
});
const avgStake = computed(() => (st.value && st.value.settled ? st.value.staked / st.value.settled / 100 : 0));
const advice = computed(() => {
  const out: string[] = [];
  const b = B.value;
  if (avgStake.value && b && avgStake.value / b > 0.05) {
    out.push(T(`Stake-u yt mesatar (${money(avgStake.value)}) është ${pct(avgStake.value / b, 0)} e kapitalit. Mbi 5% për bast, një seri e keqe të nxjerr nga loja.`, `Your average stake (${money(avgStake.value)}) is ${pct(avgStake.value / b, 0)} of your bankroll. Above 5% per bet, one bad run knocks you out.`));
  }
  if (st.value && st.value.avgOdds > 4) {
    out.push(T(`Kuota jote mesatare është ${st.value.avgOdds.toFixed(2)}: me kuota kaq të larta seritë e humbjeve janë të gjata. Mbaj njësi më të vogël.`, `Your average odds are ${st.value.avgOdds.toFixed(2)}: with odds this high losing runs are long. Keep a smaller unit.`));
  }
  if (st.value && st.value.streak <= -4) {
    out.push(T(`Je në ${-st.value.streak} humbje radhazi. Mos e rrit stake-un për t'i rikthyer: kjo është gabimi më i shpejtë.`, `You are on ${-st.value.streak} losses in a row. Do not raise the stake to win it back: that is the fastest mistake.`));
  }
  if (!out.length) {
    out.push(T('Disiplina duket e mirë. Mbaj njësinë 1–2% dhe rishiko çdo javë.', 'Discipline looks good. Keep the unit at 1–2% and review weekly.'));
  }
  return out;
});

// risk-of-ruin simulator
const sim = ref<{ halve: number; ruin: number; med: number; streak: number; p5: number; p8: number; p10: number } | null>(null);
function simulate() {
  const p = Number(hit.value.replace(',', '.')) / 100;
  const o = Number(odds.value.replace(',', '.'));
  if (!(p > 0 && p < 1 && o > 1)) {
    return;
  }
  const r = rng(11);
  const runs = 2000;
  const N = 200;
  let halve = 0;
  let ruin = 0;
  let s5 = 0;
  let s8 = 0;
  let s10 = 0;
  const finals: number[] = [];
  const streaks: number[] = [];
  for (let k = 0; k < runs; k++) {
    let b = 1;
    let min = 1;
    let cur = 0;
    let longest = 0;
    for (let i = 0; i < N && b > 0.01; i++) {
      const s = Math.min(b, unit.value);
      if (r() < p) {
        b += s * (o - 1);
        cur = 0;
      }
      else {
        b -= s;
        cur++;
        longest = Math.max(longest, cur);
      }
      min = Math.min(min, b);
    }
    finals.push(b);
    streaks.push(longest);
    halve += min <= 0.5 ? 1 : 0;
    ruin += min <= 0.05 ? 1 : 0;
    s5 += longest >= 5 ? 1 : 0;
    s8 += longest >= 8 ? 1 : 0;
    s10 += longest >= 10 ? 1 : 0;
  }
  sim.value = { halve: halve / runs, ruin: ruin / runs, med: quantile(finals, 0.5), streak: quantile(streaks, 0.5), p5: s5 / runs, p8: s8 / runs, p10: s10 / runs };
}
const ev = computed(() => {
  const p = Number(hit.value.replace(',', '.')) / 100;
  const o = Number(odds.value.replace(',', '.'));
  return p > 0 && o > 1 ? p * o - 1 : 0;
});

onMounted(async () => {
  await refreshWallet();
  if (wallet.value) {
    bank.value = String(wallet.value.balance / 100);
  }
  const d = await getJson<{ stats: St }>('/api/bets/stats');
  if (d?.stats?.settled) {
    st.value = d.stats;
    hit.value = String(Math.round(d.stats.hit));
    if (d.stats.avgOdds > 1) {
      odds.value = d.stats.avgOdds.toFixed(2);
    }
  }
  loaded.value = true;
  simulate();
});
</script>

<template>
  <div class="lab">
    <div class="hero">
      <span><DkIcon name="shield" /> </span>
      <div>
        <h2>{{ T('Trajneri i kapitalit', 'Bankroll coach') }}</h2>
        <p>{{ T('Lexon automatikisht kuponët e tu virtualë dhe të tregon sa rrezik po merr, sa duhet të jetë njësia dhe çfarë ndodh në seri të këqija.', 'Reads your virtual tickets automatically and shows how much risk you take, how big your unit should be and what bad runs look like.') }}</p>
      </div>
    </div>

    <div class="card">
      <h3><DkIcon name="briefcase" /> {{ T('Gjendja jote', 'Your situation') }}</h3>
      <div class="grid3">
        <div class="stat">
          <small>{{ T('Kapitali', 'Bankroll') }}</small><b>{{ money(B) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Njësia e sugjeruar', 'Suggested unit') }}</small><b>{{ money(B * unit) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Stake mesatar', 'Average stake') }}</small><b>{{ avgStake ? money(avgStake) : '—' }}</b>
        </div>
      </div>
      <div v-if="st" class="grid3" style="margin-top: 8px">
        <div class="stat">
          <small>{{ T('Fitim/humbje', 'Profit / loss') }}</small><b :class="st.net >= 0 ? 'up' : 'dn'">{{ money(st.net / 100) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Rënia më e madhe', 'Biggest drawdown') }}</small><b class="dn">{{ money(dd.worst) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Humbje radhazi (max)', 'Losses in a row (max)') }}</small><b>{{ dd.longest }}</b>
        </div>
      </div>
      <p v-else-if="loaded" class="muted">
        {{ T('Ende pa kupona të mbyllur. Shkruaj vlerat vetë më poshtë, ose luaj disa kupona virtualë te Scores.', 'No closed tickets yet. Type the numbers below, or play a few virtual tickets in Scores.') }}
      </p>
      <span class="lbl" style="margin-top: 10px">{{ T('Kapitali (€)', 'Bankroll (€)') }}</span>
      <input v-model="bank" class="inp" style="width: 160px" inputmode="decimal">
      <span class="lbl" style="margin-top: 10px">{{ T('Njësia për bast', 'Unit per bet') }}</span>
      <div class="chips">
        <button v-for="u in [0.01, 0.02, 0.05, 0.1]" :key="u" type="button" class="chip" :class="{ on: unit === u }" @click="unit = u; simulate()">
          {{ pct(u, 0) }}
        </button>
      </div>
    </div>

    <div class="card">
      <h3><DkIcon name="brain" /> {{ T('Këshilla', 'Advice') }}</h3>
      <p v-for="(a, i) in advice" :key="i" class="tip">
        {{ a }}
      </p>
      <button type="button" class="btn pri" @click="router.push('/sports')">
        <DkIcon name="shield" /> {{ T('Vendos kufij te Kuponët e mi → Kufijtë', 'Set limits in My bets → Limits') }}
      </button>
    </div>

    <div class="card">
      <h3><DkIcon name="dice" /> {{ T('Simulatori i rrezikut (200 baste × 2000 herë)', 'Risk simulator (200 bets × 2,000 runs)') }}</h3>
      <div class="grid2">
        <label><span class="lbl">{{ T('Kuponë të fituar (%)', 'Tickets won (%)') }}</span><input v-model="hit" class="inp" inputmode="decimal"></label>
        <label><span class="lbl">{{ T('Kuota mesatare', 'Average odds') }}</span><input v-model="odds" class="inp" inputmode="decimal"></label>
      </div>
      <p class="muted">
        {{ T('Avantazhi me këto numra', 'Edge with these numbers') }}: <b :class="ev >= 0 ? 'up' : 'dn'">{{ (ev * 100).toFixed(1) }}%</b> {{ T('për bast', 'per bet') }}
      </p>
      <button type="button" class="btn pri" @click="simulate">
        ▶ {{ T('Simulo', 'Simulate') }}
      </button>
      <div v-if="sim" class="grid2" style="margin-top: 10px">
        <div class="stat">
          <small>{{ T('Shansi të përgjysmohesh', 'Chance to be halved') }}</small><b :class="sim.halve > 0.25 ? 'dn' : ''">{{ pct(sim.halve, 0) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Shansi të humbasësh gati gjithçka', 'Chance to lose almost all') }}</small><b :class="sim.ruin > 0.05 ? 'dn' : ''">{{ pct(sim.ruin, 1) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Kapitali tipik në fund', 'Typical bankroll at the end') }}</small><b>{{ money(B * sim.med) }}</b>
        </div>
        <div class="stat">
          <small>{{ T('Seria tipike e humbjeve', 'Typical losing run') }}</small><b>{{ sim.streak }}</b>
        </div>
      </div>
      <p v-if="sim" class="muted">
        {{ T(`Në 200 baste: ${pct(sim.p5, 0)} shans për 5+ humbje radhazi, ${pct(sim.p8, 0)} për 8+, ${pct(sim.p10, 0)} për 10+. Planifiko njësinë që t'i përballosh pa panik.`, `In 200 bets: ${pct(sim.p5, 0)} chance of 5+ losses in a row, ${pct(sim.p8, 0)} of 8+, ${pct(sim.p10, 0)} of 10+. Size your unit so you can ride them out calmly.`) }}
      </p>
    </div>
    <p class="note">
      {{ T('Simulim statistikor me para virtuale, jo garanci. Nëse bastet e vërteta të shqetësojnë, shih', 'A statistical simulation with play money, not a guarantee. If real betting worries you, see') }} <a href="/responsible" target="_blank">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>. 18+.
    </p>
  </div>
</template>

<style scoped src="../../utils/dk-lab.css"></style>

<style scoped>
.hero { display: flex; gap: 12px; align-items: center; border-radius: 22px; padding: 16px; margin-bottom: 14px; color: #fff; background: radial-gradient(120% 140% at 0% 0%, #4d7a63 0%, #2f4a3c 55%, #1d2f26 100%); }
.hero span { font-size: 34px; }
.hero h2 { margin: 0; font-size: 20px; }
.hero p { margin: 2px 0 0; font-size: 13px; opacity: 0.85; line-height: 1.4; }
.tip { font-size: 13.5px; line-height: 1.45; padding: 8px 10px; border-radius: 12px; background: #fff0cf; color: #5c3d00; margin: 0 0 8px; }
</style>
