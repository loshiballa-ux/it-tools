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
  border: 1.5px solid rgba(134, 187, 160, 0.7);
  border-radius: 12px;
  padding: 9px 16px;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  color: #2f4a3c;
  background: linear-gradient(180deg, #ffffff, #e3efe7);
  box-shadow: 0 1px 0 #fff inset, 0 3px 0 #a9cdb8, 0 8px 12px rgba(47, 74, 60, 0.12);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.dk-ex-main {
  color: #fff;
  border-color: #2f4a3c;
  background: linear-gradient(180deg, #4d6f5d, #2f4a3c);
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.3) inset, 0 3px 0 #1f3329, 0 8px 12px rgba(31, 51, 41, 0.3);
}
.dk-ex-btn:hover { transform: translateY(-2px); }
.dk-ex-btn:active { transform: translateY(2px); box-shadow: none; }
.dark .dk-ex-btn:not(.dk-ex-main) { color: #d9eee2; background: linear-gradient(180deg, #3b4f44, #2a3a32); box-shadow: 0 3px 0 #1c2822; }
</style>
