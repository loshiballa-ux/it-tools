<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';

type Mode = 'focus' | 'short' | 'long';

const minutes = ref<Record<Mode, number>>({ focus: 25, short: 5, long: 15 });
const mode = ref<Mode>('focus');
const remaining = ref(25 * 60);
const running = ref(false);
const done = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;
let endsAt = 0;
const originalTitle = document.title;

const labels: Record<Mode, string> = { focus: '🎯 Fokus', short: '☕ Pushim i shkurtër', long: '🌴 Pushim i gjatë' };
const display = computed(() => {
  const m = Math.floor(remaining.value / 60);
  const s = remaining.value % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
});
const progress = computed(() => 100 - (remaining.value / Math.max(1, minutes.value[mode.value] * 60)) * 100);

function beep() {
  try {
    const Ctx = window.AudioContext;
    const audio = new Ctx();
    [0, 0.25, 0.5].forEach((offset) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(audio.currentTime + offset);
      osc.stop(audio.currentTime + offset + 0.15);
    });
  }
  catch {
    // audio is optional
  }
}

function stop() {
  running.value = false;
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
  document.title = originalTitle;
}

function setMode(next: Mode) {
  stop();
  mode.value = next;
  remaining.value = Math.max(1, Number(minutes.value[next]) || 1) * 60;
}

function tick() {
  remaining.value = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
  document.title = `${display.value} · Dekrozo`;
  if (remaining.value <= 0) {
    stop();
    beep();
    if (mode.value === 'focus') {
      done.value += 1;
      setMode(done.value % 4 === 0 ? 'long' : 'short');
    }
    else {
      setMode('focus');
    }
  }
}

function toggle() {
  if (running.value) {
    stop();
    return;
  }
  running.value = true;
  endsAt = Date.now() + remaining.value * 1000;
  timer = setInterval(tick, 500);
}

function reset() {
  setMode(mode.value);
}

onBeforeUnmount(stop);
</script>

<template>
  <DkTool>
    <div class="dk-card" style="text-align: center">
      <div class="dk-row" style="justify-content: center; margin-bottom: 16px">
        <button v-for="m in (['focus', 'short', 'long'] as Mode[])" :key="m" type="button" class="dk-btn" :class="{ alt: mode !== m }" @click="setMode(m)">
          {{ labels[m] }}
        </button>
      </div>
      <div style="font-size: clamp(64px, 18vw, 120px); font-weight: 800; font-family: ui-monospace, Menlo, monospace; line-height: 1">
        {{ display }}
      </div>
      <div style="height: 10px; border-radius: 99px; background: rgba(128, 128, 128, 0.25); margin: 18px auto; max-width: 420px; overflow: hidden">
        <div :style="{ width: `${progress}%`, height: '100%', background: '#12916b', transition: 'width .5s linear' }" />
      </div>
      <div class="dk-row" style="justify-content: center">
        <button type="button" class="dk-btn" @click="toggle">
          {{ running ? '⏸ Pauzë' : '▶ Fillo' }}
        </button>
        <button type="button" class="dk-btn alt" @click="reset">
          ↺ Rivendos
        </button>
      </div>
      <p class="dk-muted" style="margin-top: 14px">
        Sesione fokusi të përfunduara: <b>{{ done }}</b> {{ '🍅'.repeat(Math.min(done, 12)) }}
      </p>
    </div>

    <div class="dk-card">
      <p class="dk-title">
        Cakto kohët (minuta)
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">Fokus</label>
          <input v-model.number="minutes.focus" class="dk-in" type="number" min="1" max="180" @change="setMode(mode)">
        </div>
        <div>
          <label class="dk-l">Pushim i shkurtër</label>
          <input v-model.number="minutes.short" class="dk-in" type="number" min="1" max="60" @change="setMode(mode)">
        </div>
        <div>
          <label class="dk-l">Pushim i gjatë</label>
          <input v-model.number="minutes.long" class="dk-in" type="number" min="1" max="90" @change="setMode(mode)">
        </div>
      </div>
    </div>
  </DkTool>
</template>
