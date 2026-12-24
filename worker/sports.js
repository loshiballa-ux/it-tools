import { aiMode, callAnthropic, callWorkersAi } from './chat.js';
// Sports scores, news and tables for signed-in users. Data comes from ESPN's public (unofficial) JSON feeds and is cached for a short time.
const BASE = 'https://site.api.espn.com/apis/site/v2/sports';
const BASE_V2 = 'https://site.web.api.espn.com/apis/v2/sports';
const LEAGUE_BY_ID = {"606":["FIFA World Cup","fifa.world"],"795":["FIFA Women's World Cup","fifa.wwc"],"775":["UEFA Champions League","uefa.champions"],"700":["Premier League","eng.1"],"740":["LALIGA","esp.1"],"770":["MLS","usa.1"],"8301":["NWSL","usa.nwsl"],"776":["UEFA Europa League","uefa.europa"],"20296":["UEFA Conference League","uefa.europa.conf"],"3920":["Carabao Cup","eng.league_cup"],"19267":["Concacaf Nations League","concacaf.nations.league"],"2395":["UEFA Nations League","uefa.nations"],"720":["Bundesliga","ger.1"],"730":["Serie A","ita.1"],"760":["Liga MX","mex.1"],"22902":["FIFA Intercontinental Cup","fifa.intercontinental_cup"],"3922":["Men's International Friendly","fifa.friendly"],"19425":["Leagues Cup","concacaf.leagues.cup"],"18771":["Campeones Cup","campeones.cup"],"19868":["NWSL Challenge Cup","usa.nwsl.cup"],"19728":["HerLENS Cup","fifa.shebelieves"],"19483":["UEFA Women's Champions League","uefa.wchampions"],"8097":["Women's Super League","eng.w.1"],"710":["Ligue 1","fra.1"],"3918":["English FA Cup","eng.fa"],"3951":["Copa del Rey","esp.copa_del_rey"],"3954":["German Cup","ger.dfb_pokal"],"3956":["Coppa Italia","ita.coppa_italia"],"3952":["Coupe de France","fra.coupe_de_france"],"725":["Eredivisie","ned.1"],"8102":["Spanish Supercopa","esp.super_cup"],"8103":["Italian Supercoppa","ita.super_cup"],"8357":["Trophee des Champions","fra.super_cup"],"8304":["Bundesliga Pro/Rel","ger.playoff.relegation"],"8101":["German SuperCup","ger.super_cup"],"3914":["EFL Championship","eng.2"],"5329":["Community Shield","eng.charity"],"24405":["Women's Super League Pro/Rel","eng.w.promotion.relegation"],"18969":["Concacaf W Championship","concacaf.womens.championship"],"20649":["WWCQ - UEFA","fifa.wworldq.uefa"],"3923":["Women's International Friendly","fifa.friendly.w"],"5337":["U.S. Open Cup","usa.open"],"783":["CONMEBOL Libertadores","conmebol.libertadores"],"5699":["Concacaf Champions Cup","concacaf.champions"],"786":["WCQ - UEFA","fifa.worldq.uefa"],"23449":["WCQ - Playoff Tournament","fifa.wcq.ply"],"788":["WCQ - Concacaf","fifa.worldq.concacaf"],"789":["WCQ - AFC","fifa.worldq.afc"],"790":["WCQ - CAF","fifa.worldq.caf"],"787":["WCQ - CONMEBOL","fifa.worldq.conmebol"],"792":["WCQ - OFC","fifa.worldq.ofc"],"21211":["WWCQ - Playoff Tournament","fifa.wwcq.ply"],"23088":["Women's Nations League","uefa.w.nations"],"23633":["USL Super League","usa.w.usl.1"],"19874":["UEFA Champions League Qualifying","uefa.champions_qual"],"24458":["UEFA Women's Champions League Qualifying","uefa.wchampions_qual"],"20226":["Women's FA Cup","eng.w.fa"],"23390":["WSL Players Cup","eng.w.league_cup"],"20956":["Liga F","esp.w.1"],"20381":["Copa de la Reina","esp.copa_de_la_reina"],"20955":["Première Ligue","fra.w.1"],"24081":["Women's Champions Cup","fifa.w.champions_cup"],"3957":["KNVB Beker","ned.cup"],"735":["SPFL Premiership","sco.1"],"3959":["Scottish Cup","sco.tennents"],"5330":["SLC","sco.cis"],"3906":["A-League Men","aus.1"],"18992":["A-League Women","aus.w.1"],"21231":["Saudi Pro League","ksa.1"],"22057":["Saudi King's Cup","ksa.kings.cup"],"715":["Portuguese Liga","por.1"],"20922":["Taca de Portugal","por.taca.portugal"],"3946":["Turkish Super Lig","tur.1"],"3908":["Africa Cup of Nations","caf.nations"],"3902":["AFC Champions League Elite","afc.champions"],"8315":["AFCON Qualifying","caf.nations_qual"],"2466":["AFC Champions League Two","afc.cup"],"5501":["Club World Cup","fifa.cwc"],"3924":["Men's Olympic Soccer Tournament","fifa.olympics"],"3925":["Women's Olympic Soccer Tournament","fifa.w.olympics"],"4004":["Gold Cup","concacaf.gold"],"19778":["Gold Cup Qualifying","concacaf.gold_qual"],"22060":["W Gold Cup","concacaf.w.gold"],"8360":["Conf Pl","concacaf.confederations_playoff"],"22946":["W Champions Cup","concacaf.w.champions_cup"],"781":["EURO","uefa.euro"],"3947":["EURO Qualifying","uefa.euroq"],"17915":["Women's EURO","uefa.weuro"],"5693":["EURO Under-21","uefa.euro_u21"],"5462":["UEFA Super Cup","uefa.super_cup"],"780":["Copa América","conmebol.america"],"20703":["Copa América Femenina","conmebol.america.femenina"],"4002":["USL Championship","usa.usl.1"],"19915":["USL League One","usa.usl.l1"],"22059":["USL Cup","usa.usl.l1.cup"],"3932":["Liga de Expansión MX","mex.2"],"23541":["Liga MX Femenil","mex.w.1"],"20704":["Men's Finalissima","global.finalissima"],"22781":["U20 Intercontinental Cup","global.u20.intercontinental_cup"],"21191":["Women's Finalissima","global.w.finalissima"],"5694":["FIFA U-20 World Cup","fifa.world.u20"],"20219":["AFC Asian Cup","afc.asian.cup"],"23537":["AFC Women's Asian Cup","afc.w.asian.cup"],"5662":["AFC Cup Qualifying","afc.cupq"],"5672":["ASEAN Champ","aff.championship"],"23523":["Women's Africa Cup of Nations","caf.w.nations"],"8365":["CHAN","caf.championship"],"23286":["Northern Super League","can.w.nsl"],"19887":["UEFA Europa League Qualfiying","uefa.europa_qual"],"20221":["UEFA Conference League Qualifying","uefa.europa.conf_qual"],"24079":["Women's Europa Cup","uefa.w.europa"],"24452":["AFC Champions League Elite Qualifying","afc.champions_qual"],"24455":["AFC Champions League Two Qualifying","afc.cup_qual"],"19834":["Club Friendly","club.friendly"],"19725":["Non-FIFA Friendly","nonfifa"],"3939":["Russian Premier League","rus.1"],"20731":["Russian Premier League Pro/Rel","rus.1.promotion.relegation"],"3901":["Belgian Pro League","bel.1"],"20116":["Belgian Pro League Pro/Rel","bel.promotion.relegation"],"3921":["LALIGA 2","esp.2"],"3927":["2. Bundesliga","ger.2"],"3931":["Italian Serie B","ita.2"],"20159":["Ligue 1 Pro/Rel","fra.1.promotion.relegation"],"3926":["Ligue 2","fra.2"],"20186":["Portuguese Liga Pro/Rel","por.1.promotion.relegation"],"3907":["Austrian Bundesliga","aut.1"],"3955":["Greek Super League","gre.1"],"8376":["Chinese Super League","chn.1"],"21597":["CONMEBOL-UEFA Club Challenge","global.club_challenge"],"10749":["Johan Cruyff Shield","ned.supercup"],"20571":["Pinatar Cup","global.pinatar_cup"],"11108":["Emirates Cup","friendly.emirates_cup"],"17929":["Trofeo Joan Gamper","esp.joan_gamper"],"17931":["J.League World Challenge","jpn.world_challenge"],"20566":["Arnold Clark Cup","global.arnold.clark_cup"],"19727":["CONMEBOL Pre-Olympic Tournament","fifa.conmebol.olympicsq"],"19831":["Men's Olympic Qualifying Playoff","fifa.concacaf.olympicsq"],"5342":["Concacaf Women's Olympic Qualifying","fifa.w.concacaf.olympicsq"],"5697":["FIFA U-17 World Cup","fifa.world.u17"],"20865":["FIFA U-17 Women's World Cup","fifa.wworld.u17"],"20114":["EURO U-21 Qualifying","uefa.euro_u21_qual"],"5698":["EURO Under-19","uefa.euro.u19"],"20132":["Men's U-21 Friendly","fifa.friendly_u21"],"19871":["2. Bundesliga Pro/Rel","ger.2.promotion.relegation"],"18481":["EFL Trophy","eng.trophy"],"3915":["EFL League One","eng.3"],"3916":["EFL League Two","eng.4"],"3917":["National League","eng.5"],"23480":["English FA Cup Qualifying","eng.fa_qual"],"20133":["SPFL Premiership Pro/Rel","sco.1.promotion.relegation"],"3940":["SPFL Championship","sco.2"],"20134":["SPFL Championship Pro/Rel","sco.2.promotion.relegation"],"5331":["SPFL Challenge Cup","sco.challenge"],"24457":["Scottish Cup Qualifying","sco.tennents_qual"],"8305":["Eredivisie Pro/Rel","ned.playoff.relegation"],"3933":["Keuken Kampioen Divisie","ned.2"],"20798":["Dutch Playoffs 3/4","ned.3.promotion.relegation"],"20115":["Dutch Vrouwen KNVB Beker","ned.w.knvb_cup"],"19945":["Dutch Vrouwen Eredivisie","ned.w.1"],"3945":["Swedish Allsvenskan","swe.1"],"19968":["Swedish Allsvenskan Pro/Rel","swe.1.promotion.relegation"],"3913":["Danish Superliga","den.1"],"19989":["Norwegian Eliteserien Pro/Rel","nor.1.promotion.relegation"],"3960":["Norwegian Eliteserien","nor.1"],"5454":["CONMEBOL Sudamericana","conmebol.sudamericana"],"8333":["CONMEBOL Recopa","conmebol.recopa"],"745":["Argentine LPF","arg.1"],"8107":["Copa Argentina","arg.copa"],"19264":["ASUPERPLIGA","arg.copa_de_la_superliga"],"19705":["Argentine Trofeo de Campeones","arg.trofeo_de_la_campeones"],"3903":["Argentine Nacional B","arg.2"],"8346":["Argentine Supercopa","arg.supercopa"],"23348":["Supercopa Internacional","arg.supercopa.internacional"],"3904":["Argentine Primera B","arg.3"],"19721":["Supercopa Rei","bra.supercopa_do_brazil"],"630":["Brazil Serie A","bra.1"],"4007":["Brazil Serie B","bra.2"],"8306":["Copa do Brazil","bra.copa_do_brazil"],"2265":["Brazil Carioca","bra.camp.carioca"],"8207":["Brazil Paulista","bra.camp.paulista"],"2272":["Brazil Gaucho","bra.camp.gaucho"],"10872":["Brazil Mineiro","bra.camp.mineiro"],"8364":["Chilean Supercopa","chi.super_cup"],"640":["Chilean Primera","chi.1"],"20524":["Chilean Pro/Rel","chi.1.promotion.relegation"],"8312":["Copa Chile","chi.copa_chi"],"680":["Liga AUF Uruguaya","uru.1"],"3948":["Seg","uru.2"],"19112":["Colombian Superliga","col.superliga"],"650":["Colombian Primera A","col.1"],"8313":["Copa Colombia","col.copa"],"670":["Peru Liga 1","per.1"],"3934":["Paraguayan Primera","par.1"],"20526":["Paraguayan Supercopa","par.1.supercopa"],"660":["LigaPro Ecuador","ecu.1"],"3949":["Liga FUTVE","ven.1"],"20525":["Bolivian Liga Pro/Rel","bol.ply.rel"],"23284":["Copa Bolivia","bol.copa"],"620":["Bolivian Liga Profesional","bol.1"],"750":["Japanese J1 League","jpn.1"],"17893":["Campeon de Campeones","mex.campeon"],"22947":["Concacaf Central American Cup","concacaf.central.american.cup"],"5692":["Conc CC","concacaf.champions_cup"],"3911":["Conc U23","concacaf.u23"],"3929":["Honduran Liga Nacional","hon.1"],"4005":["Liga FPD","crc.1"],"3928":["Guatemalan Liga Nacional","gua.1"],"3943":["Salvadoran Primera","slv.1"],"782":["Intercontinental Cup (India)","fifa.intercontinental.cup"],"18914":["SAFF Championship","afc.saff.championship"],"19948":["Chinese Pro/Rel","chn.1.promotion.relegation"],"8316":["Indian Super League","ind.1"],"18505":["Indian Football League","ind.2"],"23107":["Arabian Gulf Cup","global.gulf_cup"],"20220":["COSAFA Cup","caf.cosafa"],"2391":["CAF Champions League","caf.champions"],"18000":["CAF Confederation Cup","caf.confed"],"3937":["South African Premiership","rsa.1"],"5487":["CMSOC","usa.ncaa.m.1"],"5499":["CWSOC","usa.ncaa.w.1"]};
const COUNTRY = { eng: 'England', esp: 'Spain', ita: 'Italy', ger: 'Germany', fra: 'France', ned: 'Netherlands', por: 'Portugal', tur: 'Turkey', sco: 'Scotland', bel: 'Belgium', gre: 'Greece', aut: 'Austria', sui: 'Switzerland', den: 'Denmark', swe: 'Sweden', nor: 'Norway', rus: 'Russia', usa: 'USA', mex: 'Mexico', arg: 'Argentina', bra: 'Brazil', chi: 'Chile', col: 'Colombia', uru: 'Uruguay', per: 'Peru', par: 'Paraguay', ecu: 'Ecuador', ven: 'Venezuela', bol: 'Bolivia', jpn: 'Japan', chn: 'China', aus: 'Australia', ksa: 'Saudi Arabia', ind: 'India', rsa: 'South Africa', hon: 'Honduras', crc: 'Costa Rica', gua: 'Guatemala', slv: 'El Salvador', can: 'Canada', uefa: 'Europe', fifa: 'World', conmebol: 'South America', concacaf: 'North America', caf: 'Africa', afc: 'Asia', aff: 'Asia', global: 'World', club: 'World', friendly: 'World', campeones: 'World', nonfifa: 'World' };
// Albania and Kosovo first: the home audience of Dekrozo
const PRIORITY = ['albania', 'kosovo', 'ucl', 'premier', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'uel', 'uecl', 'championship', 'eredivisie', 'primeira', 'superlig', 'scotland', 'belgium', 'greece', 'austria', 'switzerland', 'denmark', 'facup', 'leaguecup', 'copadelrey', 'coppaitalia', 'dfbpokal', 'croatia', 'serbia', 'friendlies', 'libertadores', 'brazil', 'argentina', 'mls', 'mexico', 'saudi', 'poland', 'bulgaria', 'ukraine', 'hungary', 'slovakia', 'slovenia', 'bosnia', 'montenegro', 'georgia', 'qatar', 'uae', 'egypt', 'morocco', 'iceland'];


