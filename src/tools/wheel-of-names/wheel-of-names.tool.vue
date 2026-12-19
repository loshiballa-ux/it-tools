<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import DkTool from '@/components/DkTool.vue';
import { WHEEL_COLORS, parseNames, randomIndex } from './wheel.service';

const text = ref('Arben\nBlerta\nDrita\nEndri\nFlori\nGenta');
const removeWinner = ref(false);
const winner = ref('');
const spinning = ref(false);
const canvas = ref<HTMLCanvasElement | null>(null);
const names = computed(() => parseNames(text.value));
let rotation = 0;
let frame = 0;

function draw() {
  const el = canvas.value;
  if (!el) {
    return;
  }
  const context = el.getContext('2d');
  if (!context) {
    return;
  }
  const size = el.width;
  const center = size / 2;
  context.clearRect(0, 0, size, size);
  const list = names.value.length > 0 ? names.value : ['?'];
  const slice = (Math.PI * 2) / list.length;
  list.forEach((name, i) => {
    const start = rotation + i * slice;
    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, center - 8, start, start + slice);
    context.closePath();
    context.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length] as string;
    context.fill();
    context.save();
    context.translate(center, center);
    context.rotate(start + slice / 2);
    context.fillStyle = '#16281f';
    context.font = `bold ${list.length > 24 ? 12 : 18}px sans-serif`;
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    context.fillText(name.length > 18 ? `${name.slice(0, 17)}…` : name, center - 24, 0);
    context.restore();
  });
  context.beginPath();
  context.arc(center, center, 26, 0, Math.PI * 2);
  context.fillStyle = '#ffffff';
  context.fill();
  // pointer at the top
  context.beginPath();
  context.moveTo(center - 14, 2);
  context.lineTo(center + 14, 2);
  context.lineTo(center, 34);
  context.closePath();
  context.fillStyle = '#2f4a3c';
  context.fill();
}

function spin() {
  const list = names.value;
  if (spinning.value || list.length < 2) {
    return;
  }
  spinning.value = true;
  winner.value = '';
  const index = randomIndex(list.length);
  const slice = (Math.PI * 2) / list.length;
  // The pointer is at the top (-90deg): rotate so the chosen slice centre lands there.
  const target = -Math.PI / 2 - (index + 0.5) * slice;
  const turns = Math.PI * 2 * (6 + (randomIndex(3)));
  const current = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const wanted = ((target % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const delta = turns + ((wanted - current + Math.PI * 2) % (Math.PI * 2));
  const from = rotation;
  const duration = 5200;
  const begin = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - begin) / duration);
    const eased = 1 - (1 - t) ** 4;
    rotation = from + delta * eased;
    draw();
    if (t < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    spinning.value = false;
    winner.value = list[index] as string;
    if (removeWinner.value) {
      text.value = list.filter((_, i) => i !== index).join('\n');
    }
  };
  frame = requestAnimationFrame(step);
}

onMounted(draw);
onBeforeUnmount(() => cancelAnimationFrame(frame));
watch(names, () => {
  if (!spinning.value) {
    draw();
  }
});
</script>

<template>
  <DkTool>
    <div class="dk-card" style="text-align: center">
      <canvas ref="canvas" width="520" height="520" style="max-width: 100%; height: auto" />
      <div class="dk-row" style="justify-content: center; margin-top: 12px">
        <button type="button" class="dk-btn" :disabled="spinning || names.length < 2" @click="spin">
          🎡 {{ spinning ? 'Po rrotullohet...' : 'Rrotullo' }}
        </button>
      </div>
      <div v-if="winner" class="dk-stat dk-s2" style="margin: 16px auto 0; max-width: 360px">
        <small>🎉 Fituesi</small><b>{{ winner }}</b>
      </div>
    </div>

    <div class="dk-card">
      <label class="dk-l">Emrat (një për rresht, deri në 60)</label>
      <textarea v-model="text" class="dk-in" rows="8" />
      <label class="dk-row" style="margin-top: 10px; gap: 8px">
        <input v-model="removeWinner" type="checkbox" style="width: 20px; height: 20px">
        <span>Hiqe fituesin nga lista pas çdo rrotullimi</span>
      </label>
      <p v-if="names.length < 2" class="dk-warn">
        Shkruaj të paktën dy emra.
      </p>
      <p class="dk-muted">
        Zgjedhja bëhet me gjenerator të sigurt të rastësishëm. Rrota rrotullohet vetëm që të duket bukur.
      </p>
    </div>
  </DkTool>
</template>
