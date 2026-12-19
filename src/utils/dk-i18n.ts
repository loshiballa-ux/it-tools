// Runtime translator for the parts of the interface that are plain text in templates.
// Titles and descriptions of tools use vue-i18n (locales/*.yml); this covers everything else
// (labels, placeholders, buttons, messages) in both directions: English -> Albanian and Albanian -> English.
import { watch } from 'vue';
import { EN2SQ, SQ2EN } from './dk-dict';
import { i18n } from '@/plugins/i18n.plugin';

type Lang = 'sq' | 'en';
interface Rule { re: RegExp; to: string }
interface Table { exact: Map<string, string>; rules: Rule[] }

function compile(dict: Record<string, string>): Table {
  const exact = new Map<string, string>();
  const rules: Rule[] = [];
  for (const [key, value] of Object.entries(dict)) {
    if (key.includes('{}')) {
      let i = 0;
      const re = new RegExp(`^${key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\}/g, '(.+?)')}$`, 's');
      rules.push({ re, to: value.replace(/\{\}/g, () => `$${++i}`) });
    }
    else {
      exact.set(key, value);
    }
  }
  return { exact, rules };
}

const tables: Record<Lang, Table> = { sq: compile(EN2SQ), en: compile(SQ2EN) };

export function translateText(text: string, lang: Lang): string {
  const lead = text.match(/^\s*/)![0];
  const trail = text.match(/\s*$/)![0];
  const core = text.trim().replace(/[\s\u00A0]+/g, ' ');
  if (!core) {
    return text;
  }
  const table = tables[lang];
  const hit = table.exact.get(core);
  if (hit !== undefined) {
    return lead + hit + trail;
  }
  for (const rule of table.rules) {
    if (rule.re.test(core)) {
      return lead + core.replace(rule.re, rule.to) + trail;
    }
  }
  return text;
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT']);
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const texts = new WeakMap<Node, { orig: string; shown: string }>();
const attrs = new WeakMap<Element, Record<string, { orig: string; shown: string }>>();

function currentLang(): Lang {
  return (i18n.global.locale.value as string) === 'en' ? 'en' : 'sq';
}

function skipped(el: Element | null): boolean {
  return !!el && (SKIP.has(el.tagName) || !!el.closest('[data-no-translate],.cm-editor,[contenteditable="true"]'));
}

function doText(node: Text, lang: Lang) {
  if (skipped(node.parentElement)) {
    return;
  }
  const cur = node.nodeValue ?? '';
  const rec = texts.get(node);
  const orig = rec && rec.shown === cur ? rec.orig : cur;
  if (!orig.trim()) {
    return;
  }
  const out = translateText(orig, lang);
  if (out !== cur) {
    node.nodeValue = out;
  }
  texts.set(node, { orig, shown: out });
}

function doAttrs(el: Element, lang: Lang) {
  if (skipped(el)) {
    return;
  }
  for (const name of ATTRS) {
    const cur = el.getAttribute(name);
    if (cur === null) {
      continue;
    }
    const all = attrs.get(el) ?? {};
    const rec = all[name];
    const orig = rec && rec.shown === cur ? rec.orig : cur;
    const out = translateText(orig, lang);
    if (out !== cur) {
      el.setAttribute(name, out);
    }
    all[name] = { orig, shown: out };
    attrs.set(el, all);
  }
}

function walk(root: Node, lang: Lang) {
  if (root.nodeType === Node.TEXT_NODE) {
    doText(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) {
    return;
  }
  doAttrs(root as Element, lang);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) {
      doText(n as Text, lang);
    }
    else {
      doAttrs(n as Element, lang);
    }
    n = walker.nextNode();
  }
}

function persist(lang: Lang) {
  try {
    localStorage.setItem('dk_lang', lang);
  }
  catch {}
  document.cookie = `dk_lang=${lang};path=/;max-age=31536000;SameSite=Lax;Secure`;
  document.documentElement.lang = lang;
}

export function startDkTranslator() {
  persist(currentLang());
  const observer = new MutationObserver((records) => {
    const lang = currentLang();
    for (const r of records) {
      if (r.type === 'childList') {
        r.addedNodes.forEach(n => walk(n, lang));
      }
      else if (r.type === 'characterData') {
        walk(r.target, lang);
      }
      else if (r.type === 'attributes') {
        doAttrs(r.target as Element, lang);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  walk(document.body, currentLang());
  watch(i18n.global.locale, () => {
    persist(currentLang());
    walk(document.body, currentLang());
  });
}