export const LEAGUES = {
  premier: { path: 'soccer/eng.1', name: 'Premier League', sport: 'football', c: 'England' },
  championship: { path: 'soccer/eng.2', name: 'Championship', sport: 'football', c: 'England' },
  facup: { path: 'soccer/eng.fa', name: 'FA Cup', sport: 'football', c: 'England' },
  leaguecup: { path: 'soccer/eng.league_cup', name: 'League Cup', sport: 'football', c: 'England' },
  laliga: { path: 'soccer/esp.1', name: 'La Liga', sport: 'football', c: 'Spain' },
  laliga2: { path: 'soccer/esp.2', name: 'La Liga 2', sport: 'football', c: 'Spain' },
  copadelrey: { path: 'soccer/esp.copa_del_rey', name: 'Copa del Rey', sport: 'football', c: 'Spain' },
  seriea: { path: 'soccer/ita.1', name: 'Serie A', sport: 'football', c: 'Italy' },
  serieb: { path: 'soccer/ita.2', name: 'Serie B', sport: 'football', c: 'Italy' },
  coppaitalia: { path: 'soccer/ita.coppa_italia', name: 'Coppa Italia', sport: 'football', c: 'Italy' },
  bundesliga: { path: 'soccer/ger.1', name: 'Bundesliga', sport: 'football', c: 'Germany' },
  bundesliga2: { path: 'soccer/ger.2', name: '2. Bundesliga', sport: 'football', c: 'Germany' },
  dfbpokal: { path: 'soccer/ger.dfb_pokal', name: 'DFB-Pokal', sport: 'football', c: 'Germany' },
  ligue1: { path: 'soccer/fra.1', name: 'Ligue 1', sport: 'football', c: 'France' },
  ligue2: { path: 'soccer/fra.2', name: 'Ligue 2', sport: 'football', c: 'France' },
  eredivisie: { path: 'soccer/ned.1', name: 'Eredivisie', sport: 'football', c: 'Netherlands' },
  primeira: { path: 'soccer/por.1', name: 'Primeira Liga', sport: 'football', c: 'Portugal' },
  superlig: { path: 'soccer/tur.1', name: 'Süper Lig', sport: 'football', c: 'Turkey' },
  scotland: { path: 'soccer/sco.1', name: 'Scottish Premiership', sport: 'football', c: 'Scotland' },
  belgium: { path: 'soccer/bel.1', name: 'Pro League', sport: 'football', c: 'Belgium' },
  greece: { path: 'soccer/gre.1', name: 'Super League Greece', sport: 'football', c: 'Greece' },
  austria: { path: 'soccer/aut.1', name: 'Austrian Bundesliga', sport: 'football', c: 'Austria' },
  switzerland: { path: 'soccer/sui.1', name: 'Swiss Super League', sport: 'football', c: 'Switzerland' },
  denmark: { path: 'soccer/den.1', name: 'Superliga', sport: 'football', c: 'Denmark' },
  sweden: { path: 'soccer/swe.1', name: 'Allsvenskan', sport: 'football', c: 'Sweden' },
  norway: { path: 'soccer/nor.1', name: 'Eliteserien', sport: 'football', c: 'Norway' },
  croatia: { tsdb: '4629', name: 'HNL Croatia', sport: 'football', c: 'Croatia' },
  serbia: { tsdb: '4671', name: 'Superliga Serbia', sport: 'football', c: 'Serbia' },
  albania: { tsdb: '4617', name: 'Kategoria Superiore', sport: 'football', c: 'Albania' },
  poland: { tsdb: '4422', name: 'Ekstraklasa', sport: 'football', c: 'Poland' },
  bulgaria: { tsdb: '4626', name: 'First League Bulgaria', sport: 'football', c: 'Bulgaria' },
  ukraine: { tsdb: '4354', name: 'Ukrainian Premier League', sport: 'football', c: 'Ukraine' },
  hungary: { tsdb: '4690', name: 'NB I Hungary', sport: 'football', c: 'Hungary' },
  slovakia: { tsdb: '4672', name: 'Fortuna Liga', sport: 'football', c: 'Slovakia' },
  slovenia: { tsdb: '4692', name: '1. SNL Slovenia', sport: 'football', c: 'Slovenia' },
  bosnia: { tsdb: '4624', name: 'Premijer Liga BiH', sport: 'football', c: 'Bosnia and Herzegovina' },
  kosovo: { tsdb: '4968', name: 'Superliga Kosovo', sport: 'football', c: 'Kosovo' },
  montenegro: { tsdb: '4656', name: 'Prva CFL Montenegro', sport: 'football', c: 'Montenegro' },
  georgia: { tsdb: '4638', name: 'Erovnuli Liga', sport: 'football', c: 'Georgia' },
  qatar: { tsdb: '4663', name: 'Qatar Stars League', sport: 'football', c: 'Qatar' },
  uae: { tsdb: '4678', name: 'UAE Pro League', sport: 'football', c: 'United Arab Emirates' },
  egypt: { tsdb: '4829', name: 'Egyptian Premier League', sport: 'football', c: 'Egypt' },
  morocco: { tsdb: '4520', name: 'Botola Pro', sport: 'football', c: 'Morocco' },
  iceland: { tsdb: '4642', name: 'Úrvalsdeild', sport: 'football', c: 'Iceland' },
  ucl: { path: 'soccer/uefa.champions', name: 'Champions League', sport: 'football', c: 'Europe' },
  uel: { path: 'soccer/uefa.europa', name: 'Europa League', sport: 'football', c: 'Europe' },
  uecl: { path: 'soccer/uefa.europa.conf', name: 'Conference League', sport: 'football', c: 'Europe' },
  friendlies: { path: 'soccer/fifa.friendly', name: 'International Friendlies', sport: 'football', c: 'World' },
  libertadores: { path: 'soccer/conmebol.libertadores', name: 'Copa Libertadores', sport: 'football', c: 'South America' },
  brazil: { path: 'soccer/bra.1', name: 'Brasileirão', sport: 'football', c: 'Brazil' },
  argentina: { path: 'soccer/arg.1', name: 'Liga Argentina', sport: 'football', c: 'Argentina' },
  mexico: { path: 'soccer/mex.1', name: 'Liga MX', sport: 'football', c: 'Mexico' },
  mls: { path: 'soccer/usa.1', name: 'MLS', sport: 'football', c: 'USA' },
  saudi: { path: 'soccer/ksa.1', name: 'Saudi Pro League', sport: 'football', c: 'Saudi Arabia' },
  japan: { path: 'soccer/jpn.1', name: 'J1 League', sport: 'football', c: 'Japan' },
  australia: { path: 'soccer/aus.1', name: 'A-League', sport: 'football', c: 'Australia' },
  nba: { path: 'basketball/nba', name: 'NBA', sport: 'basketball', c: 'USA' },
  nfl: { path: 'football/nfl', name: 'NFL', sport: 'american-football', c: 'USA' },
  nhl: { path: 'hockey/nhl', name: 'NHL', sport: 'hockey', c: 'USA' },
  ncaab: { path: 'basketball/mens-college-basketball', name: 'NCAA Basketball', sport: 'basketball', c: 'USA' },
  cfb: { path: 'football/college-football', name: 'College Football', sport: 'american-football', c: 'USA' },
};
// "All" view: the leagues most people follow, fetched in parallel.
export const ALL_LIST = ['premier', 'championship', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'ucl', 'uel', 'uecl', 'facup', 'leaguecup', 'copadelrey', 'coppaitalia', 'dfbpokal', 'eredivisie', 'primeira', 'superlig', 'scotland', 'belgium', 'greece', 'austria', 'switzerland', 'denmark', 'croatia', 'serbia', 'albania', 'friendlies', 'libertadores', 'brazil', 'argentina', 'mls', 'mexico', 'saudi'];
const SLUG_TO_KEY = Object.fromEntries(Object.entries(LEAGUES).filter(([, v]) => v.path).map(([k, v]) => [v.path.replace(/^soccer\//, ''), k]));
const NEWS_LIST = ['premier', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'ucl', 'uel'];

const TTL = { scores: 45, news: 600, table: 600 };
const logoOk = u => typeof u === 'string' && /^https:\/\/([a-z0-9.-]*espncdn\.com|crests\.football-data\.org|(r2|www)\.thesportsdb\.com|ichef\.bbci\.co\.uk|i\.guim\.co\.uk)\//i.test(u);
const linkOk = u => typeof u === 'string' && /^https:\/\/([a-z0-9.-]*espn\.[a-z.]+|[a-z0-9.-]*bbc\.(co\.uk|com)|[a-z0-9.-]*theguardian\.com)\//i.test(u);
const str = (v, n = 300) => (typeof v === 'string' ? v.slice(0, n) : '');

function team(c) {
  const t = c?.team || {};
  const logo = t.logo || t.logos?.[0]?.href;
  return {
    id: str(String(t.id ?? ''), 20),
    name: str(t.displayName || t.name || t.shortDisplayName, 80),
    abbr: str(t.abbreviation, 8),
    logo: logoOk(logo) ? logo : '',
    score: c?.score !== undefined && c?.score !== null ? String(c.score).slice(0, 6) : '',
    winner: c?.winner === true,
  };
}

const r2 = x => Math.round(x * 100) / 100;
const amNum = (v) => {
  const n = Number(String(v ?? '').replace('+', ''));
  return Number.isFinite(n) && n !== 0 ? n : null;
};
const amDec = (v) => {
  const a = amNum(v);
  return a === null ? null : (a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a));
};
const lineOf = (v) => {
  const m = String(v ?? '').match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
};
const signedLine = (v) => {
  const m = String(v ?? '').match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
};
const halfLine = x => x !== null && Number.isFinite(x) && Math.abs(x * 2 - Math.round(x * 2)) < 1e-9;
const okDec = x => x !== null && x > 1.01 && x < 1000;

// ESPN gives American moneyline odds; European (decimal) odds = 1 + profit per 1 staked.
export function moneyline(list, threeWay = true) {
  const o = (Array.isArray(list) ? list : []).find(x => x?.moneyline || x?.homeTeamOdds);
  if (!o) {
    return null;
  }
  const dh = amDec(o.moneyline?.home?.close?.odds ?? o.moneyline?.home?.open?.odds ?? o.homeTeamOdds?.moneyLine);
  const dd = amDec(o.moneyline?.draw?.close?.odds ?? o.moneyline?.draw?.open?.odds ?? o.drawOdds?.moneyLine);
  const da = amDec(o.moneyline?.away?.close?.odds ?? o.moneyline?.away?.open?.odds ?? o.awayTeamOdds?.moneyLine);
  if (!okDec(dh) || !okDec(da) || (threeWay && !okDec(dd))) {
    return null;
  }
  return { provider: str(o.provider?.name, 30), dec: [dh, threeWay ? dd : null, da], overUnder: toNum(o.overUnder), o };
}

// Every market the feed has: result (1X2 or 2-way), total goals/points over/under and handicap. Only real, half-line markets.
export function parseMarkets(list, threeWay = true) {
  const ml = moneyline(list, threeWay);
  if (!ml) {
    return null;
  }
  const o = ml.o;
  const res = { h: r2(ml.dec[0]), d: ml.dec[1] === null ? null : r2(ml.dec[1]), a: r2(ml.dec[2]), p: ml.provider, ou: null, hc: null };
  const to = o.total?.over?.close;
  const tu = o.total?.under?.close;
  const lo = lineOf(to?.line);
  const oo = amDec(to?.odds);
  const uo = amDec(tu?.odds);
  if (lo !== null && lo === lineOf(tu?.line) && halfLine(lo) && okDec(oo) && okDec(uo)) {
    res.ou = { line: lo, o: r2(oo), u: r2(uo) };
  }
  const sh = o.pointSpread?.home?.close;
  const sa = o.pointSpread?.away?.close;
  const lh = signedLine(sh?.line);
  const la = signedLine(sa?.line);
  const ho = amDec(sh?.odds);
  const ao = amDec(sa?.odds);
  if (lh !== null && la !== null && Math.abs(lh + la) < 1e-9 && halfLine(lh) && okDec(ho) && okDec(ao)) {
    res.hc = { line: lh, h: r2(ho), a: r2(ao) };
  }
  return res;
}

export function normalizeScores(data, leagueName = '', leagueId = '', resolve = null, threeWay = true) {
  const events = Array.isArray(data?.events) ? data.events : [];
  const out = [];
  for (const e of events) {
    const comp = e?.competitions?.[0];
    const list = Array.isArray(comp?.competitors) ? comp.competitors : [];
    const home = list.find(c => c.homeAway === 'home') || list[0];
    const away = list.find(c => c.homeAway === 'away') || list[1];
    if (!home || !away) {
      continue;
    }
    const status = comp?.status || e?.status || {};
    const state = ['pre', 'in', 'post'].includes(status?.type?.state) ? status.type.state : 'pre';
    const h = team(home);
    const a = team(away);
    if (state === 'pre') {
      h.score = '';
      a.score = '';
    }
    out.push({
      id: str(String(e.id ?? ''), 30),
      date: str(e.date || comp?.date, 40),
      state,
      detail: str(status?.type?.shortDetail || status?.type?.detail || status?.type?.description, 60),
      clock: str(status?.displayClock, 12),
      venue: str(comp?.venue?.fullName, 80),
      odds: state === 'post' ? null : parseMarkets(comp?.odds, threeWay),
      ...(resolve ? resolve(e) : { league: leagueName, lid: leagueId }),
      home: h,
      away: a,
    });
  }
  const order = { in: 0, pre: 1, post: 2 };
  out.sort((x, y) => order[x.state] - order[y.state] || x.date.localeCompare(y.date));
  return out;
}

export function normalizeNews(data, source = 'ESPN') {
  const arts = Array.isArray(data?.articles) ? data.articles : [];
  return arts.slice(0, 20).map((a) => {
    const link = a?.links?.web?.href;
    const img = a?.images?.[0]?.url;
    return {
      title: str(a?.headline, 200),
      desc: str(a?.description, 300),
      link: linkOk(link) ? link : '',
      image: logoOk(img) ? img : '',
      published: str(a?.published, 40),
      source,
    };
  }).filter(a => a.title);
}

const decode = t => String(t).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const tagOf = (block, name) => {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : '';
};

export function normalizeRss(xml, source) {
  const items = [...String(xml).matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)].slice(0, 25);
  return items.map((m) => {
    const b = m[1];
    const link = decode(tagOf(b, 'link'));
    const img = (b.match(/<media:thumbnail[^>]*\burl="([^"]+)"/i) || b.match(/<media:content[^>]*\burl="([^"]+)"/i) || [])[1] || '';
    const d = new Date(decode(tagOf(b, 'pubDate')));
    return {
      title: str(decode(tagOf(b, 'title')), 200),
      desc: str(decode(tagOf(b, 'description')), 300),
      link: linkOk(link) ? link : '',
      image: logoOk(img) ? img : '',
      published: Number.isNaN(d.getTime()) ? '' : d.toISOString(),
      source,
    };
  }).filter(a => a.title);
}

export function normalizeTable(data) {
  const groups = Array.isArray(data?.children) ? data.children : [];
  const entries = groups[0]?.standings?.entries || data?.standings?.entries || [];
  const stat = (e, name) => {
    const s = (e.stats || []).find(x => x.name === name || x.abbreviation === name);
    return s ? (s.displayValue ?? String(s.value ?? '')) : '';
  };
  return entries.map(e => ({
    rank: Number(stat(e, 'rank')) || 0,
    team: str(e.team?.displayName || e.team?.name, 80),
    logo: logoOk(e.team?.logos?.[0]?.href) ? e.team.logos[0].href : '',
    played: stat(e, 'gamesPlayed'),
    wins: stat(e, 'wins'),
    draws: stat(e, 'ties'),
    losses: stat(e, 'losses'),
    diff: stat(e, 'pointDifferential'),
    points: stat(e, 'points'),
    gf: stat(e, 'pointsFor'),
    ga: stat(e, 'pointsAgainst'),
  })).filter(r => r.team).sort((a, b) => (a.rank || 99) - (b.rank || 99));
}


// ---- backup providers (used when ESPN fails) ----
// football-data.org (free key in secret FOOTBALL_DATA_KEY) and TheSportsDB (free public key, no signup).
const FD = { premier: 'PL', laliga: 'PD', seriea: 'SA', bundesliga: 'BL1', ligue1: 'FL1', ucl: 'CL' };
// A league key from our list, or any ESPN soccer slug seen in the all-leagues feed (so matches from leagues we do not list still get full details).
const SLUG_NAME = Object.fromEntries(Object.values(LEAGUE_BY_ID).map(v => [v[1], v[0]]));
export function resolveLeague(key) {
  if (typeof key !== 'string') {
    return null;
  }
  if (Object.hasOwn(LEAGUES, key)) {
    return LEAGUES[key];
  }
  if (Object.hasOwn(SLUG_NAME, key)) {
    return { path: `soccer/${key}`, name: SLUG_NAME[key], sport: 'football', c: COUNTRY[key.split('.')[0]] || '' };
  }
  return null;
}

export function leagueInfo(id) {
  const x = LEAGUE_BY_ID[id];
  if (!x) {
    return { lid: `l${id}`, league: 'Other competitions', country: '', pr: 999 };
  }
  const slug = x[1];
  const key = SLUG_TO_KEY[slug] || slug;
  const women = /women|\.w\.|femen|wwc|wsl/i.test(`${x[0]} ${slug}`);
  const pi = PRIORITY.indexOf(key);
  return { lid: key, league: LEAGUES[key]?.name || x[0], country: COUNTRY[slug.split('.')[0]] || '', pr: women ? 300 : pi < 0 ? 100 : pi };
}
const iso = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
const today = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
const num = v => (v === null || v === undefined || v === '' ? '' : String(v).slice(0, 6));

export function normalizeFd(data) {
  const arr = Array.isArray(data?.matches) ? data.matches : [];
  const out = arr.map((m) => {
    const st = String(m?.status || '');
    const state = ['IN_PLAY', 'PAUSED', 'LIVE'].includes(st) ? 'in' : ['FINISHED', 'AWARDED'].includes(st) ? 'post' : 'pre';
    const side = (t, sc) => ({ name: str(t?.name || t?.shortName, 80), abbr: str(t?.tla, 8), logo: logoOk(t?.crest) ? t.crest : '', score: state === 'pre' ? '' : num(sc), winner: false });
    const h = side(m?.homeTeam, m?.score?.fullTime?.home);
    const a = side(m?.awayTeam, m?.score?.fullTime?.away);
    if (state === 'post' && h.score !== '' && a.score !== '') {
      h.winner = Number(h.score) > Number(a.score);
      a.winner = Number(a.score) > Number(h.score);
    }
    return { id: str(String(m?.id ?? ''), 30), date: str(m?.utcDate, 40), state, detail: state === 'in' ? (m?.minute ? `${m.minute}'` : 'LIVE') : state === 'post' ? 'FT' : '', clock: m?.minute ? `${m.minute}'` : '', venue: '', home: h, away: a };
  }).filter(m => m.home.name && m.away.name);
  const order = { in: 0, pre: 1, post: 2 };
  return out.sort((x, y) => order[x.state] - order[y.state] || x.date.localeCompare(y.date));
}

export function normalizeFdTable(data) {
  const rows = data?.standings?.[0]?.table || [];
  return rows.map(r => ({ rank: Number(r.position) || 0, team: str(r.team?.name, 80), logo: logoOk(r.team?.crest) ? r.team.crest : '', played: num(r.playedGames), wins: num(r.won), draws: num(r.draw), losses: num(r.lost), diff: num(r.goalDifference), points: num(r.points), gf: num(r.goalsFor), ga: num(r.goalsAgainst) })).filter(r => r.team);
}

export function normalizeTsdb(data) {
  const arr = Array.isArray(data?.events) ? data.events : [];
  const out = arr.map((e) => {
    const stt = String(e?.strStatus || '').toLowerCase();
    const hs = e?.intHomeScore;
    const hasScore = hs !== null && hs !== undefined && hs !== '';
    const done = /finished|^ft$|aet|pen|after/.test(stt);
    const state = done ? 'post' : (hasScore && stt && !/not started|^ns$|postponed/.test(stt)) ? 'in' : 'pre';
    let ts = String(e?.strTimestamp || '');
    if (ts && !/[zZ]|[+-]\d\d:?\d\d$/.test(ts)) {
      ts += 'Z';
    }
    const side = (n, b, sc) => ({ name: str(n, 80), abbr: '', logo: logoOk(b) ? b : '', score: state === 'pre' ? '' : num(sc), winner: false });
    const h = side(e?.strHomeTeam, e?.strHomeTeamBadge, e?.intHomeScore);
    const a = side(e?.strAwayTeam, e?.strAwayTeamBadge, e?.intAwayScore);
    if (state === 'post' && h.score !== '' && a.score !== '') {
      h.winner = Number(h.score) > Number(a.score);
      a.winner = Number(a.score) > Number(h.score);
    }
    return { id: str(String(e?.idEvent ?? ''), 30), date: str(ts, 40), state, detail: state === 'post' ? 'FT' : state === 'in' ? str(e?.strStatus, 20) : '', clock: '', venue: str(e?.strVenue, 80), home: h, away: a };
  }).filter(m => m.home.name && m.away.name);
  const order = { in: 0, pre: 1, post: 2 };
  return out.sort((x, y) => order[x.state] - order[y.state] || x.date.localeCompare(y.date));
}

async function upstreamText(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!res.ok) {
      throw new Error(`upstream_${res.status}`);
    }
    return await res.text();
  }
  finally {
    clearTimeout(timer);
  }
}

