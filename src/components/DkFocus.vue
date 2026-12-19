<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import DkIcon from './DkIcon.vue';
import { type Entry, stats } from '@/tools/bet-journal/journal.service';

const router = useRouter();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const name = ref('');
const entries = ref<Entry[]>([]);
const bankroll = ref(1000);
const favorites = ref(0);

onMounted(() => {
  try {
    entries.value = JSON.parse(localStorage.getItem('dk_journal') || '[]') as Entry[];
    bankroll.value = Number(localStorage.getItem('dk_bankroll')) || 1000;
    favorites.value = (JSON.parse(localStorage.getItem('favoriteToolsName') || '[]') as string[]).length;
  }
  catch {}
  fetch('/api/me').then(r => (r.ok ? r.json() : null)).then((d: { user?: { firstName?: string } } | null) => {
    name.value = d?.user?.firstName || '';
  }).catch(() => {});
});

const s = computed(() => stats(entries.value, bankroll.value));
const money = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;

const cards = computed(() => [
  { to: '/bet-journal', icon: 'notebook', t: T('Ditar basteve & tradeve', 'Bet & trade journal'), d: T('Fitimi, ROI dhe grafik kapitali', 'Profit, ROI and a bankroll chart') },
  { to: '/value-bet-calculator', icon: 'target', t: T('Vlerë basti', 'Value bet'), d: T('EV, odds të drejta, marzhi', 'EV, fair odds, margin') },
  { to: '/arbitrage-calculator', icon: 'scale', t: T('Arbitrazh', 'Arbitrage'), d: T('Fitim i sigurt nga odds', 'Sure profit from odds') },
  { to: '/kelly-criterion', icon: 'math', t: T('Kriteri i Kelly', 'Kelly criterion'), d: T('Sa të vësh nga kapitali', 'How much of your bankroll') },
  { to: '/bankroll-manager', icon: 'briefcase', t: T('Menaxher kapitali', 'Bankroll manager'), d: T('Njësia dhe humbjet radhazi', 'Unit size and losing streaks') },
  { to: '/position-size-calculator', icon: 'trend', t: T('Madhësia e pozicionit', 'Position size'), d: T('Rrezik, stop dhe levë', 'Risk, stop and leverage') },
]);
</script>

