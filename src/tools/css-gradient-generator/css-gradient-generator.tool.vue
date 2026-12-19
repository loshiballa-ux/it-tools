<script setup lang="ts">
import { computed, ref } from 'vue';
import { type GradientStop, type GradientType, buildGradient, randomHex } from './gradient.service';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';

const type = ref<GradientType>('linear');
const angle = ref(135);
const stops = ref<GradientStop[]>([
  { color: '#86bba0', position: 0 },
  { color: '#cfe3d4', position: 55 },
  { color: '#f2e2c6', position: 100 },
]);

const gradient = computed(() => buildGradient(type.value, Number(angle.value), stops.value));
const css = computed(() => `background: ${gradient.value};`);

function addStop() {
  if (stops.value.length < 6) {
    stops.value.push({ color: randomHex(), position: 100 });
  }
}
function removeStop(index: number) {
  if (stops.value.length > 2) {
    stops.value.splice(index, 1);
  }
}
function randomize() {
  stops.value = stops.value.map((_, i, list) => ({ color: randomHex(), position: Math.round((i / (list.length - 1)) * 100) }));
  angle.value = Math.floor(Math.random() * 360);
}
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <div :style="{ background: gradient, height: '200px', borderRadius: '18px' }" />
    </div>

    <div class="dk-card">
      <div class="dk-grid">
        <div>
          <label class="dk-l">Lloji</label>
          <select v-model="type" class="dk-in">
            <option value="linear">
              Linear
            </option>
            <option value="radial">
              Radial
            </option>
            <option value="conic">
              Conic
            </option>
          </select>
        </div>
        <div v-if="type !== 'radial'">
          <label class="dk-l">Këndi: {{ angle }}°</label>
          <input v-model.number="angle" type="range" min="0" max="360" style="width: 100%">
        </div>
      </div>

      <p class="dk-title" style="margin-top: 16px">
        Ngjyrat
      </p>
      <div v-for="(stop, i) in stops" :key="i" class="dk-row" style="margin-bottom: 10px">
        <input v-model="stop.color" type="color" style="width: 48px; height: 38px; border: 0; background: none">
        <input v-model.number="stop.position" type="range" min="0" max="100" style="flex: 1; min-width: 120px">
        <span class="dk-muted" style="width: 40px">{{ stop.position }}%</span>
        <button type="button" class="dk-btn alt" :disabled="stops.length <= 2" @click="removeStop(i)">
          ✕
        </button>
      </div>
      <div class="dk-row">
        <button type="button" class="dk-btn alt" :disabled="stops.length >= 6" @click="addStop">
          + Shto ngjyrë
        </button>
        <button type="button" class="dk-btn" @click="randomize">
          🎲 Të rastësishme
        </button>
      </div>
    </div>

    <div class="dk-card">
      <p class="dk-title">
        Kodi CSS
      </p>
      <div class="dk-out">
        {{ css }}
      </div>
      <div class="dk-row" style="margin-top: 10px">
        <DkCopy :text="css" label="Kopjo CSS" />
      </div>
    </div>
  </DkTool>
</template>
