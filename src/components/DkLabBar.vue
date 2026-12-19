<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { lab, labDays, labState, runScan } from '../utils/dk-lab';
import DkIcon from './DkIcon.vue';

const props = defineProps<{ title: string; sub: string; icon?: string }>();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const ago = computed(() => {
  if (!lab.value) {
    return '';
  }
  const s = Math.round((Date.now() - lab.value.at) / 60000);
  return s < 1 ? T('tani', 'just now') : T(`${s} min më parë`, `${s} min ago`);
});
function setDays(d: number) {
  labDays.value = d;
  void runScan(true);
}
onMounted(() => {
  void runScan();
});
</script>

<template>
  <div class="lb">
    <div class="lb-h">
      <span class="lb-i"><DkIcon :name="props.icon || 'flask'" size="1em" /></span>
      <div>
        <h2>{{ props.title }}</h2>
        <p>{{ props.sub }}</p>
      </div>
    </div>
    <div class="lb-c">
      <div class="lb-days">
        <button v-for="d in [1, 2, 3]" :key="d" type="button" :class="{ on: labDays === d }" @click="setDays(d)">
          {{ d * 24 }}h
        </button>
      </div>
      <button type="button" class="lb-go" :disabled="labState === 'load'" @click="runScan(true)">
        <span v-if="labState === 'load'" class="lb-spin" />
        {{ labState === 'load' ? T('Duke skanuar…', 'Scanning…') : T('Skano ndeshjet tani', 'Scan matches now') }}
      </button>
    </div>
    <p v-if="labState === 'err'" class="err lb-m">
      {{ T('Skanimi nuk u krye. Provo përsëri pas pak.', 'The scan failed. Try again in a moment.') }}
    </p>
    <p v-else-if="lab" class="lb-m">
      <b>{{ lab.matches.length }}</b> {{ T('ndeshje të skanuara', 'matches scanned') }} · <b>{{ lab.multi }}</b> {{ T('me disa bookmaker', 'with several bookmakers') }} · {{ ago }}
      <template v-if="!lab.budget.key">
        · {{ T('vetëm një bookmaker (ESPN): shto API_FOOTBALL_KEY për krahasim me deri në 14', 'one bookmaker only (ESPN): add API_FOOTBALL_KEY to compare up to 14') }}
      </template>
    </p>
    <slot />
  </div>
</template>

<style scoped>
.lb { border-radius: 22px; padding: 16px; margin-bottom: 14px; color: #fff; background: radial-gradient(120% 140% at 0% 0%, #4d7a63 0%, #2f4a3c 55%, #1d2f26 100%); box-shadow: 0 10px 30px rgba(31, 51, 41, 0.25); }
.lb-h { display: flex; gap: 12px; align-items: center; }
.lb-i { font-size: 34px; line-height: 1; }
.lb h2 { margin: 0; font-size: 20px; }
.lb p { margin: 2px 0 0; opacity: 0.85; font-size: 13px; line-height: 1.4; }
.lb-c { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 12px; }
.lb-days { display: flex; background: rgba(255, 255, 255, 0.12); border-radius: 999px; padding: 3px; }
.lb-days button { border: 0; background: transparent; color: #fff; font-weight: 800; padding: 7px 12px; border-radius: 999px; cursor: pointer; }
.lb-days button.on { background: #fff; color: #2f4a3c; }
.lb-go { flex: 1; min-width: 180px; border: 0; border-radius: 999px; padding: 11px 16px; font-weight: 900; font-size: 15px; cursor: pointer; color: #1d2f26; background: linear-gradient(180deg, #b8f0cf, #7fd6a5); box-shadow: 0 4px 0 #3f8f63; display: flex; gap: 8px; align-items: center; justify-content: center; }
.lb-go:disabled { opacity: 0.75; }
.lb-spin { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #1d2f26; border-right-color: transparent; animation: lbs 0.8s linear infinite; }
@keyframes lbs { to { transform: rotate(360deg); } }
.lb-m { margin-top: 10px !important; font-size: 12px !important; }
.lb-m.err { color: #ffd2d2; }
</style>
