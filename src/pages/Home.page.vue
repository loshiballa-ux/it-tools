<script setup lang="ts">
import { IconDragDrop } from '@tabler/icons-vue';
import { useHead } from '@vueuse/head';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import Draggable from 'vuedraggable';
import ToolCard from '../components/ToolCard.vue';
import DkRecent from '../components/DkRecent.vue';
import DkFocus from '../components/DkFocus.vue';
import DkHero from '../components/DkHero.vue';
import DkIcon from '../components/DkIcon.vue';
import DkSections from '../components/DkSections.vue';
import { useToolStore } from '@/tools/tools.store';

const toolStore = useToolStore();
const router = useRouter();
useHead({ title: 'Dekrozo - Betting, finance and online tools' });
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const favoriteTools = computed(() => toolStore.favoriteTools);

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
  }
  finally {
    window.location.href = '/';
  }
}

function onUpdateFavoriteTools() {
  toolStore.updateFavoriteTools(favoriteTools.value);
}

const why = computed(() => [
  { i: 'bolt', t: T('Të shpejta', 'Fast'), d: T('Hapen menjëherë dhe punojnë direkt në shfletuesin tënd.', 'Open instantly and run right in your browser.') },
  { i: 'lock', t: T('Private', 'Private'), d: T('Shumica e veglave punojnë në pajisjen tënde, pa dërguar të dhëna askund.', 'Most tools run on your device and send nothing anywhere.') },
  { i: 'cloud', t: T('Ruhen në llogari', 'Saved to your account'), d: T('Ditari, kapitali dhe të preferuarat sinkronizohen mes pajisjeve.', 'Your journal, bankroll and favourites sync across devices.') },
  { i: 'gift', t: T('Falas', 'Free'), d: T('Pa abonim dhe pa kufizime. Përdori sa herë të duash.', 'No subscription and no limits. Use them as often as you like.') },
]);
const steps = computed(() => [
  { n: '1', t: T('Hyr në llogari', 'Sign in'), d: T('Një kod 6-shifror në email. Pa fjalëkalim për të mbajtur mend.', 'A 6-digit code by email. No password to remember.') },
  { n: '2', t: T('Zgjidh veglën', 'Pick a tool'), d: T('Nga rezultatet live te ditari, kalkulatorët dhe formatet.', 'From live scores to the journal, calculators and formats.') },
  { n: '3', t: T('Ruaje dhe vazhdo', 'Save and continue'), d: T('Gjithçka ruhet automatikisht dhe të pret në çdo pajisje.', 'Everything saves automatically and waits for you on any device.') },
]);
const faq = computed(() => [
  { q: T('A janë veglat falas?', 'Are the tools free?'), a: T('Po. Të gjitha veglat janë falas dhe pa kufizim përdorimi.', 'Yes. Every tool is free with no usage limits.') },
  { q: T('A më dërgohen të dhënat në server?', 'Is my data sent to a server?'), a: T('Shumica e veglave punojnë tërësisht në shfletues. Vetëm ditari dhe të preferuarat sinkronizohen kur je i kyçur.', 'Most tools run entirely in your browser. Only your journal and favourites sync when you are signed in.') },
  { q: T('Nga vijnë rezultatet e ndeshjeve?', 'Where do match results come from?'), a: T('Nga ESPN. Mund të vonojnë pak dhe nuk përbëjnë këshillë basteje.', 'From ESPN. They can lag slightly and are not betting advice.') },
  { q: T('A jep Dekrozo këshilla basteje?', 'Does Dekrozo give betting advice?'), a: T('Jo. Veglat të ndihmojnë të llogarisësh dhe të organizohesh. Luaj me përgjegjësi.', 'No. The tools help you calculate and stay organised. Play responsibly.') },
]);
</script>

