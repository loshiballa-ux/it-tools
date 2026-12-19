<script setup lang="ts">
const { locale } = useI18n();

const options = [
  { value: 'sq', label: 'SQ', flag: '🇦🇱', name: 'Shqip' },
  { value: 'en', label: 'EN', flag: '🇬🇧', name: 'English' },
];
</script>

<template>
  <div class="dk-lang" role="group" aria-label="Language" data-no-translate>
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      class="dk-lang-btn"
      :class="{ on: locale === o.value }"
      :title="o.name"
      @click="locale = o.value"
    >
      <span class="dk-lang-flag">{{ o.flag }}</span>{{ o.label }}
    </button>
  </div>
</template>

<style scoped>
.dk-lang { display: inline-flex; border: 1.5px solid #2f4a3c; border-radius: 999px; overflow: hidden; }
.dk-lang-btn { border: 0; background: transparent; color: inherit; padding: 5px 10px; cursor: pointer; font: inherit; font-weight: 800; font-size: 12px; letter-spacing: .5px; display: inline-flex; align-items: center; gap: 5px; }
.dk-lang-btn.on { background: #2f4a3c; color: #fff; }
.dk-lang-flag { font-size: 15px; line-height: 1; }
</style>
