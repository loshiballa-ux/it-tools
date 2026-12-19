<script setup lang="ts">
// Virtual casino, play money only. Results come from the server; this page only shows them.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useHead } from '@vueuse/head';
import { useRouter } from 'vue-router';

interface Sum { balance: number; all: { rounds: number; wagered: number; returned: number; net: number }; day: { rounds: number; wagered: number; returned: number; net: number }; recent: { game: string; stake: number; payout: number; at: number }[]; bj: Hand | null; games: Record<string, { rtp: number; edge: number }> }
interface Hand { id: string; stake: number; player: string[]; dealer: string[]; pt: number; dt: number; doubled: boolean; canDouble: boolean; done: boolean; res: string | null; payout: number }

useHead({ title: 'Kazinoja virtuale · Dekrozo' });
const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const eur = (c: number) => `€${(c / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const sum = ref<Sum | null>(null);
const game = ref<'roulette' | 'slots' | 'dice' | 'blackjack'>('roulette');
const chip = ref(100);
const err = ref('');
const busy = ref(false);
const sessionStart = Date.now();
const sessionNet = ref(0);
const mins = ref(0);
let tick: ReturnType<typeof setInterval>;

const ERR: Record<string, [string, string]> = {
  insufficient: ['Nuk ke mjaftueshëm para virtuale. Shto te Kuponët e mi.', 'Not enough play money. Add some in My bets.'],
  invalid_stake: ['Shuma për raund: nga €0.10 deri €1,000.', 'Stake per round: €0.10 to €1,000.'],
  limit_stake: ['Kjo kalon stake-un maksimal që ke vendosur te Kufijtë.', 'This is above the maximum stake you set in Limits.'],
  limit_loss: ['Do të kaloje kufirin e humbjes 24h që ke vendosur.', 'This would pass the 24h loss limit you set.'],
  paused: ['Je në pauzë që e vendose vetë. Kazinoja hapet kur të mbarojë.', 'You are on a break you set yourself. The casino opens when it ends.'],
  hand_open: ['Ke një dorë blackjack të hapur.', 'You have an open blackjack hand.'],
  invalid_input: ['Kontrollo bastin.', 'Check your bet.'],
};
const hand = ref<Hand | null>(null);
function fail(e?: string) {
  err.value = e && ERR[e] ? T(ERR[e][0], ERR[e][1]) : T('Ndodhi një gabim. Provo përsëri.', 'Something went wrong. Try again.');
}
async function call(path: string, body?: unknown) {
  err.value = '';
  try {
    const r = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      fail(d.error);
      if (d.hand) {
        hand.value = d.hand;
      }
      return null;
    }
    if (d.balance !== undefined) {
      const before = sum.value?.balance;
      sum.value = d as Sum;
      if (before !== undefined && body !== undefined) {
        sessionNet.value += d.balance - before;
      }
    }
    return d;
  }
  catch {
    fail('network');
    return null;
  }
}
const CHIPS = [10, 100, 500, 2500, 10000];
const chipLabel = (c: number) => (c >= 100 ? `€${c / 100}` : `€0.${String(c).padStart(2, '0')}`);
const pctEdge = (g: string) => (sum.value ? `${(sum.value.games[g].edge * 100).toFixed(1)}%` : '');

// ---------------- roulette
const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (n: number) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');
const bets = ref<Record<string, number>>({});
const rouletteTotal = computed(() => Object.values(bets.value).reduce((s, x) => s + x, 0));
const rot = ref(0);
const lastN = ref<number | null>(null);
const rWin = ref<number | null>(null);
const history = ref<number[]>([]);
function place(key: string) {
  bets.value = { ...bets.value, [key]: (bets.value[key] || 0) + chip.value };
}
const wheelBg = computed(() => {
  const seg = 360 / 37;
  return `conic-gradient(${WHEEL.map((n, i) => `${n === 0 ? '#1f9d55' : REDS.has(n) ? '#c62828' : '#1b1b1b'} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`;
});
async function spin() {
  if (!rouletteTotal.value || busy.value) {
    return;
  }
  const list = Object.entries(bets.value).map(([k, a]) => {
    const [t, v] = k.split(':');
    return v === undefined ? { t, a } : { t, v: Number(v), a };
  });
  busy.value = true;
  rWin.value = null;
  const d = await call('/api/casino/roulette', { bets: list });
  if (!d) {
    busy.value = false;
    return;
  }
  const n = d.result.n as number;
  const idx = WHEEL.indexOf(n);
  const seg = 360 / 37;
  const target = 360 - (idx * seg + seg / 2);
  rot.value = rot.value - (rot.value % 360) + 360 * 5 + target;
  setTimeout(() => {
    lastN.value = n;
    rWin.value = d.result.payout;
    history.value = [n, ...history.value].slice(0, 12);
    busy.value = false;
  }, 4200);
}

// ---------------- slots
const SYMS = ['🍒', '🍋', '🍊', '🔔', '⭐', '💎', '7️⃣'];
const PAY3: Record<string, number> = { '🍒': 8, '🍋': 14, '🍊': 18, '🔔': 45, '⭐': 90, '💎': 450, '7️⃣': 4000 };
const PAY2: Record<string, number> = { '🍒': 1, '🍋': 1, '🍊': 1, '🔔': 2, '⭐': 4, '💎': 10, '7️⃣': 50 };
const reels = ref(['7️⃣', '💎', '⭐']);
const spinning = ref([false, false, false]);
const sWin = ref<number | null>(null);
const sStake = ref(100);
async function pull() {
  if (busy.value) {
    return;
  }
  busy.value = true;
  sWin.value = null;
  const d = await call('/api/casino/slots', { stake: sStake.value });
  if (!d) {
    busy.value = false;
    return;
  }
  spinning.value = [true, true, true];
  const iv = setInterval(() => {
    reels.value = reels.value.map((s, i) => (spinning.value[i] ? SYMS[Math.floor(Math.random() * SYMS.length)] : s));
  }, 70);
  [700, 1100, 1500].forEach((ms, i) => setTimeout(() => {
    spinning.value = spinning.value.map((x, k) => (k === i ? false : x));
    reels.value = reels.value.map((s, k) => (k === i ? d.result.reels[i] : s));
    if (i === 2) {
      clearInterval(iv);
      sWin.value = d.result.payout;
      busy.value = false;
    }
  }, ms));
}

// ---------------- dice
const chance = ref(50);
const dStake = ref(100);
const mult = computed(() => Math.floor((99 / chance.value) * 10000) / 10000);
const roll = ref<number | null>(null);
const dWin = ref<boolean | null>(null);
const rolls = ref<{ r: number; w: boolean }[]>([]);
async function throwDice() {
  if (busy.value) {
    return;
  }
  busy.value = true;
  dWin.value = null;
  const d = await call('/api/casino/dice', { stake: dStake.value, chance: chance.value });
  if (!d) {
    busy.value = false;
    return;
  }
  const end = d.result.roll as number;
  let k = 0;
  const iv = setInterval(() => {
    roll.value = Math.round(Math.random() * 10000) / 100;
    if (++k > 12) {
      clearInterval(iv);
      roll.value = end;
      dWin.value = d.result.win;
      rolls.value = [{ r: end, w: d.result.win }, ...rolls.value].slice(0, 14);
      busy.value = false;
    }
  }, 50);
}

// ---------------- blackjack
const bStake = ref(500);
const isRed = (c: string) => /[♥♦]/.test(c);
async function bj(act: 'deal' | 'hit' | 'stand' | 'double') {
  if (busy.value) {
    return;
  }
  busy.value = true;
  const d = await call(`/api/casino/bj/${act}`, act === 'deal' ? { stake: bStake.value } : {});
  busy.value = false;
  if (d?.hand) {
    hand.value = d.hand;
  }
}
const RES: Record<string, [string, string]> = { blackjack: ['BLACKJACK! 3:2', 'BLACKJACK! 3:2'], win: ['Fitove!', 'You win!'], push: ['Barazim, të kthehet shuma', 'Push, stake returned'], lose: ['Fitoi dealer-i', 'Dealer wins'], bust: ['Kalove 21', 'Bust'] };

const net = (n: number) => `${n >= 0 ? '+' : '−'}${eur(Math.abs(n))}`;
const GNAME: Record<string, [string, string]> = { roulette: ['Ruleta', 'Roulette'], slots: ['Slots', 'Slots'], dice: ['Zari', 'Dice'], blackjack: ['Blackjack', 'Blackjack'] };
onMounted(async () => {
  const d = await call('/api/casino');
  if (d?.bj) {
    hand.value = d.bj;
    game.value = 'blackjack';
  }
  tick = setInterval(() => {
    mins.value = Math.floor((Date.now() - sessionStart) / 60000);
  }, 30000);
});
onBeforeUnmount(() => clearInterval(tick));
</script>

<template>
  <div class="cz" data-no-translate>
    <section class="cz-hero">
      <div>
        <small>{{ T('Kazinoja virtuale · vetëm para virtuale · 18+', 'Virtual casino · play money only · 18+') }}</small>
        <h1><span class="cz-ic">🎰</span> <span class="cz-gold">Dekrozo Casino</span></h1>
      </div>
      <div class="cz-bal">
        <small>{{ T('Balanca', 'Balance') }}</small>
        <b>{{ sum ? eur(sum.balance) : '—' }}</b>
        <button type="button" @click="router.push('/sports?tab=bets')">
          + {{ T('Shto', 'Add') }}
        </button>
      </div>
      <div class="cz-st">
        <span>{{ T('Sot', 'Today') }}: <b :class="(sum?.day.net || 0) >= 0 ? 'up' : 'dn'">{{ sum ? net(sum.day.net) : '—' }}</b></span>
        <span>{{ T('Këtë seancë', 'This session') }}: <b :class="sessionNet >= 0 ? 'up' : 'dn'">{{ net(sessionNet) }}</b></span>
        <span>{{ mins }} min</span>
      </div>
    </section>

    <div v-if="mins >= 30" class="cz-rc">
      ⏰ {{ T(`Je këtu prej ${mins} minutash, me rezultat ${net(sessionNet)} këtë seancë. Bëj një pushim?`, `You have been playing for ${mins} minutes, ${net(sessionNet)} this session. Time for a break?`) }}
    </div>

    <div class="cz-tabs">
      <button v-for="g in (['roulette', 'slots', 'dice', 'blackjack'] as const)" :key="g" type="button" :class="{ on: game === g }" @click="game = g; err = ''">
        <span>{{ g === 'roulette' ? '🎡' : g === 'slots' ? '🎰' : g === 'dice' ? '🎲' : '🃏' }}</span>{{ T(GNAME[g][0], GNAME[g][1]) }}
      </button>
    </div>

    <div class="cz-chips">
      <small>{{ T('Fisha', 'Chip') }}</small>
      <button v-for="c in CHIPS" :key="c" type="button" class="chip" :class="{ on: chip === c }" @click="chip = c; sStake = c; dStake = c; bStake = c">
        {{ chipLabel(c) }}
      </button>
    </div>
    <p v-if="err" class="cz-err">
      {{ err }}
    </p>

    <!-- ROULETTE -->
    <section v-if="game === 'roulette'" class="cz-table">
      <div class="rw-wrap">
        <div class="rw-ptr">
          ▼
        </div>
        <div class="rw" :style="{ background: wheelBg, transform: `rotate(${rot}deg)` }">
          <div class="rw-in">
            <b v-if="lastN !== null && !busy" :class="colorOf(lastN)">{{ lastN }}</b>
            <span v-else>{{ busy ? '…' : 'DEKROZO' }}</span>
          </div>
        </div>
      </div>
      <p v-if="rWin !== null" class="cz-res" :class="rWin > 0 ? 'win' : 'lose'">
        {{ rWin > 0 ? T(`Fitove ${eur(rWin)}!`, `You won ${eur(rWin)}!`) : T('Nuk fitove këtë herë.', 'No win this time.') }}
      </p>
      <div class="rh">
        <span v-for="(n, i) in history" :key="i" :class="colorOf(n)">{{ n }}</span>
      </div>
      <div class="rb">
        <button type="button" class="rb-0 green" @click="place('n:0')">
          0<i v-if="bets['n:0']">{{ chipLabel(bets['n:0']) }}</i>
        </button>
        <div class="rb-grid">
          <button v-for="n in 36" :key="n" type="button" :class="colorOf(n)" :style="{ gridColumn: Math.ceil(n / 3), gridRow: 4 - ((n - 1) % 3 + 1) }" @click="place(`n:${n}`)">
            {{ n }}<i v-if="bets[`n:${n}`]">{{ chipLabel(bets[`n:${n}`]) }}</i>
          </button>
        </div>
      </div>
      <div class="rb-out">
        <button v-for="[k, sq, en] in ([['dozen:1', '1–12', '1–12'], ['dozen:2', '13–24', '13–24'], ['dozen:3', '25–36', '25–36'], ['low', '1–18', '1–18'], ['even', 'Çift', 'Even'], ['red', '🔴', '🔴'], ['black', '⚫', '⚫'], ['odd', 'Tek', 'Odd'], ['high', '19–36', '19–36'], ['column:1', 'Kol. 1', 'Col. 1'], ['column:2', 'Kol. 2', 'Col. 2'], ['column:3', 'Kol. 3', 'Col. 3']] as const)" :key="k" type="button" @click="place(k)">
          {{ T(sq, en) }}<i v-if="bets[k]">{{ chipLabel(bets[k]) }}</i>
        </button>
      </div>
      <div class="cz-act">
        <span>{{ T('Basti', 'Bet') }}: <b>{{ eur(rouletteTotal) }}</b></span>
        <button type="button" class="ghost" :disabled="busy" @click="bets = {}">
          {{ T('Pastro', 'Clear') }}
        </button>
        <button type="button" class="go" :disabled="busy || !rouletteTotal" @click="spin">
          {{ busy ? '…' : T('🎡 Rrotullo', '🎡 Spin') }}
        </button>
      </div>
      <p class="cz-n">
        {{ T(`Ruletë evropiane me një zero. Numri paguan 35:1, ngjyra/tek-çift 1:1, dhjetëshet dhe kolonat 2:1. Avantazhi i shtëpisë: ${pctEdge('roulette')} për çdo bast.`, `European roulette, single zero. A number pays 35:1, colour/odd-even 1:1, dozens and columns 2:1. House edge: ${pctEdge('roulette')} on every bet.`) }}
      </p>
    </section>

    <!-- SLOTS -->
    <section v-else-if="game === 'slots'" class="cz-table">
      <div class="sl">
        <div v-for="(s, i) in reels" :key="i" class="sl-r" :class="{ spin: spinning[i] }">
          {{ s }}
        </div>
      </div>
      <p v-if="sWin !== null" class="cz-res" :class="sWin > 0 ? 'win' : 'lose'">
        {{ sWin > 0 ? T(`Fitove ${eur(sWin)}!`, `You won ${eur(sWin)}!`) : T('Asnjë fitore.', 'No win.') }}
      </p>
      <div class="cz-act">
        <span>Stake: <b>{{ eur(sStake) }}</b></span>
        <button type="button" class="go" :disabled="busy" @click="pull">
          {{ busy ? '…' : T('🎰 Luaj', '🎰 Spin') }}
        </button>
      </div>
      <table class="sl-pay">
        <tr><th>{{ T('Simboli', 'Symbol') }}</th><th>3×</th><th>{{ T('2 të parët', 'First 2') }}</th></tr>
        <tr v-for="s in [...SYMS].reverse()" :key="s">
          <td>{{ s }}</td><td>×{{ PAY3[s] }}</td><td>×{{ PAY2[s] }}</td>
        </tr>
      </table>
      <p class="cz-n">
        {{ T(`Kthimi teorik (RTP) i kësaj makine: ${sum ? (sum.games.slots.rtp * 100).toFixed(1) : ''}%. Kjo do të thotë që për çdo €100 të luajtura, mesatarisht humbet rreth €${sum ? (sum.games.slots.edge * 100).toFixed(1) : ''}.`, `Theoretical return (RTP) of this machine: ${sum ? (sum.games.slots.rtp * 100).toFixed(1) : ''}%. For every €100 played you lose about €${sum ? (sum.games.slots.edge * 100).toFixed(1) : ''} on average.`) }}
      </p>
    </section>

    <!-- DICE -->
    <section v-else-if="game === 'dice'" class="cz-table">
      <div class="dc-roll" :class="{ win: dWin === true, lose: dWin === false }">
        {{ roll === null ? '00.00' : roll.toFixed(2) }}
      </div>
      <div class="dc-bar">
        <i :style="{ width: `${chance}%` }" />
        <b v-if="roll !== null" :style="{ left: `${roll}%` }" />
      </div>
      <input v-model.number="chance" type="range" min="2" max="95" step="1" class="dc-sl" :aria-label="T('Shansi', 'Chance')">
      <div class="dc-kv">
        <div><small>{{ T('Fiton nëse del nën', 'Win if under') }}</small><b>{{ chance }}.00</b></div>
        <div><small>{{ T('Shansi', 'Chance') }}</small><b>{{ chance }}%</b></div>
        <div><small>{{ T('Paguan', 'Pays') }}</small><b>×{{ mult.toFixed(4) }}</b></div>
      </div>
      <div class="cz-act">
        <span>Stake: <b>{{ eur(dStake) }}</b> → <b>{{ eur(Math.floor(dStake * mult)) }}</b></span>
        <button type="button" class="go" :disabled="busy" @click="throwDice">
          {{ busy ? '…' : T('🎲 Hidh zarin', '🎲 Roll') }}
        </button>
      </div>
      <div class="rh">
        <span v-for="(r, i) in rolls" :key="i" :class="r.w ? 'green' : 'black'">{{ r.r.toFixed(2) }}</span>
      </div>
      <p class="cz-n">
        {{ T('Zgjidh shansin: sa më i vogël, aq më shumë paguan. Shtëpia mban 1% (paguan 99/shansi), ndaj në afat të gjatë humbet 1% të çdo basti.', 'Pick your chance: the smaller it is, the more it pays. The house keeps 1% (it pays 99/chance), so in the long run you lose 1% of every bet.') }}
      </p>
    </section>

    <!-- BLACKJACK -->
    <section v-else class="cz-table bj">
      <div class="bj-row">
        <small>Dealer <b v-if="hand">{{ hand.dt }}</b></small>
        <div class="bj-cards">
          <span v-for="(c, i) in hand?.dealer || []" :key="i" class="card" :class="{ red: isRed(c), back: c === '??' }">{{ c === '??' ? '' : c }}</span>
        </div>
      </div>
      <p v-if="hand?.done && hand.res" class="cz-res" :class="['win', 'blackjack'].includes(hand.res) ? 'win' : hand.res === 'push' ? '' : 'lose'">
        {{ T(RES[hand.res][0], RES[hand.res][1]) }}<template v-if="hand.payout">
          · {{ eur(hand.payout) }}
        </template>
      </p>
      <div class="bj-row">
        <small>{{ T('Ti', 'You') }} <b v-if="hand">{{ hand.pt }}</b></small>
        <div class="bj-cards">
          <span v-for="(c, i) in hand?.player || []" :key="i" class="card" :class="{ red: isRed(c) }">{{ c }}</span>
        </div>
      </div>
      <div class="cz-act">
        <template v-if="!hand || hand.done">
          <span>Stake: <b>{{ eur(bStake) }}</b></span>
          <button type="button" class="go" :disabled="busy" @click="bj('deal')">
            {{ T('🃏 Shpërndaj', '🃏 Deal') }}
          </button>
        </template>
        <template v-else>
          <button type="button" class="go" :disabled="busy" @click="bj('hit')">
            {{ T('Merr letër', 'Hit') }}
          </button>
          <button type="button" class="ghost" :disabled="busy" @click="bj('stand')">
            {{ T('Ndalo', 'Stand') }}
          </button>
          <button v-if="hand.canDouble" type="button" class="gold" :disabled="busy" @click="bj('double')">
            {{ T('Dyfisho', 'Double') }}
          </button>
        </template>
      </div>
      <p class="cz-n">
        {{ T('Dealer-i ndalon në 17. Blackjack paguan 3:2. Mund të dyfishosh me dy letrat e para. Me lojë perfekte, shtëpia ka rreth 0.6% avantazh; me lojë të rastësishme shumë më tepër.', 'The dealer stands on 17. Blackjack pays 3:2. You can double on your first two cards. With perfect play the house edge is about 0.6%; with random play much more.') }}
      </p>
    </section>

    <section v-if="sum && sum.recent.length" class="cz-hist">
      <h3>{{ T('Raundet e fundit', 'Latest rounds') }}</h3>
      <div v-for="(r, i) in sum.recent" :key="i" class="cz-hr">
        <span>{{ T(GNAME[r.game][0], GNAME[r.game][1]) }}</span><span>{{ eur(r.stake) }}</span>
        <b :class="r.payout - r.stake >= 0 ? 'up' : 'dn'">{{ net(r.payout - r.stake) }}</b>
      </div>
      <p class="cz-n">
        {{ T(`Gjithsej: ${sum.all.rounds} raunde, ${eur(sum.all.wagered)} të luajtura, rezultati ${net(sum.all.net)}.`, `Total: ${sum.all.rounds} rounds, ${eur(sum.all.wagered)} played, result ${net(sum.all.net)}.`) }}
      </p>
    </section>

    <p class="cz-foot">
      {{ T('Kazinoja e Dekrozo është vetëm me para virtuale: nuk ka pagesa, tërheqje apo çmime. Rezultatet hidhen në server me rastësi kriptografike. Çdo lojë ka avantazh shtëpie, prandaj në afat të gjatë shtëpia fiton gjithmonë; këtë mëson këtu pa humbur asgjë. Kufijtë dhe pauzat që vendos te Kuponët e mi vlejnë edhe këtu. 18+.', 'The Dekrozo casino uses play money only: no payments, withdrawals or prizes. Results are drawn on the server with cryptographic randomness. Every game has a house edge, so in the long run the house always wins; here you learn that without losing anything. The limits and breaks you set in My bets apply here too. 18+.') }}
      <a href="/responsible">{{ T('Lojë e përgjegjshme', 'Responsible play') }}</a>
    </p>
  </div>
</template>

<style scoped>
.cz { max-width: 820px; margin: 0 auto; padding-bottom: 40px; }
.cz-hero { border-radius: 26px; padding: 18px; margin-bottom: 12px; color: #fff; background: radial-gradient(120% 140% at 100% 0%, #6b4a0f 0%, #2f4a3c 45%, #0f1b15 100%); box-shadow: 0 14px 40px rgba(15, 27, 21, 0.4); display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center; }
.cz-hero small { font-size: 11.5px; opacity: 0.8; letter-spacing: 0.03em; }
.cz-hero h1 { margin: 2px 0 0; font-size: 26px; }
.cz-gold { background: linear-gradient(90deg, #ffe08a, #f5c04a, #fff3c4); -webkit-background-clip: text; background-clip: text; color: transparent; }
.cz-bal { text-align: right; }
.cz-bal b { display: block; font-size: 22px; color: #ffe08a; }
.cz-bal button { margin-top: 4px; border: 1px solid rgba(255, 224, 138, 0.6); background: transparent; color: #ffe08a; border-radius: 999px; padding: 4px 12px; font-weight: 800; cursor: pointer; }
.cz-st { grid-column: 1 / -1; display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; opacity: 0.9; }
.up { color: #7fe3a8; }
.dn { color: #ff8a8a; }
.cz-rc { border-radius: 14px; padding: 10px 12px; background: #fff0cf; color: #5c3d00; font-size: 13px; margin-bottom: 10px; }
.cz-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.cz-tabs button { border: 1.5px solid rgba(134, 187, 160, 0.6); border-radius: 16px; padding: 8px 4px; background: #fff; color: #1f2d26; font-weight: 800; font-size: 12.5px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.cz-tabs button span { font-size: 22px; }
.cz-tabs button.on { background: #1d2f26; color: #ffe08a; border-color: #1d2f26; }
.dark .cz-tabs button:not(.on) { background: #24322b; color: #e3f1e9; }
.cz-chips { display: flex; gap: 6px; align-items: center; overflow-x: auto; padding-bottom: 6px; margin-bottom: 6px; }
.cz-chips small { font-weight: 800; opacity: 0.7; font-size: 12px; }
.chip { flex: none; width: 54px; height: 54px; border-radius: 50%; border: 4px dashed rgba(255, 255, 255, 0.8); font-weight: 900; font-size: 12px; cursor: pointer; color: #fff; background: radial-gradient(circle, #2f8f6a 55%, #1d5c43 56%); box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25); }
.chip:nth-of-type(2) { background: radial-gradient(circle, #c62828 55%, #8e1b1b 56%); }
.chip:nth-of-type(3) { background: radial-gradient(circle, #1b1b1b 55%, #444 56%); }
.chip:nth-of-type(4) { background: radial-gradient(circle, #4a3aa0 55%, #2e236b 56%); }
.chip:nth-of-type(5) { background: radial-gradient(circle, #c88a14 55%, #8a5d08 56%); }
.chip.on { transform: translateY(-4px) scale(1.06); outline: 3px solid #ffe08a; }
.cz-err { color: #c62828; font-weight: 800; font-size: 13px; margin: 4px 0 8px; }
.cz-table { border-radius: 24px; padding: 16px; background: radial-gradient(120% 100% at 50% 0%, #2f6b4f 0%, #1d3f2f 60%, #142a20 100%); color: #fff; box-shadow: inset 0 0 0 6px #5a3b16, inset 0 0 0 9px #c88a14, 0 12px 30px rgba(0, 0, 0, 0.3); margin-bottom: 12px; }
.cz-res { text-align: center; font-weight: 900; font-size: 18px; margin: 10px 0; }
.cz-res.win { color: #ffe08a; text-shadow: 0 0 18px rgba(255, 224, 138, 0.7); animation: czw 0.6s ease 2; }
.cz-res.lose { opacity: 0.8; }
@keyframes czw { 50% { transform: scale(1.12); } }
.cz-act { display: flex; gap: 8px; align-items: center; justify-content: flex-end; flex-wrap: wrap; margin-top: 12px; }
.cz-act span { margin-right: auto; font-size: 14px; }
.cz-act button { border: 0; border-radius: 999px; padding: 11px 20px; font-weight: 900; font-size: 15px; cursor: pointer; }
.cz-act .go { background: linear-gradient(180deg, #ffe08a, #e0a62a); color: #3a2600; box-shadow: 0 4px 0 #8a5d08; }
.cz-act .ghost { background: rgba(255, 255, 255, 0.12); color: #fff; }
.cz-act .gold { background: #fff; color: #1d3f2f; }
.cz-act button:disabled { opacity: 0.5; }
.cz-n { font-size: 12px; opacity: 0.8; line-height: 1.45; margin: 10px 0 0; }
.rw-wrap { position: relative; width: 230px; height: 230px; margin: 4px auto 0; }
.rw-ptr { position: absolute; top: -10px; left: 50%; transform: translateX(-50%); z-index: 2; color: #ffe08a; font-size: 22px; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5); }
.rw { width: 100%; height: 100%; border-radius: 50%; border: 10px solid #5a3b16; box-shadow: 0 0 0 4px #c88a14, 0 10px 24px rgba(0, 0, 0, 0.5); transition: transform 4s cubic-bezier(0.12, 0.6, 0.12, 1); display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
.rw-in { width: 46%; height: 46%; border-radius: 50%; background: radial-gradient(circle, #3a2a10, #1b1308); display: flex; align-items: center; justify-content: center; font-weight: 900; color: #ffe08a; font-size: 11px; letter-spacing: 0.1em; }
.rw-in b { font-size: 34px; width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; }
.red { background: #c62828; }
.black { background: #1b1b1b; }
.green { background: #1f9d55; }
.rh { display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; margin: 8px 0; }
.rh span { min-width: 26px; padding: 3px 6px; border-radius: 8px; font-size: 12px; font-weight: 800; text-align: center; color: #fff; }
.rb { display: grid; grid-template-columns: 34px 1fr; gap: 3px; margin-top: 8px; }
.rb-grid { display: grid; grid-template-columns: repeat(12, 1fr); grid-template-rows: repeat(3, 34px); gap: 3px; }
.rb button, .rb-out button { position: relative; border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 6px; color: #fff; font-weight: 800; font-size: 12px; cursor: pointer; padding: 0; }
.rb-0 { grid-row: span 1; }
.rb i, .rb-out i { position: absolute; top: -6px; right: -4px; font-style: normal; font-size: 9px; background: #ffe08a; color: #3a2600; border-radius: 99px; padding: 1px 4px; z-index: 1; }
.rb-out { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 6px; }
.rb-out button { background: rgba(255, 255, 255, 0.08); padding: 9px 0; font-size: 13px; }
.sl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 14px; border-radius: 20px; background: linear-gradient(180deg, #120c04, #2a1d08); box-shadow: inset 0 0 0 3px #c88a14; }
.sl-r { height: 110px; border-radius: 14px; background: linear-gradient(180deg, #fff, #e9e9e2 50%, #fff); display: flex; align-items: center; justify-content: center; font-size: 58px; box-shadow: inset 0 6px 12px rgba(0, 0, 0, 0.25); }
.sl-r.spin { filter: blur(1.5px); animation: slr 0.12s linear infinite; }
@keyframes slr { 50% { transform: translateY(6px); } }
.sl-pay { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 13px; }
.sl-pay th, .sl-pay td { padding: 4px; text-align: center; border-bottom: 1px dashed rgba(255, 255, 255, 0.15); }
.dc-roll { text-align: center; font-size: 56px; font-weight: 900; font-variant-numeric: tabular-nums; margin: 6px 0; }
.dc-roll.win { color: #7fe3a8; }
.dc-roll.lose { color: #ff8a8a; }
.dc-bar { position: relative; height: 14px; border-radius: 99px; background: #c62828; overflow: visible; }
.dc-bar i { display: block; height: 100%; border-radius: 99px 0 0 99px; background: #1f9d55; }
.dc-bar b { position: absolute; top: -6px; width: 4px; height: 26px; background: #fff; border-radius: 2px; transform: translateX(-2px); transition: left 0.3s; }
.dc-sl { width: 100%; margin: 14px 0 6px; accent-color: #ffe08a; }
.dc-kv { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dc-kv div { border-radius: 12px; padding: 8px; background: rgba(255, 255, 255, 0.08); text-align: center; }
.dc-kv small { display: block; font-size: 11px; opacity: 0.75; }
.bj-row { margin: 6px 0; }
.bj-row small { font-weight: 800; opacity: 0.85; }
.bj-row small b { background: rgba(255, 255, 255, 0.15); padding: 1px 8px; border-radius: 99px; margin-left: 4px; }
.bj-cards { display: flex; gap: 6px; min-height: 92px; margin-top: 6px; flex-wrap: wrap; }
.card { width: 62px; height: 88px; border-radius: 9px; background: #fff; color: #1b1b1b; font-weight: 900; font-size: 20px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35); animation: cdin 0.35s ease both; }
.card.red { color: #c62828; background: #fff; }
.card.back { background: repeating-linear-gradient(45deg, #8e1b1b 0 6px, #c62828 6px 12px); border: 3px solid #fff; }
@keyframes cdin { from { transform: translateY(-20px) rotate(-8deg); opacity: 0; } }
.cz-hist { border-radius: 20px; padding: 14px; background: #fff; border: 1.5px solid rgba(134, 187, 160, 0.5); color: #1f2d26; }
.dark .cz-hist { background: #24322b; color: #e3f1e9; }
.cz-hist h3 { margin: 0 0 8px; font-size: 15px; }
.cz-hr { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; padding: 5px 0; border-bottom: 1px dashed rgba(0, 0, 0, 0.1); font-size: 13px; }
.cz-hist .up { color: #1f9d55; }
.cz-hist .dn { color: #d64545; }
.cz-hist .cz-n { opacity: 0.7; }
.cz-foot { font-size: 11.5px; opacity: 0.7; line-height: 1.5; margin-top: 12px; }
</style>
