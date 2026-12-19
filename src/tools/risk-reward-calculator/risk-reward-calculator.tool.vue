<script setup lang="ts">
import { computed, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';
import { positionSize } from './risk.service';

const account = ref(10000);
const riskPercent = ref(1);
const entry = ref(100);
const stop = ref(95);
const target = ref<number | null>(115);

const result = computed(() => positionSize({
  account: Number(account.value),
  riskPercent: Number(riskPercent.value),
  entry: Number(entry.value),
  stop: Number(stop.value),
  target: target.value === null || String(target.value) === '' ? null : Number(target.value),
}));
const num = (n: number, digits = 2) => n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <p class="dk-title">
        Madhësia e pozicionit dhe Risk / Reward
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">Kapitali i llogarisë</label>
          <input v-model.number="account" class="dk-in" type="number" min="0" step="100">
        </div>
        <div>
          <label class="dk-l">Rreziku për tregti (%)</label>
          <input v-model.number="riskPercent" class="dk-in" type="number" min="0.1" max="100" step="0.1">
        </div>
        <div>
          <label class="dk-l">Çmimi i hyrjes</label>
          <input v-model.number="entry" class="dk-in" type="number" step="any">
        </div>
        <div>
          <label class="dk-l">Stop loss</label>
          <input v-model.number="stop" class="dk-in" type="number" step="any">
        </div>
        <div>
          <label class="dk-l">Objektivi (opsional)</label>
          <input v-model.number="target" class="dk-in" type="number" step="any">
        </div>
      </div>
    </div>

    <p v-if="!result" class="dk-warn">
      Plotëso kapitalin, hyrjen dhe stop loss (të ndryshme nga njëra-tjetra).
    </p>
    <template v-else>
      <div class="dk-stats">
        <div class="dk-stat dk-s1">
          <small>Drejtimi</small><b>{{ result.direction === 'long' ? 'Long (blerje)' : 'Short (shitje)' }}</b>
        </div>
        <div class="dk-stat dk-s2">
          <small>Rreziku në para</small><b>{{ num(result.riskAmount) }}</b>
        </div>
        <div class="dk-stat dk-s3">
          <small>Njësi / sasi</small><b>{{ num(result.units, 6) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>Vlera e pozicionit</small><b>{{ num(result.positionValue) }}</b>
        </div>
        <div class="dk-stat dk-s1">
          <small>Leva e nevojshme</small><b>{{ num(result.leverage) }}x</b>
        </div>
        <div v-if="result.rewardRatio !== null" class="dk-stat dk-s2">
          <small>Risk / Reward</small><b>1 : {{ num(result.rewardRatio) }}</b>
        </div>
        <div v-if="result.potentialProfit !== null" class="dk-stat dk-s3">
          <small>Fitimi potencial</small><b>{{ num(result.potentialProfit) }}</b>
        </div>
        <div v-if="result.breakEvenWinRate !== null" class="dk-stat dk-s4">
          <small>Fitore të nevojshme për zero</small><b>{{ num(result.breakEvenWinRate, 1) }}%</b>
        </div>
      </div>
      <p v-if="result.targetOnWrongSide" class="dk-warn">
        Objektivi është nga ana e gabuar e hyrjes për këtë drejtim.
      </p>
      <p class="dk-muted">
        Ky është vegël llogaritëse. Nuk përfshin komisione, rrëshqitje çmimi apo kosto financimi, dhe nuk është këshillë financiare.
      </p>
    </template>
  </DkTool>
</template>
