<script setup lang="ts">
// Sportsbook-style top of the Scores page, in Dekrozo's own look: sport tiles, our own banners and ready-made tickets
// (accumulators) built from today's real prices. Play money only.
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import type { MatchLike } from '../utils/dk-bets';
import { inSlip, legOf, slipOpen, toggleLeg } from '../utils/dk-bets';
import DkIcon from './DkIcon.vue';

const props = defineProps<{ league: string; tab: string; liveCount: number }>();
const emit = defineEmits<{ (e: 'go', v: { tab: string; league?: string }): void }>();
const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const en = () => locale.value === 'en';

const TILES = [
  // Most used first; niche US sports last
  { k: 'football', i: 'football', sq: 'Futboll', en: 'Football', go: { tab: 'scores', league: 'all' } },
  { k: 'live', i: 'live', sq: 'LIVE', en: 'LIVE', go: { tab: 'live' } },
  { k: 'bets', i: 'ticket', sq: 'Kuponët', en: 'My bets', go: { tab: 'bets' } },
  { k: 'nba', i: 'basketball', sq: 'Basketboll', en: 'Basketball', go: { tab: 'scores', league: 'nba' } },
  { k: 'cz', i: 'casino', sq: 'Kazino', en: 'Casino', to: '/casino' },
  { k: 'pm', i: 'crystal', sq: 'Parashikime', en: 'Predictions', to: '/markets' },
  { k: 'lab', i: 'diamond', sq: 'Value AI', en: 'Value AI', to: '/value-bet-calculator' },
  { k: 'an', i: 'chart', sq: 'Analizues', en: 'Analyzer', to: '/match-analyzer' },
  { k: 'nhl', i: 'hockey', sq: 'Hokej', en: 'Ice hockey', go: { tab: 'scores', league: 'nhl' } },
  { k: 'nfl', i: 'american-football', sq: 'NFL', en: 'NFL', go: { tab: 'scores', league: 'nfl' } },
];
const tileOn = (t: typeof TILES[number]) => (t.k === 'live' ? props.tab === 'live' : t.k === 'bets' ? props.tab === 'bets' : t.go && props.tab === 'scores' && t.go.league === props.league);
function tap(t: typeof TILES[number]) {
  if (t.to) {
    void router.push(t.to);
  }
  else if (t.go) {
    emit('go', t.go);
  }
}

const BANNERS = computed(() => {
  const list = [
    { c: 'b1', k: T('Mëso falas', 'Learn for free'), h: T('€10,000 virtuale për të mësuar bastet', '€10,000 in play money to learn betting'), b: T('Kuota reale, zero rrezik', 'Real odds, zero risk'), act: () => emit('go', { tab: 'bets' }) },
    { c: 'b2', k: 'AI', h: T('Gjetësi i value bets', 'Value bet finder'), b: T('Skanon çdo ndeshje për ty', 'Scans every match for you'), act: () => router.push('/value-bet-calculator') },
    { c: 'b3', k: 'LIVE', h: props.liveCount > 0 ? T(`${props.liveCount} ndeshje po luhen tani`, `${props.liveCount} matches on now`) : T('Ndeshjet live', 'Live matches'), b: T('Rezultate çdo 20 sekonda', 'Scores every 20 seconds'), act: () => emit('go', { tab: 'live' }) },
    { c: 'b4', k: T('Renditja', 'Ranking'), h: T('Renditja e javës', 'Weekly ranking'), b: T('Kush fitoi më shumë para virtuale?', 'Who won the most play money?'), act: () => emit('go', { tab: 'board' }) },
  ];
  // When matches are on, LIVE is what people want first
  return props.liveCount > 0 ? [list[2], list[0], list[1], list[3]] : list;
});

