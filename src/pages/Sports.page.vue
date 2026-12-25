<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useHead } from '@vueuse/head';
import { useRoute, useRouter } from 'vue-router';
import DkIcon from '../components/DkIcon.vue';
import { wantBetsTab } from '../utils/dk-bets';
import type { MarketOdds } from '../utils/dk-bets';
import { visitor } from '../utils/dk-account';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
useHead({ title: 'Rezultate & Lajme - Dekrozo' });

interface Side { id?: string; name: string; abbr: string; logo: string; score: string; winner: boolean }
interface Match { odds?: MarketOdds | null; id: string; date: string; state: 'pre' | 'in' | 'post'; detail: string; clock: string; venue: string; league?: string; lid?: string; country?: string; pr?: number; home: Side; away: Side }
interface Article { title: string; desc: string; link: string; image: string; published: string; source?: string }
interface Row { rank: number; team: string; logo: string; played: string; wins: string; draws: string; losses: string; diff: string; points: string }
interface FormItem { date: string; opp: string; score: string; res: 'W' | 'D' | 'L'; home: boolean }
interface TableBrief { position: number; played: string; wins: string; draws: string; losses: string; goal_diff: string; points: string }
interface Ev { min: string; kind: string; text: string; team: string; goal: boolean }
interface StatRow { label: string; home: string; away: string }
interface Player { n: string; name: string; pos: string; starter: boolean }
interface Lineup { formation: string; starters: Player[]; subs: Player[] }
interface H2H { date: string; res: string; score: string; comp: string }
interface Odds { provider: string; decimal: { home: number; draw: number; away: number }; implied: { home: number; draw: number; away: number }; overUnder: number | null }
interface Comm { min: string; text: string; kind: string; goal: boolean }
interface Detail {
  commentary?: Comm[]
  home: Side | null
  away: Side | null
  status: { state: string; detail: string; clock: string }
  stats: StatRow[]
  form: { home: FormItem[]; away: FormItem[] }
  events: Ev[]
  lineups: { home: Lineup | null; away: Lineup | null }
  h2h: H2H[]
  h2hText?: string
  odds?: Odds | null
  info: { venue: string; city: string; attendance: number | null; referee: string }
  has: { commentary?: boolean; stats: boolean; form: boolean; events: boolean; lineups: boolean; h2h: boolean; odds?: boolean }
}
interface Pred {
  home: string
  away: string
  probs: { home: number; draw: number; away: number }
  score: string
  xg: { home: number; away: number }
  top: { s: string; p: number }[]
  facts: string[]
  data: { table: boolean; goals: boolean; form: boolean; h2h: boolean; lineups: boolean; odds?: boolean }
  market?: Odds | null
  confidence: 'low' | 'medium' | 'high'
  summary: string
  factors: string[]
  form: { home: FormItem[]; away: FormItem[] }
  h2h: FormItem[]
  table: { home: TableBrief | null; away: TableBrief | null }
  ai: string
}

// id, name, country (football unless sport is set)
const ALL: [string, string, string][] = [
  ['premier', 'Premier League', 'England'], ['championship', 'Championship', 'England'], ['facup', 'FA Cup', 'England'], ['leaguecup', 'League Cup', 'England'],
  ['laliga', 'La Liga', 'Spain'], ['laliga2', 'La Liga 2', 'Spain'], ['copadelrey', 'Copa del Rey', 'Spain'],
  ['seriea', 'Serie A', 'Italy'], ['serieb', 'Serie B', 'Italy'], ['coppaitalia', 'Coppa Italia', 'Italy'],
  ['bundesliga', 'Bundesliga', 'Germany'], ['bundesliga2', '2. Bundesliga', 'Germany'], ['dfbpokal', 'DFB-Pokal', 'Germany'],
  ['ligue1', 'Ligue 1', 'France'], ['ligue2', 'Ligue 2', 'France'],
  ['eredivisie', 'Eredivisie', 'Netherlands'], ['primeira', 'Primeira Liga', 'Portugal'], ['superlig', 'Süper Lig', 'Turkey'], ['scotland', 'Scottish Premiership', 'Scotland'],
  ['belgium', 'Pro League', 'Belgium'], ['greece', 'Super League Greece', 'Greece'], ['austria', 'Austrian Bundesliga', 'Austria'], ['switzerland', 'Swiss Super League', 'Switzerland'],
  ['denmark', 'Superliga', 'Denmark'], ['sweden', 'Allsvenskan', 'Sweden'], ['norway', 'Eliteserien', 'Norway'], ['croatia', 'HNL Croatia', 'Croatia'], ['serbia', 'Superliga Serbia', 'Serbia'],
  ['albania', 'Kategoria Superiore', 'Albania'],
  ['poland', 'Ekstraklasa', 'Poland'],
  ['bulgaria', 'First League Bulgaria', 'Bulgaria'],
  ['ukraine', 'Ukrainian Premier League', 'Ukraine'],
  ['hungary', 'NB I Hungary', 'Hungary'],
  ['slovakia', 'Fortuna Liga', 'Slovakia'],
  ['slovenia', '1. SNL Slovenia', 'Slovenia'],
  ['bosnia', 'Premijer Liga BiH', 'Bosnia and Herzegovina'],
  ['kosovo', 'Superliga Kosovo', 'Kosovo'],
  ['montenegro', 'Prva CFL Montenegro', 'Montenegro'],
  ['georgia', 'Erovnuli Liga', 'Georgia'],
  ['qatar', 'Qatar Stars League', 'Qatar'],
  ['uae', 'UAE Pro League', 'United Arab Emirates'],
  ['egypt', 'Egyptian Premier League', 'Egypt'],
  ['morocco', 'Botola Pro', 'Morocco'],
  ['iceland', 'Úrvalsdeild', 'Iceland'],
  ['ucl', 'Champions League', 'Europe'], ['uel', 'Europa League', 'Europe'], ['uecl', 'Conference League', 'Europe'], ['friendlies', 'International Friendlies', 'World'],
  ['libertadores', 'Copa Libertadores', 'South America'], ['brazil', 'Brasileirão', 'Brazil'], ['argentina', 'Liga Argentina', 'Argentina'], ['mexico', 'Liga MX', 'Mexico'],
  ['mls', 'MLS', 'USA'], ['saudi', 'Saudi Pro League', 'Saudi Arabia'], ['japan', 'J1 League', 'Japan'], ['australia', 'A-League', 'Australia'],
  ['nba', 'NBA', 'Basketball'], ['ncaab', 'NCAA Basketball', 'Basketball'], ['nfl', 'NFL', 'American football'], ['cfb', 'College Football', 'American football'], ['nhl', 'NHL', 'Ice hockey'],
];
const NON_FOOTBALL = ['nba', 'ncaab', 'nfl', 'cfb', 'nhl'];
const FEATURED = ['albania', 'kosovo', 'premier', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'ucl', 'uel', 'nba'];
const featured = computed(() => FEATURED.map(id => [id, ALL.find(l => l[0] === id)?.[1] || id] as [string, string]));
const grouped = computed(() => {
  const map = new Map<string, [string, string][]>();
  for (const [id, name, c] of ALL) {
    map.set(c, [...(map.get(c) || []), [id, name]]);
  }
  return [...map.entries()];
});

