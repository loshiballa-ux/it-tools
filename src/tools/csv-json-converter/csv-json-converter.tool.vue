<script setup lang="ts">
import { computed, ref } from 'vue';
import { csvToJson, detectDelimiter, jsonToCsv } from './csv.service';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const mode = ref<'csv' | 'json'>('csv');
const input = ref('');
const delimiter = ref('auto');
const header = ref(true);
const convert = ref(true);

const delim = computed(() => (delimiter.value === 'auto' ? detectDelimiter(input.value) : delimiter.value === 'tab' ? '\t' : delimiter.value));
const result = computed(() => {
  if (!input.value.trim()) {
    return { text: '', error: '' };
  }
  try {
    return { text: mode.value === 'csv' ? csvToJson(input.value, delim.value, header.value, convert.value) : jsonToCsv(input.value, delim.value), error: '' };
  }
  catch {
    return { text: '', error: mode.value === 'json' ? T('JSON-i nuk është i vlefshëm.', 'The JSON is not valid.') : T('Nuk u lexua dot CSV-ja.', 'Could not read the CSV.') };
  }
});

function download() {
  const blob = new Blob([result.value.text], { type: mode.value === 'csv' ? 'application/json' : 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = mode.value === 'csv' ? 'data.json' : 'data.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function loadFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (f && f.size < 5_000_000) {
    input.value = await f.text();
    mode.value = /\.json$/i.test(f.name) ? 'json' : 'csv';
  }
}
function swap() {
  if (result.value.text) {
    input.value = result.value.text;
  }
  mode.value = mode.value === 'csv' ? 'json' : 'csv';
}
</script>

<template>
  <DkTool data-no-translate>
    <div class="dk-card">
      <p class="dk-title">
        {{ mode === 'csv' ? 'CSV → JSON' : 'JSON → CSV' }}
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">{{ T('Drejtimi', 'Direction') }}</label>
          <select v-model="mode" class="dk-in">
            <option value="csv">
              CSV → JSON
            </option>
            <option value="json">
              JSON → CSV
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">{{ T('Ndarësi', 'Delimiter') }}</label>
          <select v-model="delimiter" class="dk-in">
            <option value="auto">
              {{ T('Zbulo automatikisht', 'Auto-detect') }}
            </option>
            <option value=",">
              , ({{ T('presje', 'comma') }})
            </option>
            <option value=";">
              ; ({{ T('pikëpresje', 'semicolon') }})
            </option>
            <option value="tab">
              Tab
            </option>
            <option value="|">
              | ({{ T('vijë', 'pipe') }})
            </option>
          </select>
        </div>
      </div>
      <div v-if="mode === 'csv'" class="dk-row" style="margin-top: 12px; gap: 18px">
        <label><input v-model="header" type="checkbox"> {{ T('Rreshti i parë janë titujt', 'First row is the header') }}</label>
        <label><input v-model="convert" type="checkbox"> {{ T('Numra dhe true/false si vlera reale', 'Numbers and true/false as real values') }}</label>
      </div>
      <div style="margin-top: 14px">
        <label class="dk-l">{{ mode === 'csv' ? 'CSV' : 'JSON' }}</label>
        <textarea v-model="input" class="dk-in" :placeholder="mode === 'csv' ? 'name,age\nAna,25' : '[{&quot;name&quot;:&quot;Ana&quot;,&quot;age&quot;:25}]'" />
      </div>
      <div class="dk-row" style="margin-top: 12px">
        <label class="dk-btn alt" style="cursor: pointer">
          {{ T('Hap skedar', 'Open a file') }}
          <input type="file" accept=".csv,.json,.txt,text/csv,application/json" style="display: none" @change="loadFile">
        </label>
        <button class="dk-btn alt" type="button" :disabled="!result.text" @click="swap">
          ⇄ {{ T('Ktheje mbrapsht', 'Convert back') }}
        </button>
      </div>
    </div>
    <p v-if="result.error" class="dk-warn">
      {{ result.error }}
    </p>
    <div v-if="result.text" class="dk-card">
      <p class="dk-title">
        {{ T('Rezultati', 'Result') }}
      </p>
      <pre class="dk-out">{{ result.text }}</pre>
      <div class="dk-row" style="margin-top: 12px">
        <DkCopy :text="result.text" />
        <button class="dk-btn alt" type="button" @click="download">
          {{ T('Shkarko', 'Download') }}
        </button>
      </div>
    </div>
  </DkTool>
</template>
