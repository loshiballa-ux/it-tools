<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { SECTIONS, SUPPORT_EMAIL } from '@/utils/company-content';

const route = useRoute();
const router = useRouter();
const { locale } = useI18n();
const idx = computed(() => (locale.value === 'en' ? 1 : 0));

const links = computed(() => [
  { label: idx.value ? 'Dashboard' : 'Paneli', to: '/' },
  { label: idx.value ? 'Scores & News' : 'Rezultate & Lajme', to: '/sports' },
  { label: idx.value ? 'Prediction markets' : 'Tregjet e parashikimit', to: '/markets' },
  { label: idx.value ? 'Virtual casino' : 'Kazinoja virtuale', to: '/casino' },
  { label: idx.value ? 'Bet journal' : 'Ditar basteve', to: '/bet-journal' },
  ...SECTIONS.filter(s => s.id !== 'privacy').map(s => ({ label: s.title[idx.value], to: `/company/${s.id}` })),
  { label: idx.value ? 'Privacy' : 'Privatësia', to: '/company/privacy' },
]);

function go(to: string) {
  router.push(to);
}
</script>

<template>
  <nav class="dk-nav" data-no-translate>
    <button
      v-for="l in links"
      :key="l.to"
      type="button"
      class="dk-nav-i"
      :class="{ on: route.path === l.to }"
      @click="go(l.to)"
    >
      {{ l.label }}
    </button>
    <a class="dk-nav-i mail" :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
  </nav>
</template>

<style scoped>
.dk-nav { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px 6px; }
.dk-nav-i { all: unset; box-sizing: border-box; cursor: pointer; padding: 9px 12px; border-radius: 12px; font-size: 14px; font-weight: 700; }
.dk-nav-i:hover { background: rgba(134, 187, 160, 0.22); }
.dk-nav-i.on { background: #86bba0; color: #16281f; }
.dk-nav-i.mail { font-weight: 500; font-size: 12px; opacity: .7; text-decoration: none; color: inherit; }
</style>
