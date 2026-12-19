// Statistics and plain-language lessons about a player's virtual tickets. Pure functions: no I/O, easy to test.
const r1 = x => Math.round(x * 10) / 10;
const pct = x => Math.round(x * 1000) / 10;

export const marketOf = (pick) => {
  const k = String(pick);
  if (k === '1' || k === 'X' || k === '2') {
    return '1x2';
  }
  if (k === 'O' || k === 'U' || k.startsWith('OU:') || k.startsWith('TH:') || k.startsWith('TA:')) {
    return 'goals';
  }
  if (k === 'H' || k === 'A' || k.startsWith('AH:')) {
    return 'handicap';
  }
  if (k.startsWith('DC') || k.startsWith('DNB')) {
    return 'chance';
  }
  if (k.startsWith('BTTS')) {
    return 'btts';
  }
  if (k.startsWith('CS:')) {
    return 'score';
  }
  if (k === 'BB') {
    return 'builder';
  }
  return 'other';
};
export const MARKET_NAMES = {
  '1x2': ['Rezultati 1X2', 'Match result 1X2'],
  goals: ['Gola (total)', 'Goals (totals)'],
  handicap: ['Handikap', 'Handicap'],
  chance: ['Shansa e dyfishtë / pa barazim', 'Double chance / draw no bet'],
  btts: ['Të dyja shënojnë', 'Both teams to score'],
  score: ['Rezultati i saktë', 'Correct score'],
  builder: ['Ndërtuesi i kuponit', 'Bet builder'],
  other: ['Të tjera', 'Other'],
};

const netOf = t => (t.status === 'void' ? 0 : t.payout - t.stake);
const isSettled = t => t.status === 'won' || t.status === 'lost' || t.status === 'cashed';

// tickets: newest first or any order, with { status, stake, payout, odds, created, settled, legs:[{pick,odds,res}] }
export function statsOf(tickets) {
  const list = tickets.filter(isSettled).sort((a, b) => (a.settled || a.created) - (b.settled || b.created));
  const open = tickets.filter(t => t.status === 'open').length;
  const won = list.filter(t => netOf(t) > 0).length;
  const lost = list.filter(t => netOf(t) <= 0).length;
  const staked = list.reduce((s, t) => s + t.stake, 0);
  const returned = list.reduce((s, t) => s + t.payout, 0);
  const net = returned - staked;
  const curve = [];
  let run = 0;
  for (const t of list) {
    run += netOf(t);
    curve.push(run);
  }
  while (curve.length > 60) {
    curve.splice(1, 1); // keep the shape, drop interior points
  }
  // per ticket kind
  const kinds = { single: [1, 1], small: [2, 3], long: [4, 99] };
  const byType = Object.entries(kinds).map(([k, [lo, hi]]) => {
    const ts = list.filter(t => t.legs.length >= lo && t.legs.length <= hi);
    return { k, n: ts.length, won: ts.filter(t => netOf(t) > 0).length, staked: ts.reduce((s, t) => s + t.stake, 0), net: ts.reduce((s, t) => s + netOf(t), 0) };
  });
  // per market and per odds band, counted per selection
  const mk = {};
  const band = { low: { n: 0, w: 0 }, mid: { n: 0, w: 0 }, high: { n: 0, w: 0 }, long: { n: 0, w: 0 } };
  for (const t of list) {
    for (const l of t.legs) {
      if (l.res !== 'won' && l.res !== 'lost') {
        continue;
      }
      const m = marketOf(l.pick);
      mk[m] = mk[m] || { n: 0, w: 0 };
      mk[m].n++;
      mk[m].w += l.res === 'won' ? 1 : 0;
      const b = l.odds < 1.5 ? band.low : l.odds < 2.5 ? band.mid : l.odds < 4 ? band.high : band.long;
      b.n++;
      b.w += l.res === 'won' ? 1 : 0;
    }
  }
  const byMarket = Object.entries(mk).map(([k, v]) => ({ k, n: v.n, won: v.w })).sort((a, b) => b.n - a.n);
  const byOdds = Object.entries(band).map(([k, v]) => ({ k, n: v.n, won: v.w }));
  // streaks and loss chasing
  let cur = 0;
  let bestWin = 0;
  let bestLoss = 0;
  let w = 0;
  let l = 0;
  for (const t of list) {
    if (netOf(t) > 0) {
      w++;
      l = 0;
    }
    else {
      l++;
      w = 0;
    }
    bestWin = Math.max(bestWin, w);
    bestLoss = Math.max(bestLoss, l);
  }
  cur = w > 0 ? w : -l;
  const byCreated = [...list].sort((a, b) => a.created - b.created);
  let chase = 0;
  for (let i = 1; i < byCreated.length; i++) {
    if (netOf(byCreated[i - 1]) < 0 && byCreated[i].stake >= byCreated[i - 1].stake * 1.5 && byCreated[i].created - (byCreated[i - 1].settled || byCreated[i - 1].created) < 6 * 3600e3) {
      chase++;
    }
  }
  const avgLegs = list.length ? list.reduce((s, t) => s + t.legs.length, 0) / list.length : 0;
  const biggest = list.reduce((m, t) => Math.max(m, netOf(t)), 0);
  const out = {
    settled: list.length, open, won, lost, staked, returned, net,
    hit: list.length ? pct(won / list.length) : 0,
    roi: staked ? pct(net / staked) : 0,
    avgOdds: list.length ? Math.round(list.reduce((s, t) => s + t.odds, 0) / list.length * 100) / 100 : 0,
    avgLegs: r1(avgLegs), biggest, streak: cur, bestWin, bestLoss, chase, curve, byType, byMarket, byOdds,
  };
  out.insights = insightsOf(out, list);
  return out;
}

