<script setup lang="ts">
import { computed, ref } from 'vue';
import { inSlip, legOf, toggleLeg } from '../utils/dk-bets';
import type { BetPick, MatchLike } from '../utils/dk-bets';

const props = defineProps<{ m: MatchLike; full?: boolean; ro?: boolean; names?: boolean; compact?: boolean }>();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const more = ref(false);

const o = computed(() => props.m.odds || null);
const sgn = (n: number) => (n > 0 ? `+${n}` : String(n));
interface Chip { pick: BetPick; label: string; odds: number }
function chip(pick: BetPick, label: string): Chip | null {
  const l = o.value ? legOf(o.value, pick) : null;
  return l ? { pick, label, odds: l.odds } : null;
}
const main = computed(() => (o.value
  ? [
      chip('1', props.names ? props.m.home.name : '1'),
      chip('X', props.names ? T('Barazim', 'Draw') : 'X'),
      chip('2', props.names ? props.m.away.name : '2'),
    ].filter(Boolean) as Chip[]
  : []));
const ou = computed(() => {
  const x = o.value?.ou;
  return x ? [chip('O', `${T('Mbi', 'Over')} ${x.line}`), chip('U', `${T('Nën', 'Under')} ${x.line}`)].filter(Boolean) as Chip[] : [];
});
const hc = computed(() => {
  const x = o.value?.hc;
  return x ? [chip('H', `${props.names ? props.m.home.name : '1'} ${sgn(x.line)}`), chip('A', `${props.names ? props.m.away.name : '2'} ${sgn(-x.line)}`)].filter(Boolean) as Chip[] : [];
});
const extra = computed(() => (ou.value.length ? 1 : 0) + (hc.value.length ? 1 : 0));
const open = computed(() => props.full || more.value);
const canBet = computed(() => !props.ro && props.m.state === 'pre');
const row = (c: Chip[]) => c.length;
</script>

<template>
  <div v-if="o" class="od" @click.stop>
    <div v-if="full && !compact" class="od-h">
      {{ T('Rezultati', 'Match result') }}
    </div>
    <div class="od-row">
      <button v-for="c in main" :key="c.pick" type="button" class="od-c" :class="{ on: inSlip(m.id, c.pick), ro: !canBet }" :disabled="!canBet" @click.stop="toggleLeg(m, c.pick)">
        <small>{{ c.label }}</small><b>{{ c.odds.toFixed(2) }}</b>
      </button>
    </div>
    <template v-if="open">
      <template v-if="row(ou)">
        <div v-if="!compact" class="od-h">
          {{ T('Total (Mbi / Nën)', 'Total (Over / Under)') }}
        </div>
        <div class="od-row">
          <button v-for="c in ou" :key="c.pick" type="button" class="od-c" :class="{ on: inSlip(m.id, c.pick), ro: !canBet }" :disabled="!canBet" @click.stop="toggleLeg(m, c.pick)">
            <small>{{ c.label }}</small><b>{{ c.odds.toFixed(2) }}</b>
          </button>
        </div>
      </template>
      <template v-if="row(hc)">
        <div v-if="!compact" class="od-h">
          {{ T('Handikap', 'Handicap') }}
        </div>
        <div class="od-row">
          <button v-for="c in hc" :key="c.pick" type="button" class="od-c" :class="{ on: inSlip(m.id, c.pick), ro: !canBet }" :disabled="!canBet" @click.stop="toggleLeg(m, c.pick)">
            <small>{{ c.label }}</small><b>{{ c.odds.toFixed(2) }}</b>
          </button>
        </div>
      </template>
    </template>
    <button v-if="!full && extra > 0" type="button" class="od-more" @click.stop="more = !more">
      {{ more ? T('Më pak kuota ▲', 'Fewer odds ▲') : T(`Më shumë kuota (${extra * 2}) ▼`, `More odds (${extra * 2}) ▼`) }}
    </button>
  </div>
</template>

<style scoped>
.od { margin-top: 8px; }
.od-h { font-size: 11px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.65; margin: 8px 0 4px; }
.od-row { display: flex; gap: 8px; }
.od-c { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 1px; border: 1.5px solid rgba(134, 187, 160, 0.7); border-radius: 12px; padding: 6px 4px; cursor: pointer; color: #2f4a3c; background: linear-gradient(180deg, #fff, #e6f1ea); box-shadow: 0 3px 0 #a9cdb8; }
.od-c small { font-size: 11px; font-weight: 700; opacity: 0.75; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.od-c b { font-size: 16px; }
.od-c.on { background: linear-gradient(180deg, #2fa866, #1f7a45); color: #fff; border-color: #14502d; box-shadow: 0 3px 0 #14502d; }
.od-c.ro { cursor: default; box-shadow: none; background: rgba(255, 255, 255, 0.7); }
.dark .od-c:not(.on) { color: #d9eee2; background: linear-gradient(180deg, #3b4f44, #2a3a32); box-shadow: 0 3px 0 #1c2822; }
.od-more { display: block; margin: 8px auto 0; border: 0; background: transparent; font-size: 12px; font-weight: 700; text-decoration: underline; cursor: pointer; color: inherit; opacity: 0.75; }
</style>