let saved = 'all';
try {
  saved = localStorage.getItem('dk_league2') || 'all';
}
catch {}
const route = useRoute();
const router = useRouter();
const qLeague = String(route.query.league || '');
const qMatch = /^\d{1,12}$/.test(String(route.query.match || '')) ? String(route.query.match) : '';
const qDate = /^\d{8}$/.test(String(route.query.date || '')) ? String(route.query.date) : '';
const league = ref(qMatch && ALL.some(l => l[0] === qLeague) ? qLeague : (saved === 'all' || ALL.some(l => l[0] === saved) ? saved : 'all'));
const pendingMatch = ref(qMatch);
const tab = ref<'live' | 'scores' | 'news' | 'table' | 'bets' | 'board'>(['live', 'bets', 'board', 'news', 'table'].includes(String(route.query.tab)) ? route.query.tab as 'live' | 'bets' | 'board' | 'news' | 'table' : 'scores');
const liveCount = ref(-1);
const sel = ref<Match | null>(null);
function onHub(v: { tab: string; league?: string }) {
  sel.value = null;
  if (v.league) {
    league.value = v.league;
  }
  tab.value = v.tab as typeof tab.value;
  showContent();
}
function navTo(v: typeof tab.value) {
  sel.value = null;
  tab.value = v;
  showContent();
}
// bring the chosen section into view (the hub above it is tall on phones)
function showContent() {
  setTimeout(() => {
    // the page scrolls inside the layout's box, not the window
    const el = document.querySelector('.sp-tabs');
    const box = document.querySelector<HTMLElement>('.n-layout.content > .n-layout-scroll-container');
    if (el && box) {
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
      box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    else if (el) {
      window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' });
    }
  }, 50);
}
async function loadLiveCount() {
  try {
    const r = await fetch('/api/live?all=1');
    if (r.ok) {
      liveCount.value = ((await r.json()).matches || []).length;
    }
  }
  catch {}
}
const day = ref(qMatch && qDate ? new Date(`${qDate.slice(0, 4)}-${qDate.slice(4, 6)}-${qDate.slice(6, 8)}T12:00:00`) : new Date());
const span = ref<1 | 3 | 7>(1);
const autoSpan = ref(false); // true once an empty day was widened to the next 7 days
const matches = ref<Match[]>([]);
const articles = ref<Article[]>([]);
const rows = ref<Row[]>([]);
const loading = ref(false);
const error = ref('');
const detail = ref('');
const query = ref('');
const liveOnly = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

const dateKey = computed(() => `${day.value.getFullYear()}${String(day.value.getMonth() + 1).padStart(2, '0')}${String(day.value.getDate()).padStart(2, '0')}`);
const key8 = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const todayKey = () => key8(new Date());
const dateLabel = computed(() => day.value.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { weekday: 'long', day: 'numeric', month: 'long' }));
const isToday = computed(() => day.value.toDateString() === new Date().toDateString());
const live = computed(() => matches.value.some(m => m.state === 'in'));
const isFootball = (m: Match) => !NON_FOOTBALL.includes(m.lid || league.value);

async function load(silent = false) {
  if (!['scores', 'news', 'table'].includes(tab.value)) {
    loading.value = false;
    error.value = '';
    detail.value = '';
    return;
  }
  if (!silent) {
    loading.value = true;
  }
  error.value = '';
  detail.value = '';
  try {
    const q = new URLSearchParams({ league: league.value, type: tab.value });
    if (tab.value === 'scores') {
      q.set('date', dateKey.value);
      q.set('span', String(span.value));
      q.set('tz', String(-new Date().getTimezoneOffset()));
    }
    const res = await fetch(`/api/sports?${q.toString()}`);
    if (res.status === 401 && !visitor.value) {
      window.location.href = '/';
      return;
    }
    if (!res.ok) {
      const bad = await res.json().catch(() => ({})) as { tried?: string[] };
      detail.value = (bad.tried || []).join(' · ') || `HTTP ${res.status}`;
      throw new Error('bad');
    }
    const data = await res.json() as { matches?: Match[]; articles?: Article[]; rows?: Row[] };
    if (tab.value === 'scores') {
      matches.value = data.matches || [];
      // Quiet day (holidays, international break): show the coming days instead of an empty page
      if (!matches.value.length && span.value === 1 && !autoSpan.value && dateKey.value === todayKey()) {
        autoSpan.value = true;
        span.value = 7;
        return;
      }
      void openPending();
    }
    else if (tab.value === 'news') {
      articles.value = data.articles || [];
    }
    else {
      rows.value = data.rows || [];
    }
  }
  catch {
    error.value = T('Nuk u morën dot të dhënat tani. Provo përsëri pas pak.', 'Could not load the data right now. Please try again shortly.');
  }
  finally {
    loading.value = false;
  }
}

function dayKeyOf(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function dayLabelOf(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { weekday: 'long', day: 'numeric', month: 'long' });
}
const ORDER = { in: 0, pre: 1, post: 2 } as const;

const shown = computed(() => {
  const q = query.value.trim().toLowerCase();
  return matches.value.filter(m => (!liveOnly.value || m.state === 'in') && (!q || `${m.home.name} ${m.away.name} ${m.league || ''}`.toLowerCase().includes(q)));
});
const days = computed(() => {
  const byDay = new Map<string, { label: string; leagues: Map<string, Match[]>; pr: Map<string, number> }>();
  for (const m of shown.value) {
    const k = span.value === 1 ? 'one' : dayKeyOf(m.date);
    if (!byDay.has(k)) {
      byDay.set(k, { label: span.value === 1 ? '' : dayLabelOf(m.date), leagues: new Map(), pr: new Map() });
    }
    const lg = m.country && m.league ? `${m.country} · ${m.league}` : (m.league || '');
    const d = byDay.get(k)!;
    d.leagues.set(lg, [...(d.leagues.get(lg) || []), m]);
    d.pr.set(lg, Math.min(d.pr.get(lg) ?? 999, m.pr ?? 999));
  }
  return [...byDay.values()].map(d => ({
    label: d.label,
    leagues: [...d.leagues.entries()].sort((a, b) => (d.pr.get(a[0]) ?? 999) - (d.pr.get(b[0]) ?? 999) || a[0].localeCompare(b[0])).map(([name, list]) => ({ name, list: [...list].sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.date.localeCompare(b.date)) })),
  }));
});
const showLeagueHeads = computed(() => league.value === 'all');
const leagueCount = computed(() => new Set(shown.value.map(m => m.lid)).size);

function shift(d: number) {
  const next = new Date(day.value);
  next.setDate(next.getDate() + d * span.value);
  day.value = next;
}
function today() {
  day.value = new Date();
}
function pickDate(e: Event) {
  const v = (e.target as HTMLInputElement).value;
  if (v) {
    day.value = new Date(`${v}T12:00:00`);
  }
}
const inputDate = computed(() => `${day.value.getFullYear()}-${String(day.value.getMonth() + 1).padStart(2, '0')}-${String(day.value.getDate()).padStart(2, '0')}`);
function time(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { hour: '2-digit', minute: '2-digit' });
}
function ago(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'short' });
}

// ---- AI outlook ----
const pred = ref<Pred | null>(null);
const predState = ref<'idle' | 'loading' | 'error' | 'limit' | 'started' | 'join'>('idle');