const ins = (id, level, sq, en) => ({ id, level, sq, en });

export function insightsOf(s, list) {
  const out = [];
  if (s.settled < 8) {
    out.push(ins('sample', 'info', `Ke vetëm ${s.settled} kupona të mbyllur. Me kaq pak, fitorja ose humbja është kryesisht fat. Duhen dhjetëra kupona për të parë një model.`, `You only have ${s.settled} settled tickets. With so few, winning or losing is mostly luck. It takes dozens of tickets to see a pattern.`));
  }
  if (s.bestLoss >= 3 && s.streak <= -3) {
    out.push(ins('streak', 'warn', `Ke ${-s.streak} humbje radhazi. Ndalo një çast: pas humbjesh njerëzit bastojnë më shumë për t'u rikuperuar, dhe kështu humbasin më shpejt. Mund ta përdorësh pauzën te "Kufijtë e mi".`, `You have ${-s.streak} losses in a row. Take a break: after losses people stake more to win it back and lose faster. You can use the pause in "My limits".`));
  }
  if (s.chase >= 2) {
    out.push(ins('chase', 'warn', `U vëre ${s.chase} herë që pas një humbjeje ke rritur shumën e basteve (të paktën 1.5 herë). Quhet "ndjekje e humbjeve" dhe është një nga gabimet më të kushtueshme.`, `We noticed ${s.chase} times that after a loss you raised your stake (at least 1.5x). It is called "chasing losses" and is one of the most expensive mistakes.`));
  }
  const long = s.byType.find(t => t.k === 'long');
  const single = s.byType.find(t => t.k === 'single');
  if (long && long.n >= 3 && long.won / long.n < 0.2) {
    out.push(ins('long', 'warn', `Kuponët me 4+ zgjedhje i ke fituar ${long.won} nga ${long.n}. Çdo zgjedhje e shton marzhin e bookmaker-it dhe mjafton një gabim: shpesh bëhen kuponë humbës.`, `You won ${long.won} of ${long.n} tickets with 4+ selections. Each selection adds the bookmaker's margin and one miss is enough: they are often losing tickets.`));
  }
  if (single && single.n >= 5 && long && long.n >= 5 && single.staked && long.staked && single.net / single.staked > long.net / long.staked) {
    out.push(ins('single', 'info', 'Kuponët single po të shkojnë më mirë se multi në raport me shumën e basteve. Kjo është e zakonshme: më pak zgjedhje, më pak rrezik.', 'Your single tickets are doing better than multis relative to what you staked. That is common: fewer selections, less risk.'));
  }
  const lowBand = s.byOdds.find(b => b.k === 'low');
  if (lowBand && lowBand.n >= 6 && lowBand.won / lowBand.n < 0.7) {
    out.push(ins('fav', 'info', `Zgjedhjet me kuotë nën 1.50 të kanë dalë vetëm ${pct(lowBand.won / lowBand.n)}%, por duhen të paktën ~67% për të dalë në zero. Favoritët "e sigurt" nuk janë të sigurt.`, `Your selections under 1.50 won only ${pct(lowBand.won / lowBand.n)}%, but you need about 67% just to break even. "Safe" favourites are not safe.`));
  }
  if (s.settled >= 10 && s.roi < -20) {
    out.push(ins('roi', 'warn', `Kthimi yt është ${s.roi}%. Edhe bookmaker-at profesionistë kanë marzh 4-8%, ndaj humbjet e mëdha zakonisht vijnë nga multi të gjata dhe nga ndjekja e humbjeve.`, `Your return is ${s.roi}%. Bookmakers' margin is only 4-8%, so big losses usually come from long multis and chasing losses.`));
  }
  if (s.settled >= 15 && s.roi > 15) {
    out.push(ins('good', 'info', `Po shkon mirë (${s.roi}% kthim), por ruaj rezervën: sa kupona ke mbyllur dhe sa kohë? Pak kupona e bëjnë fatin të duket si aftësi.`, `You are doing well (${s.roi}% return), but stay sceptical: results over a few weeks can still be luck.`));
  }
  if (s.avgLegs >= 5) {
    out.push(ins('legs', 'info', `Mesatarisht ke ${s.avgLegs} zgjedhje për kupon. Provo disa kupona me 1-2 zgjedhje dhe krahasoje.`, `You average ${s.avgLegs} selections per ticket. Try a few tickets with 1-2 selections and compare.`));
  }
  return out.slice(0, 5);
}

