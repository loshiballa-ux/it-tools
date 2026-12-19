import { defineStore } from 'pinia';
import Fuse from 'fuse.js';
import _ from 'lodash';
import type { PaletteOption } from './command-palette.types';
import { useToolStore } from '@/tools/tools.store';
import { useStyleStore } from '@/stores/style.store';

import SunIcon from '~icons/mdi/white-balance-sunny';
import DiceIcon from '~icons/mdi/dice-5';
import InfoIcon from '~icons/mdi/information-outline';
import SoccerIcon from '~icons/mdi/soccer';
import BasketIcon from '~icons/mdi/basketball';
import PuckIcon from '~icons/mdi/hockey-puck';
import FootballIcon from '~icons/mdi/football';
import TennisIcon from '~icons/mdi/tennis';

interface ApiSide { name: string; score?: string }
interface ApiMatch { id: string; lid?: string; league?: string; country?: string; date: string; state: 'pre' | 'in' | 'post'; detail?: string; clock?: string; sport?: string; sets?: unknown; home: ApiSide; away: ApiSide }

const flat = (s: string) => String(s || '').normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase();
const dayKey = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

export const useCommandPaletteStore = defineStore('command-palette', () => {
  const toolStore = useToolStore();
  const styleStore = useStyleStore();
  const router = useRouter();
  const route = useRoute();
  const { locale } = useI18n();
  const searchPrompt = ref('');
  const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

  const toolsOptions = toolStore.tools.map(tool => ({
    ...tool,
    to: tool.path,
    toolCategory: tool.category,
    category: 'Tools',
  }));

  const baseOptions: PaletteOption[] = [
    ...toolsOptions,
    {
      name: 'Random tool',
      description: 'Get a random tool from the list.',
      action: () => {
        const { path } = _.sample(toolStore.tools)!;
        router.push(path);
      },
      icon: DiceIcon,
      category: 'Tools',
      keywords: ['random', 'tool', 'pick', 'choose', 'select'],
      closeOnSelect: true,
    },
    {
      name: 'Toggle dark mode',
      description: 'Toggle dark mode on or off.',
      action: () => styleStore.toggleDark(),
      icon: SunIcon,
      category: 'Actions',
      keywords: ['dark', 'theme', 'toggle', 'mode', 'light', 'system'],
    },
    {
      name: 'About',
      description: 'Learn more about Dekrozo.',
      to: '/about',
      category: 'Pages',
      keywords: ['about', 'learn', 'more', 'info', 'information'],
      icon: InfoIcon,
    },
    {
      name: 'Matches & scores',
      description: 'Live scores, odds and virtual betting.',
      to: '/sports',
      category: 'Pages',
      keywords: ['sports', 'scores', 'live', 'football', 'soccer', 'matches', 'betting', 'odds', 'ndeshje', 'bast', 'futboll'],
      icon: SoccerIcon,
    },
  ];

  // ---- matches: live, today and the next days, football + NBA/NHL/NFL + live tennis
  const matches = ref<ApiMatch[]>([]);
  const loadingMatches = ref(false);
  const matchesFailed = ref(false);
  let loadedAt = 0;

  async function getJson(url: string) {
    try {
      const r = await fetch(url);
      return r.ok ? await r.json() : null;
    }
    catch {
      return null;
    }
  }

  async function loadMatches(force = false) {
    if (loadingMatches.value || (!force && Date.now() - loadedAt < 60_000 && matches.value.length)) {
      return;
    }
    loadingMatches.value = true;
    const tz = -new Date().getTimezoneOffset();
    const from = new Date();
    from.setDate(from.getDate() - 1);
    const q = (league: string) => `/api/sports?league=${league}&date=${dayKey(from)}&span=5&tz=${tz}`;
    const res = await Promise.all([getJson(q('all')), getJson(q('nba')), getJson(q('nhl')), getJson(q('nfl')), getJson('/api/live')]);
    const seen = new Set<string>();
    const out: ApiMatch[] = [];
    for (const r of res) {
      for (const m of (r?.matches || []) as ApiMatch[]) {
        if (m && m.id && !seen.has(m.id) && m.home?.name && m.away?.name) {
          seen.add(m.id);
          out.push(m);
        }
      }
    }
    matchesFailed.value = !out.length && res.every(r => !r);
    if (out.length) {
      matches.value = out;
      loadedAt = Date.now();
    }
    loadingMatches.value = false;
  }

  const when = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return '';
    }
    const t = d.toLocaleTimeString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { hour: '2-digit', minute: '2-digit' });
    const sameDay = dayKey(d) === dayKey(new Date());
    return sameDay ? `${T('Sot', 'Today')} ${t}` : `${d.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { day: '2-digit', month: 'short' })} ${t}`;
  };

  function toOption(m: ApiMatch): PaletteOption {
    const score = `${m.home.score ?? ''}-${m.away.score ?? ''}`;
    const lg = m.league || '';
    const sub = m.state === 'in'
      ? `🔴 LIVE ${m.clock || m.detail || ''} · ${score}${lg ? ` · ${lg}` : ''}`
      : m.state === 'post'
        ? `${T('Mbaroi', 'Full time')} ${score} · ${when(m.date)}${lg ? ` · ${lg}` : ''}`
        : `${when(m.date)}${lg ? ` · ${lg}` : ''}`;
    const tennis = m.sport === 'tennis';
    const key = dayKey(new Date(m.date));
    const url = tennis ? '/sports' : `/sports?league=${encodeURIComponent(m.lid || '')}&match=${m.id}&date=${key}`;
    return {
      name: `${m.home.name} – ${m.away.name}`,
      description: sub,
      icon: tennis ? TennisIcon : m.lid === 'nba' ? BasketIcon : m.lid === 'nhl' ? PuckIcon : m.lid === 'nfl' ? FootballIcon : SoccerIcon,
      category: 'Matches',
      keywords: [m.home.name, m.away.name, `${m.home.name} vs ${m.away.name}`, lg, m.country || '', flat(m.home.name), flat(m.away.name), m.state === 'in' ? 'live' : '', m.state === 'pre' ? 'upcoming' : ''],
      action: () => {
        if (route.path === '/sports') {
          window.location.assign(url);
        }
        else {
          router.push(url);
        }
      },
      closeOnSelect: true,
    };
  }

  const rank = (m: ApiMatch) => (m.state === 'in' ? 0 : m.state === 'pre' ? 1 : 2);
  const sortedMatches = computed(() => [...matches.value].sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? Date.parse(b.date) - Date.parse(a.date) : Date.parse(a.date) - Date.parse(b.date))));
  const matchOptions = computed(() => sortedMatches.value.map(toOption));

  const keys = [{ name: 'name', weight: 3 }, { name: 'keywords', weight: 2 }, 'description', 'category'];
  const baseFuse = new Fuse(baseOptions, { keys, threshold: 0.3 });
  const matchFuse = computed(() => new Fuse(matchOptions.value, { keys, threshold: 0.3, ignoreLocation: true }));

  const filteredSearchResult = computed(() => {
    const q = searchPrompt.value.trim();
    const groups: Record<string, PaletteOption[]> = {};
    if (!q) {
      // nothing typed yet: the matches that are live right now
      const live = matchOptions.value.filter((_o, i) => sortedMatches.value[i].state === 'in').slice(0, 6);
      if (live.length) {
        groups.Matches = live;
      }
      return groups;
    }
    const tools = baseFuse.search(q).map(r => r.item);
    const ms = matchFuse.value.search(q).map(r => r.item);
    const byCat = _.groupBy(tools, 'category');
    if (ms.length) {
      groups.Matches = ms.slice(0, 10);
    }
    for (const [k, v] of Object.entries(byCat)) {
      groups[k] = _.take(v, 5);
    }
    return groups;
  });

  return {
    filteredSearchResult,
    searchPrompt,
    loadMatches,
    loadingMatches,
    matchesFailed,
  };
});
