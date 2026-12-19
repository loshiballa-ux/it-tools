<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import DkLabBar from '../../components/DkLabBar.vue';
import { askAi, keyLabel, kickoff, lab, labState, matchOf, pct, sportsLink } from '../../utils/dk-lab';

const { locale } = useI18n();
const router = useRouter();
const en = () => locale.value === 'en';
const T = (sq: string, en2: string) => (locale.value === 'en' ? en2 : sq);
const minEv = ref(0.025);
const maxOdds = ref(8);
const market = ref<'all' | '1x2' | 'goals' | 'btts'>('all');
const ai = ref<Record<string, string>>({});
const aiBusy = ref('');
const brief = ref('');
const briefBusy = ref(false);

const MK: Record<string, string[]> = { '1x2': ['1', 'X', '2'], 'goals': ['O', 'U'], 'btts': ['BTTS_Y', 'BTTS_N'] };
const list = computed(() => (lab.value?.value || []).filter(p => p.ev >= minEv.value && p.odds <= maxOdds.value && (market.value === 'all' || MK[market.value].includes(p.key))).slice(0, 30));
const why = (r?: string) => (r === 'limit' ? T('Ke arritur limitin ditor të analizave me AI.', 'You reached the daily AI analysis limit.') : r === 'noai' ? T('AI nuk është aktiv në server.', 'AI is not enabled on the server.') : T('AI nuk u përgjigj, provo përsëri.', 'AI did not answer, try again.'));
async function explain(id: string) {
  aiBusy.value = id;
  const r = await askAi(id, en());
  aiBusy.value = '';
  ai.value = { ...ai.value, [id]: r.text || why(r.reason) };
}
async function daily() {
  briefBusy.value = true;
  const r = await askAi(null, en());
  briefBusy.value = false;
  brief.value = r.text || why(r.reason);
}

// manual calculator
const mOdds = ref('2.10');
const mProb = ref('52');
const mEv = computed(() => {
  const o = Number(mOdds.value.replace(',', '.'));
  const p = Number(mProb.value.replace(',', '.')) / 100;
  return o > 1 && p > 0 && p < 1 ? { ev: p * o - 1, fair: 1 / p, kelly: Math.max(0, (p * o - 1) / (o - 1)) } : null;
});
const dm = ref(['2.05', '3.40', '3.70']);
const demargin = computed(() => {
  const o = dm.value.map(x => Number(x.replace(',', '.')));
  if (o.some(x => !(x > 1))) {
    return null;
  }
  const inv = o.map(x => 1 / x);
  const s = inv.reduce((a, b) => a + b, 0);
  return { margin: s - 1, fair: inv.map(x => s / x), p: inv.map(x => x / s) };
});
</script>

