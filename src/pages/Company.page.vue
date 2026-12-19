<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useHead } from '@vueuse/head';
import { SECTIONS, SUPPORT_EMAIL } from '@/utils/company-content';
import type { SectionId } from '@/utils/company-content';

const route = useRoute();
const router = useRouter();
const { locale } = useI18n();
const idx = computed(() => (locale.value === 'en' ? 1 : 0));
const current = computed(() => SECTIONS.find(s => s.id === (route.params.section as SectionId)) ?? SECTIONS[0]);
useHead({ title: computed(() => `${current.value.title[idx.value]} - Dekrozo`) });
</script>

<template>
  <div class="co" data-no-translate>
    <div class="co-tabs">
      <button v-for="s in SECTIONS" :key="s.id" type="button" :class="{ on: s.id === current.id }" @click="router.push(`/company/${s.id}`)">
        {{ s.title[idx] }}
      </button>
    </div>
    <h1>{{ current.title[idx] }}</h1>
    <p v-for="(p, i) in current.paras" :key="i">
      {{ p[idx] }}
    </p>
    <ul v-if="current.bullets">
      <li v-for="(b, i) in current.bullets" :key="i">
        {{ b[idx] }}
      </li>
    </ul>
    <div v-if="current.id === 'contact'" class="co-card">
      <div class="co-k">
        Email
      </div>
      <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
    </div>
    <button v-if="current.id === 'tools'" type="button" class="co-cta" @click="router.push('/')">
      {{ idx ? 'Open all tools' : 'Hap të gjitha veglat' }}
    </button>
  </div>
</template>

<style scoped>
.co { max-width: 640px; margin: 20px auto 0; line-height: 1.65; }
.co h1 { font-size: 34px; margin: 18px 0 12px; font-weight: 800; }
.co-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.co-tabs button { border: 0; font: inherit; font-weight: 700; font-size: 13px; padding: 8px 14px; border-radius: 999px; cursor: pointer; background: rgba(134, 187, 160, 0.22); color: inherit; }
.co-tabs button.on { background: #86bba0; color: #16281f; }
.co-card { margin-top: 18px; padding: 18px 20px; border-radius: 18px; background: rgba(134, 187, 160, 0.18); }
.co-k { font-size: 12px; opacity: .6; text-transform: uppercase; letter-spacing: 1px; }
.co-card a { font-size: 22px; font-weight: 800; color: inherit; }
.co-cta { margin-top: 18px; border: 0; background: #2f4a3c; color: #fff; font: inherit; font-weight: 700; padding: 12px 22px; border-radius: 999px; cursor: pointer; }
</style>
