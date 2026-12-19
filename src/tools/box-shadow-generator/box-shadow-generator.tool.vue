<script setup lang="ts">
import { computed, ref } from 'vue';
import { buildShadow } from './shadow.service';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';

const x = ref(0);
const y = ref(12);
const blur = ref(32);
const spread = ref(-4);
const color = ref('#2f4a3c');
const opacity = ref(25);
const inset = ref(false);
const radius = ref(20);

const shadow = computed(() => buildShadow({
  x: Number(x.value),
  y: Number(y.value),
  blur: Number(blur.value),
  spread: Number(spread.value),
  color: color.value,
  opacity: Number(opacity.value),
  inset: inset.value,
}));
const css = computed(() => `box-shadow: ${shadow.value};\nborder-radius: ${radius.value}px;`);
</script>

<template>
  <DkTool>
    <div class="dk-card" style="display: flex; justify-content: center; padding: 50px 18px">
      <div :style="{ width: '180px', height: '120px', background: 'rgba(128,128,128,.15)', borderRadius: `${radius}px`, boxShadow: shadow }" />
    </div>

    <div class="dk-card">
      <div class="dk-grid">
        <div>
          <label class="dk-l">Horizontal (X): {{ x }}px</label>
          <input v-model.number="x" type="range" min="-60" max="60" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Vertikal (Y): {{ y }}px</label>
          <input v-model.number="y" type="range" min="-60" max="60" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Turbullim (blur): {{ blur }}px</label>
          <input v-model.number="blur" type="range" min="0" max="120" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Përhapje (spread): {{ spread }}px</label>
          <input v-model.number="spread" type="range" min="-40" max="60" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Opaciteti: {{ opacity }}%</label>
          <input v-model.number="opacity" type="range" min="0" max="100" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Këndet: {{ radius }}px</label>
          <input v-model.number="radius" type="range" min="0" max="60" style="width: 100%">
        </div>
        <div>
          <label class="dk-l">Ngjyra</label>
          <input v-model="color" type="color" style="width: 64px; height: 40px; border: 0; background: none">
        </div>
        <div>
          <label class="dk-l">Brenda (inset)</label>
          <input v-model="inset" type="checkbox" style="width: 22px; height: 22px">
        </div>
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