// ---- ready-made tickets from today's and tomorrow's real prices
interface M extends MatchLike { pr?: number; odds?: MatchLike['odds'] }
const pool = ref<M[]>([]);
const loaded = ref(false);
interface Acca { id: string; t: string; sub: string; legs: { m: M; pick: string; odds: number }[] }
const accas = computed<Acca[]>(() => {
  const now = Date.now();
  const ok = pool.value.filter(m => m.state === 'pre' && m.odds && m.odds.h > 1 && m.odds.a > 1 && Date.parse(m.date) > now + 10 * 60e3 && Date.parse(m.date) < now + 36 * 3600e3);
  const fav = ok.map((m) => {
    const home = m.odds!.h <= m.odds!.a;
    return { m, pick: home ? '1' : '2', odds: home ? m.odds!.h : m.odds!.a };
  }).filter(x => x.odds >= 1.15 && x.odds <= 1.6).sort((x, y) => (x.m.pr ?? 99) - (y.m.pr ?? 99) || x.odds - y.odds);
  const goals = ok.filter(m => m.odds!.ou && m.odds!.ou.line === 2.5 && m.odds!.ou.o > 1.2 && m.odds!.ou.o <= 1.8).map(m => ({ m, pick: 'O', odds: m.odds!.ou!.o })).sort((x, y) => x.odds - y.odds);
  const safe = [...fav].sort((x, y) => x.odds - y.odds).filter(x => x.odds <= 1.4);
  const out: Acca[] = [];
  if (fav.length >= 3) {
    out.push({ id: 'fav', t: T('Favoritët e ditës', 'Favourites of the day'), sub: T('Rezultati përfundimtar', 'Full-time result'), legs: fav.slice(0, 5) });
  }
  if (goals.length >= 3) {
    out.push({ id: 'goals', t: T('Festë golash', 'Goal fest'), sub: T('Mbi 2.5 gola', 'Over 2.5 goals'), legs: goals.slice(0, 4) });
  }
  if (safe.length >= 2) {
    out.push({ id: 'safe', t: T('Dyshja e qetë', 'The calm double'), sub: T('Dy favoritët më të fortë', 'The two strongest favourites'), legs: safe.slice(0, 2) });
  }
  return out;
});
const total = (a: Acca) => Math.round(a.legs.reduce((p, l) => p * l.odds, 1) * 100) / 100;
const label = (l: Acca['legs'][number]) => (l.pick === 'O' ? `${T('Mbi 2.5', 'Over 2.5')} (${l.m.home.name} – ${l.m.away.name})` : `${l.pick === '1' ? l.m.home.name : l.m.away.name} (${T('kundër', 'v')} ${l.pick === '1' ? l.m.away.name : l.m.home.name})`);
const open = ref('');
const added = (a: Acca) => a.legs.every(l => inSlip(l.m.id, l.pick));
function addAll(a: Acca) {
  for (const l of a.legs) {
    if (!inSlip(l.m.id, l.pick) && legOf(l.m.odds!, l.pick)) {
      toggleLeg(l.m, l.pick);
    }
  }
  slipOpen.value = true;
}
onMounted(async () => {
  const d = new Date();
  const key = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  try {
    const r = await fetch(`/api/sports?league=all&type=scores&date=${key}&span=2&tz=${-d.getTimezoneOffset()}`);
    if (r.ok) {
      pool.value = ((await r.json()).matches || []) as M[];
    }
  }
  catch {}
  loaded.value = true;
});
</script>

