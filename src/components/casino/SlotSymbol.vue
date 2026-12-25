<script setup lang="ts">
// Symbols of the Golden Crown video slot, drawn as SVG (no emoji). Gradients are defined once per symbol type.
const props = defineProps<{ s: string }>();
const ROYAL: Record<string, { c1: string; c2: string; c3: string }> = {
  10: { c1: '#cfe4ff', c2: '#3b7ddd', c3: '#123a78' },
  J: { c1: '#d4f5dc', c2: '#2f9e57', c3: '#0f4d27' },
  Q: { c1: '#eadcff', c2: '#8b5cd6', c3: '#3d1d78' },
  K: { c1: '#ffd9d6', c2: '#d8453b', c3: '#6e1410' },
  A: { c1: '#ffe9c7', c2: '#e88a1a', c3: '#7a3f05' },
};
</script>

<template>
  <svg class="ssym" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="ss-gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff4c2" /><stop offset=".35" stop-color="#f1c54a" /><stop offset=".7" stop-color="#b07b12" /><stop offset="1" stop-color="#f6d77a" />
      </linearGradient>
      <linearGradient id="ss-chrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" /><stop offset=".45" stop-color="#b9c2cc" /><stop offset=".55" stop-color="#6d7783" /><stop offset="1" stop-color="#e7ecf1" />
      </linearGradient>
      <linearGradient id="ss-red" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ff7a6e" /><stop offset=".5" stop-color="#d1121c" /><stop offset="1" stop-color="#6b0409" />
      </linearGradient>
      <radialGradient id="ss-purple" cx=".5" cy=".4" r=".7">
        <stop offset="0" stop-color="#7d3bd8" /><stop offset="1" stop-color="#22074d" />
      </radialGradient>
    </defs>

    <!-- card royals: bevelled metallic letters -->
    <template v-if="ROYAL[props.s]">
      <linearGradient :id="`ss-r-${props.s}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="ROYAL[props.s].c1" /><stop offset=".5" :stop-color="ROYAL[props.s].c2" /><stop offset="1" :stop-color="ROYAL[props.s].c3" />
      </linearGradient>
      <text
        x="50" y="54" text-anchor="middle" dominant-baseline="middle"
        :style="{ fontSize: props.s === '10' ? '54px' : '66px' }" font-weight="900" font-family="Georgia, 'Times New Roman', serif"
        :fill="`url(#ss-r-${props.s})`" stroke="#0b0b10" stroke-width="2.5" paint-order="stroke"
      >{{ props.s }}</text>
      <text
        x="50" y="54" text-anchor="middle" dominant-baseline="middle"
        :style="{ fontSize: props.s === '10' ? '54px' : '66px' }" font-weight="900" font-family="Georgia, 'Times New Roman', serif"
        fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".8"
      >{{ props.s }}</text>
    </template>

    <!-- bell -->
    <g v-else-if="props.s === 'bell'">
      <path d="M50 14c-17 0-26 13-26 30 0 15-5 23-11 29h74c-6-6-11-14-11-29 0-17-9-30-26-30z" fill="url(#ss-gold)" stroke="#6b4a08" stroke-width="2" />
      <rect x="10" y="71" width="80" height="8" rx="4" fill="#b98a22" stroke="#6b4a08" stroke-width="1.5" />
      <circle cx="50" cy="85" r="7" fill="url(#ss-gold)" stroke="#6b4a08" stroke-width="1.5" />
      <path d="M35 34c3-8 8-11 14-12" stroke="#fffbe6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8" />
    </g>

    <!-- BAR plate -->
    <g v-else-if="props.s === 'bar'">
      <rect x="8" y="30" width="84" height="40" rx="7" fill="#101318" stroke="url(#ss-chrome)" stroke-width="4" />
      <text x="50" y="52" text-anchor="middle" dominant-baseline="middle" style="font-size:30px;letter-spacing:2px" font-weight="900" font-family="Impact, 'Arial Black', sans-serif" fill="url(#ss-chrome)">BAR</text>
      <rect x="14" y="20" width="72" height="6" rx="3" fill="url(#ss-chrome)" />
      <rect x="14" y="74" width="72" height="6" rx="3" fill="url(#ss-chrome)" />
    </g>

    <!-- seven -->
    <g v-else-if="props.s === 'seven'">
      <path d="M18 14h64v13L52 88H31l30-58H18z" fill="url(#ss-red)" stroke="url(#ss-gold)" stroke-width="5" stroke-linejoin="round" />
      <path d="M24 19h52" stroke="#ffd2cc" stroke-width="3" stroke-linecap="round" opacity=".7" />
    </g>

    <!-- crown (top symbol) -->
    <g v-else-if="props.s === 'crown'">
      <path d="M12 72l-4-42 22 18 20-30 20 30 22-18-4 42z" fill="url(#ss-gold)" stroke="#6b4a08" stroke-width="2.5" stroke-linejoin="round" />
      <rect x="12" y="72" width="76" height="12" rx="3" fill="url(#ss-gold)" stroke="#6b4a08" stroke-width="2" />
      <circle cx="50" cy="56" r="7" fill="#d1121c" stroke="#fff" stroke-width="1.2" />
      <circle cx="28" cy="62" r="4.5" fill="#1f6fd1" stroke="#fff" stroke-width="1" />
      <circle cx="72" cy="62" r="4.5" fill="#1f6fd1" stroke="#fff" stroke-width="1" />
      <circle cx="8" cy="28" r="4" fill="url(#ss-gold)" /><circle cx="50" cy="16" r="4" fill="url(#ss-gold)" /><circle cx="92" cy="28" r="4" fill="url(#ss-gold)" />
    </g>

    <!-- wild -->
    <g v-else-if="props.s === 'wild'">
      <rect x="5" y="22" width="90" height="56" rx="10" fill="url(#ss-purple)" stroke="url(#ss-gold)" stroke-width="4" />
      <text x="50" y="52" text-anchor="middle" dominant-baseline="middle" style="font-size:30px;letter-spacing:1.5px" font-weight="900" font-family="Impact, 'Arial Black', sans-serif" fill="url(#ss-gold)" stroke="#2a0c05" stroke-width="1.2" paint-order="stroke">WILD</text>
    </g>

    <!-- scatter -->
    <g v-else-if="props.s === 'scat'">
      <circle cx="50" cy="46" r="38" fill="#0e2a4a" stroke="url(#ss-gold)" stroke-width="3" />
      <path d="M50 16l9 19 21 2.5-15.5 14 4.3 20.5L50 62 31.2 72l4.3-20.5L20 37.5 41 35z" fill="url(#ss-gold)" stroke="#6b4a08" stroke-width="1.5" stroke-linejoin="round" />
      <rect x="16" y="78" width="68" height="16" rx="8" fill="#d1121c" stroke="url(#ss-gold)" stroke-width="2" />
      <text x="50" y="86.5" text-anchor="middle" dominant-baseline="middle" style="font-size:10.5px;letter-spacing:1px" font-weight="900" font-family="Arial, sans-serif" fill="#fff">SCATTER</text>
    </g>
  </svg>
</template>

<style scoped>
.ssym { width: 100%; height: 100%; display: block; }
</style>