<template>
  <div class="lab">
    <DkLabBar icon="diamond" :title="T('Gjetësi i value bets', 'Value bet finder')" :sub="T('Krahason çmimin më të mirë të çdo bookmaker-i me probabilitetin e drejtë (pa marzh) dhe modelin e Dekrozo. Shfaq vetëm aty ku çmimi është mbi vlerën e drejtë.', 'Compares every bookmaker\'s best price with the fair (margin-free) probability and the Dekrozo model. Shows only where the price is above fair value.')">
      <div class="row" style="margin-top: 10px">
        <button type="button" class="btn gold" :disabled="briefBusy || !lab" @click="daily">
          <DkIcon name="robot" /> {{ briefBusy ? T('AI po shkruan…', 'AI is writing…') : T('Raporti i ditës nga AI', 'AI daily briefing') }}
        </button>
      </div>
      <div v-if="brief" class="ai">
        {{ brief }}
      </div>
    </DkLabBar>

    <div class="card">
      <div class="row sp">
        <span class="lbl">{{ T('Vlera minimale e pritur (EV)', 'Minimum expected value (EV)') }}</span>
        <div class="chips">
          <button v-for="v in [0.025, 0.05, 0.1]" :key="v" type="button" class="chip" :class="{ on: minEv === v }" @click="minEv = v">
            +{{ v * 100 }}%
          </button>
        </div>
      </div>
      <div class="row sp" style="margin-top: 8px">
        <span class="lbl">{{ T('Kuota maksimale', 'Maximum odds') }}</span>
        <div class="chips">
          <button v-for="v in [2, 4, 8]" :key="v" type="button" class="chip" :class="{ on: maxOdds === v }" @click="maxOdds = v">
            ≤ {{ v }}.00
          </button>
        </div>
      </div>
      <div class="chips" style="margin-top: 8px">
        <button v-for="k in (['all', '1x2', 'goals', 'btts'] as const)" :key="k" type="button" class="chip" :class="{ on: market === k }" @click="market = k">
          {{ k === 'all' ? T('Të gjitha', 'All') : k === '1x2' ? '1X2' : k === 'goals' ? T('Gola 2.5', 'Goals 2.5') : 'GG/NG' }}
        </button>
      </div>
    </div>

    <p v-if="labState === 'load' && !lab" class="muted">
      …
    </p>
    <div v-else-if="lab && !list.length" class="card">
      <b>{{ T('Asnjë value bet me këto filtra tani.', 'No value bet with these filters right now.') }}</b>
      <p class="muted">
        {{ T('Kjo është normale: bookmaker-ët zakonisht kanë marzh dhe value e vërtetë është e rrallë. Ul pragun e EV, zgjero kohën në 72h ose provo më vonë kur të ndryshojnë kuotat.', 'This is normal: bookmakers usually keep a margin and true value is rare. Lower the EV threshold, widen the window to 72h or try later when prices move.') }}
      </p>
    </div>

    <div v-for="p in list" :key="`${p.id}${p.key}`" class="card vb">
      <template v-if="matchOf(p.id)">
        <div class="row sp">
          <span class="muted">{{ matchOf(p.id)!.league }} · {{ kickoff(matchOf(p.id)!.date, en()) }}</span>
          <span class="badge" :class="matchOf(p.id)!.conf">{{ matchOf(p.id)!.conf === 'high' ? T('besueshmëri e lartë', 'high confidence') : matchOf(p.id)!.conf === 'medium' ? T('mesatare', 'medium') : T('e ulët', 'low') }}</span>
        </div>
        <div class="vb-m">
          {{ matchOf(p.id)!.home }} – {{ matchOf(p.id)!.away }}
        </div>
        <div class="row sp vb-p">
          <div>
            <div class="big">
              {{ keyLabel(p.key, matchOf(p.id), en()) }}
            </div>
            <span class="muted">@ <b>{{ p.odds.toFixed(2) }}</b> · {{ p.bm }} · {{ T('kuota e drejtë', 'fair odds') }} {{ p.fairOdds.toFixed(2) }}</span>
          </div>
          <span class="badge good vb-ev">EV +{{ (p.ev * 100).toFixed(1) }}%</span>
        </div>
        <div class="vb-bars">
          <span class="muted">{{ T('Shansi sipas Dekrozo', 'Dekrozo chance') }} {{ pct(p.p) }}</span>
          <div class="bar">
            <i :style="{ width: `${p.p * 100}%` }" />
          </div>
          <span class="muted">{{ T('Shansi që paguan kjo kuotë', 'Chance this price pays for') }} {{ pct(1 / p.odds) }}</span>
          <div class="bar alt">
            <i :style="{ width: `${100 / p.odds}%` }" />
          </div>
        </div>
        <p class="muted">
          {{ T(`Stake i sugjeruar (¼ Kelly): ${pct(p.kelly)} e kapitalit.`, `Suggested stake (¼ Kelly): ${pct(p.kelly)} of bankroll.`) }}
        </p>
        <div class="row">
          <button type="button" class="btn pri" @click="router.push(`/match-analyzer?id=${p.id}`)">
            <DkIcon name="chart" /> {{ T('Analizo', 'Analyse') }}
          </button>
          <button type="button" class="btn" @click="router.push(sportsLink(matchOf(p.id)!))">
            <DkIcon name="ticket" /> {{ T('Provo me para virtuale', 'Try with play money') }}
          </button>
          <button type="button" class="btn" :disabled="aiBusy === p.id" @click="explain(p.id!)">
            <DkIcon name="robot" /> {{ aiBusy === p.id ? '…' : T('Pse?', 'Why?') }}
          </button>
        </div>
        <div v-if="ai[p.id!]" class="ai">
          {{ ai[p.id!] }}
        </div>
      </template>
    </div>

    <details class="card">
      <summary><DkIcon name="math" /> {{ T('Llogaritës manual', 'Manual calculator') }}</summary>
      <div class="grid2" style="margin-top: 10px">
        <label><span class="lbl">{{ T('Kuota', 'Odds') }}</span><input v-model="mOdds" class="inp" inputmode="decimal"></label>
        <label><span class="lbl">{{ T('Shansi yt (%)', 'Your chance (%)') }}</span><input v-model="mProb" class="inp" inputmode="decimal"></label>
      </div>
      <p v-if="mEv" style="margin: 8px 0 0">
        EV <b :class="mEv.ev >= 0 ? 'up' : 'dn'">{{ mEv.ev >= 0 ? '+' : '' }}{{ (mEv.ev * 100).toFixed(1) }}%</b> · {{ T('kuota e drejtë', 'fair odds') }} <b>{{ mEv.fair.toFixed(2) }}</b> · Kelly <b>{{ pct(mEv.kelly) }}</b>
      </p>
      <span class="lbl" style="margin-top: 12px">{{ T('Hiq marzhin nga 1 X 2', 'Remove the margin from 1 X 2') }}</span>
      <div class="grid3">
        <input v-for="(_, i) in dm" :key="i" v-model="dm[i]" class="inp" inputmode="decimal">
      </div>
      <p v-if="demargin" class="muted">
        {{ T('Marzhi', 'Margin') }} {{ pct(demargin.margin) }} · {{ T('kuota të drejta', 'fair odds') }} {{ demargin.fair.map(x => x.toFixed(2)).join(' / ') }} · {{ demargin.p.map(x => pct(x, 0)).join(' / ') }}
      </p>
    </details>
    <p class="note">
      {{ T('Value do të thotë avantazh afatgjatë sipas modelit, jo fitore e sigurt: shumë value bets humbin. Kuotat ndryshojnë shpejt; kontrolloje çmimin para çdo veprimi. Në Dekrozo praktikohet vetëm me para virtuale. 18+.', 'Value means a long-run edge according to the model, not a sure win: many value bets lose. Prices move quickly; check the price before acting. On Dekrozo you practise with play money only. 18+.') }}
    </p>
  </div>
</template>

<style scoped src="../../utils/dk-lab.css"></style>

<style scoped>
.vb-m { font-size: 17px; font-weight: 900; margin: 4px 0 8px; }
.vb-p { margin-bottom: 8px; }
.vb-ev { font-size: 14px; padding: 6px 12px; }
.vb-bars { display: grid; gap: 4px; margin-bottom: 6px; }
</style>
