<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useToolStore } from '@/tools/tools.store';

const { locale } = useI18n();
const router = useRouter();
const store = useToolStore();
const paths = ref<string[]>([]);

onMounted(() => {
  try {
    paths.value = JSON.parse(localStorage.getItem('dk_recent') || '[]') as string[];
  }
  catch {}
});

const items = computed(() => paths.value
  .map(p => store.tools.find(t => t.path === p))
  .filter(Boolean)
  .slice(0, 6) as { path: string; name: string }[]);
</script>

<template>
  <div v-if="items.length" class="dk-recent" data-no-translate>
    <h3 class="mb-8px mt-25px text-neutral-400 font-500">
      {{ locale === 'en' ? 'Recently used' : 'Përdorur së fundmi' }}
    </h3>
    <div class="dk-recent-row">
      <button v-for="t in items" :key="t.path" type="button" @click="router.push(t.path)">
        {{ t.name }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.dk-recent-row { display: flex; flex-wrap: wrap; gap: 10px; }
.dk-recent-row button {
  border: 1.5px solid rgba(148, 163, 184, 0.6);
  border-radius: 14px;
  padding: 9px 16px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  color: #273852;
  background: #fff;
  box-shadow: 0 1px 0 #fff inset, 0 8px 12px rgba(15, 23, 42, 0.1);
  transition: transform 0.12s ease;
}
.dk-recent-row button:hover { transform: translateY(-2px); }
.dark .dk-recent-row button { color: #dae2ed; background: linear-gradient(180deg, #364254, #26303e); box-shadow: none; }
</style>