<template>
  <section class="fc" data-no-translate>
    <div class="fc-head">
      <h2>{{ T('Qendra e basteve & financës', 'Betting & finance hub') }}</h2>
      <p>{{ T('Veglat që përdoren çdo ditë, në një vend.', 'The tools you use every day, in one place.') }}</p>
    </div>

    <button type="button" class="fc-live" @click="router.push('/sports')">
      <span class="fc-live-ic"><DkIcon name="football" size="1em" /></span>
      <span class="fc-live-tx">
        <b>{{ T('Rezultate & Lajme', 'Scores & News') }}</b>
        <small>{{ T('Ndeshje të drejtpërdrejta, tabela dhe lajme nga ligat kryesore', 'Live matches, tables and news from the main leagues') }}</small>
      </span>
      <span class="fc-live-go">→</span>
    </button>

    <div class="fc-grid">
      <button v-for="c in cards" :key="c.to" type="button" class="fc-card" @click="router.push(c.to)">
        <span class="fc-ic"><DkIcon :name="c.icon" size="1em" /></span>
        <b>{{ c.t }}</b>
        <small>{{ c.d }}</small>
      </button>
    </div>

    <div class="fc-acc">
      <div>
        <h3>{{ name ? T(`Llogaria ime, ${name}`, `My account, ${name}`) : T('Llogaria ime', 'My account') }}</h3>
        <p class="fc-muted">
          {{ T('Ditari, kapitali dhe të preferuarat ruhen në llogarinë tënde dhe i sheh në çdo pajisje.', 'Your journal, bankroll and favorites are saved in your account and available on every device.') }}
        </p>
      </div>
      <div class="fc-stats">
        <div><small>{{ T('Hyrje në ditar', 'Journal entries') }}</small><b>{{ entries.length }}</b></div>
        <div><small>{{ T('Fitimi total', 'Total profit') }}</small><b :class="s.profit > 0 ? 'up' : s.profit < 0 ? 'down' : ''">{{ entries.length ? money(s.profit) : '-' }}</b></div>
        <div><small>{{ T('Të preferuara', 'Favorites') }}</small><b>{{ favorites }}</b></div>
      </div>
      <button type="button" class="fc-btn" @click="router.push('/bet-journal')">
        {{ T('Hap ditarin', 'Open journal') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.fc { margin: 0 0 30px; }
.fc-head h2 { font-size: 26px; font-weight: 800; margin: 0; }
.fc-head p { margin: 4px 0 16px; opacity: 0.7; }
.fc button { font-family: inherit; }
.fc-live { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; cursor: pointer; border: 0; border-radius: 22px; padding: 18px 20px; margin-bottom: 16px; color: #fff; background: linear-gradient(135deg, #2f4a3c, #4f8f72); box-shadow: 0 2px 0 rgba(255, 255, 255, 0.25) inset, 0 7px 0 #1f3329, 0 20px 30px rgba(31, 51, 41, 0.3); transition: transform 0.15s ease; }
.fc-live:hover { transform: translateY(-3px); }
.fc-live:active { transform: translateY(4px); box-shadow: 0 2px 0 #1f3329; }
.fc-live-ic { font-size: 34px; }
.fc-live-tx { flex: 1; display: flex; flex-direction: column; }
.fc-live-tx b { font-size: 20px; }
.fc-live-tx small { opacity: 0.85; font-size: 13px; }
.fc-live-go { font-size: 26px; }
.fc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; }
.fc-card { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; text-align: left; cursor: pointer; border: 1.5px solid rgba(134, 187, 160, 0.55); border-radius: 20px; padding: 16px; color: #25322b; background: linear-gradient(160deg, #fff, #eef6f0); box-shadow: 0 2px 0 #fff inset, 0 6px 0 rgba(134, 187, 160, 0.45), 0 16px 24px rgba(47, 74, 60, 0.12); transition: transform 0.2s ease; }
.dark .fc-card { color: #e7f3ec; background: linear-gradient(160deg, #2e3d35, #232e28); box-shadow: 0 6px 0 #17201b; }
.fc-card:hover { transform: perspective(800px) rotateX(4deg) translateY(-6px); }
.fc-card:active { transform: translateY(3px); }
.fc-ic { font-size: 28px; margin-bottom: 4px; }
.fc-card b { font-size: 16px; }
.fc-card small { opacity: 0.7; font-size: 13px; }
.fc-acc { margin-top: 18px; display: grid; gap: 14px; border-radius: 22px; padding: 20px; background: #86bba0; color: #16281f; box-shadow: 0 2px 0 rgba(255, 255, 255, 0.4) inset, 0 6px 0 #5f9a7f, 0 18px 26px rgba(47, 74, 60, 0.2); }
.fc-acc h3 { margin: 0 0 4px; font-size: 20px; font-weight: 800; }
.fc-muted { margin: 0; font-size: 14px; opacity: 0.85; }
.fc-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.fc-stats > div { background: rgba(255, 255, 255, 0.5); border-radius: 14px; padding: 10px 12px; }
.fc-stats small { display: block; font-size: 12px; opacity: 0.75; }
.fc-stats b { font-size: 20px; }
.up { color: #1d6b43; }
.down { color: #b0344a; }
.fc-btn { justify-self: start; border: 0; border-radius: 14px; padding: 11px 20px; font-weight: 700; font-size: 14px; cursor: pointer; color: #fff; background: linear-gradient(180deg, #4d6f5d, #2f4a3c); box-shadow: 0 1px 0 rgba(255, 255, 255, 0.3) inset, 0 4px 0 #1f3329, 0 10px 16px rgba(31, 51, 41, 0.3); }
.fc-btn:active { transform: translateY(3px); box-shadow: none; }
</style>
