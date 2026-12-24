<script setup lang="ts">
// The learning path: short lessons, one check question each, and a practice step on the real pages.
// Progress is kept on this device (localStorage), so it also works for visitors without an account.
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';
import { useHead } from '@vueuse/head';
import { visitor } from '../utils/dk-account';

useHead({ title: 'Mëso bastet · Dekrozo', meta: [{ name: 'description', content: 'Mëso si lexohen kuotat, marzhi i bookmaker-it, vlera, multi dhe menaxhimi i parave, me ushtrime me para virtuale.' }] });
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

interface Lesson {
  id: string
  t: [string, string]
  body: [string, string][]
  q: [string, string]
  opts: [string, string][]
  ok: number
  why: [string, string]
  practice: { to: string; label: [string, string]; account?: boolean }
}

const LESSONS: Lesson[] = [
  {
    id: 'odds',
    t: ['Si lexohet një kuotë', 'How to read odds'],
    body: [
      ['Kuota tregon sa merr mbrapsht për çdo €1. Me kuotë 2.50 dhe €10 stake, po të fitosh merr €25: €15 fitim plus €10 e tua.', 'Odds tell you what you get back for every €1. At odds of 2.50 with a €10 stake, a win returns €25: €15 profit plus your €10.'],
      ['Pjesëto 1 me kuotën dhe merr probabilitetin që bookmaker-i i jep ngjarjes: 1 / 2.50 = 40%.', 'Divide 1 by the odds to get the probability the bookmaker gives the event: 1 / 2.50 = 40%.'],
      ['Sa më e lartë kuota, aq më pak e mundshme sipas bookmaker-it, dhe aq më shpesh humbet.', 'The higher the odds, the less likely the bookmaker thinks it is, and the more often it loses.'],
    ],
    q: ['Kuota është 4.00. Çfarë probabiliteti tregon?', 'The odds are 4.00. What probability do they imply?'],
    opts: [['40%', '40%'], ['25%', '25%'], ['4%', '4%']],
    ok: 1,
    why: ['1 / 4.00 = 0.25, pra 25%.', '1 / 4.00 = 0.25, so 25%.'],
    practice: { to: '/odds-converter', label: ['Provo konvertuesin e kuotave', 'Try the odds converter'], account: true },
  },
  {
    id: 'margin',
    t: ['Marzhi i bookmaker-it', 'The bookmaker margin'],
    body: [
      ['Mblidh probabilitetet e të gjitha rezultateve të një ndeshjeje (1, X, 2). Në një lojë të drejtë do jepnin 100%. Te bookmaker-at japin rreth 104–108%.', 'Add up the probabilities of all outcomes of a match (1, X, 2). In a fair game they would make 100%. At bookmakers they make about 104–108%.'],
      ['Ajo që kalon 100% është marzhi: fitimi i shtëpisë. Prandaj, në afat të gjatë, shumica e bastuesve humbin edhe kur "e dinë futbollin".', 'Whatever is above 100% is the margin: the house profit. That is why, in the long run, most bettors lose even when they "know football".'],
    ],
    q: ['Kuotat 1X2 janë 2.00, 3.40, 3.80. A ka marzh?', 'The 1X2 odds are 2.00, 3.40, 3.80. Is there a margin?'],
    opts: [['Jo, mbledhja është 100%', 'No, they add up to 100%'], ['Po, rreth 5%', 'Yes, about 5%'], ['Po, rreth 20%', 'Yes, about 20%']],
    ok: 1,
    why: ['50% + 29.4% + 26.3% = 105.7%, pra rreth 5–6% marzh.', '50% + 29.4% + 26.3% = 105.7%, so about 5–6% margin.'],
    practice: { to: '/sports', label: ['Shiko kuotat e ndeshjeve të sotme', 'Look at today\'s match odds'] },
  },
  {
    id: 'value',
    t: ['Çfarë është "vlera"', 'What "value" means'],
    body: [
      ['Një bast ka vlerë vetëm kur probabiliteti yt i vërtetë është më i lartë se ai që tregon kuota. Kuota 2.20 kërkon që ngjarja të ndodhë më shumë se 45% të herëve.', 'A bet has value only when the real probability is higher than the one the odds imply. Odds of 2.20 need the event to happen more than 45% of the time.'],
      ['Të fitosh një bast nuk do të thotë që ishte bast i mirë. Ajo që ka rëndësi është nëse e përsërit 100 herë, a del në fitim.', 'Winning a bet does not mean it was a good bet. What matters is whether repeating it 100 times would come out ahead.'],
    ],
    q: ['Ti mendon që një skuadër fiton 50% të herëve. Kuota është 1.80. A ka vlerë?', 'You think a team wins 50% of the time. The odds are 1.80. Is there value?'],
    opts: [['Po', 'Yes'], ['Jo', 'No']],
    ok: 1,
    why: ['1.80 kërkon mbi 55.6%. Me 50% humbet në afat të gjatë.', '1.80 needs more than 55.6%. At 50% you lose in the long run.'],
    practice: { to: '/value-bet-calculator', label: ['Llogarit vlerën e një basti', 'Work out the value of a bet'], account: true },
  },
  {
    id: 'multi',
    t: ['Pse multi humbet shpesh', 'Why multis usually lose'],
    body: [
      ['Në një multi kuotat shumëzohen, por edhe shanset. Pesë ndeshje me 60% shans secila japin vetëm 7.8% që t\'i fitosh të gjitha.', 'In a multi the odds multiply, and so do the chances. Five matches at 60% each give only a 7.8% chance of winning them all.'],
      ['Dhe marzhi i bookmaker-it shumëzohet me çdo ndeshje që shton. Ndaj multi i gjatë është loto, jo strategji.', 'The bookmaker margin also multiplies with every match you add. A long multi is a lottery, not a strategy.'],
    ],
    q: ['Tri ndeshje, secila 50%. Sa është shansi që t\'i fitosh të gjitha?', 'Three matches, each 50%. What is the chance of winning all of them?'],
    opts: [['50%', '50%'], ['25%', '25%'], ['12.5%', '12.5%']],
    ok: 2,
    why: ['0.5 × 0.5 × 0.5 = 0.125, pra 12.5%.', '0.5 × 0.5 × 0.5 = 0.125, so 12.5%.'],
    practice: { to: '/sports', label: ['Ndërto një multi me para virtuale', 'Build a multi with play money'] },
  },
  {
    id: 'bankroll',
    t: ['Si menaxhohen paratë', 'Managing your money'],
    body: [
      ['Vendos një buxhet që mund ta humbasësh pa problem, dhe vë çdo bast vetëm 1–3% të tij.', 'Set a budget you can lose without trouble, and put only 1–3% of it on each bet.'],
      ['Mos i ndiq humbjet: rritja e stake-ut pas një humbjeje është mënyra më e shpejtë për ta humbur gjithçka.', 'Do not chase losses: raising the stake after a loss is the fastest way to lose everything.'],
      ['Shëno çdo bast. Pa shënime nuk e di nëse po fiton apo thjesht mban mend fitoret.', 'Record every bet. Without records you do not know whether you are winning or just remembering the wins.'],
    ],
    q: ['Buxheti yt është €500. Sa është një stake i arsyeshëm?', 'Your budget is €500. What is a sensible stake?'],
    opts: [['€5–15', '€5–15'], ['€50', '€50'], ['€250', '€250']],
    ok: 0,
    why: ['1–3% e €500 është €5–15.', '1–3% of €500 is €5–15.'],
    practice: { to: '/bankroll-manager', label: ['Hap trajnerin e kapitalit', 'Open the bankroll coach'], account: true },
  },
  {
    id: 'markets',
    t: ['Tregjet e parashikimit', 'Prediction markets'],
    body: [
      ['Në Polymarket dhe Kalshi njerëzit tregtojnë kontrata "Po/Jo". Çmimi 0.30 do të thotë që tregu i jep ngjarjes 30%.', 'On Polymarket and Kalshi people trade "Yes/No" contracts. A price of 0.30 means the market gives the event 30%.'],
      ['Krahaso çmimin e tregut me kuotën e bookmaker-it: kur ndryshojnë shumë, njëri prej tyre gabon.', 'Compare the market price with the bookmaker odds: when they differ a lot, one of them is wrong.'],
    ],
    q: ['Kontrata "Po" kushton 0.70. Çfarë kuote i përgjigjet?', 'A "Yes" contract costs 0.70. What odds does that match?'],
    opts: [['1.43', '1.43'], ['1.70', '1.70'], ['7.00', '7.00']],
    ok: 0,
    why: ['1 / 0.70 = 1.43.', '1 / 0.70 = 1.43.'],
    practice: { to: '/markets', label: ['Shiko tregjet e parashikimit', 'See the prediction markets'] },
  },
];