const money = c => `€${(c / 100).toFixed(2)}`;

// A short lesson for one closed ticket. legs: [{ pick, odds, res, lab, home, away }]
export function lessonFor(t) {
  const out = [];
  const n = t.legs.length;
  const settled = t.status === 'won' || t.status === 'lost' || t.status === 'cashed' || t.status === 'void';
  if (!settled) {
    return out;
  }
  const prob = 100 / t.odds;
  out.push({ sq: `Sipas kuotave, ky kupon kishte rreth ${prob >= 10 ? Math.round(prob) : r1(prob)}% shanse të fitonte (1 ÷ ${t.odds}). Me ${t.odds} kuotë e fiton rreth 1 herë në ${Math.max(1, Math.round(t.odds))}.`, en: `By the odds, this ticket had about ${prob >= 10 ? Math.round(prob) : r1(prob)}% chance of winning (1 ÷ ${t.odds}). At odds of ${t.odds} you win roughly 1 time in ${Math.max(1, Math.round(t.odds))}.` });
  if (t.status === 'cashed') {
    const diff = t.payout - t.stake;
    out.push({ sq: `Mbyllje e hershme: more ${money(t.payout)} (${diff >= 0 ? 'fitim' : 'humbje'} ${money(Math.abs(diff))}). Cash-out të siguron një shumë, por zakonisht është pak më pak se vlera e drejtë, sepse përfshin marzhin.`, en: `Early cash-out: you took ${money(t.payout)} (${diff >= 0 ? 'profit' : 'loss'} ${money(Math.abs(diff))}). Cash-out locks in a sum, but it is usually a bit below fair value because it includes a margin.` });
    return out;
  }
  const lost = t.legs.filter(l => l.res === 'lost');
  const wonLegs = t.legs.filter(l => l.res === 'won').length;
  if (t.status === 'lost' && n > 1) {
    const names = lost.map(l => `${l.home} – ${l.away}`).slice(0, 2).join(' dhe ');
    const namesEn = lost.map(l => `${l.home} – ${l.away}`).slice(0, 2).join(' and ');
    if (wonLegs === n - lost.length && lost.length === 1) {
      out.push({ sq: `Ishe shumë afër: ${wonLegs} nga ${n} zgjedhje dolën, por humbi ${names}. Kështu funksionojnë multi: një gabim e prish gjithçka.`, en: `You were close: ${wonLegs} of ${n} selections won, but ${namesEn} lost. That is how multis work: one miss ruins everything.` });
    }
    else {
      out.push({ sq: `Humbën ${lost.length} nga ${n} zgjedhje (${names}${lost.length > 2 ? '…' : ''}).`, en: `${lost.length} of ${n} selections lost (${namesEn}${lost.length > 2 ? '…' : ''}).` });
    }
    const margin = Math.round((1.05 ** n - 1) * 100);
    out.push({ sq: `Çdo zgjedhje ka afërsisht 5% marzh të bookmaker-it. Me ${n} zgjedhje ai bashkohet në rreth ${margin}% kundër teje.`, en: `Each selection carries roughly a 5% bookmaker margin. With ${n} selections it compounds to about ${margin}% against you.` });
  }
  if (t.status === 'lost' && n === 1) {
    out.push({ sq: 'Single i humbur: humbet vetëm shumën e basteve. Single-t janë mënyra më e qetë për të mësuar sepse çdo rezultat varet nga një ngjarje.', en: 'A lost single: you lose only the stake. Singles are the calmest way to learn because each result depends on one event.' });
  }
  if (t.status === 'won') {
    out.push({ sq: `Fitove ${money(t.payout - t.stake)}. Mos e merr si provë të aftësisë: me kuotë ${t.odds} këtë e fiton rreth ${Math.round(prob)}% të herëve, dhe pjesën tjetër e humbet.`, en: `You won ${money(t.payout - t.stake)}. Do not take it as proof of skill: at odds of ${t.odds} you win about ${Math.round(prob)}% of the time and lose the rest.` });
  }
  const lowLeg = t.legs.find(l => l.odds < 1.25);
  if (lowLeg && n > 1) {
    out.push({ sq: `Një zgjedhje kishte kuotë ${lowLeg.odds}: shton shumë pak fitim por i jep rrezik të plotë kuponit.`, en: `One selection had odds of ${lowLeg.odds}: it adds very little profit but gives the ticket full risk.` });
  }
  const high = t.legs.find(l => l.odds >= 5);
  if (high) {
    out.push({ sq: `Zgjedhja me kuotë ${high.odds} ka vetëm rreth ${Math.round(100 / high.odds)}% shanse. Outsider-ët japin fitime të mëdha, por dalin rrallë.`, en: `The selection at odds of ${high.odds} has only about ${Math.round(100 / high.odds)}% chance. Long shots pay a lot but rarely come in.` });
  }
  if (t.legs.some(l => l.pick === 'BB')) {
    out.push({ sq: 'Ndërtuesi i kuponit bashkon tregje të së njëjtës ndeshje. Ato janë të lidhura mes tyre (p.sh. fitorja dhe mbi 2.5 gola), ndaj çmimi përfshin marzh më të madh.', en: 'The bet builder combines markets of the same match. They are linked (e.g. a win and over 2.5 goals), so the price carries a bigger margin.' });
  }
  return out.slice(0, 4);
}