const detailD = ref<Detail | null>(null);
const detailState = ref<'idle' | 'loading' | 'error'>('idle');
async function loadDetail(m: Match, silent = false) {
  if (!silent) {
    detailD.value = null;
  }
  if (!/^\d+$/.test(m.id)) {
    detailState.value = 'idle';
    return;
  }
  if (!silent) {
    detailState.value = 'loading';
  }
  try {
    const res = await fetch(`/api/sports/match?league=${encodeURIComponent(m.lid || league.value)}&event=${encodeURIComponent(m.id)}`);
    if (!res.ok) {
      throw new Error('bad');
    }
    const d = await res.json() as Detail;
    if (sel.value && sel.value.id === m.id) {
      detailD.value = d;
      detailState.value = 'idle';
    }
  }
  catch {
    if (!silent) {
      detailState.value = 'error';
    }
  }
}
// live match open on screen: refresh score, events, cards and commentary every 20 s
let detailTimer: ReturnType<typeof setInterval> | undefined;
const isLiveNow = (m: Match | null) => !!m && (detailD.value?.status.state === 'in' || (m.state === 'in' && detailD.value?.status.state !== 'post'));
function scoreOf(side: 'home' | 'away') {
  const m = sel.value;
  if (!m) {
    return '';
  }
  return detailD.value?.[side]?.score ?? m[side].score;
}
const cardEvents = computed(() => (detailD.value?.events || []).filter(e => e.kind.includes('card')));
function openMatch(m: Match) {
  if (route.query.m !== m.id) {
    void router.push({ query: { ...route.query, m: m.id } });
  }
  sel.value = m;
  pred.value = null;
  predState.value = 'idle';
  void loadDetail(m);
}
// Deep link from the home page: open exactly that match, even if the list does not contain it.
async function openPending() {
  const id = pendingMatch.value;
  if (!id) {
    return;
  }
  pendingMatch.value = '';
  const found = matches.value.find(x => x.id === id);
  if (found) {
    openMatch(found);
    return;
  }
  try {
    const lid = league.value === 'all' ? qLeague : league.value;
    const res = await fetch(`/api/sports/match?league=${encodeURIComponent(lid)}&event=${encodeURIComponent(id)}`);
    if (!res.ok) {
      return;
    }
    const d = await res.json() as Detail;
    if (!d.home || !d.away) {
      return;
    }
    const state = (d.status.state === 'in' || d.status.state === 'post' ? d.status.state : 'pre') as Match['state'];
    sel.value = { id, date: qDate ? `${qDate.slice(0, 4)}-${qDate.slice(4, 6)}-${qDate.slice(6, 8)}T12:00:00` : new Date().toISOString(), state, detail: d.status.detail, clock: d.status.clock, venue: d.info.venue, league: ALL.find(l => l[0] === lid)?.[1] || '', lid, home: d.home, away: d.away, odds: state !== 'post' && d.odds ? { h: d.odds.decimal.home, d: d.odds.decimal.draw, a: d.odds.decimal.away, p: d.odds.provider } : null };
    pred.value = null;
    predState.value = 'idle';
    detailD.value = d;
    detailState.value = 'idle';
  }
  catch {}
}
const statLabel = (k: string) => ({ possession: T('Posedimi %', 'Possession %'), shots: T('Gjuajtje', 'Shots'), shotsOnTarget: T('Në objektiv', 'On target'), corners: T('Këndore', 'Corners'), fouls: T('Faulle', 'Fouls'), yellow: T('Karton i verdhë', 'Yellow cards'), red: T('Karton i kuq', 'Red cards'), saves: T('Shpëtime', 'Saves') } as Record<string, string>)[k] || k;
function pctOf(a: string, b: string) {
  const x = Number.parseFloat(a) || 0;
  const y = Number.parseFloat(b) || 0;
  return x + y === 0 ? 50 : Math.round(x / (x + y) * 100);
}
const evKind = (k: string, goal = false) => (goal || k.includes('goal') ? 'goal' : k.includes('yellow') ? 'yellow' : k.includes('red') ? 'red' : k.includes('substitution') ? 'sub' : 'other');
function closeMatch() {
  if (route.query.m) {
    router.back();
  }
  else {
    sel.value = null;
  }
}
async function runPredict() {
  const m = sel.value;
  if (!m || m.state !== 'pre') {
    return;
  }
  predState.value = 'loading';
  try {
    const res = await fetch('/api/sports/predict', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ league: m.lid || league.value, home: m.home.name, away: m.away.name, homeId: m.home.id, awayId: m.away.id, eventId: m.id, date: m.date, kickoff: m.date, state: m.state, lang: locale.value === 'en' ? 'en' : 'sq' }),
    });
    if (res.status === 401) {
      predState.value = 'join';
      return;
    }
    if (res.status === 409) {
      predState.value = 'started';
      return;
    }
    if (res.status === 429) {
      predState.value = 'limit';
      return;
    }
    if (!res.ok) {
      throw new Error('bad');
    }
    pred.value = await res.json() as Pred;
    predState.value = 'idle';
  }
  catch {
    predState.value = 'error';
  }
}
function testGoal() {
  window.dispatchEvent(new CustomEvent('dk-goaltest'));
}
function onLeague(e: Event) {
  league.value = (e.target as HTMLSelectElement).value;
}
const confLabel = (c: string) => (c === 'high' ? T('Besim i lartë', 'High confidence') : c === 'medium' ? T('Besim mesatar', 'Medium confidence') : T('Besim i ulët', 'Low confidence'));

watch([league, tab, dateKey, span], () => {
  try {
    localStorage.setItem('dk_league2', league.value);
  }
  catch {}
  void load();
});
watch(tab, (t) => {
  if (t === 'table' && league.value === 'all') {
    league.value = 'premier';
  }
});
watch(tab, (t) => {
  const q = { ...route.query };
  if (!sel.value) {
    delete q.m;
  }
  if (t === 'scores') {
    delete q.tab;
  }
  else {
    q.tab = t;
  }
  if (q.tab !== route.query.tab || q.m !== route.query.m) {
    void router.replace({ query: q });
  }
});
watch(() => route.query.tab, (v) => {
  const t = (['live', 'bets', 'board', 'news', 'table'].includes(String(v)) ? v : 'scores') as typeof tab.value;
  if (t !== tab.value) {
    tab.value = t;
    showContent();
  }
});
watch(() => route.query.m, (v) => {
  if (!v && sel.value) {
    sel.value = null;
  }
});
watch(wantBetsTab, () => {
  tab.value = 'bets';
});
onMounted(() => {
  document.documentElement.style.setProperty('--dk-nav', '64px');
  detailTimer = setInterval(() => {
    if (sel.value && document.visibilityState === 'visible' && isLiveNow(sel.value)) {
      void loadDetail(sel.value, true);
    }
  }, 20000);
  void load();
  void loadLiveCount();
  timer = setInterval(() => {
    if (document.visibilityState === 'visible' && tab.value !== 'live') {
      void loadLiveCount();
    }
    if (tab.value === 'scores' && document.visibilityState === 'visible' && !sel.value) {
      void load(true);
    }
  }, 60000);
});
onBeforeUnmount(() => {
  document.documentElement.style.removeProperty('--dk-nav');
  clearInterval(timer);
  clearInterval(detailTimer);
});
</script>