async function upstream(url, headers = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json', ...headers } });
    if (!res.ok) {
      throw new Error(`upstream_${res.status}`);
    }
    return await res.json();
  }
  finally {
    clearTimeout(timer);
  }
}


// ---------------------------------------------------------------------------
const addDays = (d8, n) => {
  const d = new Date(Date.UTC(+d8.slice(0, 4), +d8.slice(4, 6) - 1, +d8.slice(6, 8) + n));
  return d.toISOString().slice(0, 10).replace(/-/g, '');
};

async function cached(key, ttl, ctx, producer) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const req = new Request(`https://dekrozo.com/__sports/${key}`);
  if (cache) {
    const hit = await cache.match(req);
    if (hit) {
      return await hit.json();
    }
  }
  const val = await producer();
  if (cache) {
    ctx.waitUntil(cache.put(req, new Response(JSON.stringify(val), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } })));
  }
  return val;
}

const RSS = [['BBC Sport', 'https://feeds.bbci.co.uk/sport/football/rss.xml'], ['The Guardian', 'https://www.theguardian.com/football/rss']];

const eventLeagueId = e => (String(e?.uid || '').match(/~l:(\d+)/) || [])[1] || '';
const resolveEvent = e => leagueInfo(eventLeagueId(e));
const localDay = (iso8601, tz) => new Date(new Date(iso8601).getTime() + tz * 60000).toISOString().slice(0, 10).replace(/-/g, '');

