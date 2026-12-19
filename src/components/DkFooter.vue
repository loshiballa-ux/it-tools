<script setup lang="ts">
// Site-wide footer: sportsbook-style link columns in Dekrozo's look. Help pages are served by the worker (/help, /rules ...).
import { computed } from 'vue';
import { SUPPORT_EMAIL } from '@/utils/company-content';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
interface FLink { sq: string; en: string; to: string; ext?: boolean }
const cols = computed<{ t: string; links: FLink[] }[]>(() => [
  {
    t: T('Sportet & rezultatet', 'Sports & results'),
    links: [
      { sq: 'Rezultate live', en: 'Live scores', to: '/sports?tab=live' },
      { sq: 'Rezultate', en: 'Results', to: '/sports' },
      { sq: 'Kuponët e mi', en: 'My bets', to: '/sports?tab=bets' },
      { sq: 'Renditja', en: 'Ranking', to: '/sports?tab=board' },
      { sq: 'Tregjet e parashikimit', en: 'Prediction markets', to: '/markets' },
      { sq: 'Kazinoja virtuale', en: 'Virtual casino', to: '/casino' },
    ],
  },
  {
    t: T('Laboratori', 'The lab'),
    links: [
      { sq: 'Gjetësi i value bets', en: 'Value bet finder', to: '/value-bet-calculator' },
      { sq: 'Analizuesi i ndeshjeve', en: 'Match analyzer', to: '/match-analyzer' },
      { sq: 'Skaneri i arbitrazhit', en: 'Arbitrage scanner', to: '/arbitrage-calculator' },
      { sq: 'Stake i zgjuar', en: 'Smart stake', to: '/kelly-criterion' },
      { sq: 'Trajneri i kapitalit', en: 'Bankroll coach', to: '/bankroll-manager' },
    ],
  },
  {
    t: T('Ndihmë', 'Help'),
    links: [
      { sq: 'Depozitat', en: 'Deposits', to: '/deposits', ext: true },
      { sq: 'Tërheqjet', en: 'Withdrawals', to: '/withdrawals', ext: true },
      { sq: 'Na kontakto', en: 'Contact us', to: '/contact', ext: true },
      { sq: 'Pyetje të shpeshta', en: 'FAQ', to: '/help', ext: true },
      { sq: 'Kushtet e përdorimit', en: 'Terms and conditions', to: '/terms', ext: true },
      { sq: 'Lojë e përgjegjshme', en: 'Responsible gambling', to: '/responsible', ext: true },
      { sq: 'Probleme teknike', en: 'Technical issues', to: '/technical', ext: true },
      { sq: 'Politika e privatësisë', en: 'Privacy policy', to: '/privacy', ext: true },
      { sq: 'Politika e cookies', en: 'Cookie policy', to: '/cookies', ext: true },
      { sq: 'Pagesat e drejta', en: 'Fair payouts', to: '/payouts', ext: true },
      { sq: 'Procedura e ankesave', en: 'Complaints procedure', to: '/complaints', ext: true },
      { sq: 'Rregullat e basteve', en: 'Betting rules', to: '/rules', ext: true },
      { sq: 'Cilësimet e cookies', en: 'Cookie settings', to: '#cookies', ext: true },
    ],
  },
  {
    t: 'Dekrozo',
    links: [
      { sq: 'Kush jemi', en: 'Who we are', to: '/company/who' },
      { sq: 'Çfarë bëjmë', en: 'What we do', to: '/company/what' },
      { sq: 'Burimet e të dhënave', en: 'Data sources', to: '/sources', ext: true },
      { sq: 'Kontakti', en: 'Contact', to: '/company/contact' },
    ],
  },
]);
const year = new Date().getFullYear();
</script>

<template>
  <footer class="dkf" data-no-translate>
    <div class="dkf-in">
      <section v-for="c in cols" :key="c.t" class="dkf-col">
        <h4>{{ c.t }}</h4>
        <div class="dkf-links">
          <template v-for="l in c.links" :key="l.to">
            <a v-if="l.to === '#cookies'" href="#" data-cookie-settings>{{ T(l.sq, l.en) }}</a>
            <a v-else-if="l.ext" :href="l.to">{{ T(l.sq, l.en) }}</a>
            <RouterLink v-else :to="l.to">
              {{ T(l.sq, l.en) }}
            </RouterLink>
          </template>
        </div>
      </section>
      <div class="dkf-badges">
        <span class="dkf-18">18+</span>
        <a href="https://www.gamblingtherapy.org" target="_blank" rel="noopener">Gambling Therapy</a>
        <a href="https://findahelpline.com/topics/gambling" target="_blank" rel="noopener">Find a Helpline</a>
        <a href="/responsible">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>
        <span class="dkf-pm">{{ T('Vetëm para virtuale', 'Play money only') }}</span>
      </div>
      <p class="dkf-legal">
        {{ T('Dekrozo është simulator mësimor me para virtuale: nuk pranon pagesa, nuk ka tërheqje dhe nuk është bookmaker. Bastet e vërteta mund të krijojnë varësi.', 'Dekrozo is a learning simulator with play money: it takes no payments, has no withdrawals and is not a bookmaker. Real betting can be addictive.') }}
        <br>© {{ year }} Dekrozo · <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a> · {{ T('Bazuar në IT-Tools nga Corentin Thomasset (GPL-3.0)', 'Based on IT-Tools by Corentin Thomasset (GPL-3.0)') }}
      </p>
    </div>
  </footer>
</template>

<style scoped>
.dkf { margin: 40px 0 0; border-radius: 26px 26px 0 0; padding: 30px 22px 110px; background: #17221c; color: #c9d8cf; }
.dkf-in { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 26px 24px; }
.dkf-col h4 { margin: 0 0 12px; color: #fff; font-size: 17px; font-weight: 900; }
.dkf-links { display: grid; gap: 10px; }
.dkf-col:nth-child(3) .dkf-links { grid-template-columns: 1fr 1fr; column-gap: 16px; }
.dkf-col:nth-child(3) { grid-column: span 2; }
.dkf-links a { color: #b3c6bb; text-decoration: none; font-size: 14.5px; }
.dkf-links a:hover { color: #86e0ad; }
.dkf-badges { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
.dkf-badges a, .dkf-badges span { border: 1.5px solid rgba(201, 216, 207, 0.35); border-radius: 10px; padding: 7px 12px; color: #c9d8cf; font-weight: 800; font-size: 12.5px; text-decoration: none; }
.dkf-18 { border-radius: 50% !important; width: 40px; height: 40px; padding: 0 !important; display: inline-flex; align-items: center; justify-content: center; font-size: 14px !important; }
.dkf-pm { background: #2f8f6a; border-color: #2f8f6a !important; color: #fff !important; }
.dkf-legal { grid-column: 1 / -1; margin: 0; font-size: 12px; line-height: 1.6; color: #8fa498; }
.dkf-legal a { color: #b3c6bb; }
@media (max-width: 760px) {
  .dkf { margin: 30px 0 0; padding: 26px 18px 110px; }
  .dkf-in { grid-template-columns: 1fr 1fr; }
  .dkf-col:nth-child(3) { grid-column: 1 / -1; }
}
</style>