const done = useStorage<Record<string, boolean>>('dk_learn_v1', {});
const picked = ref<Record<string, number>>({});
const openId = ref<string>(LESSONS.find(l => !done.value[l.id])?.id || LESSONS[0].id);
const count = computed(() => LESSONS.filter(l => done.value[l.id]).length);

function answer(l: Lesson, i: number) {
  picked.value = { ...picked.value, [l.id]: i };
  if (i === l.ok) {
    done.value = { ...done.value, [l.id]: true };
  }
}
function next(l: Lesson) {
  const i = LESSONS.findIndex(x => x.id === l.id);
  openId.value = LESSONS[(i + 1) % LESSONS.length].id;
  setTimeout(() => document.getElementById(`ls-${openId.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
}
function link(l: Lesson) {
  // tools need an account: a visitor goes to the sign-up form
  return l.practice.account && visitor.value ? '/#signup' : l.practice.to;
}
</script>

<template>
  <div class="ls">
    <header class="ls-top">
      <div>
        <h1>{{ T('Mëso bastet', 'Learn betting') }}</h1>
        <p>{{ T('Gjashtë mësime të shkurtra. Secili ka një pyetje kontrolli dhe një ushtrim me para virtuale.', 'Six short lessons. Each has a check question and an exercise with play money.') }}</p>
      </div>
      <div class="ls-prog" :aria-label="T('Progresi', 'Progress')">
        <b>{{ count }}/{{ LESSONS.length }}</b>
        <span>{{ T('mësime', 'lessons') }}</span>
        <i><em :style="{ width: `${(count / LESSONS.length) * 100}%` }" /></i>
      </div>
    </header>

    <p v-if="count === LESSONS.length" class="ls-done">
      {{ T('Bravo, i ke kaluar të gjitha. Tani provoji në praktikë me kuponë të vegjël dhe mbaj shënime.', 'Well done, you passed them all. Now try it in practice with small tickets and keep records.') }}
    </p>

    <section v-for="(l, n) in LESSONS" :id="`ls-${l.id}`" :key="l.id" class="ls-card" :class="{ open: openId === l.id, ok: done[l.id] }">
      <button type="button" class="ls-h" :aria-expanded="openId === l.id" @click="openId = openId === l.id ? '' : l.id">
        <span class="ls-n">{{ done[l.id] ? '✓' : n + 1 }}</span>
        <b>{{ T(...l.t) }}</b>
      </button>
      <div v-if="openId === l.id" class="ls-b">
        <p v-for="(p, i) in l.body" :key="i">
          {{ T(...p) }}
        </p>
        <div class="ls-q">
          <b>{{ T(...l.q) }}</b>
          <div class="ls-opts">
            <button
              v-for="(o, i) in l.opts" :key="i" type="button"
              :class="{ right: picked[l.id] === i && i === l.ok, wrong: picked[l.id] === i && i !== l.ok }"
              @click="answer(l, i)"
            >
              {{ T(...o) }}
            </button>
          </div>
          <p v-if="picked[l.id] !== undefined" class="ls-why" :class="{ bad: picked[l.id] !== l.ok }">
            {{ picked[l.id] === l.ok ? T('Saktë. ', 'Correct. ') : T('Jo ende. ', 'Not quite. ') }}{{ T(...l.why) }}
          </p>
        </div>
        <div class="ls-act">
          <a :href="link(l)" class="ls-go">{{ T(...l.practice.label) }}</a>
          <button type="button" class="ls-next" @click="next(l)">
            {{ T('Mësimi tjetër', 'Next lesson') }} →
          </button>
        </div>
      </div>
    </section>

    <p class="ls-safe">
      {{ T('18+ · Në Dekrozo luhet vetëm me para virtuale. Bastet me para reale mund të krijojnë varësi: nëse po luan më shumë se sa do, ndalo dhe kërko ndihmë.', '18+ · On Dekrozo you only play with virtual money. Real-money betting can become addictive: if you play more than you want to, stop and ask for help.') }}
      <a href="/responsible">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>
    </p>
  </div>
</template>

<style scoped>
.ls { max-width: 820px; margin: 0 auto; padding: 8px 4px 40px; }
.ls-top { display: flex; gap: 20px; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; margin-bottom: 18px; }
.ls-top h1 { margin: 0; font-size: 28px; }
.ls-top p { margin: 4px 0 0; opacity: 0.75; max-width: 520px; }
.ls-prog { min-width: 160px; }
.ls-prog b { font-size: 22px; }
.ls-prog span { margin-left: 6px; opacity: 0.7; font-size: 13px; }
.ls-prog i { display: block; height: 6px; border-radius: 6px; background: var(--dk-line, #e5e9f0); margin-top: 6px; overflow: hidden; }
.ls-prog em { display: block; height: 100%; background: #12916b; transition: width 0.3s; }
.ls-done { background: rgba(18, 145, 107, 0.1); border: 1px solid rgba(18, 145, 107, 0.35); border-radius: 12px; padding: 12px 14px; }
.ls-card { border: 1px solid var(--dk-line, #e5e9f0); background: var(--dk-surface, #fff); border-radius: 14px; margin-bottom: 10px; overflow: hidden; scroll-margin-top: 70px; }
.ls-h { width: 100%; display: flex; gap: 12px; align-items: center; padding: 14px 16px; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; font-size: 16px; }
.ls-n { width: 28px; height: 28px; flex: none; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px; background: var(--dk-line, #e5e9f0); }
.ls-card.ok .ls-n { background: #12916b; color: #fff; }
.ls-b { padding: 0 16px 16px 56px; }
.ls-b > p { margin: 0 0 10px; line-height: 1.6; }
.ls-q { margin-top: 14px; padding: 12px; border-radius: 10px; background: rgba(100, 116, 139, 0.08); }
.ls-opts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.ls-opts button { border: 1px solid var(--dk-line, #d5dde7); background: var(--dk-surface, #fff); color: inherit; border-radius: 9px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
.ls-opts button.right { border-color: #12916b; background: rgba(18, 145, 107, 0.12); }
.ls-opts button.wrong { border-color: #c0392b; background: rgba(192, 57, 43, 0.1); }
.ls-why { margin: 10px 0 0; font-size: 14px; color: #0c7a5a; }
.ls-why.bad { color: #b03a2e; }
.dark .ls-why { color: #4fd1a5; }
.dark .ls-why.bad { color: #f08b80; }
.ls-act { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.ls-go { background: #12916b; color: #fff; text-decoration: none; font-weight: 700; padding: 9px 14px; border-radius: 9px; font-size: 14px; }
.ls-go:hover { background: #0f8664; }
.ls-next { border: 1px solid var(--dk-line, #d5dde7); background: transparent; color: inherit; border-radius: 9px; padding: 9px 14px; font-weight: 600; cursor: pointer; }
.ls-safe { margin-top: 22px; font-size: 13px; opacity: 0.75; }
.ls-safe a { color: inherit; font-weight: 700; }
@media (max-width: 600px) { .ls-b { padding-left: 16px; } }
</style>
