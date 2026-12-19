<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { inSlip, setCombo, toggleBook } from '../utils/dk-bets';
import type { BookMarket, BookSel, MatchLike } from '../utils/dk-bets';

const props = defineProps<{ m: MatchLike }>();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const en = () => locale.value === 'en';
const markets = ref<BookMarket[]>([]);
const state = ref<'load' | 'ok' | 'none' | 'err'>('load');
const real = ref(false);
const bookmaker = ref('');
const note = ref('');
const openId = ref<string>('dc');
// bet builder: pick several selections of this match and price them together
const build = ref(false);
const picked = ref<BookSel[]>([]);
const price = ref<{ odds: number; prob: number; lab: { en: string; sq: string } } | null>(null);
const bErr = ref('');
const bBusy = ref(false);
const NOCOMBO = /^DNB/;
const inBuild = (k: string) => picked.value.some(s => s.k === k);
async function quote() {
  price.value = null;
  bErr.value = '';
  if (picked.value.length < 2) {
    return;
  }
  bBusy.value = true;
  try {
    const q = new URLSearchParams({ id: props.m.id, lid: props.m.lid || '', date: props.m.date, picks: picked.value.map(s => s.k).join(',') });
    const r = await fetch(`/api/book/combo?${q}`);
    const d = await r.json();
    if (d.ok) {
      price.value = { odds: d.odds, prob: d.prob, lab: d.lab };
    }
    else {
      bErr.value = d.reason === 'conflict' || d.reason === 'impossible' ? T('Këto zgjedhje nuk mund të ndodhin bashkë.', 'These picks cannot happen together.') : d.reason === 'closed' ? T('Ndeshja nuk pranon më baste.', 'The match is no longer open for bets.') : T('Kjo kombinim nuk mund të çmohet. Provo zgjedhje të tjera.', 'This combination cannot be priced. Try other picks.');
    }
  }
  catch {
    bErr.value = T('Nuk u çmua. Provo përsëri.', 'Could not price it. Try again.');
  }
  bBusy.value = false;
}
function pickB(s: BookSel) {
  const i = picked.value.findIndex(x => x.k === s.k);
  if (i >= 0) {
    picked.value.splice(i, 1);
  }
  else if (!NOCOMBO.test(s.k) && picked.value.length < 6) {
    picked.value.push(s);
  }
  void quote();
}
function addBuild() {
  if (!price.value) {
    return;
  }
  setCombo(props.m, picked.value.map(s => ({ pick: s.k, line: s.line })), price.value.odds, price.value.lab);
  picked.value = [];
  price.value = null;
  build.value = false;
}
const cellClick = (s: BookSel, x: BookMarket) => (build.value ? pickB(s) : toggleBook(props.m, s, x.t));
const cellOn = (s: BookSel) => (build.value ? inBuild(s.k) : inSlip(props.m.id, s.k));

async function load() {
  state.value = 'load';
  markets.value = [];
  if (props.m.state !== 'pre' || !props.m.odds) {
    state.value = 'none';
    return;
  }
  try {
    const q = new URLSearchParams({ id: props.m.id, lid: props.m.lid || '', date: props.m.date });
    const r = await fetch(`/api/book?${q}`);
    if (r.status === 401) {
      state.value = 'none';
      return;
    }
    if (!r.ok) {
      throw new Error('x');
    }
    const d = await r.json();
    markets.value = Array.isArray(d.markets) ? d.markets : [];
    real.value = !!d.real;
    bookmaker.value = String(d.bookmaker || '');
    note.value = String(d.note || '');
    state.value = markets.value.length ? 'ok' : 'none';
    if (markets.value.length && !markets.value.some(x => x.id === openId.value)) {
      openId.value = markets.value[0].id;
    }
  }
  catch {
    state.value = 'err';
  }
}
onMounted(load);
watch(() => props.m.id, load);
const title = (x: BookMarket) => (en() ? x.t.en : x.t.sq);
function toggle(id: string) {
  openId.value = openId.value === id ? '' : id;
}
</script>