<template>
  <div class="dk-home pt-10px">
    <div class="grid-wrapper">
      <DkHero />

      <DkFocus />

      <DkRecent />

      <transition name="height">
        <div v-if="toolStore.favoriteTools.length > 0">
          <h3 class="mb-5px mt-25px text-neutral-400 font-500">
            {{ $t('home.categories.favoriteTools') }}
            <c-tooltip :tooltip="$t('home.categories.favoritesDndToolTip')">
              <n-icon :component="IconDragDrop" size="18" />
            </c-tooltip>
          </h3>
          <Draggable
            :list="favoriteTools"
            class="grid grid-cols-1 gap-12px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4"
            ghost-class="ghost-favorites-draggable"
            item-key="name"
            @end="onUpdateFavoriteTools"
          >
            <template #item="{ element: tool }">
              <ToolCard :tool="tool" />
            </template>
          </Draggable>
        </div>
      </transition>

      <DkSections />

      <section class="hm-block" data-no-translate>
        <h2>{{ T('Si funksionon', 'How it works') }}</h2>
        <div class="hm-steps">
          <div v-for="s in steps" :key="s.n" class="hm-step">
            <span>{{ s.n }}</span>
            <b>{{ s.t }}</b>
            <small>{{ s.d }}</small>
          </div>
        </div>
      </section>

      <section class="hm-block" data-no-translate>
        <h2>{{ T('Pse Dekrozo', 'Why Dekrozo') }}</h2>
        <div class="hm-why">
          <div v-for="w in why" :key="w.t" class="hm-w">
            <i><DkIcon :name="w.i" size="1em" /></i>
            <b>{{ w.t }}</b>
            <small>{{ w.d }}</small>
          </div>
        </div>
      </section>

      <section class="hm-block" data-no-translate>
        <h2>{{ T('Pyetje të shpeshta', 'FAQ') }}</h2>
        <details v-for="f in faq" :key="f.q" class="hm-faq">
          <summary>{{ f.q }}</summary>
          <p>{{ f.a }}</p>
        </details>
      </section>

      <section class="hm-cta" data-no-translate>
        <div>
          <h2>{{ T('Gati të nisësh?', 'Ready to start?') }}</h2>
          <p>{{ T('Hap rezultatet live ose ditarin tënd tani.', 'Open live scores or your journal now.') }}</p>
        </div>
        <div class="hm-cta-b">
          <button class="hm-b" @click="router.push('/sports')">
            <DkIcon name="football" /> {{ T('Rezultate & Lajme', 'Scores & News') }}
          </button>
          <button class="hm-b hm-g" @click="logout">
            {{ T('Dil nga llogaria', 'Sign out') }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped lang="less">
.height-enter-active,
.height-leave-active {
  transition: all 0.5s ease-in-out;
  overflow: hidden;
  max-height: 500px;
}

.height-enter-from,
.height-leave-to {
  max-height: 42px;
  overflow: hidden;
  opacity: 0;
  margin-bottom: 0;
}

.ghost-favorites-draggable {
  opacity: 0.4;
}

.hm-block {
  margin-top: 46px;
}
.hm-block h2 {
  margin: 0 0 16px;
  font-size: clamp(22px, 3vw, 30px);
  font-weight: 800;
}
.hm-steps,
.hm-why {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}
.hm-step,
.hm-w {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px;
  border-radius: 24px;
  background: linear-gradient(180deg, #fff, #eef5f0);
  border: 1px solid rgba(134, 187, 160, 0.4);
  box-shadow: 0 1px 0 #fff inset, 0 5px 0 #cfe3d6, 0 14px 22px rgba(47, 74, 60, 0.1);
}
.hm-step span {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-weight: 800;
  background: linear-gradient(145deg, #4f8f72, #2f4a3c);
}
.hm-w i {
  font-style: normal;
  font-size: 30px;
}
.hm-step small,
.hm-w small {
  opacity: 0.7;
  line-height: 1.5;
}
.hm-faq {
  margin-bottom: 10px;
  padding: 14px 18px;
  border-radius: 18px;
  background: rgba(134, 187, 160, 0.12);
  border: 1px solid rgba(134, 187, 160, 0.35);
}
.hm-faq summary {
  cursor: pointer;
  font-weight: 700;
}
.hm-faq p {
  margin: 10px 0 0;
  opacity: 0.75;
  line-height: 1.55;
}
.hm-cta {
  margin-top: 46px;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding: 28px;
  border-radius: 30px;
  color: #fff;
  background: linear-gradient(135deg, #2f4a3c, #4f8f72);
  box-shadow: 0 22px 44px rgba(47, 74, 60, 0.3);
}
.hm-cta h2 {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 800;
}
.hm-cta p {
  margin: 0;
  opacity: 0.85;
}
.hm-cta-b {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.hm-b {
  border: 0;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  padding: 13px 20px;
  border-radius: 16px;
  color: #2f4a3c;
  background: linear-gradient(180deg, #fbefd6, #f2e2c6);
  box-shadow: 0 4px 0 #c9b384, 0 12px 20px rgba(0, 0, 0, 0.25);
}
.hm-g {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: none;
}
</style>
