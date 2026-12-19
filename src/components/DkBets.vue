<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { cashOut, deposit, eur, getJson, pickText, refreshWallet, wallet, walletError } from '../utils/dk-bets';
import type { Ticket, TicketLeg } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const sub = ref<'tickets' | 'stats' | 'limits'>('tickets');
const quotes = ref<Record<string, { value?: number; reason?: string }>>({});
const coMsg = ref<Record<string, string>>({});
const coBusy = ref('');
const amount = ref('');
const msg = ref('');
const msgErr = ref(false);
const busy = ref(false);
let timer: ReturnType<typeof setInterval>;

const room = computed(() => (wallet.value ? Math.max(0, wallet.value.cap - wallet.value.balance) : 0));
const quick = [100, 500, 1000, 5000];

async function add(v: number) {
  if (busy.value) {
    return;
  }
  busy.value = true;
  msg.value = '';
  const r = await deposit(v);
  busy.value = false;
  msgErr.value = !r.ok;
  if (r.ok) {
    msg.value = T(`U shtuan ${eur(v * 100)} para virtuale.`, `${eur(v * 100)} play money added.`);
    amount.value = '';
  }
  else if (r.error === 'cap') {
    msg.value = T(`Kufiri është ${eur(wallet.value?.cap || 1000000)}. Mund të shtosh edhe maksimumi ${eur(r.room ?? room.value)}.`, `The limit is ${eur(wallet.value?.cap || 1000000)}. You can add at most ${eur(r.room ?? room.value)} more.`);
  }
  else {
    msg.value = T('Shuma nuk është e vlefshme (min €1).', 'Invalid amount (min €1).');
  }
}
function custom() {
  void add(Number(String(amount.value).replace(',', '.')));
}
const pickLabel = (l: TicketLeg) => pickText(l, locale.value === 'en');
const when = (iso: string) => new Date(iso).toLocaleString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const kind = (t: Ticket) => (t.legs.length === 1 ? T('Single', 'Single') : T(`Multi · ${t.legs.length} ndeshje`, `Multi · ${t.legs.length} matches`));
const statusText = (t: Ticket) => (t.status === 'cashed' ? T('CASH-OUT', 'CASHED OUT') : t.status === 'won' ? T('FITUAR', 'WON') : t.status === 'lost' ? T('HUMBUR', 'LOST') : t.status === 'void' ? T('ANULUAR · u kthye stake', 'VOID · stake returned') : T('NË LOJË', 'OPEN'));
async function loadQuotes() {
  const open = (wallet.value?.tickets || []).filter(t => t.status === 'open').slice(0, 8);
  const out: Record<string, { value?: number; reason?: string }> = {};
  await Promise.all(open.map(async (t) => {
    const q = await getJson<{ value?: number; reason?: string }>(`/api/bets/cashout?id=${encodeURIComponent(t.id)}`);
    if (q) {
      out[t.id] = q;
    }
  }));
  quotes.value = out;
}
async function doCash(t: Ticket) {
  const q = quotes.value[t.id];
  if (!q?.value || coBusy.value) {
    return;
  }
  coBusy.value = t.id;
  const r = await cashOut(t.id, q.value);
  coBusy.value = '';
  if (r.ok) {
    coMsg.value = { ...coMsg.value, [t.id]: T(`Cash-out: ${eur(q.value)} u shtuan në balancë.`, `Cash-out: ${eur(q.value)} added to your balance.`) };
  }
  else {
    const d = r.data || {};
    if (d.error === 'cashout_changed' && d.value) {
      quotes.value = { ...quotes.value, [t.id]: { value: d.value } };
      coMsg.value = { ...coMsg.value, [t.id]: T('Vlera u ndryshua. Shiko shumën e re dhe provo përsëri.', 'The value changed. Check the new amount and try again.') };
    }
    else {
      coMsg.value = { ...coMsg.value, [t.id]: T('Cash-out nuk është i mundur tani.', 'Cash-out is not possible right now.') };
      await loadQuotes();
    }
  }
}
const noCash = (r?: string) => (r === 'sport' ? T('Cash-out ka vetëm për futbollin.', 'Cash-out is for football only.') : r === 'finishing' ? T('Cash-out mbyllet kur ndeshja po mbaron.', 'Cash-out closes when the match is ending.') : T('Cash-out nuk është i disponueshëm tani.', 'Cash-out is not available right now.'));
const mark = (l: TicketLeg) => (l.res === 'won' ? '✓' : l.res === 'lost' ? '✗' : l.res === 'void' ? '↩' : '…');

