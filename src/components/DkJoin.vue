<script setup lang="ts">
// Shown to visitors (no account) where an action needs one: placing a bet, my bets, the AI analysis
const props = defineProps<{ small?: boolean; why?: string }>();
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
</script>

<template>
  <div class="dj" :class="{ small: props.small }">
    <b>{{ T('Krijo një llogari falas', 'Create a free account') }}</b>
    <p>{{ props.why || T('Merr €10,000 para virtuale, vendos baste mbi ndeshje të vërteta dhe ndiq kuponët e tu. Pa kartë, pa para reale.', 'Get €10,000 in play money, bet on real matches and follow your tickets. No card, no real money.') }}</p>
    <div class="dj-b">
      <a class="dj-go" href="/#signup">{{ T('Regjistrohu falas', 'Sign up free') }}</a>
      <a class="dj-in" href="/#login">{{ T('Kam llogari: Hyr', 'I have an account: Sign in') }}</a>
    </div>
  </div>
</template>

<style scoped>
.dj { border: 1px solid var(--dk-line, #e5e9f0); background: var(--dk-surface, #fff); border-radius: 14px; padding: 22px; margin: 12px 0; text-align: center; }
.dj.small { padding: 14px; text-align: left; }
.dj b { font-size: 18px; display: block; }
.dj.small b { font-size: 15px; }
.dj p { margin: 6px 0 14px; opacity: 0.8; font-size: 14px; }
.dj-b { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.dj.small .dj-b { justify-content: flex-start; }
.dj-go, .dj-in { text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 10px; padding: 10px 16px; }
.dj-go { background: #12916b; color: #fff; }
.dj-go:hover { background: #0f8664; }
.dj-in { border: 1px solid var(--dk-line, #d5dde7); color: inherit; }
</style>
