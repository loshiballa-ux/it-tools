<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getFields, setFieldValue } from '@/utils/dk-fields';

const route = useRoute();
const { locale } = useI18n();
const restored = ref(false);
// sensitive tools never keep their input
const SKIP = new Set(['bcrypt', 'hmac-generator', 'password-strength-analyser', 'token-generator', 'jwt-parser', 'otp-code-generator-and-validator']);
const key = () => `dk_in:${route.path}`;
const skip = () => SKIP.has(route.path.replace(/\//g, ''));

let timer: ReturnType<typeof setTimeout> | undefined;

function restore() {
  if (skip()) {
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key()) || 'null') as string[] | null;
    const fields = getFields();
    if (!saved || !fields.length || fields.some(f => f.value !== '')) {
      return;
    }
    saved.slice(0, fields.length).forEach((value, i) => {
      if (value) {
        setFieldValue(fields[i], value);
      }
    });
    restored.value = saved.some(Boolean);
  }
  catch {}
}

function onInput(event: Event) {
  const target = event.target as HTMLElement | null;
  if (skip() || !target || !target.closest('.tool-content')) {
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      const values = getFields().map(f => f.value);
      if (values.some(Boolean) && values.join('').length < 50000) {
        localStorage.setItem(key(), JSON.stringify(values));
      }
      else {
        localStorage.removeItem(key());
      }
    }
    catch {}
  }, 500);
}

function forget() {
  try {
    localStorage.removeItem(key());
  }
  catch {}
  getFields().forEach(f => setFieldValue(f, ''));
  restored.value = false;
}

onMounted(() => {
  setTimeout(restore, 400);
  document.addEventListener('input', onInput, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('input', onInput, true);
  clearTimeout(timer);
});
</script>

<template>
  <div v-if="restored" class="dk-restored" data-no-translate>
    <span>{{ locale === 'en' ? '↺ Your last input was restored.' : '↺ U rikthye ajo që kishe shkruar herën e fundit.' }}</span>
    <button type="button" @click="forget">
      {{ locale === 'en' ? 'Clear' : 'Pastro' }}
    </button>
  </div>
</template>

<style scoped>
.dk-restored { display: flex; gap: 10px; align-items: center; justify-content: center; margin: -8px auto 14px; font-size: 13px; opacity: 0.8; }
.dk-restored button { border: 0; background: none; text-decoration: underline; cursor: pointer; font: inherit; color: inherit; font-weight: 700; }
</style>
