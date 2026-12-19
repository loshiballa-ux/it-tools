<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';
import DkTool from '@/components/DkTool.vue';
import { type Entry, type EntryKind, type EntryResult, profitOf, stats, toCsv } from './journal.service';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const RESULTS: EntryResult[] = ['pending', 'won', 'lost', 'void'];
function onResult(id: string, event: Event) {
  setResult(id, (event.target as HTMLSelectElement).value as EntryResult);
}
const entries = useStorage<Entry[]>('dk_journal', []);
const bankroll = useStorage<number>('dk_bankroll', 1000);

const today = new Date().toISOString().slice(0, 10);
const form = ref({ date: today, label: '', kind: 'bet' as EntryKind, stake: 10, odds: 2, pnl: 0, result: 'pending' as EntryResult });
const confirmClear = ref(false);

const s = computed(() => stats(entries.value, Number(bankroll.value) || 0));
const sorted = computed(() => [...entries.value].sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)));

const money = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const sign = (n: number) => (n > 0 ? '+' : '') + money(n);

function add() {
  const f = form.value;
  if (!(Number(f.stake) > 0) || (f.kind === 'bet' && !(Number(f.odds) > 1))) {
    return;
  }
  entries.value = [...entries.value, {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    date: f.date || today,
    label: f.label.trim().slice(0, 80),
    kind: f.kind,
    stake: Number(f.stake),
    odds: Number(f.odds),
    pnl: Number(f.pnl),
    result: f.result,
  }];
  form.value.label = '';
}
function remove(id: string) {
  entries.value = entries.value.filter(e => e.id !== id);
}
function setResult(id: string, result: EntryResult) {
  entries.value = entries.value.map(e => (e.id === id ? { ...e, result } : e));
}
function clearAll() {
  if (!confirmClear.value) {
    confirmClear.value = true;
    setTimeout(() => (confirmClear.value = false), 4000);
    return;
  }
  entries.value = [];
  confirmClear.value = false;
}
function download() {
  const blob = new Blob([toCsv(entries.value)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'dekrozo-journal.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const chart = computed(() => {
  const pts = s.value.curve;
  if (pts.length < 2) {
    return '';
  }
  const w = 600;
  const h = 160;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  return pts.map((v, i) => `${(i / (pts.length - 1)) * w},${h - ((v - min) / span) * (h - 16) - 8}`).join(' ');
});
const resultLabel = (r: EntryResult) => ({ won: T('Fitoi', 'Won'), lost: T('Humbi', 'Lost'), void: T('Anuluar', 'Void'), pending: T('Në pritje', 'Pending') }[r]);
</script>

<template>
  <DkTool data-no-translate>
    <div class="dk-card">
      <p class="dk-title">
        {{ T('Shto bast ose trade', 'Add a bet or trade') }}
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">{{ T('Lloji', 'Type') }}</label>
          <select v-model="form.kind" class="dk-in">
            <option value="bet">
              {{ T('Bast (odds)', 'Bet (odds)') }}
            </option>
            <option value="trade">
              {{ T('Trade (fitim/humbje direkt)', 'Trade (direct P&L)') }}
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">{{ T('Data', 'Date') }}</label>
          <input v-model="form.date" class="dk-in" type="date">
        </div>
        <div>
          <label class="dk-l">{{ T('Përshkrimi', 'Description') }}</label>
          <input v-model="form.label" class="dk-in" type="text" maxlength="80" :placeholder="T('p.sh. Arsenal - Chelsea, 1', 'e.g. Arsenal - Chelsea, 1')">
        </div>
        <div>
          <label class="dk-l">{{ T('Shuma e vënë / rreziku', 'Stake / risk') }}</label>
          <input v-model.number="form.stake" class="dk-in" type="number" min="0" step="1">
        </div>
        <div v-if="form.kind === 'bet'">
          <label class="dk-l">Odds decimal</label>
          <input v-model.number="form.odds" class="dk-in" type="number" min="1.01" step="0.01">
        </div>
        <div v-else>
          <label class="dk-l">{{ T('Fitimi / humbja', 'Profit / loss') }}</label>
          <input v-model.number="form.pnl" class="dk-in" type="number" step="0.01">
        </div>
        <div>
          <label class="dk-l">{{ T('Rezultati', 'Result') }}</label>
          <select v-model="form.result" class="dk-in">
            <option v-for="r in RESULTS" :key="r" :value="r">
              {{ resultLabel(r) }}
            </option>
          </select>
        </div>
      </div>
      <div class="dk-row" style="margin-top: 14px">
        <button class="dk-btn" type="button" @click="add">
          {{ T('Shto në ditar', 'Add to journal') }}
        </button>
      </div>
    </div>

    <div class="dk-card">
      <p class="dk-title">
        {{ T('Statistikat', 'Statistics') }}
      </p>
      <div style="max-width: 260px; margin-bottom: 14px">
        <label class="dk-l">{{ T('Kapitali fillestar', 'Starting bankroll') }}</label>
        <input v-model.number="bankroll" class="dk-in" type="number" min="0" step="10">
      </div>
      <div class="dk-stats">
        <div class="dk-stat">
          <small>{{ T('Fitimi total', 'Total profit') }}</small><b>{{ sign(s.profit) }}</b>
        </div>
        <div class="dk-stat dk-s2">
          <small>ROI</small><b>{{ pct(s.roi) }}</b>
        </div>
        <div class="dk-stat dk-s3">
          <small>{{ T('Përqindja e fitimeve', 'Hit rate') }}</small><b>{{ pct(s.hitRate) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>{{ T('Kapitali tani', 'Bankroll now') }}</small><b>{{ money(s.balance) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>{{ T('Rënia maksimale', 'Max drawdown') }}</small><b>{{ money(s.maxDrawdown) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>{{ T('Fitore / humbje', 'Wins / losses') }}</small><b>{{ s.wins }} / {{ s.losses }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>{{ T('Odds mesatare', 'Average odds') }}</small><b>{{ s.avgOdds ? s.avgOdds.toFixed(2) : '-' }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>{{ T('Në pritje', 'Pending') }}</small><b>{{ s.pending }}</b>
        </div>
      </div>
      <svg v-if="chart" viewBox="0 0 600 160" class="dk-chart" preserveAspectRatio="none" role="img" :aria-label="T('Grafiku i kapitalit', 'Bankroll chart')">
        <polyline :points="chart" fill="none" stroke="#4f8f72" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
      </svg>
    </div>

    <div class="dk-card">
      <p class="dk-title">
        {{ T('Historiku', 'History') }} ({{ entries.length }})
      </p>
      <p v-if="!entries.length" class="dk-muted">
        {{ T('Ende pa hyrje. Shto të parën më sipër.', 'No entries yet. Add the first one above.') }}
      </p>
      <div v-for="e in sorted" :key="e.id" class="dk-entry">
        <div class="dk-entry-main">
          <b>{{ e.label || (e.kind === 'bet' ? T('Bast', 'Bet') : 'Trade') }}</b>
          <span class="dk-muted">{{ e.date }} · {{ e.kind === 'bet' ? `${money(e.stake)} @ ${e.odds}` : `${T('rrezik', 'risk')} ${money(e.stake)}` }}</span>
        </div>
        <select class="dk-in dk-mini" :value="e.result" @change="onResult(e.id, $event)">
          <option v-for="r in RESULTS" :key="r" :value="r">
            {{ resultLabel(r) }}
          </option>
        </select>
        <b :class="profitOf(e) > 0 ? 'dk-up' : profitOf(e) < 0 ? 'dk-down' : ''">{{ sign(profitOf(e)) }}</b>
        <button class="dk-x" type="button" :aria-label="T('Fshi', 'Delete')" @click="remove(e.id)">
          ✕
        </button>
      </div>
      <div class="dk-row" style="margin-top: 14px">
        <button class="dk-btn alt" type="button" :disabled="!entries.length" @click="download">
          {{ T('Shkarko CSV', 'Download CSV') }}
        </button>
        <button class="dk-btn alt" type="button" :disabled="!entries.length" @click="clearAll">
          {{ confirmClear ? T('Kliko prapë për të fshirë gjithçka', 'Click again to delete everything') : T('Fshi gjithçka', 'Delete all') }}
        </button>
      </div>
      <p class="dk-muted" style="margin-top: 10px">
        {{ T('Ruhet në këtë pajisje dhe, kur je i kyçur, edhe në llogarinë tënde.', 'Saved on this device and, when you are signed in, in your account.') }}
      </p>
    </div>
  </DkTool>
</template>

<style scoped>
.dk-chart { width: 100%; height: 160px; margin-top: 16px; border-radius: 12px; background: rgba(134, 187, 160, 0.12); }
.dk-entry { display: grid; grid-template-columns: 1fr auto auto auto; gap: 10px; align-items: center; padding: 10px 0; border-bottom: 1px solid rgba(134, 187, 160, 0.3); }
.dk-entry-main { display: flex; flex-direction: column; min-width: 0; }
.dk-entry-main b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-mini { padding: 7px 8px; font-size: 13px; width: auto; }
.dk-up { color: #2c8a5b; }
.dk-down { color: #c05a6a; }
.dk-x { border: 0; background: none; cursor: pointer; font-size: 15px; opacity: 0.6; color: inherit; }
.dk-x:hover { opacity: 1; }
</style>