// One ESPN request returns every soccer match of one day (all countries).
export const tableOf = (ctx, key) => {
  const L = resolveLeague(key);
  return L?.path ? cached(`t/${key}`, 600, ctx, async () => normalizeTable(await upstream(`${BASE_V2}/${L.path}/standings`))).catch(() => []) : Promise.resolve([]);
};
export const soccerDay = (ctx, d8) => cached(`all/${d8}`, 45, ctx, async () => normalizeScores(await upstream(`${BASE}/soccer/all/scoreboard?dates=${d8}&limit=1000`), '', '', resolveEvent));
// college feeds list only ranked games unless asked for the whole division
const GROUPS = { ncaab: '&groups=50&limit=400', cfb: '&groups=80&limit=200' };
export const otherDay = (ctx, key, d8) => cached(`o/${key}/${d8}`, 45, ctx, async () => normalizeScores(await upstream(`${BASE}/${LEAGUES[key].path}/scoreboard?dates=${d8}${GROUPS[key] || ''}`), LEAGUES[key].name, key, null, false));

// Leagues ESPN does not cover (Albania, Croatia, Serbia) come from TheSportsDB (free test key): next + last events.
const TSDB_KEYS = Object.keys(LEAGUES).filter(k => LEAGUES[k].tsdb);
// kind: 'next' (upcoming 15) or 'past' (last 15). Each is cached on its own, so a day range that is only in the future costs half the requests.
// The free key allows about 30 requests a minute, and LIVE reads every league: so a copy stays fresh for 30 minutes, the last good copy
// is kept for a day and served when the budget is used up or TheSportsDB refuses (429), and after a refusal we wait 90 seconds.
// The free public key "123" is shared by everyone, and TheSportsDB limits it hard for Cloudflare's addresses.
// With a personal key (secret TSDB_KEY in Cloudflare) the limit is the account's own.
let tsKey = '123';
export function useTsdbKey(k) {
  const clean = String(k || '').replace(/\W/g, '');
  if (clean) {
    tsKey = clean;
  }
}
const TS_FRESH = 1800;
const TS_KEEP = 86400;
let tsCoolUntil = 0;
const tsCalls = [];
function tsBudget() {
  const now = Date.now();
  while (tsCalls.length && now - tsCalls[0] > 60000) {
    tsCalls.shift();
  }
  if (now < tsCoolUntil || tsCalls.length >= (tsKey === '123' ? 20 : 90)) {
    return false;
  }
  tsCalls.push(now);
  return true;
}
async function cacheGet(key) {
  if (typeof caches === 'undefined') {
    return null;
  }
  const hit = await caches.default.match(new Request(`https://dekrozo.com/__sports/${key}`));
  return hit ? hit.json() : null;
}
function cachePut(ctx, key, val, ttl) {
  if (typeof caches !== 'undefined') {
    ctx.waitUntil(caches.default.put(new Request(`https://dekrozo.com/__sports/${key}`), new Response(JSON.stringify(val), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } })));
  }
}
async function tsdbLeague(ctx, key, kind = 'next') {
  const L = LEAGUES[key];
  const k = `${kind}/${key}`;
  const fresh = await cacheGet(`ts/${k}`);
  if (fresh) {
    return fresh;
  }
  const stale = await cacheGet(`tsk/${k}`);
  if (!tsBudget()) {
    if (stale) {
      return stale;
    }
    throw new Error('upstream_busy');
  }
  try {
    const data = await upstream(`https://www.thesportsdb.com/api/v1/json/${tsKey}/events${kind === 'past' ? 'past' : 'next'}league.php?id=${L.tsdb}`);
    const val = normalizeTsdb(data).map(m => ({ ...m, id: `t${m.id}`, league: L.name, lid: key, country: L.c, pr: Math.max(0, PRIORITY.indexOf(key)) }));
    cachePut(ctx, `ts/${k}`, val, TS_FRESH);
    cachePut(ctx, `tsk/${k}`, val, TS_KEEP);
    return val;
  }
  catch (e) {
    if (/429/.test(String(e?.message || e))) {
      tsCoolUntil = Date.now() + 90000;
    }
    if (stale) {
      return stale;
    }
    throw e;
  }
}

