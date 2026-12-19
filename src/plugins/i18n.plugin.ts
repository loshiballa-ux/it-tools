import messages from '@intlify/unplugin-vue-i18n/messages';
import { get } from '@vueuse/core';
import type { Plugin } from 'vue';
import { createI18n } from 'vue-i18n';

function initialLocale(): string {
  try {
    const saved = localStorage.getItem('dk_lang');
    if (saved === 'sq' || saved === 'en') {
      return saved;
    }
  }
  catch {}
  const fromCookie = /(?:^|;\s*)dk_lang=(sq|en)/.exec(document.cookie);
  return fromCookie ? fromCookie[1] : 'sq';
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  fallbackLocale: 'en',
  messages,
});

export const i18nPlugin: Plugin = {
  install: (app) => {
    app.use(i18n);
  },
};

export const translate = function (localeKey: string) {
  const hasKey = i18n.global.te(localeKey, get(i18n.global.locale));
  return hasKey ? i18n.global.t(localeKey) : localeKey;
};
