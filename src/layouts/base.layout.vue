<script lang="ts" setup>
import { NIcon } from 'naive-ui';

import { RouterLink } from 'vue-router';
import { Home2, Menu2 } from '@vicons/tabler';

import { storeToRefs } from 'pinia';
import MenuLayout from '../components/MenuLayout.vue';
import NavbarButtons from '../components/NavbarButtons.vue';
import DkAccount from '@/components/DkAccount.vue';
import DkFooter from '@/components/DkFooter.vue';
import DkGoal from '@/components/DkGoal.vue';
import DkNav from '@/components/DkNav.vue';
import { useStyleStore } from '@/stores/style.store';
import { config } from '@/config';
import type { ToolCategory } from '@/tools/tools.types';
import { useToolStore } from '@/tools/tools.store';
import CollapsibleToolMenu from '@/components/CollapsibleToolMenu.vue';

const styleStore = useStyleStore();
const version = config.app.version;

const { t } = useI18n();

const toolStore = useToolStore();
const { favoriteTools, toolsByCategory } = storeToRefs(toolStore);

// Betting first (favourites and the Finance category); the developer and IT tools follow, folded until opened
const tools = computed<ToolCategory[]>(() => [
  ...(favoriteTools.value.length > 0 ? [{ name: t('tools.categories.favorite-tools'), components: favoriteTools.value }] : []),
  ...toolsByCategory.value.slice(0, 1),
]);
const devTools = computed<ToolCategory[]>(() => toolsByCategory.value.slice(1));
const { locale } = useI18n();
</script>

<template>
  <MenuLayout class="menu-layout" :class="{ isSmallScreen: styleStore.isSmallScreen }">
    <template #sider>
      <RouterLink to="/" class="hero-wrapper">
        <div class="text-wrapper">
          <div class="title">
            DEKROZO
          </div>
          <div class="divider" />
          <div class="subtitle">
            {{ $t('home.subtitle') }}
          </div>
        </div>
      </RouterLink>

      <div class="sider-content">
        <div v-if="styleStore.isSmallScreen" flex flex-col items-center>
          <locale-selector w="90%" />

          <div flex justify-center>
            <NavbarButtons />
          </div>
        </div>

        <DkNav />
        <DkGoal />

        <CollapsibleToolMenu :tools-by-category="tools" />
        <div class="dev-head">
          {{ locale === 'en' ? 'Developer & IT tools' : 'Vegla për zhvillues & IT' }}
        </div>
        <CollapsibleToolMenu :tools-by-category="devTools" collapsed-by-default />

        <DkNav part="about" />

        <div class="footer">
          <div>
            Dekrozo

            <span>v{{ version }}</span>
          </div>
          <div>
            Based on IT-Tools by
            Corentin Thomasset
            (GPL-3.0)
          </div>
        </div>
      </div>
    </template>

    <template #content>
      <div class="dk-topbar" flex items-center justify-center gap-2>
        <c-button
          circle
          variant="text"
          :aria-label="$t('home.toggleMenu')"
          @click="styleStore.isMenuCollapsed = !styleStore.isMenuCollapsed"
        >
          <NIcon size="25" :component="Menu2" />
        </c-button>

        <c-tooltip :tooltip="$t('home.home')" position="bottom">
          <c-button to="/" circle variant="text" :aria-label="$t('home.home')">
            <NIcon size="25" :component="Home2" />
          </c-button>
        </c-tooltip>

        <command-palette />

        <locale-selector v-if="!styleStore.isSmallScreen" />

        <div>
          <NavbarButtons v-if="!styleStore.isSmallScreen" />
        </div>
        <DkAccount />
      </div>
      <slot />
      <DkFooter />
    </template>
  </MenuLayout>
</template>

<style lang="less" scoped>
.dev-head {
  margin: 22px 10px 2px;
  padding-top: 12px;
  border-top: 1px solid var(--dk-line, #e5e9f0);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.55;
}
// ::v-deep(.n-layout-scroll-container) {
//     @percent: 4%;
//     @position: 25px;
//     @size: 50px;
//     @color: #eeeeee25;
//     background-image: radial-gradient(@color @percent, transparent @percent),
//         radial-gradient(@color @percent, transparent @percent);
//     background-position: 0 0, @position @position;
//     background-size: @size @size;
// }

.wallet-address {
  font-family: monospace;
  word-break: break-all;
  user-select: all;
}

.support-button {
  background: #273852;
  color: #fff !important;
  transition: padding ease 0.2s !important;

  &:hover {
    color: #fff;
    padding-left: 30px;
    padding-right: 30px;
  }
}

.footer {
  text-align: center;
  color: #838587;
  margin-top: 20px;
  padding: 20px 0;
}

.sider-content {
  padding-top: 128px;
  padding-bottom: 200px;
}

.hero-wrapper {
  position: absolute;
  display: block;
  left: 0;
  width: 100%;
  height: 118px;
  z-index: 10;
  overflow: hidden;
  text-decoration: none;
  background: linear-gradient(150deg, #132136 0%, #17304a 60%, #0f4a3c 130%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);

  .text-wrapper {
    position: absolute;
    left: 0;
    width: 100%;
    text-align: center;
    top: 22px;
    color: #fff;

    .title {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.14em;
    }

    .divider {
      width: 36px;
      height: 3px;
      border-radius: 4px;
      background-color: #34c597;
      margin: 8px auto 8px;
    }

    .subtitle {
      font-size: 13px;
      line-height: 1.4;
      padding: 0 14px;
      color: rgba(226, 232, 240, 0.8);
    }
  }
}
</style>