// Health of each match source, for the public status page. Reuses the same caches as the pages, so it costs almost nothing.
export async function sportsHealth(env, ctx) {
  const d8 = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const probe = async (fn) => {
    const t0 = Date.now();
    try {
      const list = await fn();
      return { ok: true, n: Array.isArray(list) ? list.length : 0, ms: Date.now() - t0 };
    }
    catch (e) {
      return { ok: false, error: String(e?.message || e).slice(0, 100), ms: Date.now() - t0 };
    }
  };
  const [espn, nba, tsdb] = await Promise.all([
    probe(() => soccerDay(ctx, d8)),
    probe(() => otherDay(ctx, 'nba', d8)),
    probe(() => tsdbLeague(ctx, 'albania', 'next')),
  ]);
  return { espn, espnNba: nba, thesportsdb: tsdb, footballData: { ok: !!env.FOOTBALL_DATA_KEY, configured: !!env.FOOTBALL_DATA_KEY } };
}

async function fdBackup(env, key, d8) {
  if (!env.FOOTBALL_DATA_KEY || !FD[key]) {
    return null;
  }
  const list = normalizeFd(await upstream(`https://api.football-data.org/v4/competitions/${FD[key]}/matches?dateFrom=${iso(d8)}&dateTo=${iso(d8)}`, { 'X-Auth-Token': String(env.FOOTBALL_DATA_KEY) }));
  return list.length ? list.map(m => ({ ...m, league: LEAGUES[key].name, lid: key })) : null;
}

