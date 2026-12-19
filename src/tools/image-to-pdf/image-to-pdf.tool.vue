<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { type PdfPage, buildPdf } from './pdf.service';
import DkTool from '@/components/DkTool.vue';

const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

interface Img { id: number; name: string; url: string; file: File }
const images = ref<Img[]>([]);
const size = ref<'a4p' | 'a4l' | 'fit'>('a4p');
const margin = ref(10);
const busy = ref(false);
const error = ref('');
let counter = 0;

function add(e: Event) {
  const input = e.target as HTMLInputElement;
  for (const file of [...(input.files || [])]) {
    if (images.value.length >= 40) {
      break;
    }
    images.value.push({ id: counter++, name: file.name, url: URL.createObjectURL(file), file });
  }
  input.value = '';
}
function move(i: number, d: number) {
  const j = i + d;
  if (j < 0 || j >= images.value.length) {
    return;
  }
  const copy = [...images.value];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  images.value = copy;
}
function remove(i: number) {
  URL.revokeObjectURL(images.value[i].url);
  images.value = images.value.filter((_, k) => k !== i);
}

function decode(file: File): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(file.name));
    };
    img.src = url;
  });
}

async function make() {
  error.value = '';
  busy.value = true;
  try {
    const pages: PdfPage[] = [];
    const m = (Number(margin.value) || 0) * 2.835; // mm -> pt
    for (const item of images.value) {
      const img = await decode(item.file);
      // keep pictures reasonable: max 2400 px on the long side
      const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k));
      const h = Math.max(1, Math.round(img.naturalHeight * k));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const blob: Blob | null = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (!blob) {
        throw new Error(item.name);
      }
      const jpeg = new Uint8Array(await blob.arrayBuffer());
      let pageW = 595.28;
      let pageH = 841.89;
      if (size.value === 'a4l') {
        [pageW, pageH] = [pageH, pageW];
      }
      if (size.value === 'fit') {
        pageW = w * 0.75 + m * 2;
        pageH = h * 0.75 + m * 2;
      }
      const boxW = pageW - m * 2;
      const boxH = pageH - m * 2;
      const scale = Math.min(boxW / w, boxH / h);
      const dw = w * scale;
      const dh = h * scale;
      pages.push({ pageW, pageH, x: (pageW - dw) / 2, y: (pageH - dh) / 2, w: dw, h: dh, imgW: w, imgH: h, jpeg });
    }
    const pdf = buildPdf(pages);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    a.download = 'dekrozo.pdf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  catch (e) {
    error.value = T('Nuk u lexua dot një foto: ', 'Could not read an image: ') + ((e as Error).message || '');
  }
  finally {
    busy.value = false;
  }
}
onBeforeUnmount(() => images.value.forEach(i => URL.revokeObjectURL(i.url)));
</script>

<template>
  <DkTool data-no-translate>
    <div class="dk-card">
      <p class="dk-title">
        {{ T('Foto në PDF', 'Images to PDF') }}
      </p>
      <div class="dk-grid">
        <div>
          <label class="dk-l">{{ T('Faqja', 'Page') }}</label>
          <select v-model="size" class="dk-in">
            <option value="a4p">
              A4 {{ T('vertikale', 'portrait') }}
            </option>
            <option value="a4l">
              A4 {{ T('horizontale', 'landscape') }}
            </option>
            <option value="fit">
              {{ T('Sa fotoja', 'Fit to image') }}
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">{{ T('Margjina (mm)', 'Margin (mm)') }}</label>
          <input v-model.number="margin" class="dk-in" type="number" min="0" max="50" step="5">
        </div>
      </div>
      <div class="dk-row" style="margin-top: 14px">
        <label class="dk-btn alt" style="cursor: pointer">
          {{ T('Shto foto', 'Add images') }}
          <input type="file" accept="image/*" multiple style="display: none" @change="add">
        </label>
        <button class="dk-btn" type="button" :disabled="!images.length || busy" @click="make">
          {{ busy ? T('Po krijohet...', 'Creating...') : T('Krijo PDF', 'Create PDF') }}
        </button>
      </div>
      <p v-if="error" class="dk-warn">
        {{ error }}
      </p>
      <p class="dk-muted" style="margin-top: 10px">
        {{ T('Fotot nuk ngarkohen askund. Rendi i faqeve është rendi i listës. Deri në 40 foto.', 'Images are never uploaded. Page order follows the list. Up to 40 images.') }}
      </p>
    </div>
    <div v-if="images.length" class="dk-card">
      <div v-for="(img, i) in images" :key="img.id" class="dk-img">
        <img :src="img.url" alt="" class="dk-thumb">
        <b class="dk-name">{{ i + 1 }}. {{ img.name }}</b>
        <div class="dk-row" style="gap: 6px">
          <button class="dk-btn alt" type="button" :disabled="i === 0" @click="move(i, -1)">
            ↑
          </button>
          <button class="dk-btn alt" type="button" :disabled="i === images.length - 1" @click="move(i, 1)">
            ↓
          </button>
          <button class="dk-btn alt" type="button" @click="remove(i)">
            ✕
          </button>
        </div>
      </div>
    </div>
  </DkTool>
</template>

<style scoped>
.dk-img { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid rgba(134, 187, 160, 0.3); }
.dk-thumb { width: 56px; height: 56px; object-fit: cover; border-radius: 10px; background: #fff; }
.dk-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-btn { padding: 9px 14px; }
</style>
