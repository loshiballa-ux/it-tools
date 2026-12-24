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
.lb { border-radius: 16px; padding: 18px; margin-bottom: 14px; color: #fff; background: radial-gradient(600px 260px at 100% 0%, rgba(52, 197, 151, 0.18), transparent 60%), linear-gradient(150deg, #101c2e, #152a42); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16); }
.lb-h { display: flex; gap: 12px; align-items: center; }
.lb-i { font-size: 30px; line-height: 1; color: #6fd3ae; }
.lb h2 { margin: 0; font-size: 20px; }
.lb p { margin: 2px 0 0; opacity: 0.85; font-size: 13px; line-height: 1.4; }
.lb-c { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 12px; }
.lb-days { display: flex; background: rgba(255, 255, 255, 0.12); border-radius: 999px; padding: 3px; }
.lb-days button { border: 0; background: transparent; color: #fff; font-weight: 800; padding: 7px 12px; border-radius: 999px; cursor: pointer; }
.lb-days button.on { background: #fff; color: #273852; }
.lb-go { flex: 1; min-width: 180px; border: 0; border-radius: 10px; padding: 11px 16px; font-weight: 700; font-size: 15px; cursor: pointer; color: #fff; background: #12916b; box-shadow: none; display: flex; gap: 8px; align-items: center; justify-content: center; }
.lb-go:hover { background: #0f8664; }
.lb-go:disabled { opacity: 0.75; }
.lb-spin { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #fff; border-right-color: transparent; animation: lbs 0.8s linear infinite; }
@keyframes lbs { to { transform: rotate(360deg); } }
.lb-m { margin-top: 10px !important; font-size: 12px !important; }
.lb-m.err { color: #ffd2d2; }
</style>
