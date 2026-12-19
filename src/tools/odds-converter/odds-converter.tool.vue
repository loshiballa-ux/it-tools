<script setup lang="ts">
import { computed, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';
import { type OddsFormat, describeOdds, overround, parseDecimalList, parseOdds, payout } from './odds.service';

const format = ref<OddsFormat>('decimal');
const value = ref('2.50');
const stake = ref(10);
const listText = ref('1.90\n3.60\n4.20');

const decimal = computed(() => parseOdds(format.value, value.value));
const view = computed(() => (decimal.value === null ? null : describeOdds(decimal.value)));
const result = computed(() => (decimal.value === null ? null : payout(Number(stake.value) || 0, decimal.value)));
const market = computed(() => {
  const list = parseDecimalList(listText.value);
  return list.length >= 2 ? { list, ...overround(list) } : null;
});

const placeholders: Record<OddsFormat, string> = {
  decimal: 'p.sh. 2.50',
  fractional: 'p.sh. 3/2',
  american: 'p.sh. +150 ose -200',
  implied: 'p.sh. 40 (për qind)',
};
const money = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <p class="dk-title">
        Konverto odds
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">Formati</label>
          <select v-model="format" class="dk-in">
            <option value="decimal">
              Decimal (2.50)
            </option>
            <option value="fractional">
              Fraksional (3/2)
            </option>
            <option value="american">
              Amerikan (+150)
            </option>
            <option value="implied">
              Probabilitet % (40)
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">Vlera</label>
          <input v-model="value" class="dk-in" :placeholder="placeholders[format]">
        </div>
        <div>
          <label class="dk-l">Shuma e vënë</label>
          <input v-model.number="stake" class="dk-in" type="number" min="0" step="1">
        </div>
      </div>
      <p v-if="!view" class="dk-warn">
        Shkruaj një vlerë të vlefshme për formatin e zgjedhur.
      </p>
    </div>

    <div v-if="view && result" class="dk-stats">
      <div class="dk-stat dk-s1">
        <small>Decimal</small><b>{{ view.decimal.toFixed(2) }}</b>
      </div>
      <div class="dk-stat dk-s2">
        <small>Fraksional</small><b>{{ view.fractional }}</b>
      </div>
      <div class="dk-stat dk-s3">
        <small>Amerikan</small><b>{{ view.american }}</b>
      </div>
      <div class="dk-stat dk-s4">
        <small>Probabilitet i nënkuptuar</small><b>{{ view.implied.toFixed(2) }}%</b>
      </div>
      <div class="dk-stat dk-s1">
        <small>Fitimi nëse fiton</small><b>{{ money(result.profit) }}</b>
      </div>
      <div class="dk-stat dk-s2">
        <small>Kthimi total</small><b>{{ money(result.returns) }}</b>
      </div>
    </div>

    <div class="dk-card">
      <p class="dk-title">
        Marzhi i bookmaker-it (overround)
      </p>
      <p class="dk-muted">
        Shkruaj odds decimal të të gjitha rezultateve të një ndeshjeje, një për rresht.
      </p>
      <textarea v-model="listText" class="dk-in" rows="4" />
      <div v-if="market" style="margin-top: 12px">
        <div class="dk-stats">
          <div class="dk-stat dk-s3">
            <small>Marzhi</small><b>{{ market.margin.toFixed(2) }}%</b>
          </div>
          <div class="dk-stat dk-s4">
            <small>Shuma e probabiliteteve</small><b>{{ (market.sum * 100).toFixed(2) }}%</b>
          </div>
        </div>
        <p class="dk-title" style="margin-top: 14px">
          Odds të drejta (pa marzh)
        </p>
        <div class="dk-out">
          <div v-for="(odd, i) in market.list" :key="i">
            {{ odd.toFixed(2) }} → {{ market.fairOdds[i]?.toFixed(2) }} ({{ market.fairProbabilities[i]?.toFixed(1) }}%)
          </div>
        </div>
        <div class="dk-row" style="margin-top: 10px">
          <DkCopy :text="market.fairOdds.map((o) => o.toFixed(2)).join(', ')" label="Kopjo odds të drejta" />
        </div>
      </div>
      <p v-else class="dk-warn">
        Duhen të paktën dy odds decimal më të mëdha se 1.
      </p>
    </div>
  </DkTool>
</template>