export async function handleSports(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const url = new URL(request.url);
  const key = url.searchParams.get('league') || 'all';
  const type = url.searchParams.get('type') || 'scores';
  const date = url.searchParams.get('date') || '';
  const span = Math.min(7, Math.max(1, Number(url.searchParams.get('span')) || 1));
  const isAll = key === 'all';
  const league = isAll ? { name: 'All', sport: 'football' } : (Object.hasOwn(LEAGUES, key) ? LEAGUES[key] : undefined);
  if (!league || !['scores', 'news', 'table'].includes(type) || (date && !/^\d{8}$/.test(date))) {
    return json({ error: 'invalid_input' }, 400);
  }
  const out = body => new Response(JSON.stringify({ league: league.name, ...body, at: Date.now() }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const tried = [];

  if (type === 'scores') {
    const d1 = date || today();
    const d2 = addDays(d1, span - 1);
    const tz = clampN(Math.round(Number(url.searchParams.get('tz')) || 0), -840, 840);
    const football = isAll || league.sport === 'football';
    let matches = [];
    let failed = 0;
    let total = 0;
    if (football) {
      // fetch one extra day on each side so the user's local day is complete, then cut by local date
      const days = [];
      for (let d = addDays(d1, -1); d <= addDays(d2, 1); d = addDays(d, 1)) {
        days.push(d);
      }
      total += days.length;
      const settled = await Promise.allSettled(days.map(d => soccerDay(ctx, d)));
      const seen = new Set();
      settled.forEach((r, n) => {
        if (r.status !== 'fulfilled') {
          failed += 1;
          tried.push(`espn(${days[n]}):${String(r.reason?.message || 'error').slice(0, 30)}`);
          return;
        }
        for (const m of r.value) {
          const ld = localDay(m.date, tz);
          if (ld < d1 || ld > d2 || seen.has(m.id) || (!isAll && m.lid !== key)) {
            continue;
          }
          seen.add(m.id);
          matches.push(m);
        }
      });
      const ts = (isAll ? TSDB_KEYS : (league.tsdb ? [key] : []));
      if (ts.length) {
        const todayL = localDay(new Date().toISOString(), tz);
        const kinds = [...(d2 >= todayL ? ['next'] : []), ...(d1 <= todayL ? ['past'] : [])];
        const jobs = ts.flatMap(k => kinds.map(kind => [k, kind]));
        total += jobs.length;
        const tr = await Promise.allSettled(jobs.map(([k, kind]) => tsdbLeague(ctx, k, kind)));
        tr.forEach((r, n) => {
          if (r.status !== 'fulfilled') {
            failed += 1;
            tried.push(`tsdb(${jobs[n][0]}):${String(r.reason?.message || 'error').slice(0, 30)}`);
            return;
          }
          for (const m of r.value) {
            const ld = localDay(m.date, tz);
            if (ld >= d1 && ld <= d2 && !seen.has(m.id)) {
              seen.add(m.id);
              matches.push(m);
            }
          }
        });
      }
      if (!isAll && !matches.length && FD[key]) {
        try {
          const b = await fdBackup(env, key, d1);
          if (b) {
            matches = b;
          }
        }
        catch (e) {
          tried.push(`football-data:${String(e?.message || 'error').slice(0, 30)}`);
        }
      }
    }
    else {
      const days = [];
      for (let d = addDays(d1, -1); d <= addDays(d2, 1); d = addDays(d, 1)) {
        days.push(d);
      }
      total += days.length;
      const seen = new Set();
      (await Promise.allSettled(days.map(d => otherDay(ctx, key, d)))).forEach((r, n) => {
        if (r.status !== 'fulfilled') {
          failed += 1;
          tried.push(`espn(${days[n]}):${String(r.reason?.message || 'error').slice(0, 30)}`);
          return;
        }
        for (const m of r.value) {
          const ld = localDay(m.date, tz);
          if (ld >= d1 && ld <= d2 && !seen.has(m.id)) {
            seen.add(m.id);
            matches.push({ ...m, country: league.c, pr: 0 });
          }
        }
      });
    }
    if (failed === total && matches.length === 0) {
      return json({ error: 'upstream', tried: tried.slice(0, 6) }, 502);
    }
    matches.sort((x, y) => x.date.localeCompare(y.date));
    return out({ matches: matches.slice(0, 1500), source: 'espn', span, failed });
  }

  if (type === 'news') {
    const ids = (isAll ? NEWS_LIST : [key]).filter(id => LEAGUES[id].path);
    const jobs = ids.map(id => cached(`n/${id}`, 600, ctx, async () => normalizeNews(await upstream(`${BASE}/${LEAGUES[id].path}/news?limit=30`).catch(() => upstream(`${BASE}/${LEAGUES[id].path}/news`)))));
    if (isAll || league.sport === 'football') {
      for (const [name, feed] of RSS) {
        jobs.push(cached(`rss/${name}`, 600, ctx, async () => normalizeRss(await upstreamText(feed), name)));
      }
    }
    const settled = await Promise.allSettled(jobs);
    const seen = new Set();
    const list = [];
    for (const r of settled) {
      if (r.status !== 'fulfilled') {
        tried.push(`news:${String(r.reason?.message || 'error').slice(0, 30)}`);
        continue;
      }
      for (const a of r.value) {
        const k = a.title.toLowerCase().replace(/[^a-z0-9]+/g, '');
        if (!seen.has(k)) {
          seen.add(k);
          list.push(a);
        }
      }
    }
    if (!list.length && tried.length) {
      return json({ error: 'upstream', tried: tried.slice(0, 6) }, 502);
    }
    list.sort((x, y) => y.published.localeCompare(x.published));
    return out({ articles: list.slice(0, 60) });
  }

  // table
  if (isAll || !league.path) {
    return out({ rows: [] });
  }
  try {
    const rows = await cached(`t/${key}`, 600, ctx, async () => normalizeTable(await upstream(`${BASE_V2}/${league.path}/standings`)));
    if (rows.length || !FD[key] || !env.FOOTBALL_DATA_KEY) {
      return out({ rows, source: 'espn' });
    }
  }
  catch (e) {
    tried.push(`espn:${String(e?.message || 'error').slice(0, 30)}`);
  }
  if (FD[key] && env.FOOTBALL_DATA_KEY) {
    try {
      return out({ rows: normalizeFdTable(await upstream(`https://api.football-data.org/v4/competitions/${FD[key]}/standings`, { 'X-Auth-Token': String(env.FOOTBALL_DATA_KEY) })), source: 'football-data' });
    }
    catch (e) {
      tried.push(`football-data:${String(e?.message || 'error').slice(0, 30)}`);
    }
  }
  return json({ error: 'upstream', tried }, 502);
}

// ---------------------------------------------------------------------------
// Match details (ESPN summary) and AI outlook.
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const toNum = v => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
const norm = n => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\b(fc|cf|afc|sc|ac|as|ss|us|club|de|the|calcio|sk|fk|ud|cd)\b/g, ' ').replace(/\s+/g, ' ').trim();
export function findRow(rows, name) {
  const n = norm(name);
  if (!n) {
    return null;
  }
  return rows.find(r => norm(r.team) === n) || rows.find((r) => {
    const m = norm(r.team);
    return m.length >= 4 && n.length >= 4 && (m.includes(n) || n.includes(m));
  }) || null;
}

export function normalizeSummary(raw) {
  const comp = raw?.header?.competitions?.[0] || {};
  const comps = comp.competitors || [];
  const side = (ha) => {
    const c = comps.find(x => x.homeAway === ha);
    if (!c) {
      return null;
    }
    const sc = c.score && typeof c.score === 'object' ? (c.score.displayValue ?? c.score.value) : c.score;
    return { id: str(String(c.team?.id ?? ''), 20), name: str(c.team?.displayName || c.team?.name, 80), logo: logoOk(c.team?.logos?.[0]?.href) ? c.team.logos[0].href : '', score: sc === undefined || sc === null ? '' : str(String(sc), 6) };
  };
  const home = side('home');
  const away = side('away');
  const st = comp.status?.type || {};
  const status = { state: str(st.state, 10), detail: str(st.detail || st.description, 60), clock: str(comp.status?.displayClock, 12) };
  const nameOf = id => (home && id === home.id ? home.name : away && id === away.id ? away.name : '');

  const teams = raw?.boxscore?.teams || [];
  const tHome = teams.find(t => t.homeAway === 'home') || teams.find(t => home && String(t.team?.id) === home.id);
  const tAway = teams.find(t => t.homeAway === 'away') || teams.find(t => away && String(t.team?.id) === away.id);
  const statOf = (t, name) => {
    const x = (t?.statistics || []).find(y => y.name === name);
    return x ? str(String(x.displayValue ?? x.value ?? ''), 10) : '';
  };
  const WANT = [['possessionPct', 'possession'], ['totalShots', 'shots'], ['shotsOnTarget', 'shotsOnTarget'], ['wonCorners', 'corners'], ['foulsCommitted', 'fouls'], ['yellowCards', 'yellow'], ['redCards', 'red'], ['saves', 'saves']];
  const stats = WANT.map(([n, label]) => ({ label, home: statOf(tHome, n), away: statOf(tAway, n) })).filter(r => r.home !== '' || r.away !== '');

  const formOf = (id) => {
    const f = (raw?.lastFiveGames || raw?.boxscore?.form || []).find(x => String(x.team?.id) === id);
    const ev = Array.isArray(f?.events) ? f.events : [];
    return ev.map(e => ({ date: str(e.gameDate, 30), opp: str(e.opponent?.displayName || e.opponent?.name || e.opponent?.abbreviation, 60), score: str(String(e.score ?? ''), 10), res: ['W', 'D', 'L'].includes(e.gameResult) ? e.gameResult : (e.gameResult === 'T' ? 'D' : ''), home: e.atVs !== '@', comp: str(e.leagueName || e.leagueAbbreviation, 40) })).filter(e => e.res).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  };
  const form = { home: home ? formOf(home.id) : [], away: away ? formOf(away.id) : [] };

  const events = (Array.isArray(raw?.keyEvents) ? raw.keyEvents : []).map(e => ({
    min: str(e.clock?.displayValue, 10),
    kind: str(String(e.type?.text || e.type?.type || ''), 30).toLowerCase(),
    text: str(e.text || e.shortText, 160),
    team: nameOf(String(e.team?.id ?? '')),
    goal: !!e.scoringPlay,
  })).filter(e => (e.text || e.kind) && !/delay|end-regular|end regular/.test(e.kind)).slice(0, 80);

  const lineOf = (ha) => {
    const r = (raw?.rosters || []).find(x => x.homeAway === ha);
    if (!r) {
      return null;
    }
    const players = (Array.isArray(r.roster) ? r.roster : []).map(p => ({ n: str(String(p.jersey ?? ''), 4), name: str(p.athlete?.displayName || p.athlete?.fullName, 60), pos: str(p.position?.abbreviation, 6), starter: !!p.starter })).filter(p => p.name);
    return { formation: str(typeof r.formation === 'object' ? (r.formation?.summary || r.formation?.name) : r.formation, 12), starters: players.filter(p => p.starter), subs: players.filter(p => !p.starter).slice(0, 12) };
  };
  const lineups = { home: lineOf('home'), away: lineOf('away') };
  if (!lineups.home?.starters?.length && !lineups.away?.starters?.length) {
    lineups.home = null;
    lineups.away = null;
  }

  const ss = (Array.isArray(raw?.seasonseries) ? raw.seasonseries : []).find(x => x.type === 'head-to-head') || (raw?.seasonseries || [])[0];
  const h2h = (Array.isArray(ss?.events) ? ss.events : []).map((e) => {
    const cs = e.competitors || [];
    const ch = cs.find(c => c.homeAway === 'home');
    const ca = cs.find(c => c.homeAway === 'away');
    const hs = toNum(ch?.score);
    const as = toNum(ca?.score);
    const hn = str(ch?.team?.displayName, 60);
    const an = str(ca?.team?.displayName, 60);
    let res = '';
    if (hs !== null && as !== null && home) {
      const mine = hn === home.name ? hs - as : an === home.name ? as - hs : null;
      res = mine === null ? '' : mine > 0 ? 'W' : mine < 0 ? 'L' : 'D';
    }
    return { date: str(e.date, 30), res, score: hs !== null && as !== null ? `${hn} ${hs}-${as} ${an}` : '', comp: str(e.competitionName, 40) };
  }).filter(e => e.score).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const h2hText = str(ss?.summary, 80);
  // play-by-play text from the match feed, newest first
  const commentary = (Array.isArray(raw?.commentary) ? raw.commentary : []).map(c => ({
    min: str(c?.time?.displayValue, 12),
    text: str(c?.text, 300),
    kind: str(c?.play?.type?.type, 30),
    goal: c?.play?.scoringPlay === true || /^goal/i.test(str(c?.play?.type?.type, 30)),
  })).filter(c => c.text).reverse().slice(0, 80);

  // bookmaker moneyline (American odds) -> decimal + implied probabilities without margin
  let odds = null;
  const ml = moneyline(raw?.odds);
  if (ml) {
    const d = ml.dec;
    const raws = d.map(x => 1 / x);
    const sum = raws[0] + raws[1] + raws[2];
    const pct = raws.map(x => Math.round(x / sum * 100));
    pct[1] = 100 - pct[0] - pct[2];
    odds = { provider: ml.provider, decimal: { home: r2(d[0]), draw: r2(d[1]), away: r2(d[2]) }, implied: { home: pct[0], draw: pct[1], away: pct[2] }, overUnder: ml.overUnder };
  }

  const gi = raw?.gameInfo || {};
  const info = { venue: str(gi.venue?.fullName, 80), city: str(gi.venue?.address?.city, 60), attendance: toNum(gi.attendance), referee: str(gi.officials?.[0]?.displayName || gi.officials?.[0]?.fullName, 60) };
  return { home, away, status, stats, form, events, commentary, lineups, h2h, h2hText, odds, info, has: { commentary: commentary.length > 0, stats: stats.length > 0, form: form.home.length > 0 || form.away.length > 0, events: events.length > 0, lineups: !!lineups.home, h2h: h2h.length > 0, odds: !!odds } };
}

export function poissonOutcome(lh, la) {
  const f = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  const p = (l, k) => Math.exp(-l) * l ** k / f[k];
  let H = 0;
  let D = 0;
  let A = 0;
  const cells = [];
  const best = { h: { p: -1, s: '1-0' }, d: { p: -1, s: '1-1' }, a: { p: -1, s: '0-1' } };
  for (let i = 0; i <= 9; i++) {
    for (let j = 0; j <= 9; j++) {
      const q = p(lh, i) * p(la, j);
      const k = i > j ? 'h' : i === j ? 'd' : 'a';
      if (k === 'h') {
        H += q;
      }
      else if (k === 'd') {
        D += q;
      }
      else {
        A += q;
      }
      if (q > best[k].p) {
        best[k] = { p: q, s: `${i}-${j}` };
      }
      cells.push({ s: `${i}-${j}`, p: q });
    }
  }
  const t = H + D + A;
  const home = Math.round(H / t * 100);
  const away = Math.round(A / t * 100);
  const draw = 100 - home - away;
  const lead = home >= away && home >= draw ? 'h' : away >= home && away >= draw ? 'a' : 'd';
  const top = cells.sort((x, y) => y.p - x.p).slice(0, 3).map(c => ({ s: c.s, p: Math.round(c.p / t * 1000) / 10 }));
  return { home, draw, away, score: best[lead].s, by: { h: best.h.s, d: best.d.s, a: best.a.s }, top };
}

export function buildModel(hRow, aRow, rows, hPts, aPts) {
  const pl = r => Number(r?.played) || 0;
  const hasG = r => pl(r) > 0 && toNum(r.gf) !== null && toNum(r.ga) !== null;
  const withG = rows.filter(hasG);
  const avg = withG.length >= 6 ? withG.reduce((s, r) => s + Number(r.gf), 0) / withG.reduce((s, r) => s + pl(r), 0) : 1.35;
  let lh;
  let la;
  let basis = 'default';
  if (hasG(hRow) && hasG(aRow)) {
    const wh = pl(hRow) / (pl(hRow) + 6);
    const wa = pl(aRow) / (pl(aRow) + 6);
    const att = (r, w) => 1 + w * (Number(r.gf) / pl(r) / avg - 1);
    const def = (r, w) => 1 + w * (Number(r.ga) / pl(r) / avg - 1);
    lh = avg * 1.12 * att(hRow, wh) * def(aRow, wa);
    la = avg * 0.9 * att(aRow, wa) * def(hRow, wh);
    basis = 'goals';
  }
  else {
    const strength = (r) => {
      const n = pl(r);
      return n ? Number(r.points) / n + 0.45 * ((Number(r.diff) || 0) / n) : 1.35;
    };
    const d = clampN(strength(hRow) + 0.25 - strength(aRow), -2.5, 2.5);
    lh = avg * 1.08 * Math.exp(0.18 * d);
    la = avg * 0.92 * Math.exp(-0.18 * d);
    basis = hRow || aRow ? 'points' : 'default';
  }
  const fm = p => (p === null ? 1 : 1 + 0.1 * ((p / 15) * 2 - 1));
  lh = clampN(lh * fm(hPts), 0.3, 3.8);
  la = clampN(la * fm(aPts), 0.3, 3.4);
  return { lh: Math.round(lh * 100) / 100, la: Math.round(la * 100) / 100, basis, avg: Math.round(avg * 100) / 100, ...poissonOutcome(lh, la) };
}

const scoreOf = (c) => {
  const sc = c?.score;
  const v = sc && typeof sc === 'object' ? (sc.displayValue ?? sc.value) : sc;
  return toNum(v);
};

export function parseForm(data, teamId, otherId) {
  const events = Array.isArray(data?.events) ? data.events : [];
  const rows = [];
  for (const e of events) {
    const comp = e?.competitions?.[0];
    if (!comp?.status?.type?.completed) {
      continue;
    }
    const cs = comp.competitors || [];
    const me = cs.find(c => String(c?.team?.id) === String(teamId));
    const op = cs.find(c => c !== me);
    const a = scoreOf(me);
    const b = scoreOf(op);
    if (!me || !op || a === null || b === null) {
      continue;
    }
    rows.push({ date: str(e.date || comp.date, 30), opp: str(op.team?.displayName || op.team?.name || op.team?.shortDisplayName, 60), oppId: String(op.team?.id ?? ''), score: `${a}-${b}`, res: a > b ? 'W' : a < b ? 'L' : 'D', home: me.homeAway === 'home' });
  }
  rows.sort((x, y) => y.date.localeCompare(x.date));
  return { last: rows.slice(0, 5).map(({ oppId, ...r }) => r), h2h: rows.filter(r => otherId && r.oppId === String(otherId)).slice(0, 5).map(({ oppId, ...r }) => r) };
}

const formPts = list => (list && list.length ? list.reduce((s, x) => s + (x.res === 'W' ? 3 : x.res === 'D' ? 1 : 0), 0) * (5 / list.length) : null);
const formStr = list => (list || []).map(x => x.res).join('');

export function narrative(lang, c) {
  const en = lang === 'en';
  const f = [];
  const rowLine = (name, r) => {
    if (!r) {
      return null;
    }
    const g = toNum(r.gf) !== null ? (en ? `, goals ${r.gf}-${r.ga}` : `, gola ${r.gf}-${r.ga}`) : '';
    return en ? `${name}: #${r.rank} in the table with ${r.points} pts from ${r.played} games${g}.` : `${name}: #${r.rank} në tabelë me ${r.points} pikë nga ${r.played} ndeshje${g}.`;
  };
  for (const l of [rowLine(c.home, c.hRow), rowLine(c.away, c.aRow)]) {
    if (l) {
      f.push(l);
    }
  }
  if (c.hForm?.length) {
    f.push(en ? `${c.home} last ${c.hForm.length}: ${formStr(c.hForm)} (${formPts(c.hForm).toFixed(0)}/15 pts pace).` : `${c.home}, ${c.hForm.length} të fundit: ${formStr(c.hForm)} (ritëm ${formPts(c.hForm).toFixed(0)}/15 pikë).`);
  }
  if (c.aForm?.length) {
    f.push(en ? `${c.away} last ${c.aForm.length}: ${formStr(c.aForm)} (${formPts(c.aForm).toFixed(0)}/15 pts pace).` : `${c.away}, ${c.aForm.length} të fundit: ${formStr(c.aForm)} (ritëm ${formPts(c.aForm).toFixed(0)}/15 pikë).`);
  }
  if (c.h2h?.length) {
    f.push(en ? `Recent meetings: ${c.h2h.slice(0, 3).map(x => x.score).join('; ')}.` : `Takimet e fundit: ${c.h2h.slice(0, 3).map(x => x.score).join('; ')}.`);
  }
  if (c.h2hText) {
    f.push(en ? `Season series: ${c.h2hText}.` : `Seria e sezonit: ${c.h2hText}.`);
  }
  if (c.market) {
    const i = c.market.implied;
    const d = c.market.decimal;
    f.push(en ? `Bookmaker odds (${c.market.provider}) ${d.home} / ${d.draw} / ${d.away} imply ${i.home}% / ${i.draw}% / ${i.away}% (margin removed).` : `Kuotat e bookmaker-it (${c.market.provider}) ${d.home} / ${d.draw} / ${d.away} nënkuptojnë ${i.home}% / ${i.draw}% / ${i.away}% (pa marzhin).`);
  }
  f.push(en ? `Model expects about ${c.model.lh} - ${c.model.la} goals.` : `Modeli pret rreth ${c.model.lh} - ${c.model.la} gola.`);
  const p = c.probs;
  const lead = p.home >= p.away && p.home >= p.draw ? c.home : p.away >= p.home && p.away >= p.draw ? c.away : null;
  const pct = lead === c.home ? p.home : lead === c.away ? p.away : p.draw;
  const sum = lead
    ? (en ? `${lead} are slightly favoured (${pct}%), most likely ${c.score}.` : `${lead} janë favorit i lehtë (${pct}%), rezultati më i mundshëm ${c.score}.`)
    : (en ? `A draw is the single most likely outcome (${pct}%).` : `Barazimi është rezultati më i mundshëm (${pct}%).`);
  const basis = c.model.basis === 'goals' ? (en ? `Based on goals scored/conceded, home advantage and recent form${c.market ? ', blended with bookmaker market odds' : ''}.` : `Bazuar te golat e shënuar/pësuar, avantazhi i shtëpisë dhe forma e fundit${c.market ? ', të përzier me kuotat e tregut' : ''}.`) : (en ? 'Table data is limited, so this is a rough estimate.' : 'Të dhënat e tabelës janë të kufizuara, ky është vlerësim i përafërt.');
  return { summary: `${sum} ${basis}`, factors: f.slice(0, 9) };
}

async function underLimit(env, email) {
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS predict_log (email TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (email, day))').run();
    const day = new Date().toISOString().slice(0, 10);
    const row = await env.DB.prepare('SELECT n FROM predict_log WHERE email = ? AND day = ?').bind(email, day).first();
    if (row && row.n >= 25) {
      return false;
    }
    await env.DB.prepare('INSERT INTO predict_log (email, day, n) VALUES (?, ?, 1) ON CONFLICT(email, day) DO UPDATE SET n = n + 1').bind(email, day).run();
  }
  catch {}
  return true;
}