<template>
  <div v-if="state === 'ok' || state === 'err'" class="bk" @click.stop>
    <div class="bk-h">
      {{ T('Më shumë tregje basti', 'More betting markets') }} <span>{{ markets.length }}</span>
    </div>
    <div v-if="state === 'ok'" class="bk-bb">
      <button type="button" :class="{ on: build }" @click="build = !build; picked = []; price = null; bErr = ''">
        <DkIcon name="puzzle" /> Bet builder
      </button>
      <small>{{ build ? T('Zgjidh 2–6 opsione nga kjo ndeshje (p.sh. fiton shtëpia + mbi 2.5) dhe çmohen së bashku.', 'Pick 2–6 options from this match (e.g. home win + over 2.5) and they are priced together.') : T('Kombino disa tregje të së njëjtës ndeshje në një kuotë.', 'Combine several markets of the same match into one price.') }}</small>
    </div>
    <div v-if="build && state === 'ok'" class="bk-bp">
      <template v-if="picked.length < 2">
        {{ T(`Zgjedhur ${picked.length}/2 minimum`, `Selected ${picked.length}/2 minimum`) }}
      </template>
      <template v-else-if="bBusy">
        …
      </template>
      <template v-else-if="price">
        <b>{{ en() ? price.lab.en : price.lab.sq }}</b> · {{ T('Kuota', 'Odds') }} <b>{{ price.odds.toFixed(2) }}</b> · {{ T('shansa e llogaritur', 'calculated chance') }} {{ price.prob }}%
        <button type="button" class="bk-add" @click="addBuild">
          {{ T('Shto në kupon', 'Add to slip') }}
        </button>
        <small>{{ T('Kuotë e llogaritur nga Dekrozo me të njëjtin model golash, jo kuotë bookmaker-i.', 'Odds calculated by Dekrozo with the same goals model, not a bookmaker quote.') }}</small>
      </template>
      <template v-else>
        {{ bErr }}
      </template>
    </div>
    <p v-if="state === 'err'" class="bk-n">
      {{ T('Tregjet shtesë nuk u ngarkuan. Provo përsëri.', 'Extra markets could not be loaded. Try again.') }}
      <button type="button" class="bk-r" @click="load">
        {{ T('Provo', 'Retry') }}
      </button>
    </p>
    <template v-else>
      <div v-for="x in markets" :key="x.id" class="bk-m">
        <button type="button" class="bk-t" @click="toggle(x.id)">
          <span>{{ title(x) }}</span><i>{{ openId === x.id ? '▲' : '▼' }}</i>
        </button>
        <div v-if="openId === x.id" class="bk-g" :class="{ cs: x.id === 'cs', three: x.sels.length === 3 || x.sels.length === 6 }">
          <button v-for="s in x.sels" :key="s.k" type="button" class="bk-c" :class="{ on: cellOn(s), rl: s.r }" :disabled="build && NOCOMBO.test(s.k)" @click.stop="cellClick(s, x)">
            <small>{{ en() ? s.l.en : s.l.sq }}</small><b>{{ s.odds.toFixed(2) }}</b>
          </button>
        </div>
      </div>
      <p class="bk-n">
        <template v-if="real">
          <b class="bk-dot">●</b> {{ T(`Kuotë reale nga ${bookmaker} (API-Football). Të tjerat llogariten nga Dekrozo me marzh të brendshëm nga kuotat reale 1X2 dhe total.`, `Real price from ${bookmaker} (API-Football). The others are calculated by Dekrozo from the real 1X2 and total prices, with a built-in margin.`) }}
        </template>
        <template v-else>
          {{ T('Këto kuota i llogarit Dekrozo nga kuotat reale të bookmaker-it (1X2 dhe total), me marzh të brendshëm. Nuk janë kuota të cituara nga bookmaker-i.', 'These odds are calculated by Dekrozo from the real bookmaker prices (1X2 and total), with a built-in margin. They are not quoted by a bookmaker.') }}
          <template v-if="note === 'plan'">
            {{ T('Plani falas i API-Football nuk i jep këtë sezon.', 'The free API-Football plan does not cover this season.') }}
          </template>
          <template v-else-if="note === 'budget'">
            {{ T('Kufiri ditor i kërkesave për kuota reale u arrit.', 'The daily limit for real odds has been reached.') }}
          </template>
          <template v-else-if="note === 'nomatch' || note === 'noodds'">
            {{ T('Për këtë ndeshje nuk ka kuota reale shtesë.', 'No extra real odds exist for this match.') }}
          </template>
        </template>
        {{ T('Vetëm para virtuale.', 'Play money only.') }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.bk { margin-top: 12px; }
.bk-h { font-size: 12px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; opacity: 0.75; margin-bottom: 6px; }
.bk-h span { display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 99px; background: #2fa866; color: #fff; font-size: 11px; }
.bk-m { margin-bottom: 6px; border: 1.5px solid rgba(134, 187, 160, 0.6); border-radius: 12px; overflow: hidden; background: rgba(255, 255, 255, 0.55); }
.dark .bk-m { background: rgba(0, 0, 0, 0.2); }
.bk-t { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 12px; border: 0; background: transparent; color: inherit; font-weight: 700; font-size: 14px; text-align: left; cursor: pointer; }
.bk-t i { font-style: normal; font-size: 11px; opacity: 0.6; }
.bk-g { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding: 0 10px 10px; }
.bk-g.three { grid-template-columns: repeat(3, 1fr); }
.bk-g.cs { grid-template-columns: repeat(4, 1fr); }
.bk-c { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 1px; border: 1.5px solid rgba(134, 187, 160, 0.7); border-radius: 12px; padding: 6px 4px; cursor: pointer; color: #2f4a3c; background: linear-gradient(180deg, #fff, #e6f1ea); box-shadow: 0 3px 0 #a9cdb8; }
.bk-c small { font-size: 11px; font-weight: 700; opacity: 0.75; max-width: 100%; text-align: center; line-height: 1.15; }
.bk-c b { font-size: 16px; }
.bk-c.rl { border-color: #1f7a45; }
.bk-c.rl b::after { content: ' ●'; font-size: 8px; color: #2fa866; vertical-align: middle; }
.bk-c.on b::after { color: #fff; }
.bk-dot { color: #2fa866; }
.bk-c.on { background: linear-gradient(180deg, #2fa866, #1f7a45); color: #fff; border-color: #14502d; box-shadow: 0 3px 0 #14502d; }
.dark .bk-c:not(.on) { color: #d9eee2; background: linear-gradient(180deg, #3b4f44, #2a3a32); box-shadow: 0 3px 0 #1c2822; }
.bk-n { font-size: 11px; opacity: 0.7; margin: 6px 2px 0; line-height: 1.35; }
.bk-r { margin-left: 6px; text-decoration: underline; border: 0; background: transparent; color: inherit; cursor: pointer; font-weight: 700; }
.bk-bb { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
.bk-bb button { align-self: flex-start; border: 1.5px solid #4d6f5d; border-radius: 999px; padding: 6px 14px; font-weight: 800; cursor: pointer; background: #fff; color: #2f4a3c; }
.bk-bb button.on { background: #2f4a3c; color: #fff; }
.bk-bb small, .bk-bp small { font-size: 11px; opacity: 0.7; display: block; margin-top: 4px; }
.bk-bp { font-size: 13px; padding: 8px 10px; margin-bottom: 8px; border-radius: 10px; background: #e6f1ea; color: #1f3329; }
.bk-add { display: block; margin-top: 6px; border: 0; border-radius: 999px; padding: 7px 14px; font-weight: 900; cursor: pointer; background: #1f7a45; color: #fff; }
.bk-c:disabled { opacity: 0.35; cursor: not-allowed; }
</style>
