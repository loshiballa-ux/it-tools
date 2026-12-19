<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const amount = ref(100);
const from = ref('EUR');
const to = ref('ALL');
const rates = ref<Record<string, number> | null>(null);
const updated = ref('');
const loading = ref(true);
const failed = ref(false);

const COMMON = ['EUR', 'ALL', 'USD', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY', 'TRY', 'MKD', 'RSD', 'BAM', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'CNY', 'INR', 'AED', 'BTC'];

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/EUR');
    const data = await res.json() as { result: string; rates: Record<string, number>; time_last_update_utc: string };
    if (data.result !== 'success') {
      throw new Error('bad');
    }
    rates.value = data.rates;
    updated.value = data.time_last_update_utc;
  }
  catch {
    failed.value = true;
  }
  finally {
    loading.value = false;
  }
}
onMounted(load);

const codes = computed(() => {
  if (!rates.value) {
    return COMMON;
  }
  const all = Object.keys(rates.value).filter(c => c !== 'BTC');
  return [...COMMON.filter(c => rates.value![c]), ...all.filter(c => !COMMON.includes(c)).sort()];
});
const result = computed(() => {
  if (!rates.value || !rates.value[from.value] || !rates.value[to.value]) {
    return null;
  }
  return (Number(amount.value) / rates.value[from.value]) * rates.value[to.value];
});
const rate = computed(() => (rates.value ? rates.value[to.value] / rates.value[from.value] : 0));
function swap() {
  [from.value, to.value] = [to.value, from.value];
}
const fmt = (n: number, d = 2) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
</script>

<template>
  <DkTool data-no-translate>
    <div class="dk-card">
      <p class="dk-title">
        {{ T('Konvertues monedhash', 'Currency converter') }}
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">{{ T('Shuma', 'Amount') }}</label>
          <input v-model.number="amount" class="dk-in" type="number" min="0" step="any">
        </div>
        <div>
          <label class="dk-l">{{ T('Nga', 'From') }}</label>
          <select v-model="from" class="dk-in">
            <option v-for="c in codes" :key="c" :value="c">
              {{ c }}
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">{{ T('Në', 'To') }}</label>
          <select v-model="to" class="dk-in">
            <option v-for="c in codes" :key="c" :value="c">
              {{ c }}
            </option>
          </select>
        </div>
      </div>
      <div class="dk-row" style="margin-top: 14px">
        <button class="dk-btn alt" type="button" @click="swap">
          ⇄ {{ T('Ndërro', 'Swap') }}
        </button>
        <button class="dk-btn alt" type="button" :disabled="loading" @click="load">
          {{ T('Rifresko kurset', 'Refresh rates') }}
        </button>
      </div>
    </div>
    <p v-if="loading" class="dk-muted">
      {{ T('Po marr kurset...', 'Loading rates...') }}
    </p>
    <p v-else-if="failed" class="dk-warn">
      {{ T('Nuk u morën dot kurset tani. Kontrollo lidhjen dhe provo përsëri.', 'Could not load the rates. Check your connection and try again.') }}
    </p>
    <template v-else-if="result !== null">
      <div class="dk-stats">
        <div class="dk-stat">
          <small>{{ fmt(Number(amount)) }} {{ from }} =</small><b>{{ fmt(result, 2) }} {{ to }}</b>
        </div>
        <div class="dk-stat dk-s2">
          <small>1 {{ from }} =</small><b>{{ fmt(rate, 4) }} {{ to }}</b>
        </div>
      </div>
      <p class="dk-muted">
        {{ T('Kurse të referencës (burim: ExchangeRate-API), përditësuar:', 'Reference rates (source: ExchangeRate-API), updated:') }} {{ updated }}. {{ T('Kurset reale të bankave ndryshojnë.', 'Actual bank rates differ.') }}
      </p>
    </template>
  </DkTool>
</template>