function aiPrompt(lang, ctx) {
  const sq = lang !== 'en';
  return `You are a sharp football analyst inside the Dekrozo website. Write in ${sq ? 'Albanian (shqip)' : 'English'}.
You receive real data: league-table stats (including goals for/against), recent form, recent head-to-head, line-ups when available, and a statistical model baseline with expected goals.
Write a specific analysis of 4-6 sentences that cites the actual numbers given (positions, points, goals, form strings, head-to-head). You may add well-known facts about the clubs (style of play, history, rivalry) from your general knowledge only if you are confident, and say they are general knowledge. Mention clearly what is unknown (injuries, suspensions, news). Never claim certainty, never give betting advice.
Choose a realistic scoreline: avoid defaulting to 1-1 unless a draw is clearly the most likely outcome.
Reply with ONE JSON object and nothing else:
{"home_pct":int,"draw_pct":int,"away_pct":int,"score":"H-A","confidence":"low|medium|high","summary":"4-6 sentences","factors":["short point citing data","..."]}
Percentages must sum to 100. Max 6 factors.

DATA:
${JSON.stringify(ctx)}`;
}

function extractJson(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) {
    return null;
  }
  try {
    return JSON.parse(m[0]);
  }
  catch {
    return null;
  }
}

const getSummary = (ctx, key, event) => cached(`sum/${key}/${event}`, 30, ctx, async () => normalizeSummary(await upstream(`${BASE}/${resolveLeague(key).path}/summary?event=${event}`)));

