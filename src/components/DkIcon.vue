<script setup lang="ts">
// One consistent icon set for the Dekrozo UI (Tabler line icons), used instead of emojis.
// `live` is a pulsing red dot, the usual sportsbook sign for a match in play.
import {
  IconAlarm, IconAlertTriangle, IconArrowsExchange, IconBallAmericanFootball, IconBallBasketball, IconBallFootball,
  IconBallTennis, IconBolt, IconBraces, IconBrain, IconBriefcase, IconBuildingBank, IconBuildingStadium, IconBulb, IconCards,
  IconCash, IconChartBar, IconCheck, IconCircleCheck, IconCloud, IconCloudRain, IconCrystalBall, IconCurrencyBitcoin, IconDiamond, IconDice5, IconFlame, IconFlask, IconGift, IconHome,
  IconHourglass, IconIceSkating, IconInfoCircle, IconKey, IconLock, IconMathFunction, IconMovie, IconNotebook, IconPhoto,
  IconPlayerPause, IconPokerChip, IconPuzzle, IconRobot, IconRocket, IconScale, IconSearch, IconSettings, IconShield, IconSnowflake,
  IconSparkles, IconTarget, IconTicket, IconTool, IconTrash, IconTrendingDown, IconTrendingUp, IconTrophy, IconUser, IconWorld,
  IconX,
} from '@tabler/icons-vue';
import type { Component } from 'vue';

const props = withDefaults(defineProps<{ name: string; size?: number | string }>(), { size: '1.15em' });

const ICONS: Record<string, Component> = {
  'football': IconBallFootball,
  'dice': IconDice5,
  'puzzle': IconPuzzle,
  'trend-down': IconTrendingDown,
  'brain': IconBrain,
  'basketball': IconBallBasketball,
  'tennis': IconBallTennis,
  'american-football': IconBallAmericanFootball,
  'hockey': IconIceSkating,
  'ticket': IconTicket,
  'trophy': IconTrophy,
  'diamond': IconDiamond,
  'chart': IconChartBar,
  'crystal': IconCrystalBall,
  'cards': IconCards,
  'casino': IconPokerChip,
  'home': IconHome,
  'robot': IconRobot,
  'stadium': IconBuildingStadium,
  'bolt': IconBolt,
  'lock': IconLock,
  'cloud': IconCloud,
  'gift': IconGift,
  'bank': IconBuildingBank,
  'trend': IconTrendingUp,
  'rocket': IconRocket,
  'movie': IconMovie,
  'world': IconWorld,
  'weather': IconCloudRain,
  'sparkles': IconSparkles,
  'flame': IconFlame,
  'hourglass': IconHourglass,
  'alert': IconAlertTriangle,
  'bulb': IconBulb,
  'notebook': IconNotebook,
  'target': IconTarget,
  'photo': IconPhoto,
  'braces': IconBraces,
  'check': IconCheck,
  'close': IconX,
  'swap': IconArrowsExchange,
  'bitcoin': IconCurrencyBitcoin,
  'user': IconUser,
  'settings': IconSettings,
  'shield': IconShield,
  'tool': IconTool,
  'pause': IconPlayerPause,
  'alarm': IconAlarm,
  'trash': IconTrash,
  'key': IconKey,
  'cash': IconCash,
  'flask': IconFlask,
  'search': IconSearch,
  'snowflake': IconSnowflake,
  'scale': IconScale,
  'math': IconMathFunction,
  'briefcase': IconBriefcase,
  'info': IconInfoCircle,
  'done': IconCircleCheck,
};
</script>

<template>
  <span v-if="props.name === 'live'" class="dk-live" aria-hidden="true" />
  <component :is="ICONS[props.name]" v-else-if="ICONS[props.name]" class="dk-ic" :size="props.size" :stroke-width="1.8" aria-hidden="true" />
</template>

<style scoped>
.dk-ic { display: inline-block; flex: none; vertical-align: -0.2em; }
.dk-live { position: relative; display: inline-block; flex: none; width: 0.62em; height: 0.62em; aspect-ratio: 1; align-self: center; justify-self: center; border-radius: 50%; background: #e5484d; vertical-align: 0.05em; }
.dk-live::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: #e5484d; animation: dk-live-pulse 1.6s ease-out infinite; }
@keyframes dk-live-pulse { from { transform: scale(1); opacity: 0.6; } to { transform: scale(2.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .dk-live::after { animation: none; } }
</style>