<template>
  <div class="sp" data-no-translate>
    <h1>{{ T('Rezultate & Lajme', 'Scores & News') }}</h1>
    <p class="sp-sub">
      {{ T('Ndeshje nga dhjetëra liga, sot dhe ditët e ardhshme, lajme dhe parashikim me AI. Prek një ndeshje për analizë.', 'Matches from dozens of leagues, today and the coming days, news and AI outlook. Tap a match for analysis.') }}
    </p>

    <DkSportsHub v-if="tab === 'scores'" :league="league" :tab="tab" :live-count="liveCount" @go="onHub" />

    <div class="sp-leagues">
      <button type="button" :class="{ on: league === 'all' }" @click="league = 'all'">
        {{ T('Të gjitha ligat', 'All leagues') }}
      </button>
      <button v-for="[id, name] in featured" :key="id" type="button" :class="{ on: league === id }" @click="league = id">
        {{ name }}
      </button>
    </div>
    <div class="sp-tools">
      <select :value="league" :aria-label="T('Zgjidh ligën', 'Choose league')" @change="onLeague">
        <option value="all">
          {{ T('Të gjitha ligat', 'All leagues') }}
        </option>
        <optgroup v-for="[c, list] in grouped" :key="c" :label="c">
          <option v-for="[id, name] in list" :key="id" :value="id">
            {{ name }}
          </option>
        </optgroup>
      </select>
      <input v-if="tab === 'scores'" v-model="query" type="search" :placeholder="T('Kërko skuadër…', 'Search team…')">
      <label v-if="tab === 'scores'" class="sp-chk"><input v-model="liveOnly" type="checkbox"> LIVE</label>
    </div>

    <div class="sp-tabs">
      <button type="button" :class="{ on: tab === 'scores' }" @click="tab = 'scores'">
        {{ T('Rezultate', 'Scores') }}<span v-if="live" class="sp-dot" />
      </button>
      <button type="button" class="sp-live" :class="{ on: tab === 'live' }" @click="tab = 'live'">
        <i class="sp-ld" /> LIVE<template v-if="liveCount >= 0">
          ({{ liveCount }})
        </template>
      </button>
      <button type="button" :class="{ on: tab === 'bets' }" @click="tab = 'bets'">
        <DkIcon name="ticket" /> {{ T('Kuponët e mi', 'My bets') }}
      </button>
      <button type="button" :class="{ on: tab === 'table' }" @click="tab = 'table'">
        {{ T('Tabela', 'Table') }}
      </button>
      <button type="button" :class="{ on: tab === 'news' }" @click="tab = 'news'">
        {{ T('Lajme', 'News') }}
      </button>
      <button type="button" :class="{ on: tab === 'board' }" @click="tab = 'board'">
        <DkIcon name="trophy" /> {{ T('Renditja', 'Ranking') }}
      </button>
    </div>

    <div v-if="tab === 'scores'" class="sp-date">
      <button type="button" :aria-label="T('Para', 'Previous')" @click="shift(-1)">
        ‹
      </button>
      <div class="sp-date-mid">
        <b>{{ dateLabel }}<template v-if="span > 1"> +{{ span - 1 }} {{ T('ditë', 'days') }}</template></b>
        <input type="date" :value="inputDate" @change="pickDate">
      </div>
      <button type="button" :aria-label="T('Pas', 'Next')" @click="shift(1)">
        ›
      </button>
      <button v-if="!isToday" type="button" class="sp-today" @click="today">
        {{ T('Sot', 'Today') }}
      </button>
    </div>
    <div v-if="tab === 'scores'" class="sp-tools">
      <div class="sp-span">
        <button type="button" :class="{ on: span === 1 }" @click="span = 1">
          {{ T('1 ditë', '1 day') }}
        </button>
        <button type="button" :class="{ on: span === 3 }" @click="span = 3">
          {{ T('3 ditë', '3 days') }}
        </button>
        <button type="button" :class="{ on: span === 7 }" @click="span = 7">
          {{ T('7 ditë', '7 days') }}
        </button>
      </div>
    </div>

    <p v-if="loading" class="sp-msg">
      {{ T('Po ngarkohet...', 'Loading...') }}
    </p>
    <p v-else-if="error" class="sp-msg sp-err">
      {{ error }}
      <small v-if="detail" class="sp-detail">{{ detail }}</small>
    </p>

    <template v-else-if="tab === 'scores'">
      <p v-if="autoSpan && span === 7 && shown.length" class="sp-quiet">
        {{ T('Sot nuk ka ndeshje: po shfaqen ndeshjet e 7 ditëve në vijim.', 'No matches today: showing the next 7 days.') }}
      </p>
      <p v-if="!shown.length" class="sp-msg">
        {{ T('Nuk ka ndeshje për këtë filtër. Provo "7 ditë" ose "Të gjitha ligat".', 'No matches for this filter. Try "7 days" or "All leagues".') }}
      </p>
      <p v-else class="sp-count">
        {{ shown.length }} {{ T('ndeshje', 'matches') }} · {{ leagueCount }} {{ T('liga', 'leagues') }}
      </p>
      <template v-for="(d, di) in days" :key="di">
        <h3 v-if="d.label" class="sp-day">
          {{ d.label }}
        </h3>
        <template v-for="lg in d.leagues" :key="lg.name">
          <h4 v-if="showLeagueHeads && lg.name" class="sp-lg">
            {{ lg.name }}
          </h4>
          <div v-for="m in lg.list" :key="m.id + m.date" class="sp-match" :class="m.state" role="button" tabindex="0" @click="openMatch(m)" @keydown.enter="openMatch(m)">
            <div class="sp-status">
              <span v-if="m.state === 'in'" class="sp-live">LIVE {{ m.clock }}</span>
              <span v-else-if="m.state === 'pre'">{{ time(m.date) }}</span>
              <span v-else>{{ m.detail || T('Mbaroi', 'Final') }}</span>
              <span v-if="m.state === 'pre' && isFootball(m)" class="sp-ai"><DkIcon name="robot" /> AI</span>
            </div>
            <div class="sp-teams">
              <div class="sp-team" :class="{ win: m.home.winner }">
                <img v-if="m.home.logo" :src="m.home.logo" alt="" loading="lazy">
                <span class="sp-name">{{ m.home.name }}</span>
                <b class="sp-score">{{ m.home.score }}</b>
              </div>
              <div class="sp-team" :class="{ win: m.away.winner }">
                <img v-if="m.away.logo" :src="m.away.logo" alt="" loading="lazy">
                <span class="sp-name">{{ m.away.name }}</span>
                <b class="sp-score">{{ m.away.score }}</b>
              </div>
            </div>
            <DkOdds v-if="m.odds && m.state !== 'post'" :m="m" :ro="m.state !== 'pre'" />
            <p v-if="m.odds && m.state === 'in'" class="sp-ro" @click.stop>
              {{ T('Kuotat para ndeshjes · basti vetëm para fillimit', 'Pre-match odds · betting only before kick-off') }}
            </p>
            <div v-if="m.venue" class="sp-venue">
              {{ m.venue }}
            </div>
          </div>
        </template>
      </template>
    </template>

    <DkLive v-else-if="tab === 'live'" @open="openMatch($event as unknown as Match)" @count="liveCount = $event" />
    <DkJoin v-else-if="visitor && (tab === 'bets' || tab === 'board')" />
    <DkBets v-else-if="tab === 'bets'" />
    <DkBoard v-else-if="tab === 'board'" />

    <template v-else-if="tab === 'news'">
      <p v-if="!articles.length" class="sp-msg">
        {{ T('Nuk ka lajme për momentin.', 'No news right now.') }}
      </p>
      <component :is="a.link ? 'a' : 'div'" v-for="(a, i) in articles" :key="i" class="sp-news" :href="a.link || undefined" target="_blank" rel="noopener noreferrer">
        <img v-if="a.image" :src="a.image" alt="" loading="lazy">
        <div>
          <b>{{ a.title }}</b>
          <p v-if="a.desc">
            {{ a.desc }}
          </p>
          <small><span v-if="a.source" class="sp-src">{{ a.source }}</span>{{ ago(a.published) }}</small>
        </div>
      </component>
    </template>

    <template v-else>
      <p v-if="!rows.length" class="sp-msg">
        {{ T('Tabela nuk është e disponueshme për këtë ligë.', 'The table is not available for this league.') }}
      </p>
      <table v-else class="sp-table">
        <thead>
          <tr>
            <th>#</th><th>{{ T('Skuadra', 'Team') }}</th><th>{{ T('L', 'P') }}</th><th>{{ T('F', 'W') }}</th><th>{{ T('B', 'D') }}</th><th>{{ T('H', 'L') }}</th><th>{{ T('Dif', 'GD') }}</th><th>{{ T('Pikë', 'Pts') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.team">
            <td>{{ r.rank }}</td>
            <td class="sp-tn">
              <img v-if="r.logo" :src="r.logo" alt="" loading="lazy">{{ r.team }}
            </td>
            <td>{{ r.played }}</td><td>{{ r.wins }}</td><td>{{ r.draws }}</td><td>{{ r.losses }}</td><td>{{ r.diff }}</td><td><b>{{ r.points }}</b></td>
          </tr>
        </tbody>
      </table>
    </template>

    <p class="sp-foot">
      {{ T('Burimet: ESPN, football-data.org, TheSportsDB, BBC Sport, The Guardian. Të dhënat mund të vonojnë disa minuta. Shfaqen vetëm për informim, jo si këshillë basti.', 'Sources: ESPN, football-data.org, TheSportsDB, BBC Sport, The Guardian. Data may be delayed by a few minutes. Shown for information only, not betting advice.') }}
    </p>

    <div v-if="sel" class="sp-modal" @click.self="closeMatch">
      <div class="sp-sheet" role="dialog" aria-modal="true">
        <div class="sp-sheet-head">
          <span>{{ sel.league }} · {{ time(sel.date) }}</span>
          <button type="button" class="sp-x" :aria-label="T('Mbyll', 'Close')" @click="closeMatch">
            ✕
          </button>
        </div>
        <div class="sp-vs">
          <div>
            <img v-if="sel.home.logo" :src="sel.home.logo" alt=""><b>{{ sel.home.name }}</b>
          </div>
          <div class="sp-big">
            {{ sel.state === 'pre' && detailD?.status.state !== 'in' ? 'vs' : `${scoreOf('home')} - ${scoreOf('away')}` }}
          </div>
          <div>
            <img v-if="sel.away.logo" :src="sel.away.logo" alt=""><b>{{ sel.away.name }}</b>
          </div>
        </div>

        <DkOdds v-if="sel.odds && sel.state !== 'post'" :m="sel" full names :ro="sel.state !== 'pre'" />
        <p v-if="sel.odds && sel.state === 'pre'" class="sp-note">
          {{ T('Kuota evropiane (dhjetore)', 'European (decimal) odds') }}<template v-if="sel.odds.p">
            · {{ sel.odds.p }}
          </template> · {{ T('Prek një kuotë për ta shtuar në kupon (para virtuale).', 'Tap an odd to add it to your slip (play money).') }}
        </p>
        <p v-else-if="sel.odds && sel.state === 'in'" class="sp-note">
          {{ T('Këto janë kuotat para ndeshjes. Ndeshja ka filluar, ndaj bastet mbyllen.', 'These are the pre-match odds. The match has started, so betting is closed.') }}
        </p>
        <DkBook v-if="sel.odds && sel.state === 'pre'" :key="sel.id" :m="sel" />

        <template v-if="isFootball(sel)">
          <p v-if="detailState === 'loading'" class="sp-msg">
            {{ T('Po ngarkohen detajet e ndeshjes…', 'Loading match details…') }}
          </p>
          <p v-else-if="detailState === 'error' && !detailD" class="sp-note">
            {{ T('Detajet e kësaj ndeshjeje nuk janë të disponueshme tani.', 'Details for this match are not available right now.') }}
          </p>
          <div v-if="detailD" class="sp-det">
            <p v-if="detailD.info.venue || detailD.info.referee" class="sp-info">
              <span v-if="detailD.info.venue"><DkIcon name="stadium" /> {{ detailD.info.venue }}<template v-if="detailD.info.city">, {{ detailD.info.city }}</template></span>
              <span v-if="detailD.info.referee"> · {{ T('Gjyqtari', 'Referee') }}: {{ detailD.info.referee }}</span>
              <span v-if="detailD.info.attendance"> · {{ detailD.info.attendance.toLocaleString() }} {{ T('shikues', 'fans') }}</span>
            </p>
            <div v-if="detailD.odds && !(sel.odds && sel.state === 'pre')" class="sp-odds">
              <small>{{ T('Kuotat e bookmaker-it', 'Bookmaker odds') }} ({{ detailD.odds.provider }}, ESPN)</small>
              <div>
                <span><em>1</em>{{ detailD.odds.decimal.home }}<small>{{ detailD.odds.implied.home }}%</small></span>
                <span><em>X</em>{{ detailD.odds.decimal.draw }}<small>{{ detailD.odds.implied.draw }}%</small></span>
                <span><em>2</em>{{ detailD.odds.decimal.away }}<small>{{ detailD.odds.implied.away }}%</small></span>
                <span v-if="detailD.odds.overUnder"><em>O/U</em>{{ detailD.odds.overUnder }}</span>
              </div>
            </div>
            <p v-if="isLiveNow(sel)" class="sp-live-note">
              <span class="sp-live">LIVE {{ detailD.status.clock || detailD.status.detail }}</span> {{ T('Përditësohet automatikisht çdo 20 sekonda.', 'Updates automatically every 20 seconds.') }}
            </p>
            <details v-if="cardEvents.length" class="sp-sec" open>
              <summary>{{ T('Kartonat', 'Cards') }} ({{ cardEvents.length }})</summary>
              <div v-for="(e, i) in cardEvents" :key="i" class="sp-ev">
                <b>{{ e.min }}</b><i class="ev" :class="`ev-${evKind(e.kind, e.goal)}`"><DkIcon v-if="evKind(e.kind, e.goal) === 'goal'" name="football" /><DkIcon v-else-if="evKind(e.kind, e.goal) === 'sub'" name="swap" /></i><span>{{ e.text }}</span>
              </div>
            </details>
            <details v-if="detailD.commentary && detailD.commentary.length" class="sp-sec" open>
              <summary>{{ T('Komenti i ndeshjes', 'Match commentary') }}</summary>
              <div v-for="(c, i) in detailD.commentary" :key="i" class="sp-ev" :class="{ goal: c.goal }">
                <b>{{ c.min }}</b><i class="ev" :class="`ev-${evKind(c.kind, c.goal)}`"><DkIcon v-if="evKind(c.kind, c.goal) === 'goal'" name="football" /><DkIcon v-else-if="evKind(c.kind, c.goal) === 'sub'" name="swap" /></i><span>{{ c.text }}</span>
              </div>
            </details>
            <p v-if="!detailD.events.length && !(detailD.commentary && detailD.commentary.length) && detailD.status.state !== 'pre'" class="sp-note">
              {{ T('Për këtë ndeshje burimi nuk jep ngjarje ose koment të detajuar (zakonisht ndodh te ligat e vogla).', 'The data source has no detailed events or commentary for this match (this usually happens in smaller leagues).') }}
            </p>
            <details v-if="detailD.events.length" class="sp-sec" open>
              <summary>{{ T('Ngjarjet e ndeshjes', 'Match events') }}</summary>
              <div v-for="(e, i) in detailD.events" :key="i" class="sp-ev" :class="{ goal: e.goal }">
                <b>{{ e.min }}</b><i class="ev" :class="`ev-${evKind(e.kind, e.goal)}`"><DkIcon v-if="evKind(e.kind, e.goal) === 'goal'" name="football" /><DkIcon v-else-if="evKind(e.kind, e.goal) === 'sub'" name="swap" /></i><span>{{ e.text }}</span>
              </div>
            </details>
            <details v-if="detailD.stats.length" class="sp-sec" open>
              <summary>{{ T('Statistika', 'Statistics') }}</summary>
              <div v-for="r in detailD.stats" :key="r.label" class="sp-st">
                <div class="sp-st-t">
                  <b>{{ r.home }}</b><span>{{ statLabel(r.label) }}</span><b>{{ r.away }}</b>
                </div>
                <div class="sp-st-b">
                  <i :style="{ width: `${pctOf(r.home, r.away)}%` }" />
                </div>
              </div>
            </details>
            <details v-if="detailD.lineups.home || detailD.lineups.away" class="sp-sec">
              <summary>{{ T('Formacionet', 'Line-ups') }}</summary>
              <div class="sp-lu">
                <div v-for="(l, k) in [detailD.lineups.home, detailD.lineups.away]" :key="k">
                  <template v-if="l">
                    <b>{{ k === 0 ? sel.home.name : sel.away.name }} <small v-if="l.formation">{{ l.formation }}</small></b>
                    <div v-for="p in l.starters" :key="p.name" class="sp-pl">
                      <em>{{ p.n }}</em>{{ p.name }} <small>{{ p.pos }}</small>
                    </div>
                    <small v-if="l.subs.length" class="sp-subs">{{ T('Rezervat', 'Subs') }}: {{ l.subs.map(p => p.name).join(', ') }}</small>
                  </template>
                </div>
              </div>
            </details>
            <details v-if="detailD.form.home.length || detailD.form.away.length || detailD.h2h.length" class="sp-sec" :open="sel.state === 'pre'">
              <summary>{{ T('Forma dhe takimet mes tyre', 'Form and head-to-head') }}</summary>
              <div v-for="(f, k) in [detailD.form.home, detailD.form.away]" :key="k" class="sp-form">
                <b style="min-width: 90px">{{ k === 0 ? sel.home.name : sel.away.name }}</b>
                <i v-for="(r, n) in f" :key="n" :class="r.res" :title="`${r.opp} ${r.score}`">{{ r.res }}</i>
              </div>
              <p v-if="detailD.h2hText" class="sp-h2h">
                <b>{{ detailD.h2hText }}</b>
              </p>
              <div v-for="(r, n) in detailD.h2h" :key="n" class="sp-h2h">
                {{ ago(r.date) }} · {{ r.score }}<template v-if="r.comp">
                  · {{ r.comp }}
                </template>
              </div>
            </details>
          </div>
          <p v-if="sel.state !== 'pre'" class="sp-note">
            {{ sel.state === 'in' ? T('Ndeshja është në vazhdim: analiza me AI bëhet vetëm para ndeshjes. Shiko rezultatin, ngjarjet dhe statistikat live më sipër.', 'This match is in play: AI analysis is only available before kick-off. See the live score, events and stats above.') : T('Ndeshja ka mbaruar, ndaj nuk ka parashikim. Rezultati final është më sipër.', 'This match is over, so there is no prediction. The final score is shown above.') }}
          </p>
          <button v-if="!pred && sel.state === 'pre'" type="button" class="sp-go" :disabled="predState === 'loading'" @click="runPredict">
            {{ predState === 'loading' ? T('AI po analizon…', 'AI is analysing…') : T('Gjenero me AI si do mbarojë', 'Generate with AI how it will end') }}
          </button>
          <p v-if="predState === 'error'" class="sp-msg sp-err">
            {{ T('Analiza dështoi. Provo përsëri.', 'Analysis failed. Try again.') }}
          </p>
          <p v-if="predState === 'started'" class="sp-msg sp-err">
            {{ T('Ndeshja ka filluar tashmë, ndaj analiza nuk është më e disponueshme.', 'This match has already started, so the analysis is no longer available.') }}
          </p>
          <DkJoin v-if="predState === 'join'" small :why="T('Analiza me AI është falas për çdo llogari.', 'The AI analysis is free with any account.')" />
          <p v-if="predState === 'limit'" class="sp-msg sp-err">
            {{ T('Ke arritur kufirin ditor të analizave. Provo nesër.', 'You reached the daily analysis limit. Try again tomorrow.') }}
          </p>

          <div v-if="pred" class="sp-pred">
            <div class="sp-bar">
              <span class="h" :style="{ flex: pred.probs.home }">{{ pred.probs.home }}%</span>
              <span class="d" :style="{ flex: pred.probs.draw }">{{ pred.probs.draw }}%</span>
              <span class="a" :style="{ flex: pred.probs.away }">{{ pred.probs.away }}%</span>
            </div>
            <div class="sp-leg">
              <span>{{ pred.home }}</span><span>{{ T('Barazim', 'Draw') }}</span><span>{{ pred.away }}</span>
            </div>
            <div class="sp-score-pred">
              <small>{{ T('Rezultati më i mundshëm', 'Most likely score') }}</small>
              <b>{{ pred.score }}</b>
              <span class="sp-conf">{{ confLabel(pred.confidence) }} · {{ pred.ai === 'none' ? T('model statistikor', 'statistical model') : 'AI + model' }}</span>
              <div class="sp-top">
                <span v-for="t in pred.top" :key="t.s">{{ t.s }} <small>{{ t.p }}%</small></span>
              </div>
              <small>{{ T('Gola të pritur', 'Expected goals') }}: {{ pred.xg.home }} - {{ pred.xg.away }}</small>
            </div>
            <p>{{ pred.summary }}</p>
            <ul v-if="pred.factors.length">
              <li v-for="f in pred.factors" :key="f">
                {{ f }}
              </li>
            </ul>
            <template v-if="pred.facts.length">
              <h4>{{ T('Të dhënat e përdorura', 'Data used') }}</h4>
              <ul>
                <li v-for="f in pred.facts" :key="f">
                  {{ f }}
                </li>
              </ul>
            </template>
            <div class="sp-flags">
              <span :class="{ ok: pred.data.table }">{{ T('Tabela', 'Table') }}</span>
              <span :class="{ ok: pred.data.goals }">{{ T('Golat', 'Goals') }}</span>
              <span :class="{ ok: pred.data.form }">{{ T('Forma', 'Form') }}</span>
              <span :class="{ ok: pred.data.h2h }">{{ T('Takimet', 'H2H') }}</span>
              <span :class="{ ok: pred.data.lineups }">{{ T('Formacionet', 'Line-ups') }}</span>
              <span :class="{ ok: pred.data.odds }">{{ T('Kuotat', 'Odds') }}</span>
              <span>{{ T('Lëndimet ✗', 'Injuries ✗') }}</span>
            </div>
            <p class="sp-disc">
              {{ T('Ky është një vlerësim statistikor me AI, i bazuar në tabelën, formën dhe njohuritë e përgjithshme për klubet. Nuk i njeh lëndimet, formacionet apo lajmet e fundit dhe mund të gabojë. Nuk është këshillë basti.', 'This is a statistical AI estimate based on the table, form and general knowledge of the clubs. It does not know injuries, line-ups or latest news and can be wrong. It is not betting advice.') }}
            </p>
          </div>
        </template>
        <p v-else class="sp-msg">
          {{ T('Parashikimi me AI është i disponueshëm vetëm për futboll.', 'AI outlook is only available for football.') }}
        </p>
      </div>
    </div>
    <DkSlip />
    <!-- Demo, rarely needed: kept at the end -->
    <button type="button" class="sp-gt" @click="testGoal">
      <DkIcon name="football" /> {{ T('Provo animacionin e golit', 'Try the goal animation') }}
    </button>

    <nav class="sp-nav" :aria-label="T('Navigimi i basteve', 'Betting navigation')">
      <button type="button" @click="$router.push('/')">
        <span><DkIcon name="home" size="22" /></span>{{ T('Kreu', 'Home') }}
      </button>
      <button type="button" :class="{ on: tab === 'scores' }" @click="navTo('scores')">
        <span><DkIcon name="football" size="22" /></span>{{ T('Sportet', 'Sports') }}
      </button>
      <button type="button" class="lv" :class="{ on: tab === 'live' }" @click="navTo('live')">
        <span><DkIcon name="live" /></span>LIVE<i v-if="liveCount > 0">{{ liveCount }}</i>
      </button>
      <button type="button" :class="{ on: tab === 'bets' }" @click="navTo('bets')">
        <span><DkIcon name="ticket" size="22" /></span>{{ T('Kuponët', 'My bets') }}
      </button>
      <button type="button" :class="{ on: tab === 'board' }" @click="navTo('board')">
        <span><DkIcon name="trophy" size="22" /></span>{{ T('Renditja', 'Ranking') }}
      </button>
    </nav>
  </div>
