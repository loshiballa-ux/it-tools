<script setup lang="ts">
import { computed, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';
import { compound } from './compound.service';

const principal = ref(5000);
const monthly = ref(200);
const rate = ref(7);
const years = ref(20);
const perYear = ref(12);

const rows = computed(() => compound({
  principal: Number(principal.value),
  monthly: Number(monthly.value),
  annualRate: Number(rate.value),
  years: Number(years.value),
  compoundsPerYear: Number(perYear.value),
}));
const last = computed(() => (rows.value && rows.value.length > 0 ? rows.value[rows.value.length - 1] : null));
const maxBalance = computed(() => (last.value ? last.value.balance : 1));
const money = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
const chart = computed(() => {
  const list = rows.value ?? [];
  const width = 100 / Math.max(list.length, 1);
  return list.map((row, i) => {
    const total = (row.balance / maxBalance.value) * 100;
    const contribution = (row.contributions / maxBalance.value) * 100;
    return { x: i * width, w: width * 0.8, total, contribution, year: row.year };
  });
});
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <p class="dk-title">
        Interes i përbërë
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">Shuma fillestare</label>
          <input v-model.number="principal" class="dk-in" type="number" min="0" step="100">
        </div>
        <div>
          <label class="dk-l">Kontribut mujor</label>
          <input v-model.number="monthly" class="dk-in" type="number" min="0" step="10">
        </div>
        <div>
          <label class="dk-l">Norma vjetore (%)</label>
          <input v-model.number="rate" class="dk-in" type="number" min="0" step="0.1">
        </div>
        <div>
          <label class="dk-l">Vite</label>
          <input v-model.number="years" class="dk-in" type="number" min="1" max="100" step="1">
        </div>
        <div>
          <label class="dk-l">Përbërja</label>
          <select v-model.number="perYear" class="dk-in">
            <option :value="12">
              Mujore
            </option>
            <option :value="4">
              Tremujore
            </option>
            <option :value="2">
              Gjashtëmujore
            </option>
            <option :value="1">
              Vjetore
            </option>
            <option :value="365">
              Ditore
            </option>
          </select>
        </div>
      </div>
    </div>

    <p v-if="!rows || !last" class="dk-warn">
      Plotëso vlera të vlefshme (vite 1-100, norma ≥ 0).
    </p>
    <template v-else>
      <div class="dk-stats">
        <div class="dk-stat dk-s1">
          <small>Vlera përfundimtare</small><b>{{ money(last.balance) }}</b>
        </div>
        <div class="dk-stat dk-s2">
          <small>Të hedhura gjithsej</small><b>{{ money(last.contributions) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>Interesi i fituar</small><b>{{ money(last.interest) }}</b>
        </div>
      </div>

      <div class="dk-card">
        <p class="dk-title">
          Rritja vit pas viti
        </p>
        <svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width: 100%; height: 220px">
          <g v-for="bar in chart" :key="bar.year">
            <rect :x="bar.x" :y="50 - bar.total / 2" :width="bar.w" :height="bar.total / 2" fill="#86bba0" />
            <rect :x="bar.x" :y="50 - bar.contribution / 2" :width="bar.w" :height="bar.contribution / 2" fill="#2f4a3c" />
          </g>
        </svg>
        <p class="dk-muted">
          <span style="color: #2f4a3c">■</span> të hedhura &nbsp; <span style="color: #86bba0">■</span> interes
        </p>
      </div>
    </template>
  </DkTool>
</template>
