<script setup lang="ts">
import { computed, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useToolStore } from '@/tools/tools.store';
import { artFor } from '@/utils/dk-art';

const router = useRouter();
const toolStore = useToolStore();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

interface Meta { kind: string; color: string; sq: string; en: string; dsq: string; den: string }
const META: Record<string, Meta> = {
  'Finance': { kind: 'finance', color: '#2f8f6a', sq: 'Financë & baste', en: 'Finance & betting', dsq: 'Laboratori i basteve me AI: skaner value bets, analizues ndeshjesh, arbitrazh, stake i zgjuar dhe trajner kapitali.', den: 'The AI betting lab: value bet scanner, match analyzer, arbitrage, smart stakes and bankroll coach.' },
  'Images and videos': { kind: 'images', color: '#c0782f', sq: 'Imazhe & media', en: 'Images & media', dsq: 'Konverto, ngjesh dhe kthe imazhe në PDF direkt në shfletues.', den: 'Convert, compress and turn images into PDF right in your browser.' },
  'Development': { kind: 'dev', color: '#4a6fd1', sq: 'Zhvillim', en: 'Development', dsq: 'Regex, JSON, git, cron dhe gjithçka për kodin.', den: 'Regex, JSON, git, cron and everything for code.' },
  'Converter': { kind: 'converter', color: '#8a5fd1', sq: 'Konvertues', en: 'Converters', dsq: 'Nga një format në tjetrin, shpejt dhe pa gabime.', den: 'From one format to another, fast and without mistakes.' },
  'Data': { kind: 'data', color: '#0f9aa8', sq: 'Të dhëna', en: 'Data', dsq: 'CSV, JSON, tabela dhe formatim i të dhënave.', den: 'CSV, JSON, tables and data formatting.' },
  'Text': { kind: 'text', color: '#c2527a', sq: 'Tekst', en: 'Text', dsq: 'Krahaso, pastro dhe transformo tekste.', den: 'Compare, clean and transform text.' },
  'Math': { kind: 'math', color: '#d1892f', sq: 'Matematikë', en: 'Math', dsq: 'Llogaritje, përqindje dhe njësi në një vend.', den: 'Calculations, percentages and units in one place.' },
  'Web': { kind: 'web', color: '#2f7fd1', sq: 'Web', en: 'Web', dsq: 'Vegla për faqe, URL, HTTP dhe dizajn.', den: 'Tools for pages, URLs, HTTP and design.' },
  'Network': { kind: 'network', color: '#4f8f72', sq: 'Rrjet', en: 'Network', dsq: 'IP, subnet dhe llogaritje rrjeti.', den: 'IP, subnet and network calculations.' },
  'Crypto': { kind: 'crypto', color: '#6b6bd1', sq: 'Siguri & kripto', en: 'Security & crypto', dsq: 'Hash, fjalëkalime, token dhe enkriptim.', den: 'Hashes, passwords, tokens and encryption.' },
};
const ORDER = ['Finance', 'Images and videos', 'Development', 'Converter', 'Data', 'Text', 'Math', 'Web', 'Network', 'Crypto'];

const open = reactive<Record<string, boolean>>({});
const sections = computed(() => {
  const names = toolStore.toolsByCategory.map(c => c.name);
  const sorted = [...names].sort((a, b) => {
    const ia = ORDER.indexOf(a) < 0 ? 99 : ORDER.indexOf(a);
    const ib = ORDER.indexOf(b) < 0 ? 99 : ORDER.indexOf(b);
    return ia - ib;
  });
  return sorted.map((name) => {
    const m = META[name] || { kind: 'dev', color: '#4f8f72', sq: name, en: name, dsq: '', den: '' };
    const tools = toolStore.tools.filter(t => t.category === name);
    return { name, m, tools, art: artFor(m.kind) };
  }).filter(s => s.tools.length > 0);
});