</template>

<style scoped>
.sp { max-width: 820px; margin: 0 auto; padding-bottom: 40px; }
.sp h1 { font-size: 34px; font-weight: 800; margin: 10px 0 4px; }
.sp-sub { opacity: 0.7; margin: 0 0 18px; }
.sp-leagues, .sp-tabs { display: flex; gap: 8px; overflow-x: auto; padding: 4px 2px 10px; scrollbar-width: none; }
.sp-leagues::-webkit-scrollbar { display: none; }
.sp button { font-family: inherit; }
.sp-leagues button, .sp-tabs button { flex: 0 0 auto; border: 1px solid #d5dde7; border-radius: 999px; padding: 7px 15px; font-weight: 600; font-size: 14px; cursor: pointer; color: #1f2937; background: #fff; box-shadow: none; transition: background-color .15s, border-color .15s; }
.sp-leagues button:hover:not(.on), .sp-tabs button:hover:not(.on) { border-color: #94a3b8; }
.sp-leagues button.on, .sp-tabs button.on { background: #152a42; color: #fff; border-color: #152a42; box-shadow: none; }
.dark .sp-leagues button:not(.on), .dark .sp-tabs button:not(.on) { color: #dae2ed; background: #18202c; border-color: #2e3a4e; box-shadow: none; }
.sp-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #e5484d; margin-left: 8px; animation: spPulse 1.2s infinite; }
@keyframes spPulse { 50% { opacity: 0.3; } }
.sp-date { display: flex; align-items: center; gap: 10px; margin: 6px 0 14px; }
.sp-date > button { width: 40px; height: 40px; border-radius: 12px; border: 1.5px solid rgba(148, 163, 184, 0.6); font-size: 22px; cursor: pointer; background: #fff; color: #273852; box-shadow: none; }
.sp-date > .sp-today { width: auto; padding: 0 14px; font-size: 14px; font-weight: 700; }
.sp-date-mid { flex: 1; display: flex; flex-direction: column; align-items: center; text-transform: capitalize; }
.sp-date-mid input { margin-top: 4px; font: inherit; font-size: 12px; border: 1px solid rgba(148, 163, 184, 0.6); border-radius: 8px; padding: 3px 8px; background: transparent; color: inherit; }
.sp-msg { text-align: center; opacity: 0.7; padding: 28px 0; }
.sp-err { color: #c05a6a; opacity: 1; }
.sp-match { border-radius: 20px; padding: 14px 16px; margin-bottom: 12px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.5); box-shadow: 0 2px 0 #fff inset, 0 14px 22px rgba(15, 23, 42, 0.1); }
.dark .sp-match { background: linear-gradient(160deg, #2a3341, #212730); box-shadow: none; }
.sp-match.in { border-color: #e5484d; }
.sp-status { font-size: 12px; font-weight: 800; opacity: 0.75; margin-bottom: 8px; }
.sp-live { color: #e5484d; opacity: 1; animation: spPulse 1.4s infinite; }
.sp-team { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.sp-team img { width: 28px; height: 28px; object-fit: contain; }
.sp-name { flex: 1; font-weight: 600; }
.sp-team.win .sp-name { font-weight: 800; }
.sp-score { font-size: 20px; min-width: 24px; text-align: right; }
.sp-venue { font-size: 12px; opacity: 0.6; margin-top: 6px; }
.sp-news { display: grid; grid-template-columns: 110px 1fr; gap: 14px; padding: 12px; margin-bottom: 12px; border-radius: 18px; text-decoration: none; color: inherit; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.45); box-shadow: none; }
.dark .sp-news { background: linear-gradient(160deg, #2a3341, #212730); box-shadow: none; }
.sp-news:not(:has(img)) { grid-template-columns: 1fr; }
.sp-news img { width: 110px; height: 76px; object-fit: cover; border-radius: 12px; }
.sp-news b { display: block; margin-bottom: 4px; }
.sp-news p { margin: 0 0 4px; font-size: 13px; opacity: 0.75; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sp-news small { opacity: 0.6; }
.sp-table { width: 100%; border-collapse: collapse; font-size: 14px; }
.sp-table th, .sp-table td { padding: 9px 6px; text-align: center; border-bottom: 1px solid rgba(148, 163, 184, 0.3); }
.sp-table th:nth-child(2), .sp-table td:nth-child(2) { text-align: left; }
.sp-tn { display: flex; align-items: center; gap: 8px; }
.sp-tn img { width: 20px; height: 20px; object-fit: contain; }
.sp-detail { display: block; margin-top: 6px; font-size: 11px; opacity: 0.7; word-break: break-all; }
.sp-foot { margin-top: 20px; font-size: 12px; opacity: 0.6; }

.sp-tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 4px 0 12px; }
.sp-tools select, .sp-tools input[type=search] { font: inherit; font-size: 14px; padding: 8px 12px; border-radius: 12px; border: 1.5px solid rgba(148, 163, 184, 0.6); background: rgba(255, 255, 255, 0.85); color: inherit; min-width: 0; }
.dark .sp-tools select, .dark .sp-tools input[type=search] { background: rgba(0, 0, 0, 0.25); }
.sp-tools input[type=search] { flex: 1; min-width: 130px; }
.sp-chk { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; cursor: pointer; }
.sp-span { display: inline-flex; gap: 6px; }
.sp-span button { border: 1.5px solid rgba(148, 163, 184, 0.6); border-radius: 12px; padding: 7px 12px; font-weight: 700; font-size: 13px; cursor: pointer; color: #273852; background: #fff; }
.sp-span button.on { background: #273852; color: #fff; }
.dark .sp-span button:not(.on) { background: #26303e; color: #dae2ed; }
.sp-count { font-size: 13px; opacity: 0.65; margin: 0 0 8px; }
.sp-day { margin: 22px 0 6px; font-size: 20px; font-weight: 800; text-transform: capitalize; }
.sp-lg { display: flex; align-items: center; gap: 8px; margin: 14px 2px 8px; font-size: 13px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #12916b; }
.sp-lg::after { content: ''; flex: 1; height: 1px; background: rgba(148, 163, 184, 0.4); }
.sp-match { cursor: pointer; transition: transform 0.15s; }
.sp-match:hover { transform: translateY(-2px); }
.sp-ai { float: right; font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; color: #fff; background: linear-gradient(135deg, #7b5cff, #12916b); }
.sp-src { font-size: 11px; font-weight: 800; color: #12916b; margin-right: 6px; }
.sp-modal { position: fixed; inset: 0; z-index: 200; display: flex; align-items: flex-end; justify-content: center; background: rgba(10, 15, 25, 0.55); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
.sp-sheet { width: min(640px, 100%); max-height: 92vh; overflow-y: auto; padding: 18px 18px 28px; border-radius: 28px 28px 0 0; background: #fff; color: #222a35; box-shadow: 0 -20px 50px rgba(0, 0, 0, 0.3); }
.dark .sp-sheet { background: linear-gradient(180deg, #2a3341, #1c232e); color: #e7ebf1; }
.sp-sheet-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 800; opacity: 0.7; }
.sp-x { border: 0; background: rgba(148, 163, 184, 0.25); width: 34px; height: 34px; border-radius: 50%; font-size: 18px; cursor: pointer; color: inherit; }
.sp-vs { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center; text-align: center; margin: 14px 0; }
.sp-vs img { width: 54px; height: 54px; object-fit: contain; }
.sp-vs b { display: block; margin-top: 4px; }
.sp-vs .sp-big { font-size: 30px; font-weight: 800; }
.sp-go { width: 100%; border: 0; cursor: pointer; font: inherit; font-weight: 800; padding: 14px; border-radius: 16px; color: #fff; background: linear-gradient(135deg, #7b5cff, #12916b); box-shadow: 0 12px 20px rgba(67, 97, 139, 0.35); }
.sp-go[disabled] { opacity: 0.6; }
.sp-bar { display: flex; height: 38px; border-radius: 12px; overflow: hidden; margin: 14px 0 6px; font-weight: 800; font-size: 13px; color: #fff; }
.sp-bar span { display: grid; place-items: center; min-width: 8%; }
.sp-bar .h { background: #12916b; } .sp-bar .d { background: #8a98a0; } .sp-bar .a { background: #c0782f; }
.sp-leg { display: flex; justify-content: space-between; font-size: 12px; opacity: 0.75; }
.sp-pred { margin-top: 16px; }
.sp-score-pred { text-align: center; margin: 14px 0; }
.sp-score-pred b { display: block; font-size: 38px; letter-spacing: 0.06em; }
.sp-conf { display: inline-block; font-size: 12px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: rgba(148, 163, 184, 0.3); }
.sp-pred p { line-height: 1.55; }
.sp-pred ul { padding-left: 18px; margin: 6px 0; }
.sp-form { display: flex; gap: 4px; align-items: center; margin: 4px 0; font-size: 13px; }
.sp-form i { font-style: normal; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 8px; color: #fff; font-weight: 800; font-size: 12px; }
.sp-form .W { background: #12916b; } .sp-form .D { background: #8a98a0; } .sp-form .L { background: #d0505a; }
.sp-h2h { font-size: 13px; opacity: 0.85; margin: 2px 0; }
.sp-disc { font-size: 11.5px; opacity: 0.6; margin-top: 14px; line-height: 1.5; }

.sp-note { font-size: 13px; opacity: 0.65; text-align: center; margin: 6px 0 12px; }
.sp-det { margin-bottom: 14px; }
.sp-info { font-size: 12.5px; opacity: 0.75; margin: 0 0 8px; text-align: center; }
.sp-sec { margin: 8px 0; padding: 8px 12px; border-radius: 14px; background: rgba(148, 163, 184, 0.14); border: 1px solid rgba(148, 163, 184, 0.3); }
.sp-sec summary { cursor: pointer; font-weight: 800; font-size: 14px; }
.sp-ev { display: grid; grid-template-columns: 38px 24px 1fr; gap: 6px; padding: 5px 0; font-size: 13px; border-bottom: 1px solid rgba(148, 163, 184, 0.2); }
.sp-ev i { font-style: normal; text-align: center; }
.sp-ev.goal span { font-weight: 800; }
.sp-st { margin: 8px 0; }
.sp-st-t { display: grid; grid-template-columns: 1fr auto 1fr; font-size: 13px; }
.sp-st-t b:last-child { text-align: right; }
.sp-st-t span { opacity: 0.7; font-size: 12px; }
.sp-st-b { height: 6px; border-radius: 3px; background: #c0782f; overflow: hidden; margin-top: 3px; }
.sp-st-b i { display: block; height: 100%; background: #12916b; }
.sp-lu { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; margin-top: 8px; }
.sp-pl { padding: 2px 0; }
.sp-pl em { font-style: normal; display: inline-block; width: 22px; opacity: 0.55; }
.sp-pl small, .sp-lu small { opacity: 0.6; }
.sp-subs { display: block; margin-top: 6px; line-height: 1.4; }
.sp-top { display: flex; gap: 8px; justify-content: center; margin: 10px 0 4px; flex-wrap: wrap; }
.sp-top span { padding: 4px 12px; border-radius: 999px; background: rgba(148, 163, 184, 0.25); font-weight: 800; font-size: 14px; }
.sp-top small { opacity: 0.7; font-weight: 600; }
.sp-flags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.sp-flags span { font-size: 11.5px; padding: 3px 9px; border-radius: 999px; background: rgba(208, 80, 90, 0.15); color: #c05a6a; font-weight: 700; }
.sp-flags span.ok { background: rgba(18, 145, 107, 0.18); color: #0f8664; }
.sp-flags span.ok::before { content: '✓ '; }

.sp-odds { margin: 8px 0; padding: 10px 12px; border-radius: 14px; background: rgba(123, 92, 255, 0.1); border: 1px solid rgba(123, 92, 255, 0.25); }
.sp-odds > small { display: block; opacity: 0.7; font-size: 11.5px; margin-bottom: 6px; }
.sp-odds div { display: flex; gap: 8px; flex-wrap: wrap; }
.sp-odds span { flex: 1; min-width: 70px; text-align: center; font-weight: 800; font-size: 17px; padding: 6px 4px; border-radius: 10px; background: rgba(255, 255, 255, 0.55); }
.dark .sp-odds span { background: rgba(0, 0, 0, 0.25); }
.sp-odds em { display: block; font-style: normal; font-size: 11px; opacity: 0.6; }
.sp-odds small { display: block; font-size: 11px; opacity: 0.65; font-weight: 600; }
.sp-live-note { font-size: 12.5px; margin: 8px 0; opacity: 0.85; }
.sp-quiet { margin: 0 0 8px; padding: 8px 12px; border-radius: 10px; font-size: 13px; background: rgba(18, 145, 107, 0.1); color: #0c7a5a; }
.dark .sp-quiet { color: #6fd3ae; }
.sp-gt { display: block; margin: 28px auto 8px; border: 1px dashed rgba(148, 163, 184, 0.9); opacity: .8; border-radius: 999px; padding: 6px 14px; font-weight: 700; font-size: 13px; cursor: pointer; color: inherit; background: transparent; }
.sp-ro { font-size: 11px; opacity: 0.7; margin: 4px 0 0; }
.sp-live { color: #c62828 !important; font-weight: 900 !important; }
.sp-live.on { background: #c62828 !important; color: #fff !important; }
.sp-ld { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: currentColor; margin-right: 4px; animation: spld 1.2s infinite; }
@keyframes spld { 50% { opacity: 0.25; } }
.sp { padding-bottom: 84px; }
.sp-nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 55; display: flex; justify-content: space-around; gap: 2px; padding: 6px 6px calc(6px + env(safe-area-inset-bottom)); background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(10px); border-top: 1px solid rgba(148, 163, 184, 0.45); box-shadow: 0 -6px 20px rgba(15, 23, 42, 0.08); }
.dark .sp-nav { background: rgba(26, 32, 42, 0.96); }
.sp-nav button { position: relative; flex: 1; max-width: 110px; border: 0; background: transparent; color: #445165; font-size: 11px; font-weight: 800; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 0; border-radius: 12px; cursor: pointer; }
.dark .sp-nav button { color: #bac4d2; }
.sp-nav button > span { display: grid; place-items: center; height: 24px; font-size: 20px; line-height: 1; }
.sp-nav button.on { color: #0f8664; background: rgba(18, 145, 107, 0.1); }
.sp-nav button.lv { color: #c62828; }
.ev { display: inline-grid; place-items: center; min-width: 18px; font-style: normal; }
.ev-yellow::before, .ev-red::before { content: ''; width: 9px; height: 12px; border-radius: 1.5px; background: #f2c232; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25); }
.ev-red::before { background: #d6303a; }
.ev-other::before { content: '•'; }
.ev-sub { color: #0f8664; }
.sp-nav button i { position: absolute; top: 0; right: 14%; font-style: normal; background: #e53935; color: #fff; font-size: 10px; font-weight: 900; border-radius: 99px; padding: 0 5px; }
</style>
