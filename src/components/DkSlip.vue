<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { visitor } from '../utils/dk-account';
import { clearSlip, deposit, eur, pickText, placeBet, refreshWallet, removeLeg, slip, slipOpen, totalOdds, wallet, wantBetsTab } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const stake = ref('10');
const msg = ref('');
const msgErr = ref(false);
const busy = ref(false);
const placed = ref(false);

const stakeN = computed(() => {
  const n = Number(String(stake.value).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
});
const win = computed(() => Math.round(stakeN.value * 100 * totalOdds.value));
const bal = computed(() => wallet.value?.balance ?? 0);
const enough = computed(() => stakeN.value * 100 <= bal.value);
const kind = computed(() => (slip.value.length === 1 ? T('Single', 'Single') : T(`Multi · ${slip.value.length} ndeshje`, `Multi · ${slip.value.length} matches`)));
const pickLabel = (l: { pick: string; home: string; away: string; line?: number | null; lab?: { en: string; sq: string } }) => pickText(l, locale.value === 'en');
const ERR: Record<string, [string, string]> = {
  odds_changed: ['Kuotat u ndryshuan. Kontrolloji dhe provo përsëri.', 'Odds have changed. Check them and try again.'],
  unavailable: ['Një ndeshje ka filluar ose nuk ka më kuota, u hoq nga kuponi.', 'A match has started or has no odds any more, it was removed from the slip.'],
  insufficient: ['Nuk ke mjaft balancë. Shto para virtuale më poshtë.', 'Not enough balance. Add play money below.'],
  too_high: ['Kuota totale është shumë e lartë (maksimumi 10,000).', 'Total odds are too high (maximum 10,000).'],
  too_many_open: ['Ke shumë kuponë në lojë (maksimumi 50).', 'Too many open tickets (maximum 50).'],
  invalid_input: ['Stake minimal është €1.', 'Minimum stake is €1.'],
  paused: ['Je në pauzë që ti e vendose. Shiko Kuponët e mi → Kufijtë.', 'You are on a break you set yourself. See My bets → Limits.'],
  limit_stake: ['Stake-u kalon kufirin që ke vendosur ti (Kufijtë).', 'The stake is above the limit you set (Limits).'],
  limit_loss: ['Do të kalosh kufirin e humbjes 24h që ke vendosur ti. Provo një shumë më të vogël ose prit.', 'This would pass the 24h loss limit you set. Try a smaller stake or wait.'],
  upstream: ['Kuotat nuk u verifikuan tani. Provo përsëri.', 'Could not verify the odds right now. Try again.'],
};

async function place() {
  if (busy.value || !slip.value.length) {
    return;
  }
  busy.value = true;
  msg.value = '';
  const r = await placeBet(stakeN.value);
  busy.value = false;
  if (r.ok) {
    placed.value = true;
    msgErr.value = false;
    msg.value = T('Kuponi u vendos! Do ta shlyejmë automatikisht kur mbarojnë ndeshjet.', 'Ticket placed! It will be settled automatically when the matches finish.');
    return;
  }
  msgErr.value = true;
  const e = ERR[r.error || ''];
  msg.value = e ? T(e[0], e[1]) : T('Diçka shkoi keq. Provo përsëri.', 'Something went wrong. Try again.');
}
async function topUp(v: number) {
  const r = await deposit(v);
  msgErr.value = !r.ok;
  msg.value = r.ok ? T(`U shtuan ${eur(v * 100)} para virtuale.`, `${eur(v * 100)} play money added.`) : T('Kufiri €10,000 është arritur.', 'The €10,000 limit has been reached.');
}
function viewBets() {
  slipOpen.value = false;
  placed.value = false;
  msg.value = '';
  wantBetsTab.value++;
}
watch(slipOpen, (o) => {
  if (o) {
    placed.value = false;
    msg.value = '';
    void refreshWallet();
  }
});
onMounted(() => {
  void refreshWallet();
});
</script>

<template>
  <div v-if="slip.length || slipOpen">
    <button v-if="!slipOpen" type="button" class="sl-fab" @click="slipOpen = true">
      <DkIcon name="ticket" /> {{ T('Kuponi', 'Bet slip') }} <b>{{ slip.length }}</b> · {{ totalOdds.toFixed(2) }}
    </button>
    <div v-else class="sl-back" @click.self="slipOpen = false">
      <div class="sl-sheet" role="dialog" aria-modal="true">
        <div class="sl-head">
          <b><DkIcon name="ticket" /> {{ placed ? T('Kuponi u vendos', 'Ticket placed') : kind }}</b>
          <span class="sl-bal">{{ eur(bal) }}</span>
          <button type="button" class="sl-x" :aria-label="T('Mbyll', 'Close')" @click="slipOpen = false">
            ✕
          </button>
        </div>
        <p class="sl-sim">
          <DkIcon name="info" /> {{ T('Simulim me para virtuale. Asnjë para e vërtetë.', 'Simulation with play money. No real money.') }}
        </p>
        <template v-if="!placed">
          <div v-for="l in slip" :key="l.id" class="sl-leg">
            <div>
              <div class="sl-m">
                {{ l.home }} – {{ l.away }}
              </div>
              <small>{{ T('Zgjedhja', 'Pick') }}: <b>{{ ['1', 'X', '2'].includes(l.pick) ? `${l.pick} · ` : '' }}{{ pickLabel(l) }}</b></small>
            </div>
            <span class="sl-o">{{ l.odds.toFixed(2) }}</span>
            <button type="button" class="sl-r" :aria-label="T('Hiq', 'Remove')" @click="removeLeg(l.id)">
              ✕
            </button>
          </div>
          <label class="sl-st">
            <span>{{ T('Stake (€)', 'Stake (€)') }}</span>
            <input v-model="stake" inputmode="decimal">
          </label>
          <div class="sl-chips">
            <button v-for="v in [5, 10, 25, 50, 100]" :key="v" type="button" @click="stake = String(v)">
              €{{ v }}
            </button>
          </div>
          <div class="sl-sum">
            <span>{{ T('Kuota totale', 'Total odds') }} <b>{{ totalOdds.toFixed(2) }}</b></span>
            <span>{{ T('Fitimi i mundshëm', 'Potential win') }} <b class="g">{{ eur(win) }}</b></span>
          </div>
          <div v-if="!enough && !visitor" class="sl-top">
            <span>{{ T('Shto para virtuale falas:', 'Add free play money:') }}</span>
            <button v-for="v in [100, 500, 1000]" :key="v" type="button" @click="topUp(v)">
              +€{{ v }}
            </button>
          </div>
          <DkJoin v-if="visitor" small :why="T('Kuponi yt ruhet. Krijo llogari falas dhe vendose me €10,000 virtuale.', 'Your slip is kept. Create a free account and place it with €10,000 in play money.')" />
          <button v-else type="button" class="sl-go" :disabled="busy || !slip.length || stakeN < 1 || !enough" @click="place">
            {{ busy ? T('Po vendoset…', 'Placing…') : T(`Vendos bastin · ${eur(Math.round(stakeN * 100))}`, `Place bet · ${eur(Math.round(stakeN * 100))}`) }}
          </button>
          <button type="button" class="sl-clear" @click="clearSlip">
            {{ T('Pastro kuponin', 'Clear slip') }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="sl-go" @click="viewBets">
            {{ T('Shiko kuponët e mi', 'View my bets') }}
          </button>
        </template>
        <p v-if="msg" class="sl-msg" :class="{ err: msgErr }">
          {{ msg }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sl-fab { position: fixed; right: 14px; bottom: calc(18px + var(--dk-nav, 0px)); z-index: 60; border: 0; border-radius: 999px; padding: 14px 20px; font-weight: 800; font-size: 15px; color: #fff; cursor: pointer; background: linear-gradient(180deg, #1fa27a, #0c7a5a); box-shadow: 0 12px 28px rgba(0, 0, 0, 0.3); }
.sl-fab b { background: #fff; color: #0c7a5a; border-radius: 999px; padding: 1px 8px; margin: 0 4px; }
.sl-back { position: fixed; inset: 0; z-index: 70; background: rgba(10, 15, 25, 0.55); display: flex; align-items: flex-end; justify-content: center; }
.sl-sheet { width: min(560px, 100%); max-height: 92vh; overflow-y: auto; border-radius: 22px 22px 0 0; padding: 16px; background: #f5f7fa; color: #1c2430; box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.35); }
.dark .sl-sheet { background: #222b39; color: #e7ebf1; }
.sl-head { display: flex; align-items: center; gap: 10px; }
.sl-head b { flex: 1; font-size: 18px; }
.sl-bal { font-weight: 800; background: rgba(148, 163, 184, 0.3); padding: 4px 10px; border-radius: 999px; }
.sl-x { border: 0; background: transparent; font-size: 20px; cursor: pointer; color: inherit; }
.sl-sim { font-size: 12px; opacity: 0.75; margin: 6px 0 10px; }
.sl-leg { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-top: 1px dashed rgba(0, 0, 0, 0.2); }
.sl-leg > div { flex: 1; min-width: 0; }
.sl-m { font-weight: 700; font-size: 14px; }
.sl-leg small { opacity: 0.75; }
.sl-o { font-weight: 900; background: #273852; color: #fff; padding: 5px 10px; border-radius: 10px; }
.sl-r { border: 0; background: transparent; cursor: pointer; font-size: 16px; color: #c0392b; }
.sl-st { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; font-weight: 700; }
.sl-st input { width: 130px; text-align: right; border: 1.5px solid #7393c0; border-radius: 12px; padding: 9px 12px; font-size: 18px; font-weight: 800; background: #fff; color: #1c2430; }
.sl-chips, .sl-top { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; align-items: center; }
.sl-chips button, .sl-top button { border: 1.5px solid #7393c0; border-radius: 999px; padding: 6px 12px; font-weight: 800; cursor: pointer; background: #fff; color: #273852; }
.sl-top span { font-size: 13px; }
.sl-sum { display: flex; justify-content: space-between; margin-top: 14px; padding: 10px 12px; border-radius: 14px; background: rgba(148, 163, 184, 0.25); flex-wrap: wrap; gap: 6px; }
.sl-sum .g { color: #12916b; font-size: 18px; }
.sl-go { width: 100%; margin-top: 14px; border: 0; border-radius: 16px; padding: 15px; font-size: 17px; font-weight: 900; color: #fff; cursor: pointer; background: linear-gradient(180deg, #1fa27a, #0c7a5a); box-shadow: none; }
.sl-go:disabled { opacity: 0.5; cursor: not-allowed; }
.sl-clear { display: block; margin: 10px auto 0; border: 0; background: transparent; text-decoration: underline; cursor: pointer; color: inherit; opacity: 0.7; }
.sl-msg { margin: 10px 0 0; font-weight: 700; color: #0c7a5a; }
.sl-msg.err { color: #c0392b; }
</style>