function jump(name: string) {
  document.getElementById(`dk-cat-${name.replace(/\W+/g, '-')}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>

<template>
  <div id="dk-sections" class="secs" data-no-translate>
    <nav class="secs-nav">
      <button v-for="s in sections" :key="s.name" :style="{ '--c': s.m.color }" @click="jump(s.name)">
        <i />{{ T(s.m.sq, s.m.en) }}<span>{{ s.tools.length }}</span>
      </button>
    </nav>

    <section
      v-for="(s, i) in sections"
      :id="`dk-cat-${s.name.replace(/\W+/g, '-')}`"
      :key="s.name"
      class="sec"
      :class="{ flip: i % 2 === 1 }"
      :style="{ '--c': s.m.color }"
    >
      <div class="sec-banner">
        <div class="sec-art" v-html="s.art" />
        <div class="sec-text">
          <small>{{ String(i + 1).padStart(2, '0') }} · {{ s.tools.length }} {{ T('vegla', 'tools') }}</small>
          <h2>{{ T(s.m.sq, s.m.en) }}</h2>
          <p>{{ T(s.m.dsq, s.m.den) }}</p>
        </div>
      </div>
      <div class="sec-grid">
        <router-link v-for="t in (open[s.name] ? s.tools : s.tools.slice(0, 4))" :key="t.path" :to="t.path" class="tile">
          <span class="tile-ic"><n-icon size="24" :component="t.icon" /></span>
          <span class="tile-tx">
            <b>{{ t.name }}</b>
            <small>{{ t.description }}</small>
          </span>
        </router-link>
      </div>
      <button v-if="s.tools.length > 4" class="sec-more" @click="open[s.name] = !open[s.name]">
        {{ open[s.name] ? T('Shfaq më pak ↑', 'Show less ↑') : T(`Shiko të gjitha ${s.tools.length} →`, `See all ${s.tools.length} →`) }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.secs-nav {
  position: sticky;
  top: 74px;
  z-index: 20;
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 10px;
  margin: 26px 0 8px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.78);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(134, 187, 160, 0.35);
  box-shadow: 0 8px 22px rgba(47, 74, 60, 0.1);
  scrollbar-width: none;
}
.secs-nav::-webkit-scrollbar { display: none; }
:global(.dark) .secs-nav { background: rgba(30, 40, 35, 0.8); }
.secs-nav button {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid color-mix(in srgb, var(--c) 35%, transparent);
  background: color-mix(in srgb, var(--c) 10%, transparent);
  color: var(--c);
  font: inherit;
  font-weight: 700;
  font-size: 13.5px;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.secs-nav button i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
.secs-nav button span { font-size: 11px; opacity: 0.7; }
.sec {
  margin-top: 34px;
  padding: 18px;
  border-radius: 30px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--c) 9%, transparent), transparent 70%);
  border: 1px solid color-mix(in srgb, var(--c) 22%, transparent);
  scroll-margin-top: 150px;
}
.sec-banner {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 10px 12px 18px;
}
.flip .sec-banner { flex-direction: row-reverse; }
.sec-art {
  flex: none;
  width: min(300px, 42%);
  color: var(--c);
  filter: drop-shadow(0 14px 18px color-mix(in srgb, var(--c) 30%, transparent));
}
.sec-art :deep(svg) { width: 100%; height: auto; display: block; }
.sec-art :deep(.a-float) { animation: aflt 5s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.sec-art :deep(.a-bob) { animation: aflt 4s ease-in-out -1.5s infinite; transform-box: fill-box; transform-origin: center; }
.sec-art :deep(.a-blink) { animation: ablink 1s steps(2) infinite; }
.sec-text small { font-weight: 800; letter-spacing: 0.08em; color: var(--c); }
.sec-text h2 { margin: 4px 0 6px; font-size: clamp(24px, 3.2vw, 36px); font-weight: 800; letter-spacing: -0.01em; }
.sec-text p { margin: 0; opacity: 0.7; font-size: 15.5px; line-height: 1.5; max-width: 460px; }
.sec-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}
.tile {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 14px;
  border-radius: 20px;
  text-decoration: none;
  color: inherit;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid color-mix(in srgb, var(--c) 20%, transparent);
  box-shadow: 0 1px 0 #fff inset, 0 4px 0 color-mix(in srgb, var(--c) 22%, transparent), 0 10px 18px rgba(47, 74, 60, 0.08);
  transition: transform 0.18s, box-shadow 0.18s;
}
:global(.dark) .tile { background: rgba(38, 50, 44, 0.92); }
.tile:hover { transform: translateY(-4px); box-shadow: 0 1px 0 #fff inset, 0 8px 0 color-mix(in srgb, var(--c) 28%, transparent), 0 18px 26px rgba(47, 74, 60, 0.16); }
.tile-ic {
  flex: none;
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  color: #fff;
  background: linear-gradient(145deg, var(--c), color-mix(in srgb, var(--c) 60%, #000));
}
.tile-tx { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tile-tx b { font-size: 15px; }
.tile-tx small { font-size: 12.5px; opacity: 0.65; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sec-more {
  margin: 14px 0 2px 4px;
  border: 0;
  background: none;
  color: var(--c);
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}
@keyframes aflt { 50% { transform: translateY(-7px); } }
@keyframes ablink { 50% { opacity: 0; } }
@media (max-width: 700px) {
  .sec-banner, .flip .sec-banner { flex-direction: column; align-items: flex-start; }
  .sec-art { width: 70%; }
  .secs-nav { top: 66px; }
}
@media (prefers-reduced-motion: reduce) {
  .sec-art :deep(*) { animation: none !important; }
}
</style>
