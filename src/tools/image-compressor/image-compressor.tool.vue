<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import DkTool from '@/components/DkTool.vue';

type OutFormat = 'image/webp' | 'image/jpeg' | 'image/png';

const quality = ref(80);
const maxWidth = ref(1600);
const format = ref<OutFormat>('image/webp');
const fileName = ref('');
const originalSize = ref(0);
const originalUrl = ref('');
const resultUrl = ref('');
const resultSize = ref(0);
const resultDims = ref('');
const error = ref('');
const busy = ref(false);
let source: File | null = null;

function revoke() {
  if (originalUrl.value) {
    URL.revokeObjectURL(originalUrl.value);
  }
  if (resultUrl.value) {
    URL.revokeObjectURL(resultUrl.value);
  }
}
onBeforeUnmount(revoke);

const kb = (bytes: number) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`);
const extension = () => (format.value === 'image/webp' ? 'webp' : format.value === 'image/jpeg' ? 'jpg' : 'png');

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Skedari nuk është imazh i vlefshëm.'));
    image.src = url;
  });
}

async function compress() {
  if (!source) {
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    const image = await loadImage(originalUrl.value);
    const limit = Math.max(16, Number(maxWidth.value) || image.naturalWidth);
    const scale = Math.min(1, limit / image.naturalWidth);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Shfletuesi nuk e mbështet përpunimin e imazhit.');
    }
    if (format.value === 'image/jpeg') {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format.value, Number(quality.value) / 100));
    if (!blob) {
      throw new Error('Nuk u krijua dot imazhi i ri. Provo një format tjetër.');
    }
    if (resultUrl.value) {
      URL.revokeObjectURL(resultUrl.value);
    }
    resultUrl.value = URL.createObjectURL(blob);
    resultSize.value = blob.size;
    resultDims.value = `${width} × ${height}px`;
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Ndodhi një gabim.';
  }
  finally {
    busy.value = false;
  }
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files && input.files[0];
  if (!file) {
    return;
  }
  if (!file.type.startsWith('image/')) {
    error.value = 'Zgjidh një skedar imazhi (JPG, PNG, WebP...).';
    return;
  }
  revoke();
  resultUrl.value = '';
  source = file;
  fileName.value = file.name.replace(/\.[^.]+$/, '');
  originalSize.value = file.size;
  originalUrl.value = URL.createObjectURL(file);
  compress();
}
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <p class="dk-title">
        Kompresor imazhesh
      </p>
      <p class="dk-muted">
        Imazhi përpunohet vetëm në pajisjen tënde. Nuk ngarkohet askund.
      </p>
      <input class="dk-in" type="file" accept="image/*" @change="onFile">
      <div class="dk-grid" style="margin-top: 14px">
        <div>
          <label class="dk-l">Formati</label>
          <select v-model="format" class="dk-in" @change="compress">
            <option value="image/webp">
              WebP (më i vogli)
            </option>
            <option value="image/jpeg">
              JPEG
            </option>
            <option value="image/png">
              PNG (pa humbje)
            </option>
          </select>
        </div>
        <div>
          <label class="dk-l">Cilësia: {{ quality }}%</label>
          <input v-model.number="quality" type="range" min="10" max="100" style="width: 100%" @change="compress">
        </div>
        <div>
          <label class="dk-l">Gjerësia maksimale (px)</label>
          <input v-model.number="maxWidth" class="dk-in" type="number" min="16" step="100" @change="compress">
        </div>
      </div>
      <p v-if="error" class="dk-warn">
        {{ error }}
      </p>
    </div>

    <template v-if="originalUrl && resultUrl">
      <div class="dk-stats">
        <div class="dk-stat dk-s1">
          <small>Para</small><b>{{ kb(originalSize) }}</b>
        </div>
        <div class="dk-stat dk-s4">
          <small>Pas ({{ resultDims }})</small><b>{{ kb(resultSize) }}</b>
        </div>
        <div class="dk-stat dk-s3">
          <small>Kursimi</small><b>{{ originalSize > 0 ? Math.round((1 - resultSize / originalSize) * 100) : 0 }}%</b>
        </div>
      </div>
      <div class="dk-card">
        <div class="dk-grid">
          <div>
            <p class="dk-title">
              Origjinali
            </p>
            <img :src="originalUrl" alt="Origjinali" style="max-width: 100%; border-radius: 12px">
          </div>
          <div>
            <p class="dk-title">
              Pas kompresimit
            </p>
            <img :src="resultUrl" alt="Rezultati" style="max-width: 100%; border-radius: 12px">
          </div>
        </div>
        <div class="dk-row" style="margin-top: 12px">
          <a class="dk-btn" style="text-decoration: none" :href="resultUrl" :download="`${fileName || 'imazh'}-dekrozo.${extension()}`">⬇ Shkarko</a>
          <span v-if="busy" class="dk-muted">Po përpunohet...</span>
        </div>
      </div>
    </template>
  </DkTool>
</template>
