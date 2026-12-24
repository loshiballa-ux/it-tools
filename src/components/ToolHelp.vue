<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { GENERIC, TOOL_HELP } from '@/utils/tool-help';
import { useToolStore } from '@/tools/tools.store';

const route = useRoute();
const router = useRouter();
const { locale } = useI18n();
const toolStore = useToolStore();

const idx = computed(() => (locale.value === 'en' ? 1 : 0));
const key = computed(() => route.path.replace(/\//g, ''));
const entry = computed(() => TOOL_HELP[key.value]);
const faqs = computed(() => [...(entry.value?.faq ?? []), ...GENERIC]);
const open = ref<number | null>(null);

const related = computed(() => {
  const current = toolStore.tools.find(tool => tool.path === route.path);
  if (!current) {
    return [];
  }
  return toolStore.tools.filter(tool => tool.category === current.category && tool.path !== route.path).slice(0, 4);
});

const L = computed(() => (idx.value === 1
  ? { how: 'How to use it', faq: 'Frequently asked questions', related: 'Related tools' }
  : { how: 'Si ta përdorësh', faq: 'Pyetje të shpeshta', related: 'Vegla të ngjashme' }));
</script>

<template>
  <section class="dk-help" data-no-translate>
    <div v-if="entry" class="dk-help-box">
      <h3>{{ L.how }}</h3>
      <p>{{ entry.how[idx] }}</p>
    </div>
    <div class="dk-help-box">
      <h3>{{ L.faq }}</h3>
      <div v-for="(item, i) in faqs" :key="i" class="dk-faq">
        <button type="button" class="dk-faq-q" :aria-expanded="open === i" @click="open = open === i ? null : i">
          <span>{{ item.q[idx] }}</span><b>{{ open === i ? '−' : '+' }}</b>
        </button>
        <p v-if="open === i" class="dk-faq-a">
          {{ item.a[idx] }}
        </p>
      </div>
    </div>
    <div v-if="related.length" class="dk-help-box">
      <h3>{{ L.related }}</h3>
      <div class="dk-rel">
        <button v-for="tool in related" :key="tool.path" type="button" @click="router.push(tool.path)">
          {{ tool.name }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dk-help { width: 100%; max-width: 600px; margin: 28px auto 0; display: grid; gap: 14px; }
.dk-help-box { background: rgba(148, 163, 184, 0.14); border-radius: 18px; padding: 16px 18px; }
.dk-help-box h3 { margin: 0 0 8px; font-size: 15px; letter-spacing: .3px; }
.dk-help-box p { margin: 0; line-height: 1.55; opacity: .85; font-size: 14px; }
.dk-faq { border-top: 1px solid rgba(101, 107, 115, 0.25); }
.dk-faq:first-of-type { border-top: 0; }
.dk-faq-q { all: unset; box-sizing: border-box; width: 100%; display: flex; justify-content: space-between; gap: 10px; align-items: center; cursor: pointer; padding: 11px 0; font-weight: 700; font-size: 14px; }
.dk-faq-a { padding: 0 0 12px; }
.dk-rel { display: flex; flex-wrap: wrap; gap: 8px; }
.dk-rel button { border: 0; background: #7393c0; color: #121c2c; font: inherit; font-weight: 700; font-size: 13px; padding: 8px 14px; border-radius: 999px; cursor: pointer; }
</style>