export async function handleMatch(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const url = new URL(request.url);
  const key = url.searchParams.get('league') || '';
  const event = url.searchParams.get('event') || '';
  if (!resolveLeague(key) || !/^\d{1,12}$/.test(event)) {
    return json({ error: 'invalid_input' }, 400);
  }
  try {
    const d = await getSummary(ctx, key, event);
    return new Response(JSON.stringify(d), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  catch (e) {
    return json({ error: 'upstream', tried: [`espn-summary:${String(e?.message || 'error').slice(0, 30)}`] }, 502);
  }
}

export async function handlePredict(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  let body;
  try {
    body = await request.json();
  }
  catch {
    return json({ error: 'invalid_input' }, 400);
  }
  const L = resolveLeague(String(body?.league || ''));
  const home = str(body?.home, 80).trim();
  const away = str(body?.away, 80).trim();
  const lang = body?.lang === 'en' ? 'en' : 'sq';
  const date = /^\d{4}-\d{2}-\d{2}/.test(String(body?.date || '')) ? String(body.date).slice(0, 10) : '';
  const hid = /^\d{1,12}$/.test(String(body?.homeId || '')) ? String(body.homeId) : '';
  const aid = /^\d{1,12}$/.test(String(body?.awayId || '')) ? String(body.awayId) : '';
  const eid = /^\d{1,12}$/.test(String(body?.eventId || '')) ? String(body.eventId) : '';
  if (!L || L.sport !== 'football' || !home || !away) {
    return json({ error: 'invalid_input' }, 400);
  }
  // A prediction only makes sense BEFORE kick-off. Live and finished matches are refused (never answered from cache).
  const kickoff = Date.parse(String(body?.kickoff || ''));
  if ((body?.state && body.state !== 'pre') || (Number.isFinite(kickoff) && kickoff <= Date.now())) {
    return json({ error: 'match_started' }, 409);
  }
  if (eid) {
    const s0 = await getSummary(ctx, body.league, eid).catch(() => null);
    if (s0?.status?.state && s0.status.state !== 'pre') {
      return json({ error: 'match_started', state: s0.status.state, score: s0.home && s0.away ? `${s0.home.score}-${s0.away.score}` : '' }, 409);
    }
  }
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const ckey = new Request(`https://dekrozo.com/__predict/v2/${lang}/${body.league}/${eid || date}/${encodeURIComponent(norm(home))}/${encodeURIComponent(norm(away))}`);
  if (cache) {
    const hit = await cache.match(ckey);
    if (hit) {
      return new Response(hit.body, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
  }
  if (!(await underLimit(env, session.email))) {
    return json({ error: 'limit' }, 429);
  }

  const [tableR, sum] = await Promise.all([
    L.path ? cached(`t/${body.league}`, 600, ctx, async () => normalizeTable(await upstream(`${BASE_V2}/${L.path}/standings`))).catch(() => []) : [],
    eid ? getSummary(ctx, body.league, eid).catch(() => null) : null,
  ]);
  const rows = Array.isArray(tableR) ? tableR : [];
  let hForm = sum?.form?.home?.length ? sum.form.home : null;
  let aForm = sum?.form?.away?.length ? sum.form.away : null;
  let h2h = sum?.h2h?.length ? sum.h2h : null;
  if (L.path && ((!hForm && hid) || (!aForm && aid) || !h2h)) {
    const [sh, sa] = await Promise.all([
      !hForm && hid ? upstream(`${BASE}/${L.path}/teams/${hid}/schedule`).then(d => parseForm(d, hid, aid)).catch(() => null) : null,
      !aForm && aid ? upstream(`${BASE}/${L.path}/teams/${aid}/schedule`).then(d => parseForm(d, aid, hid)).catch(() => null) : null,
    ]);
    hForm = hForm || sh?.last || null;
    aForm = aForm || sa?.last || null;
    h2h = h2h || (sh?.h2h?.length ? sh.h2h.map(x => ({ date: x.date, res: x.res, score: `${home} ${x.score} ${x.opp}`, comp: '' })) : null) || (sa?.h2h?.length ? sa.h2h.map(x => ({ date: x.date, res: '', score: `${away} ${x.score} ${x.opp}`, comp: '' })) : null);
  }
  const hr = findRow(rows, home);
  const ar = findRow(rows, away);
  const model = buildModel(hr, ar, rows, formPts(hForm), formPts(aForm));
  const brief = r => (r ? { position: r.rank, played: r.played, wins: r.wins, draws: r.draws, losses: r.losses, goals_for: r.gf, goals_against: r.ga, goal_diff: r.diff, points: r.points } : null);
  const context = {
    league: L.name,
    date,
    home: { name: home, table: brief(hr), recent_results: hForm ? hForm.map(x => `${x.res} ${x.score} vs ${x.opp}`) : null },
    away: { name: away, table: brief(ar), recent_results: aForm ? aForm.map(x => `${x.res} ${x.score} vs ${x.opp}`) : null },
    head_to_head: h2h ? h2h.map(x => x.score) : null,
    lineups_available: !!sum?.has?.lineups,
    bookmaker_implied_pct: sum?.odds ? { home: sum.odds.implied.home, draw: sum.odds.implied.draw, away: sum.odds.implied.away, source: sum.odds.provider } : null,
    statistical_model: { expected_goals_home: model.lh, expected_goals_away: model.la, home_pct: model.home, draw_pct: model.draw, away_pct: model.away, top_scorelines: model.top },
  };

  let ai = null;
  let mode = 'none';
  const am = aiMode(env);
  if (am !== 'none') {
    const system = aiPrompt(lang, context);
    const messages = [{ role: 'user', content: 'Analyse this match and answer with the JSON.' }];
    const attempts = [];
    if (am === 'anthropic') {
      attempts.push(['anthropic', () => callAnthropic(env, system, messages, 900)]);
    }
    if (env.AI && typeof env.AI.run === 'function') {
      attempts.push(['workers-ai', () => callWorkersAi(env, '@cf/meta/llama-3.3-70b-instruct-fp8-fast', system, messages, 900)]);
      attempts.push(['workers-ai', () => callWorkersAi(env, '@cf/meta/llama-3.1-8b-instruct', system, messages, 900)]);
    }
    for (const [name, run] of attempts) {
      try {
        const j = extractJson(await run());
        if (j && Number.isFinite(Number(j.home_pct)) && Number.isFinite(Number(j.draw_pct)) && Number.isFinite(Number(j.away_pct))) {
          ai = j;
          mode = name;
          break;
        }
      }
      catch {}
    }
  }

  const mk = sum?.odds?.implied || null;
  // blend: model + bookmaker market (+ AI as a modest third opinion)
  const wM = mk ? 0.35 : 0.6;
  const wK = mk ? 0.45 : 0;
  const wA = ai ? (mk ? 0.2 : 0.4) : 0;
  const norm3 = wM + wK + wA;
  const aiP = ai ? (() => {
    const a = [clampN(Number(ai.home_pct), 0, 100), clampN(Number(ai.draw_pct), 0, 100), clampN(Number(ai.away_pct), 0, 100)];
    const sm = a[0] + a[1] + a[2] || 1;
    return { home: a[0] / sm * 100, draw: a[1] / sm * 100, away: a[2] / sm * 100 };
  })() : null;
  const mix = k => (model[k] * wM + (mk ? mk[k] * wK : 0) + (aiP ? aiP[k] * wA : 0)) / norm3;
  const hh0 = Math.round(mix('home'));
  const aa0 = Math.round(mix('away'));
  let probs = { home: hh0, draw: 100 - hh0 - aa0, away: aa0 };
  const lead = probs.home >= probs.away && probs.home >= probs.draw ? 'h' : probs.away >= probs.home && probs.away >= probs.draw ? 'a' : 'd';
  let score = model.by[lead];
  const sm = ai ? String(ai.score || '').match(/^(\d{1,2})\s*[-:]\s*(\d{1,2})$/) : null;
  if (sm) {
    const x = +sm[1];
    const y = +sm[2];
    if ((lead === 'h' && x > y) || (lead === 'a' && y > x) || (lead === 'd' && x === y)) {
      score = `${x}-${y}`;
    }
  }
  const nar = narrative(lang, { home, away, hRow: hr, aRow: ar, hForm, aForm, h2h, h2hText: sum?.h2hText || '', market: sum?.odds || null, model, probs, score });
  const result = {
    home,
    away,
    probs,
    score,
    top: model.top,
    xg: { home: model.lh, away: model.la },
    confidence: ['low', 'medium', 'high'].includes(ai?.confidence) ? ai.confidence : (model.basis === 'goals' && hForm && aForm ? 'medium' : 'low'),
    summary: str(ai?.summary, 1200) || nar.summary,
    factors: (Array.isArray(ai?.factors) && ai.factors.length ? ai.factors.slice(0, 6).map(x => str(x, 200)).filter(Boolean) : nar.factors),
    facts: nar.factors,
    form: { home: hForm || [], away: aForm || [] },
    h2h: h2h || [],
    table: { home: brief(hr), away: brief(ar) },
    market: sum?.odds || null,
    data: { table: !!(hr && ar), goals: model.basis === 'goals', form: !!(hForm && aForm), h2h: !!h2h, lineups: !!sum?.has?.lineups, odds: !!sum?.odds },
    ai: mode,
  };
  const text = JSON.stringify(result);
  if (cache) {
    ctx.waitUntil(cache.put(ckey, new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=1800' } })));
  }
  return new Response(text, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

// ---------------------------------------------------------------------------
// Tennis (ESPN): tournaments -> groupings -> matches. ESPN has no bookmaker odds for tennis, so these cards carry scores only.
export function normalizeTennis(data) {
  const out = [];
  for (const ev of Array.isArray(data?.events) ? data.events : []) {
    for (const g of Array.isArray(ev?.groupings) ? ev.groupings : []) {
      for (const c of Array.isArray(g?.competitions) ? g.competitions : []) {
        const list = Array.isArray(c?.competitors) ? c.competitors : [];
        const a = list.find(x => x.homeAway === 'home') || list[0];
        const b = list.find(x => x.homeAway === 'away') || list[1];
        if (!a || !b) {
          continue;
        }
        const state = ['pre', 'in', 'post'].includes(c?.status?.type?.state) ? c.status.type.state : 'pre';
        const side = (x) => {
          const sets = (Array.isArray(x.linescores) ? x.linescores : []).filter(l => l?.winner === true).length;
          return { id: str(String(x.id ?? ''), 20), name: str(x.athlete?.displayName || x.team?.displayName, 80), abbr: str(x.athlete?.shortName, 20), logo: logoOk(x.athlete?.flag?.href) ? x.athlete.flag.href : '', score: state === 'pre' ? '' : String(sets), winner: x.winner === true };
        };
        const sa = a.linescores || [];
        const sb = b.linescores || [];
        const games = sa.map((l, i) => `${l?.value ?? 0}-${sb[i]?.value ?? 0}`).join(' ');
        out.push({
          id: str(String(c.id ?? ''), 30),
          date: str(c.date || c.startDate || ev.date, 40),
          state,
          detail: str(c?.status?.type?.shortDetail || c?.status?.type?.detail, 60),
          clock: '',
          venue: str(c?.venue?.fullName, 80),
          league: str(`${ev.shortName || ev.name || 'Tennis'}${g?.grouping?.displayName ? ` · ${g.grouping.displayName}` : ''}`, 90),
          lid: 'tennis',
          country: '',
          pr: 50,
          sets: state === 'pre' ? '' : str(games, 60),
          odds: null,
          home: side(a),
          away: side(b),
        });
      }
    }
  }
  return out;
}

const tennisFeed = ctx => cached('tennis/all', 45, ctx, async () => {
  const res = await Promise.allSettled(['atp', 'wta'].map(t => upstream(`${BASE}/tennis/${t}/scoreboard`)));
  if (res.every(r => r.status === 'rejected')) {
    throw new Error('tennis_down');
  }
  return res.flatMap(r => (r.status === 'fulfilled' ? normalizeTennis(r.value) : []));
});

// Everything that is on right now, in every sport we cover. Live first (football, then basketball, tennis, ...),
// otherwise what starts soon, otherwise what just finished. Odds shown on live cards are the pre-match lines (betting is pre-match only).
const OTHER_LIVE = ['nba', 'nhl', 'nfl', 'ncaab', 'cfb'];
const SPORT_ORDER = { football: 0, basketball: 1, tennis: 2, hockey: 3, 'american-football': 4 };
export async function handleLive(request, env, ctx, session, json) {
  if (!session) {
    return json({ error: 'unauthorized' }, 401);
  }
  const now = Date.now();
  const d8 = ms => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');
  // yesterday .. day after tomorrow: live now, or what comes next on quiet days (holidays, international breaks)
  const days = [d8(now - 86400000), d8(now), d8(now + 86400000), d8(now + 2 * 86400000)];
  const jobs = [];
  for (const d of days) {
    jobs.push(soccerDay(ctx, d).then(l => l.map(m => ({ ...m, sport: 'football' }))));
    for (const k of OTHER_LIVE) {
      jobs.push(otherDay(ctx, k, d).then(l => l.map(m => ({ ...m, sport: LEAGUES[k].sport }))));
    }
  }
  // leagues ESPN does not cover (Albania, Kosovo, Balkans, Gulf, North Africa) come from TheSportsDB
  for (const k of TSDB_KEYS) {
    for (const kind of ['past', 'next']) {
      jobs.push(tsdbLeague(ctx, k, kind).then(l => l.filter(m => Math.abs(Date.parse(m.date) - now) < 3 * 86400000).map(m => ({ ...m, sport: 'football' }))));
    }
  }
  jobs.push(tennisFeed(ctx).then(l => l.map(m => ({ ...m, sport: 'tennis' }))));
  const res = await Promise.allSettled(jobs);
  const failed = res.filter(r => r.status === 'rejected').length;
  if (failed === res.length) {
    return json({ error: 'upstream', tried: ['espn-live:all_failed'] }, 502);
  }
  const seen = new Set();
  const pool = [];
  for (const r of res) {
    if (r.status !== 'fulfilled') {
      continue;
    }
    for (const m of r.value) {
      const k = `${m.lid}/${m.id}`;
      if (!seen.has(k)) {
        seen.add(k);
        pool.push(m);
      }
    }
  }
  const byLive = (x, y) => (SPORT_ORDER[x.sport] ?? 9) - (SPORT_ORDER[y.sport] ?? 9) || (x.pr ?? 999) - (y.pr ?? 999) || x.date.localeCompare(y.date);
  const t = m => Date.parse(m.date);
  let mode = 'live';
  let list = pool.filter(m => m.state === 'in').sort(byLive);
  const total = list.length;
  const counts = {};
  for (const m of list) {
    counts[m.sport] = (counts[m.sport] || 0) + 1;
  }
  // ?all=1: the LIVE page wants every live match of every sport, never a fallback list
  if (new URL(request.url).searchParams.get('all') === '1') {
    return new Response(JSON.stringify({ mode: list.length ? 'live' : 'none', matches: list.slice(0, 500), total, counts, at: now, partial: failed > 0 }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (!list.length) {
    mode = 'upcoming';
    list = pool.filter(m => m.state === 'pre' && t(m) >= now - 60000 && t(m) <= now + 72 * 3600000).sort((x, y) => x.date.localeCompare(y.date) || byLive(x, y));
  }
  if (!list.length) {
    mode = 'recent';
    list = pool.filter(m => m.state === 'post' && t(m) >= now - 24 * 3600000).sort((x, y) => y.date.localeCompare(x.date) || byLive(x, y));
  }
  if (!list.length) {
    mode = 'none';
  }
  return new Response(JSON.stringify({ mode, matches: list.slice(0, 40), total, counts, at: now, partial: failed > 0 }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
