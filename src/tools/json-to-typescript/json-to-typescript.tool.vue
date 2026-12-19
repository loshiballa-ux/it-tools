<script setup lang="ts">
import { computed, ref } from 'vue';
import { jsonToTypescript } from './jsonts.service';
import DkTool from '@/components/DkTool.vue';
import DkCopy from '@/components/DkCopy.vue';

const input = ref('{\n  "id": 1,\n  "name": "Dekrozo",\n  "tags": ["tools", "dev"],\n  "owner": { "email": "me@dekrozo.com", "admin": true },\n  "items": [{ "sku": "a1", "price": 9.9 }, { "sku": "b2", "price": 4, "note": null }]\n}');
const rootName = ref('Root');

const output = computed(() => {
  try {
    return { ok: true as const, text: jsonToTypescript(input.value, rootName.value.trim() || 'Root') };
  }
  catch (error) {
    return { ok: false as const, text: error instanceof Error ? error.message : 'JSON i pavlefshëm' };
  }
});
</script>

<template>
  <DkTool>
    <div class="dk-card">
      <div style="margin-bottom: 12px; max-width: 260px">
        <label class="dk-l">Emri i interfejsit kryesor</label>
        <input v-model="rootName" class="dk-in" maxlength="40">
      </div>
      <label class="dk-l">JSON</label>
      <textarea v-model="input" class="dk-in" rows="12" spellcheck="false" />
    </div>

    <div class="dk-card">
      <p class="dk-title">
        TypeScript
      </p>
      <p v-if="!output.ok" class="dk-warn">
        JSON i pavlefshëm: {{ output.text }}
      </p>
      <template v-else>
        <div class="dk-out" style="word-break: normal">
          {{ output.text }}
        </div>
        <div class="dk-row" style="margin-top: 10px">
          <DkCopy :text="output.text" label="Kopjo kodin" />
        </div>
      </template>
    </div>
  </DkTool>
</template>
