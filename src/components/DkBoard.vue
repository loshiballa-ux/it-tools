<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { eur, getJson } from '../utils/dk-bets';

interface Row { rank: number; name: string; n: number; net: number; roi: number; hit: number; me: boolean }
interface Board { period: string; minTickets: number; minStaked: number; top: Row[]; me: Row | null; mine: { n: number; staked: number }; players: number }

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const period = ref<'week' | 'month' | 'all'>('week');
const data = ref<Board | null>(null);
const state = ref<'load' | 'ok' | 'err'>('load');

async function load() {
  state.value = 'load';
  const d = await getJson<Board>(`/api/bets/leaderboard?period=${period.value}`);
  data.value = d;
  state.value = d ? 'ok' : 'err';
}
const medal = (r: number) => String(r);
watch(period, load);
onMounted(load);
</script>

<template>
  <div class="bd">
    <div class="bd-tabs">
      <button v-for="p in (['week', 'month', 'all'] as const)" :key="p" type="button" :class="{ on: period === p }" @click="period = p">
        {{ p === 'week' ? T('Java', 'Week') : p === 'month' ? T('Muaji', 'Month') : T('Gjithë kohës', 'All time') }}
      </button>
    </div>
    <p class="bd-n">
      {{ T('Renditja bazohet te fitimi neto me para virtuale. Hyn nëse ke të paktën 5 kupona të mbyllur dhe €50 të vënë në lojë, që një fat i vetëm të mos të çojë në krye.', 'The ranking is by net profit in play money. You need at least 5 closed tickets and €50 staked, so one lucky bet cannot put you on top.') }}
    </p>
    <p v-if="state === 'err'" class="bd-n">
      {{ T('Renditja nuk u ngarkua.', 'Could not load the ranking.') }}
    </p>
    <template v-else-if="data">
      <div v-for="r in data.top" :key="r.rank + r.name" class="bd-r" :class="{ me: r.me }">
        <i :class="{ 'md md1': r.rank === 1, 'md md2': r.rank === 2, 'md md3': r.rank === 3 }">{{ medal(r.rank) }}</i>
        <div>
          <b>{{ r.name }}<template v-if="r.me"> · {{ T('ti', 'you') }}</template></b>
          <small>{{ r.n }} {{ T('kupona', 'tickets') }} · ROI {{ r.roi }}% · {{ r.hit }}% {{ T('fituar', 'won') }}</small>
        </div>
        <span :class="r.net >= 0 ? 'up' : 'dn'">{{ r.net >= 0 ? '+' : '−' }}{{ eur(Math.abs(r.net)) }}</span>
      </div>
      <p v-if="!data.top.length" class="bd-n">
        {{ T('Ende nuk ka lojtarë që plotësojnë kushtet. Bëhu i pari!', 'No player meets the requirements yet. Be the first!') }}
      </p>
      <div v-if="data.me && !data.top.some(r => r.me)" class="bd-r me">
        <i>{{ data.me.rank }}</i><div><b>{{ data.me.name }} · {{ T('ti', 'you') }}</b></div><span :class="data.me.net >= 0 ? 'up' : 'dn'">{{ data.me.net >= 0 ? '+' : '−' }}{{ eur(Math.abs(data.me.net)) }}</span>
      </div>
      <p v-else-if="!data.me" class="bd-n">
        {{ T(`Ti: ${data.mine.n} kupona, ${eur(data.mine.staked)} në lojë. Të duhen ${data.minTickets} kupona dhe ${eur(data.minStaked)} për të hyrë.`, `You: ${data.mine.n} tickets, ${eur(data.mine.staked)} staked. You need ${data.minTickets} tickets and ${eur(data.minStaked)} to enter.`) }}
      </p>
      <p class="bd-n">
        {{ T('Shfaqen vetëm emri dhe inicialja e mbiemrit. Mund të fshihesh te Kuponët e mi → Kufijtë. Vetëm para virtuale.', 'Only first name and last initial are shown. You can hide yourself in My bets → Limits. Play money only.') }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.bd-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
.bd-tabs button { flex: 1; border: 1.5px solid rgba(148, 163, 184, 0.7); border-radius: 12px; padding: 8px 4px; font-weight: 800; cursor: pointer; background: #fff; color: #273852; }
.bd-tabs button.on { background: #273852; color: #fff; }
.bd-r { display: flex; align-items: center; gap: 10px; padding: 10px; margin-bottom: 6px; border-radius: 14px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.5); }
.dark .bd-r { background: #26303e; }
.bd-r.me { border-color: #e0b84a; background: #fff6dd; color: #3a2d06; }
.bd-r i { font-style: normal; font-weight: 900; width: 28px; text-align: center; }
.bd-r i.md { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font-size: 12px; color: #fff; box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.15); }
.bd-r i.md1 { background: linear-gradient(145deg, #f6d77a, #c99a2e); color: #3d2a00; }
.bd-r i.md2 { background: linear-gradient(145deg, #e3e7ea, #9aa4ab); color: #22292e; }
.bd-r i.md3 { background: linear-gradient(145deg, #e6a774, #a5602f); }
.bd-r > div { flex: 1; min-width: 0; }
.bd-r small { display: block; opacity: 0.7; font-size: 11px; }
.bd-r span { font-weight: 900; }
.up { color: #12916b; }
.dn { color: #d64545; }
.bd-n { font-size: 12px; opacity: 0.75; line-height: 1.4; }
</style>