onMounted(() => {
  void refreshWallet().then(loadQuotes);
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      void refreshWallet().then(loadQuotes);
    }
  }, 60000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="bt">
    <p v-if="walletError && !wallet" class="bt-msg err">
      {{ T('Kuponët nuk u ngarkuan. Provo përsëri pas pak.', 'Could not load your bets. Try again shortly.') }}
    </p>
    <div v-if="wallet" class="bt-sub">
      <button type="button" :class="{ on: sub === 'tickets' }" @click="sub = 'tickets'">
        <DkIcon name="ticket" /> {{ T('Kuponët', 'Tickets') }}
      </button>
      <button type="button" :class="{ on: sub === 'stats' }" @click="sub = 'stats'">
        <DkIcon name="chart" /> {{ T('Statistika', 'Stats') }}
      </button>
      <button type="button" :class="{ on: sub === 'limits' }" @click="sub = 'limits'">
        <DkIcon name="shield" /> {{ T('Kufijtë', 'Limits') }}
      </button>
    </div>
    <DkStats v-if="wallet && sub === 'stats'" />
    <DkLimits v-else-if="wallet && sub === 'limits'" />
    <template v-else-if="wallet">
      <div class="bt-card">
        <div class="bt-tag">
          <DkIcon name="info" /> {{ T('SIMULIM · para virtuale, pa para të vërteta, kurrë', 'SIMULATION · play money only, never real money') }}
        </div>
        <div class="bt-bal">
          <small>{{ T('Balanca jote', 'Your balance') }}</small>
          <b>{{ eur(wallet.balance) }}</b>
        </div>
        <div class="bt-stat">
          <span>{{ T('Në lojë', 'Open') }} <b>{{ wallet.stat.open || 0 }}</b></span>
          <span class="w">{{ T('Fituar', 'Won') }} <b>{{ wallet.stat.won || 0 }}</b></span>
          <span class="l">{{ T('Humbur', 'Lost') }} <b>{{ wallet.stat.lost || 0 }}</b></span>
        </div>
        <div class="bt-dep">
          <div class="bt-q">
            <button v-for="q in quick" :key="q" type="button" :disabled="busy || room < q * 100" @click="add(q)">
              +€{{ q.toLocaleString('en-US') }}
            </button>
            <button type="button" :disabled="busy || room < 100" @click="add(Math.floor(room / 100))">
              {{ T('Deri në kufi', 'Up to limit') }}
            </button>
          </div>
          <form class="bt-c" @submit.prevent="custom">
            <input v-model="amount" inputmode="decimal" :placeholder="T('Shuma tjetër (€)', 'Other amount (€)')" :aria-label="T('Shuma e depozitës', 'Deposit amount')">
            <button type="submit" :disabled="busy || !amount">
              {{ T('Shto falas', 'Add for free') }}
            </button>
          </form>
          <p class="bt-hint">
            {{ T(`Depozita është falas dhe virtuale. Balanca mund të arrijë maksimumi ${eur(wallet.cap)} (mbeten ${eur(room)}).`, `Deposits are free and virtual. Your balance can be topped up to ${eur(wallet.cap)} (${eur(room)} left).`) }}
          </p>
          <p v-if="msg" class="bt-msg" :class="{ err: msgErr }">
            {{ msg }}
          </p>
        </div>
      </div>

      <p class="bt-rg">
        {{ T('18+ · Bastet e vërteta mund të krijojnë varësi. Këtu është vetëm mësim me para virtuale.', '18+ · Real betting can be addictive. This is only learning with play money.') }}
        <a href="/responsible" target="_blank">{{ T('Lojë e përgjegjshme dhe ndihmë', 'Responsible play and help') }}</a>
      </p>
      <p v-if="!wallet.tickets.length" class="bt-empty">
        {{ T('Ende nuk ke asnjë kupon. Shko te "Rezultate", prek një kuotë (1, X ose 2) për të shtuar ndeshje në kupon.', 'You have no tickets yet. Go to "Scores" and tap an odd (1, X or 2) to add matches to your slip.') }}
      </p>
      <div v-for="t in wallet.tickets" :key="t.id" class="bt-t" :class="t.status">
        <div class="bt-th">
          <b>{{ kind(t) }}</b>
          <span class="bt-st">{{ statusText(t) }}</span>
        </div>
        <div v-for="l in t.legs" :key="l.id" class="bt-l" :class="l.res || 'open'">
          <i>{{ mark(l) }}</i>
          <div>
            <div class="bt-m">
              {{ l.home }} – {{ l.away }}<template v-if="l.score">
                · <b>{{ l.score }}</b>
              </template>
            </div>
            <small>{{ l.league }} · {{ when(l.date) }} · {{ T('Zgjedhja', 'Pick') }}: <b>{{ ['1', 'X', '2'].includes(l.pick) ? `${l.pick} · ` : '' }}{{ pickLabel(l) }}</b></small>
          </div>
          <span class="bt-o">{{ l.odds.toFixed(2) }}</span>
        </div>
        <div v-if="t.status === 'open'" class="bt-co">
          <template v-if="quotes[t.id]?.value">
            <button type="button" :disabled="coBusy === t.id" @click="doCash(t)">
              <DkIcon name="cash" /> Cash-out {{ eur(quotes[t.id].value || 0) }}
            </button>
            <small>{{ T('Vlerë e llogaritur nga Dekrozo (jo kuotë bookmaker-i), me marzh 5%. Ndryshon me ndeshjen.', 'Value calculated by Dekrozo (not a bookmaker quote), with a 5% margin. It moves with the match.') }}</small>
          </template>
          <small v-else-if="quotes[t.id]">{{ noCash(quotes[t.id].reason) }}</small>
          <small v-if="coMsg[t.id]" class="ok">{{ coMsg[t.id] }}</small>
        </div>
        <div class="bt-tf">
          <span>{{ T('Stake', 'Stake') }} <b>{{ eur(t.stake) }}</b></span>
          <span>{{ T('Kuota', 'Odds') }} <b>{{ t.odds.toFixed(2) }}</b></span>
          <span v-if="t.status === 'open'">{{ T('Fitimi i mundshëm', 'Potential win') }} <b>{{ eur(t.potential) }}</b></span>
          <span v-else-if="t.status === 'won'" class="pay">+{{ eur(t.payout) }}</span>
          <span v-else-if="t.status === 'cashed'" class="pay">+{{ eur(t.payout) }} · cash-out</span>
          <span v-else-if="t.status === 'void'">{{ T('Kthim', 'Refund') }} <b>{{ eur(t.payout) }}</b></span>
          <span v-else class="pay">−{{ eur(t.stake) }}</span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.bt-rg { font-size: 11.5px; opacity: 0.75; line-height: 1.4; margin: 0 0 12px; }
