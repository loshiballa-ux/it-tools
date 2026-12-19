<script setup lang="ts">
import { computed, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';
import { dkCopy } from '@/utils/dk-copy';
import { harmonies, normalizeHex, readableTextColor } from './palette.service';

const picked = ref('#4f8f72');
const typed = ref('#4f8f72');
const flash = ref('');

const hex = computed(() => normalizeHex(typed.value) ?? normalizeHex(picked.value) ?? '#4f8f72');
const groups = computed(() => harmonies(hex.value));

function onPick() {
  typed.value = picked.value;
}
async function copyColor(color: string) {
  if (await dkCopy(color)) {
    flash.value = color;
    setTimeout(() => {
      flash.value = '';
    }, 1200);
  }
}
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <div class="dk-row">
        <input v-model="picked" type="color" style="width: 64px; height: 48px; border: 0; background: none" @input="onPick">
        <input v-model="typed" class="dk-in" style="max-width: 180px" maxlength="7" placeholder="#4f8f72">
        <span v-if="!normalizeHex(typed)" class="dk-warn">Shkruaj një ngjyrë hex të vlefshme (p.sh. #4f8f72).</span>
      </div>
    </div>

    <div v-for="group in groups" :key="group.name" class="dk-card">
      <p class="dk-title">
        {{ group.name }}
      </p>
      <div class="dk-row" style="gap: 0; border-radius: 14px; overflow: hidden">
        <button
          v-for="color in group.colors" :key="color" type="button"
          :style="{ background: color, color: readableTextColor(color), flex: 1, minWidth: '70px', height: '92px', border: 0, cursor: 'pointer', fontWeight: 700, fontFamily: 'monospace' }"
          @click="copyColor(color)"
        >
          {{ flash === color ? 'Kopjuar ✓' : color }}
        </button>
      </div>
      <div class="dk-row" style="margin-top: 10px">
        <DkCopy :text="group.colors.join(', ')" label="Kopjo të gjitha" />
      </div>
    </div>
  </DkTool>
</template>
