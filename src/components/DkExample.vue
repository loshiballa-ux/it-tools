<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { EXAMPLES } from '@/utils/tool-examples';
import { getFields, setFieldValue } from '@/utils/dk-fields';

const route = useRoute();
const { locale } = useI18n();
const en = computed(() => locale.value === 'en');
const example = computed(() => EXAMPLES[route.path.replace(/\//g, '')]);

function fill() {
  const values = example.value;
  if (!values) {
    return;
  }
  getFields().slice(0, values.length).forEach((el, i) => setFieldValue(el, values[i]));
}

function clear() {
  getFields().forEach(el => setFieldValue(el, ''));
}
</script>

<template>
  <div v-if="example" class="dk-example" data-no-translate>
    <button type="button" class="dk-ex-btn dk-ex-main" @click="fill">
      ✨ {{ en ? 'Try an example' : 'Provo një shembull' }}
    </button>
    <button type="button" class="dk-ex-btn" @click="clear">
      {{ en ? 'Clear' : 'Pastro' }}
    </button>
  </div>
</template>

<style scoped>
.dk-example {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin: -14px auto 18px;
  max-width: 600px;
}
.dk-ex-btn {
  border: 1.5px solid rgba(148, 163, 184, 0.7);
  border-radius: 12px;
  padding: 9px 16px;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  color: #273852;
  background: #fff;
  box-shadow: 0 1px 0 #fff inset, 0 8px 12px rgba(15, 23, 42, 0.12);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.dk-ex-main {
  color: #fff;
  border-color: #273852;
  background: linear-gradient(180deg, #455978, #273852);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.3) inset, 0 8px 12px rgba(15, 23, 42, 0.3);
}
.dk-ex-btn:hover { transform: translateY(-2px); }
.dk-ex-btn:active { transform: translateY(2px); box-shadow: none; }
.dark .dk-ex-btn:not(.dk-ex-main) { color: #dae2ed; background: linear-gradient(180deg, #364254, #26303e); box-shadow: none; }
</style>
