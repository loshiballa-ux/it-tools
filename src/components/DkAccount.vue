<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { initials, loadMe, logout, me, visitor } from '../utils/dk-account';
import DkIcon from './DkIcon.vue';

const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const open = ref(false);
const root = ref<HTMLElement | null>(null);
function go(p: string) {
  open.value = false;
  void router.push(p);
}
function outside(e: Event) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) {
    open.value = false;
  }
}
onMounted(() => {
  void loadMe();
  document.addEventListener('pointerdown', outside);
});
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside));
</script>

<template>
  <div v-if="visitor" class="acc-v" data-no-translate>
    <a class="acc-in" href="/#login">{{ T('Hyr', 'Sign in') }}</a>
    <a class="acc-up" href="/#signup">{{ T('Regjistrohu falas', 'Sign up free') }}</a>
  </div>
  <div v-else ref="root" class="acc" data-no-translate>
    <button type="button" class="acc-av" :aria-label="T('Llogaria ime', 'My account')" :aria-expanded="open" @click="open = !open">
      {{ initials(me) }}
    </button>
    <div v-if="open" class="acc-menu" role="menu">
      <div class="acc-head">
        <span class="acc-av big">{{ initials(me) }}</span>
        <div>
          <b>{{ me ? `${me.firstName} ${me.lastName}` : '…' }}</b>
          <small>{{ me?.email }}</small>
        </div>
      </div>
      <button type="button" role="menuitem" @click="go('/profile')">
        <DkIcon name="user" /> {{ T('Profili im', 'My profile') }}
      </button>
      <button type="button" role="menuitem" @click="go('/sports?tab=bets')">
        <DkIcon name="ticket" /> {{ T('Kuponët e mi', 'My bets') }}
      </button>
      <button type="button" role="menuitem" @click="go('/profile#settings')">
        <DkIcon name="settings" /> {{ T('Cilësimet', 'Settings') }}
      </button>
      <button v-if="me?.admin" type="button" role="menuitem" @click="go('/admin')">
        <DkIcon name="tool" /> Admin
      </button>
      <button type="button" role="menuitem" class="out" @click="logout">
        ↪ {{ T('Dil', 'Sign out') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.acc-v { display: flex; gap: 8px; align-items: center; }
.acc-v a { text-decoration: none; font-weight: 700; font-size: 13.5px; border-radius: 9px; padding: 8px 12px; white-space: nowrap; }
.acc-in { color: inherit; border: 1px solid var(--dk-line, #d5dde7); }
.acc-up { background: #12916b; color: #fff; }
.acc-up:hover { background: #0f8664; }
@media (max-width: 520px) { .acc-in { display: none; } }
.acc { position: relative; }
.acc-av { width: 40px; height: 40px; border-radius: 50%; border: 2px solid #fff; cursor: pointer; font-weight: 900; font-size: 14px; letter-spacing: 0.02em; color: #fff; background: linear-gradient(135deg, #415d86, #182334); box-shadow: 0 4px 12px rgba(15, 23, 42, 0.3); display: inline-flex; align-items: center; justify-content: center; }
.acc-av.big { width: 46px; height: 46px; font-size: 16px; flex: none; }
.acc-menu { position: absolute; right: 0; top: 48px; z-index: 300; width: 250px; border-radius: 18px; padding: 8px; background: #fff; color: #1c2430; box-shadow: 0 16px 40px rgba(10, 15, 25, 0.25); border: 1px solid rgba(148, 163, 184, 0.4); }
.dark .acc-menu { background: #212935; color: #e4e9f0; }
.acc-head { display: flex; gap: 10px; align-items: center; padding: 8px 8px 12px; border-bottom: 1px solid rgba(148, 163, 184, 0.3); margin-bottom: 6px; }
.acc-head b { display: block; font-size: 14px; }
.acc-head small { display: block; font-size: 11.5px; opacity: 0.7; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
.acc-menu button[role='menuitem'] { display: block; width: 100%; text-align: left; border: 0; background: transparent; color: inherit; padding: 10px 10px; border-radius: 12px; font-weight: 700; font-size: 14px; cursor: pointer; }
.acc-menu button[role='menuitem']:hover { background: rgba(148, 163, 184, 0.18); }
.acc-menu .out { color: #c62828; border-top: 1px solid rgba(148, 163, 184, 0.3) !important; margin-top: 4px; border-radius: 0 0 12px 12px !important; }
</style>