<template>
  <div class="hub">
    <div class="hub-tiles">
      <button v-for="t in TILES" :key="t.k" type="button" class="hub-t" :class="{ on: tileOn(t), live: t.k === 'live' }" @click="tap(t)">
        <span class="hub-i"><DkIcon :name="t.i" size="1em" /></span>
        <b>{{ en() ? t.en : t.sq }}</b>
        <small v-if="t.k === 'live' && liveCount > 0" class="hub-n">{{ liveCount }}</small>
      </button>
    </div>
    <div class="hub-ban">
      <button v-for="b in BANNERS" :key="b.c" type="button" class="hub-b" :class="b.c" @click="b.act()">
        <small>{{ b.k }}</small>
        <b>{{ b.h }}</b>
        <span>{{ b.b }} →</span>
      </button>
    </div>
    <template v-if="accas.length">
      <div class="hub-h">
        <h3><DkIcon name="ticket" /> {{ T('Kuponë të gatshëm', 'Ready-made tickets') }}</h3>
        <small>{{ T('nga kuotat reale të sotme', 'from today\'s real prices') }}</small>
      </div>
      <div class="hub-acc">
        <div v-for="a in accas" :key="a.id" class="hub-a">
          <b class="hub-at">{{ a.t }}</b>
          <small class="hub-as">{{ a.sub }}</small>
          <ul>
            <li v-for="(l, i) in (open === a.id ? a.legs : a.legs.slice(0, 3))" :key="i">
              <i>{{ l.odds.toFixed(2) }}</i> {{ label(l) }}
            </li>
          </ul>
          <button v-if="a.legs.length > 3 && open !== a.id" type="button" class="hub-more" @click="open = a.id">
            ⌄ {{ T(`Shiko edhe ${a.legs.length - 3}`, `View ${a.legs.length - 3} more`) }}
          </button>
          <button type="button" class="hub-add" :class="{ done: added(a) }" @click="addAll(a)">
            <b>{{ total(a).toFixed(2) }}</b>
            <small>{{ added(a) ? T('✓ Në kupon', '✓ In your slip') : T(`€10 virtuale kthejnë €${(total(a) * 10).toFixed(2)}`, `€10 play money returns €${(total(a) * 10).toFixed(2)}`) }}</small>
          </button>
        </div>
      </div>
      <p class="hub-note">
        {{ T('Kuponët e gatshëm zgjidhen automatikisht nga kuotat, jo si këshillë. Sa më shumë ndeshje, aq më e vështirë të fitohet. Vetëm para virtuale, 18+.', 'Ready-made tickets are picked automatically from the prices, not as advice. More matches means harder to win. Play money only, 18+.') }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.hub { margin-bottom: 10px; }
.hub-tiles { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 8px; scrollbar-width: none; }
.hub-tiles::-webkit-scrollbar, .hub-ban::-webkit-scrollbar, .hub-acc::-webkit-scrollbar { display: none; }
.hub-t { position: relative; flex: none; width: 84px; height: 78px; border-radius: 16px; border: 1.5px solid rgba(148, 163, 184, 0.55); background: #fff; color: #1c2430; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.08); }
.dark .hub-t { background: #212935; color: #e4e9f0; }
.hub-t.on { background: #273852; color: #fff; border-color: #273852; }
.hub-t.live b { color: #c62828; }
.hub-t.live.on { background: #c62828; border-color: #c62828; }
.hub-t.live.on b { color: #fff; }
.hub-i { font-size: 26px; line-height: 1; }
.hub-t b { font-size: 12px; font-weight: 800; white-space: nowrap; }
.hub-n { position: absolute; top: 5px; right: 6px; background: #e53935; color: #fff; font-weight: 900; font-size: 10.5px; border-radius: 99px; padding: 1px 6px; }
.hub-ban { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 2px 2px 10px; scrollbar-width: none; }
.hub-b { flex: none; width: min(82%, 340px); min-height: 118px; scroll-snap-align: start; border: 0; border-radius: 20px; padding: 14px 16px; text-align: left; color: #fff; cursor: pointer; display: flex; flex-direction: column; gap: 4px; justify-content: center; position: relative; overflow: hidden; }
.hub-b::after { content: ''; position: absolute; right: -30px; bottom: -40px; width: 150px; height: 150px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); }
.hub-b small { font-size: 11px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85; }
.hub-b b { font-size: 20px; line-height: 1.15; font-weight: 900; max-width: 85%; }
.hub-b span { font-size: 12.5px; font-weight: 800; color: #c9f5da; }
.b1 { background: linear-gradient(135deg, #132136, #1d3a5c); }
.b2 { background: linear-gradient(135deg, #10241f, #0f8664); }
.b3 { background: linear-gradient(135deg, #6e1b22, #b4323b); }
.b3 span { color: #ffd6d6; }
.b4 { background: linear-gradient(135deg, #5e4312, #b07d1c); }
.b4 span { color: #fff0c9; }
.hub-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 6px 2px 6px; }
.hub-h h3 { margin: 0; font-size: 17px; }
.hub-h small { opacity: 0.65; font-size: 11.5px; }
.hub-acc { display: flex; gap: 10px; overflow-x: auto; padding: 2px 2px 8px; scrollbar-width: none; }
.hub-a { flex: none; width: min(84%, 320px); border-radius: 18px; padding: 14px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.55); color: #1c2430; display: flex; flex-direction: column; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); }
.dark .hub-a { background: #212935; color: #e4e9f0; }
.hub-at { font-size: 16px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.02em; }
.hub-as { font-weight: 700; opacity: 0.75; margin-bottom: 6px; }
.hub-a ul { list-style: none; margin: 0; padding: 0; flex: 1; }
.hub-a li { font-size: 13.5px; padding: 5px 0; border-bottom: 1px dashed rgba(0, 0, 0, 0.1); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hub-a li i { font-style: normal; font-weight: 900; color: #0f8664; margin-right: 6px; }
.hub-more { align-self: flex-start; border: 0; background: transparent; color: #0f8664; font-weight: 800; cursor: pointer; padding: 6px 0; }
.hub-add { margin-top: 10px; border: 0; border-radius: 14px; padding: 10px; cursor: pointer; background: linear-gradient(180deg, #455978, #273852); color: #fff; display: flex; flex-direction: column; align-items: center; box-shadow: none; }
.hub-add b { font-size: 22px; }
.hub-add small { font-size: 12px; opacity: 0.9; }
.hub-add.done { background: linear-gradient(180deg, #1fa27a, #0c7a5a); box-shadow: none; }
.hub-note { font-size: 11px; opacity: 0.65; line-height: 1.4; margin: 2px 2px 8px; }
</style>
