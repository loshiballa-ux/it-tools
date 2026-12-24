<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { SECTIONS, SUPPORT_EMAIL } from '@/utils/company-content';

// Ordered by how often people use them: betting first, company pages last (part="about").
const props = withDefaults(defineProps<{ part?: 'main' | 'about' }>(), { part: 'main' });
const route = useRoute();
const router = useRouter();
const { locale } = useI18n();
const idx = computed(() => (locale.value === 'en' ? 1 : 0));

const links = computed(() => props.part === 'main'
  ? [
      { label: idx.value ? 'Dashboard' : 'Paneli', to: '/' },
      { label: idx.value ? 'Scores & News' : 'Rezultate & Lajme', to: '/sports' },
      { label: idx.value ? 'My bets' : 'Kuponët e mi', to: '/sports?tab=bets' },
      { label: idx.value ? 'Virtual casino' : 'Kazinoja virtuale', to: '/casino' },
      { label: idx.value ? 'Prediction markets' : 'Tregjet e parashikimit', to: '/markets' },
      { label: idx.value ? 'Learn betting' : 'Mëso bastet', to: '/learn' },
      { label: idx.value ? 'Bet journal' : 'Ditar basteve', to: '/bet-journal' },
    ]
  : [
      ...SECTIONS.filter(s => s.id !== 'privacy').map(s => ({ label: s.title[idx.value], to: `/company/${s.id}` })),
      { label: idx.value ? 'Privacy' : 'Privatësia', to: '/company/privacy' },
      { label: idx.value ? 'Data status' : 'Statusi i të dhënave', to: '/status' },
    ]);

function go(to: string) {
  router.push(to);
}
</script>

<template>
  <nav class="dk-nav" :class="`dk-nav-${part}`" data-no-translate>
    <small v-if="part === 'about'" class="dk-nav-h">{{ idx ? 'About Dekrozo' : 'Rreth Dekrozo' }}</small>
    <button
      v-for="l in links"
      :key="l.to"
      type="button"
      class="dk-nav-i"
      :class="{ on: route.fullPath === l.to }"
      @click="go(l.to)"
    >
      {{ l.label }}
    </button>
    <a v-if="part === 'about'" class="dk-nav-i mail" :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
  </nav>
</template>

<style scoped>
.dk-nav { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px 6px; }
.dk-nav-i { all: unset; box-sizing: border-box; cursor: pointer; padding: 9px 12px; border-radius: 8px; font-size: 14px; font-weight: 600; color: inherit; transition: background-color .15s; }
.dk-nav-i:hover { background: rgba(100, 116, 139, 0.12); }
.dk-nav-i.on { background: rgba(18, 145, 107, 0.12); color: #0c7a5a; box-shadow: inset 3px 0 0 #12916b; }
.dark .dk-nav-i.on { background: rgba(52, 169, 130, 0.16); color: #6fd3ae; }
.dk-nav-about { margin-top: 18px; padding-top: 14px; border-top: 1px solid rgba(100, 116, 139, 0.2); }
.dk-nav-about .dk-nav-i { padding: 6px 12px; font-size: 13px; font-weight: 500; opacity: .8; }
.dk-nav-h { padding: 0 12px 6px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; opacity: .55; }
.dk-nav-i.mail { font-weight: 500; font-size: 12px; opacity: .6; text-decoration: none; color: inherit; }
</style>
