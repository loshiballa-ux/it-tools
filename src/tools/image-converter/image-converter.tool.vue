<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

interface Item { name: string; before: number; after: number; url: string; filename: string; w: number; h: number; error?: string }

const format = ref<'image/jpeg' | 'image/png' | 'image/webp'>('image/webp');
const maxSide = ref(1600);
const quality = ref(85);
const items = ref<Item[]>([]);
const busy = ref(false);
const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

function load(file: File): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('bad'));
    };
    img.src = url;
  });
}

async function convertOne(file: File): Promise<Item> {
  const base: Item = { name: file.name, before: file.size, after: 0, url: '', filename: '', w: 0, h: 0 };
  try {
    const img = await load(file);
    const limit = Number(maxSide.value) > 0 ? Number(maxSide.value) : Math.max(img.naturalWidth, img.naturalHeight);
    const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    if (format.value === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const blob: Blob | null = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format.value, Number(quality.value) / 100));
    if (!blob) {
      throw new Error('fail');
    }
    return { ...base, after: blob.size, w, h, url: URL.createObjectURL(blob), filename: `${file.name.replace(/\.[^.]+$/, '')}.${ext[format.value]}` };
  }
  catch {
    return { ...base, error: T('Ky format nuk lexohet nga shfletuesi (p.sh. HEIC).', 'The browser cannot read this format (e.g. HEIC).') };
  }
}

async function pick(e: Event) {
  const files = [...((e.target as HTMLInputElement).files || [])].slice(0, 20);
  (e.target as HTMLInputElement).value = '';
  if (!files.length) {
    return;
  }
  busy.value = true;
  items.value.forEach(i => i.url && URL.revokeObjectURL(i.url));
  items.value = [];
  for (const f of files) {
    items.value.push(await convertOne(f));
  }
  busy.value = false;
}
function save(i: Item) {
  const a = document.createElement('a');
  a.href = i.url;
  a.download = i.filename;
  a.click();
}
function saveAll() {
  items.value.filter(i => i.url).forEach((i, n) => setTimeout(() => save(i), n * 250));
}
const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
onBeforeUnmount(() => items.value.forEach(i => i.url && URL.revokeObjectURL(i.url)));
</script>

<template>
  <DkTool data-no-translate>
    <div class="dk-card">
      <p class="dk-title">
        {{ T('Ndrysho madhësinë dhe formatin', 'Resize and convert') }}
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">{{ T('Formati', 'Format') }}</label>
          <select v-model="format" class="dk-in">
            <option value="image/webp">
              WebP ({{ T('më i vogli', 'smallest') }})
            </option>
            <option value="image/jpeg">
              JPG
            </option>
            <option value="image/png">
              PNG
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">{{ T('Ana më e gjatë (px, 0 = pa ndryshuar)', 'Longest side (px, 0 = keep)') }}</label>
          <input v-model.number="maxSide" class="dk-in" type="number" min="0" step="100">
        </div>
        <div v-if="format !== 'image/png'">
          <label class="dk-l">{{ T('Cilësia', 'Quality') }}: {{ quality }}%</label>
          <input v-model.number="quality" type="range" min="30" max="100" style="width: 100%">
        </div>
      </div>
      <div class="dk-row" style="margin-top: 14px">
        <label class="dk-btn" style="cursor: pointer">
          {{ busy ? T('Po përpunohet...', 'Working...') : T('Zgjidh foto (deri 20)', 'Choose images (up to 20)') }}
          <input type="file" accept="image/*" multiple style="display: none" :disabled="busy" @change="pick">
        </label>
        <button v-if="items.some(i => i.url)" class="dk-btn alt" type="button" @click="saveAll">
          {{ T('Shkarkoji të gjitha', 'Download all') }}
        </button>
      </div>
      <p class="dk-muted" style="margin-top: 10px">
        {{ T('Gjithçka bëhet në shfletuesin tënd; fotot nuk ngarkohen askund. Metadatat (vendndodhja, kamera) hiqen automatikisht.', 'Everything happens in your browser; images are never uploaded. Metadata (location, camera) is removed automatically.') }}
      </p>
    </div>
    <div v-if="items.length" class="dk-card">
      <div v-for="(i, n) in items" :key="n" class="dk-img">
        <img v-if="i.url" :src="i.url" alt="" class="dk-thumb">
        <div class="dk-img-info">
          <b>{{ i.filename || i.name }}</b>
          <span v-if="i.error" class="dk-warn">{{ i.error }}</span>
          <span v-else class="dk-muted">{{ i.w }}×{{ i.h }} · {{ kb(i.before) }} → <b>{{ kb(i.after) }}</b> ({{ i.before ? Math.round((1 - i.after / i.before) * 100) : 0 }}%)</span>
        </div>
        <button v-if="i.url" class="dk-btn alt" type="button" @click="save(i)">
          {{ T('Shkarko', 'Download') }}
        </button>
      </div>
    </div>
  </DkTool>
</template>

<style scoped>
.dk-img { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid rgba(148, 163, 184, 0.3); }
.dk-thumb { width: 56px; height: 56px; object-fit: cover; border-radius: 10px; background: #fff; }
.dk-img-info { display: flex; flex-direction: column; min-width: 0; }
.dk-img-info b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
