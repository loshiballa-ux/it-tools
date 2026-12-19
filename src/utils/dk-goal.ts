// Goal alerts: spot a new goal in a LIVE match of an important competition by comparing two snapshots of the live feed.
export interface LiveSide { name: string; score: string; logo?: string }
export interface LiveItem { id: string; lid?: string; sport?: string; state: string; league?: string; detail?: string; clock?: string; home: LiveSide; away: LiveSide }
export interface GoalEvt { key: string; id: string; lid: string; league: string; minute: string; side: 'home' | 'away'; home: LiveSide; away: LiveSide; hs: number; as: number; scorer: string; demo?: boolean }

// Only the big competitions (ESPN league keys / slugs).
const TOP = new Set([
  'ucl', 'uel', 'uecl', 'premier', 'championship', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'eredivisie', 'primeira', 'superlig', 'scotland', 'belgium',
  'facup', 'leaguecup', 'copadelrey', 'coppaitalia', 'dfbpokal', 'libertadores', 'brazil', 'argentina', 'mls', 'saudi',
  'fifa.world', 'uefa.euro', 'uefa.nations', 'fifa.worldq.uefa', 'fifa.worldq.conmebol', 'conmebol.america', 'caf.nations', 'concacaf.gold', 'fifa.cwc', 'uefa.champions_qual', 'conmebol.sudamericana',
  'fra.coupe_de_france', 'ned.cup', 'por.taca.portugal', 'eng.charity', 'esp.super_cup', 'ita.super_cup', 'ger.super_cup', 'uefa.super_cup',
]);
export const isTopLeague = (lid?: string) => !!lid && TOP.has(lid);

export function detectGoals(prev: Map<string, [number, number]>, list: LiveItem[]): GoalEvt[] {
  const out: GoalEvt[] = [];
  const seen = new Set<string>();
  for (const m of list) {
    if (m.state !== 'in' || (m.sport && m.sport !== 'football')) {
      continue;
    }
    const h = Number.parseInt(m.home.score, 10);
    const a = Number.parseInt(m.away.score, 10);
    if (!Number.isFinite(h) || !Number.isFinite(a)) {
      continue;
    }
    const key = `${m.lid || ''}/${m.id}`;
    seen.add(key);
    const p = prev.get(key);
    prev.set(key, [h, a]);
    if (p && h + a > p[0] + p[1] && isTopLeague(m.lid)) {
      out.push({ key: `${key}/${h}-${a}`, id: m.id, lid: m.lid || '', league: m.league || '', minute: m.detail || m.clock || '', side: h - p[0] >= a - p[1] ? 'home' : 'away', home: m.home, away: m.away, hs: h, as: a, scorer: '' });
    }
  }
  for (const k of [...prev.keys()]) {
    if (!seen.has(k)) {
      prev.delete(k);
    }
  }
  return out;
}

// "Goal! Arsenal 1, Bournemouth 0. Kai Havertz (Arsenal) converts ..." -> "Kai Havertz"
export function scorerOf(text: string): string {
  const m = /\d\.\s+(.+?)\s+\((.+?)\)/.exec(text || '');
  return m ? m[1].replace(/^Own Goal by\s+/i, '').slice(0, 40) : '';
}
