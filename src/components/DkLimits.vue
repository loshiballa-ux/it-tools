<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { eur, getJson, postJson } from '../utils/dk-bets';
import type { Prefs } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const prefs = ref<Prefs | null>(null);
const maxStake = ref('');
const dailyLoss = ref('');
const msg = ref('');
const err = ref(false);
const mins = ref(0);
let timer: ReturnType<typeof setInterval>;

const when = (ms: number) => new Date(ms).toLocaleString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const asInput = (c: number) => (c ? String(c / 100) : '');
function apply(p: Prefs) {
  prefs.value = p;
  maxStake.value = asInput(p.maxStake);
  dailyLoss.value = asInput(p.dailyLoss);
}
async function load() {
  const p = await getJson<Prefs>('/api/bets/prefs');
  if (p) {
    apply(p);
  }
}
async function save(body: Record<string, unknown>, ok: string) {
  const r = await postJson('/api/bets/prefs', body);
  err.value = !r.ok;
  if (r.ok) {
    apply(r.data as Prefs);
    msg.value = ok;
  }
  else {
    msg.value = T('Vlera nuk është e vlefshme (min €1, ose bosh për pa kufi).', 'Invalid value (min €1, or empty for no limit).');
  }
}
const saveLimits = () => save({ maxStake: maxStake.value.trim() === '' ? 0 : Number(maxStake.value.replace(',', '.')), dailyLoss: dailyLoss.value.trim() === '' ? 0 : Number(dailyLoss.value.replace(',', '.')) }, T('U ruajt. Kufijtë më të ngushtë hyjnë menjëherë; heqja ose zgjerimi pret 24 orë.', 'Saved. Tighter limits apply immediately; removing or raising one waits 24 hours.'));
const pause = (d: number) => save({ pause: d }, T(`Pauza ${d} ditë filloi. Nuk mund të shkurtohet.`, `${d}-day break started. It cannot be shortened.`));
const toggle = (k: 'hidden' | 'notify', v: boolean) => save({ [k]: v, lang: locale.value === 'en' ? 'en' : 'sq' }, T('U ruajt.', 'Saved.'));
const pend = computed(() => prefs.value?.pending);
onMounted(() => {
  void load();
  timer = setInterval(() => {
    mins.value++;
  }, 60000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div v-if="prefs" class="lm">
    <p class="lm-n">
      {{ T('Kufijtë i vendos vetë. Edhe pse janë para virtuale, ky është zakoni që të mbron kur një ditë luan me para të vërteta diku tjetër.', 'You set these yourself. Even with play money, this is the habit that protects you if you ever play with real money elsewhere.') }}
    </p>
    <div v-if="prefs.pauseUntil" class="lm-pause">
      <DkIcon name="pause" /> {{ T(`Je në pauzë deri më ${when(prefs.pauseUntil)}. Nuk mund të vendosësh kupona.`, `You are on a break until ${when(prefs.pauseUntil)}. You cannot place bets.`) }}
    </div>
    <label>{{ T('Stake maksimal për kupon (€)', 'Maximum stake per ticket (€)') }}
      <input v-model="maxStake" inputmode="decimal" :placeholder="T('pa kufi', 'no limit')">
    </label>
    <label>{{ T('Humbje maksimale neto në 24 orë (€)', 'Maximum net loss in 24 hours (€)') }}
      <input v-model="dailyLoss" inputmode="decimal" :placeholder="T('pa kufi', 'no limit')">
    </label>
    <button type="button" class="lm-b" @click="saveLimits">
      {{ T('Ruaj kufijtë', 'Save limits') }}
    </button>
    <p v-if="pend" class="lm-n">
      <DkIcon name="hourglass" /> {{ T(`Ndryshim në pritje, hyn më ${when(pend.at)}:`, `Change pending, applies ${when(pend.at)}:`) }}
      <template v-if="pend.maxStake !== null">
        {{ T('stake', 'stake') }} {{ pend.maxStake ? eur(pend.maxStake) : T('pa kufi', 'no limit') }}.
      </template>
      <template v-if="pend.dailyLoss !== null">
        {{ T('humbje 24h', '24h loss') }} {{ pend.dailyLoss ? eur(pend.dailyLoss) : T('pa kufi', 'no limit') }}.
      </template>
    </p>
    <h4>{{ T('Merr një pauzë', 'Take a break') }}</h4>
    <div class="lm-row">
      <button v-for="d in [1, 7, 30]" :key="d" type="button" class="lm-o" @click="pause(d)">
        {{ d }} {{ T('ditë', d === 1 ? 'day' : 'days') }}
      </button>
    </div>
    <h4>{{ T('Privatësia dhe njoftimet', 'Privacy and notifications') }}</h4>
    <label class="lm-ck"><input type="checkbox" :checked="prefs.hidden" @change="toggle('hidden', ($event.target as HTMLInputElement).checked)"> {{ T('Fshihmë nga renditja publike', 'Hide me from the public ranking') }}</label>
    <label class="lm-ck"><input type="checkbox" :checked="prefs.notify" @change="toggle('notify', ($event.target as HTMLInputElement).checked)"> {{ T('Më dërgo email kur mbyllen kuponët e mi', 'Email me when my tickets close') }}</label>
    <p v-if="mins >= 30" class="lm-rc">
      <DkIcon name="alarm" /> {{ T(`Je këtu prej ${mins} minutash. Një pushim i shkurtër të bën mirë.`, `You have been here for ${mins} minutes. A short break is good for you.`) }}
    </p>
    <p v-if="msg" class="lm-m" :class="{ err }">
      {{ msg }}
    </p>
    <p class="lm-n">
      {{ T('Nëse bastet të shkaktojnë shqetësim, shih faqen', 'If betting worries you, see the page') }} <a href="/responsible" target="_blank">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>.
    </p>
  </div>
</template>

<style scoped>
.lm label { display: block; font-weight: 700; font-size: 13px; margin: 10px 0 4px; }
.lm input[type='text'], .lm input:not([type]) { display: block; width: 100%; margin-top: 4px; border: 1.5px solid rgba(134, 187, 160, 0.8); border-radius: 12px; padding: 9px 12px; font-size: 16px; background: #fff; color: #1f2d26; box-sizing: border-box; }
.lm-ck { display: flex !important; gap: 8px; align-items: center; font-weight: 600 !important; }
.lm-b, .lm-o { border: 1.5px solid #4d6f5d; border-radius: 999px; padding: 8px 16px; font-weight: 800; cursor: pointer; background: linear-gradient(180deg, #4d6f5d, #2f4a3c); color: #fff; box-shadow: 0 3px 0 #1f3329; margin-top: 10px; }
.lm-row { display: flex; gap: 8px; }
.lm-o { background: #fff; color: #2f4a3c; margin-top: 0; }
h4 { margin: 16px 0 4px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.75; }
.lm-n { font-size: 12px; opacity: 0.75; line-height: 1.4; }
.lm-pause, .lm-rc { border-radius: 12px; padding: 9px 12px; background: #fff0cf; color: #5c3d00; font-size: 13px; margin: 10px 0; }
.lm-m { font-size: 13px; color: #1f7a45; font-weight: 700; }
.lm-m.err { color: #c0392b; }
</style>