.bt-sub { display: flex; gap: 6px; margin-bottom: 12px; }
.bt-sub button { flex: 1; border: 1.5px solid rgba(134, 187, 160, 0.7); border-radius: 12px; padding: 8px 4px; font-weight: 800; font-size: 13px; cursor: pointer; background: #fff; color: #2f4a3c; }
.bt-sub button.on { background: #2f4a3c; color: #fff; }
.dark .bt-sub button:not(.on) { background: #2a3a32; color: #d9eee2; }
.bt-co { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
.bt-co button { align-self: flex-start; border: 1.5px solid #b57a12; border-radius: 999px; padding: 7px 14px; font-weight: 900; cursor: pointer; background: linear-gradient(180deg, #f5c04a, #e09b1c); color: #3a2600; box-shadow: 0 3px 0 #94610c; }
.bt-co button:disabled { opacity: 0.5; }
.bt-co small { opacity: 0.75; font-size: 11px; line-height: 1.35; }
.bt-co small.ok { color: #1f7a45; font-weight: 700; opacity: 1; }
.bt-t.cashed { background: #fff6dd; border-color: #e0b84a; color: #4a3a0c; }
.bt-t.cashed .bt-st { background: #e09b1c; color: #fff; }
.bt-card { border-radius: 20px; padding: 16px; background: linear-gradient(160deg, #fff, #e6f1ea); border: 1.5px solid rgba(134, 187, 160, 0.6); box-shadow: 0 6px 0 #a9cdb8, 0 14px 30px rgba(47, 74, 60, 0.12); margin-bottom: 16px; }
.dark .bt-card { background: linear-gradient(160deg, #33463c, #26352d); border-color: #4d6f5d; box-shadow: 0 6px 0 #1c2822; }
.bt-tag { display: inline-block; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: #2f4a3c; color: #fff; }
.bt-bal { margin: 10px 0 6px; }
.bt-bal small { display: block; opacity: 0.7; }
.bt-bal b { font-size: 38px; font-weight: 900; letter-spacing: -1px; }
.bt-stat { display: flex; gap: 14px; font-size: 14px; flex-wrap: wrap; }
.bt-stat .w b { color: #1f9d55; }
.bt-stat .l b { color: #d64545; }
.bt-q { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.bt-q button, .bt-c button { border: 1.5px solid #4d6f5d; border-radius: 999px; padding: 8px 14px; font-weight: 800; cursor: pointer; background: linear-gradient(180deg, #4d6f5d, #2f4a3c); color: #fff; box-shadow: 0 3px 0 #1f3329; }
.bt-q button:disabled, .bt-c button:disabled { opacity: 0.45; cursor: not-allowed; }
.bt-c { display: flex; gap: 8px; margin-top: 10px; }
.bt-c input { flex: 1; min-width: 0; border: 1.5px solid rgba(134, 187, 160, 0.8); border-radius: 12px; padding: 9px 12px; font-size: 16px; background: #fff; color: #1f2d26; }
.bt-hint { font-size: 12px; opacity: 0.7; margin: 8px 0 0; }
.bt-msg { font-size: 14px; margin: 8px 0 0; color: #1f7a45; font-weight: 700; }
.bt-msg.err { color: #c0392b; }
.bt-empty { opacity: 0.75; text-align: center; padding: 20px 8px; }
.bt-t { border-radius: 18px; padding: 12px; margin-bottom: 12px; background: #fff; border: 2px solid rgba(134, 187, 160, 0.5); }
.dark .bt-t { background: #2a3a32; }
.bt-t.won { background: linear-gradient(160deg, #d6f5df, #aee8c2); border-color: #1f9d55; box-shadow: 0 0 0 3px rgba(31, 157, 85, 0.18); color: #0f3d22; }
.bt-t.won .bt-st { background: #1f9d55; color: #fff; }
.bt-t.lost { background: #fdecec; border-color: #e3a3a3; color: #5a1f1f; }
.bt-t.lost .bt-st { background: #d64545; color: #fff; }
.bt-t.void { background: #eef0ef; border-color: #b9c2bd; color: #3c4540; }
.bt-th { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.bt-st { font-size: 11px; font-weight: 900; padding: 3px 10px; border-radius: 999px; background: rgba(134, 187, 160, 0.35); }
.bt-l { display: flex; gap: 10px; align-items: center; padding: 7px 0; border-top: 1px dashed rgba(0, 0, 0, 0.15); }
.bt-l i { font-style: normal; font-weight: 900; width: 22px; text-align: center; }
.bt-l.won i { color: #1f9d55; }
.bt-l.lost i { color: #d64545; }
.bt-l > div { flex: 1; min-width: 0; }
.bt-m { font-weight: 700; font-size: 14px; }
.bt-l small { opacity: 0.75; }
.bt-o { font-weight: 900; padding: 4px 9px; border-radius: 10px; background: rgba(0, 0, 0, 0.07); }
.bt-tf { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 8px; padding-top: 8px; border-top: 2px solid rgba(0, 0, 0, 0.12); font-size: 14px; }
.bt-tf .pay { font-size: 18px; font-weight: 900; }
</style>
