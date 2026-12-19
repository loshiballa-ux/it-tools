<script setup lang="ts">
import { ref } from 'vue';
import { dkCopy } from '@/utils/dk-copy';

const props = defineProps<{ text: string; label?: string }>();
const done = ref(false);

async function copy() {
  if (await dkCopy(props.text)) {
    done.value = true;
    setTimeout(() => {
      done.value = false;
    }, 1500);
  }
}
</script>

<template>
  <button type="button" class="dk-btn alt" @click="copy">
    {{ done ? 'Kopjuar ✓' : (label ?? 'Kopjo') }}
  </button>
</template>
