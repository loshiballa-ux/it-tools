import re, pathlib, sys
root = pathlib.Path(sys.argv[1])
FORK = 'https://github.com/loshiballa-ux/it-tools'
WALLET = '0x0c4874b48711032Db83b3F14DF431A1AfD6b4C4e'
BRAND = re.compile(r'(?<![/=_@.\w-])(IT - TOOLS|IT[ -]Tools|IT-tools|it-tools)(?![\w/-]|\.\w)')
def edit(path, old, new, count=1):
    p = root/path; s = p.read_text()
    n = s.count(old)
    assert n >= 1 and (count == 0 or n == count), (path, old, n)
    p.write_text(s.replace(old, new))
def brand(path):
    p = root/path; p.write_text(BRAND.sub('Dekrozo', p.read_text()))

L = 'src/layouts/base.layout.vue'
edit(L, 'IT - TOOLS', 'DEKROZO')
edit(L, '            IT-Tools\n', '            Dekrozo\n')
edit(L, 'https://github.com/CorentinTh/it-tools/tree/v${version}', FORK)
edit(L, 'https://github.com/CorentinTh/it-tools/tree/${commitSha}', FORK + '/tree/${commitSha}')
s = (root/L).read_text()
s, n = re.subn(r'            © \{\{ new Date.*?Corentin Thomasset\n            </c-link>\n',
 '''            Based on IT-Tools by
            <c-link target="_blank" rel="noopener" href="https://github.com/CorentinTh/it-tools">
              Corentin Thomasset
            </c-link>
            (GPL-3.0)
''', s, flags=re.S); assert n == 1
s, n = re.subn(r'            href="https://www\.buymeacoffee\.com/cthmsst"\n            rel="noopener"\n            target="_blank"\n', '', s); assert n == 1
s = s.replace("@click=\"() => tracker.trackEvent({ eventName: 'Support button clicked' })\"", '@click="openSupport"')
s = s.replace('''        </c-tooltip>
      </div>
      <slot />''', '''        </c-tooltip>
      </div>

      <NModal v-model:show="showSupport" preset="card" title="Buy me a coffee - Loshi Balla" style="width: 92%; max-width: 460px">
        <p>Send crypto to this wallet (Ethereum-compatible address):</p>
        <p class="wallet-address">
          {{ walletAddress }}
        </p>
        <c-button @click="copy(walletAddress)">
          {{ copied ? 'Copied!' : 'Copy address' }}
        </c-button>
      </NModal>
      <slot />''')
s = s.replace("import { NIcon, useThemeVars } from 'naive-ui';", "import { NIcon, NModal, useThemeVars } from 'naive-ui';\nimport { useClipboard } from '@vueuse/core';")
s = s.replace('const { tracker } = useTracker();', f'''const {{ tracker }} = useTracker();

const walletAddress = '{WALLET}';
const showSupport = ref(false);
const {{ copy, copied }} = useClipboard({{ legacy: true }});

function openSupport() {{
  showSupport.value = true;
  tracker.trackEvent({{ eventName: 'Support button clicked' }});
}}''')
s = s.replace('.support-button {', '.wallet-address {\n  font-family: monospace;\n  word-break: break-all;\n  user-select: all;\n}\n\n.support-button {')
assert 'wallet-address">' in s and 'function openSupport' in s
(root/L).write_text(s)

for f in ['src/components/NavbarButtons.vue']:
    s = (root/f).read_text()
    s, n = re.subn(r'  <c-tooltip :tooltip="\$t\(\'home\.nav\.twitterX\'\)".*?</c-tooltip>\n\n', '', s, flags=re.S); assert n == 1
    s = s.replace('IconBrandX, ', '').replace('https://github.com/CorentinTh/it-tools', FORK); (root/f).write_text(s)

H = 'src/pages/Home.page.vue'
s = (root/H).read_text().replace('https://github.com/CorentinTh/it-tools', FORK)
s, n = re.subn(r"          \{\{ \$t\('home\.follow\.p2'\) \}\}\n          <a\n.*?>X</a>\.\n", '', s, flags=re.S); assert n == 1
s = s.replace('IT Tools - ', 'Dekrozo - '); (root/H).write_text(s)

C = 'src/modules/command-palette/command-palette.store.ts'
s = (root/C).read_text()
s, n = re.subn(r"    \{\n      name: 'Report a bug.*?icon: BugIcon,\n    \},\n", '', s, flags=re.S); assert n == 1
s = s.replace("import BugIcon from '~icons/mdi/bug-outline';\n", '').replace('https://github.com/CorentinTh/it-tools', FORK)
(root/C).write_text(s); brand(C)

about = f'''about:
  content: >
    # About Dekrozo

    Dekrozo is a free collection of handy online tools for developers and people working in IT.

    ## Open source

    Dekrozo is a modified version (December 2026) of [IT-Tools](https://github.com/CorentinTh/it-tools) by Corentin Thomasset, released under the GPL-3.0 license. The source code of this version is available on [GitHub]({FORK}).

    ## Support

    If you find these tools useful, use the "Buy me a coffee" button to support Loshi Balla.

'''
for p in sorted((root/'locales').glob('*.yml')):
    s = p.read_text()
    s = BRAND.sub('Dekrozo', s)
    s, n = re.subn(r'^about:\n(?:(?:[ \t].*)?\n)*(?:(?:[ \t].*)$)?', lambda m: about, s, flags=re.M); assert n <= 1, p
    p.write_text(s)

for f in ['index.html','vite.config.ts','src/layouts/tool.layout.vue','src/pages/About.vue','src/pages/404.page.vue',
          'scripts/create-tool.mjs','src/tools/otp-code-generator-and-validator/otp.service.ts']:
    brand(f)
for p in (root/'src').rglob('*.e2e.spec.ts'):
    p.write_text(p.read_text().replace(' - IT Tools', ' - Dekrozo'))
edit('src/tools/otp-code-generator-and-validator/otp.service.test.ts', 'IT-Tools', 'Dekrozo', 0)
edit('src/tools/qr-code-generator/qr-code-generator.vue', 'https://it-tools.tech', 'https://dekrozo.com')
s = (root/'index.html').read_text()
s = re.sub(r'\s*<meta (?:property|name)="(?:og:image|twitter:image|twitter:image:alt|twitter:site)"[^>]*/>', '', s)
s = s.replace('https://it-tools.tech', 'https://dekrozo.com'); (root/'index.html').write_text(s)


# ===================== REDESIGN (colors, buttons, new home page) =====================
def write(path, content):
    p = root / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content)

write('src/utils/category-color.ts', r"""const palette = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#3b82f6', '#84cc16', '#d946ef'];

export function categoryColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}
""")

write('src/components/ToolCard.vue', r"""<script setup lang="ts">
import { useThemeVars } from 'naive-ui';
import FavoriteButton from './FavoriteButton.vue';
import type { Tool } from '@/tools/tools.types';
import { categoryColor } from '@/utils/category-color';

const props = defineProps<{ tool: Tool & { category: string } }>();
const { tool } = toRefs(props);
const theme = useThemeVars();
const color = computed(() => categoryColor(tool.value.category));
</script>

<template>
  <router-link :to="tool.path" class="decoration-none">
    <c-card class="tool-card h-full transition transition-duration-0.3s !border-2px !hover:border-primary">
      <div flex items-center justify-between>
        <div class="icon-box" :style="{ background: color + '22', color }">
          <n-icon size="28" :component="tool.icon" />
        </div>

        <div flex items-center gap-8px>
          <div
            v-if="tool.isNew"
            class="rounded-full px-8px py-3px text-xs text-white dark:text-neutral-800"
            :style="{
              'background-color': theme.primaryColor,
            }"
          >
            {{ $t('toolCard.new') }}
          </div>

          <FavoriteButton :tool="tool" />
        </div>
      </div>

      <div class="truncat my-5px text-lg text-black dark:text-white">
        {{ tool.name }}
      </div>

      <div class="line-clamp-2 text-neutral-500 dark:text-neutral-400">
        {{ tool.description }}
      </div>

      <div class="badge" :style="{ background: color + '22', color }">
        {{ tool.category }}
      </div>
    </c-card>
  </router-link>
</template>

<style lang="less" scoped>
.tool-card {
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 24px rgba(99, 102, 241, 0.22);
  }
}

.icon-box {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge {
  display: inline-block;
  margin-top: 10px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
</style>
""")

write('src/pages/Home.page.vue', r"""<script setup lang="ts">
import { IconDragDrop } from '@tabler/icons-vue';
import { useHead } from '@vueuse/head';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import Draggable from 'vuedraggable';
import ToolCard from '../components/ToolCard.vue';
import { useToolStore } from '@/tools/tools.store';
import { categoryColor } from '@/utils/category-color';

const toolStore = useToolStore();
const router = useRouter();

useHead({ title: 'Dekrozo - Handy online tools for developers' });
const { t } = useI18n();

const favoriteTools = computed(() => toolStore.favoriteTools);
const categories = computed(() => toolStore.toolsByCategory.map(category => category.name));
const selectedCategory = ref('');
const shownTools = computed(() =>
  selectedCategory.value
    ? toolStore.tools.filter(tool => tool.category === selectedCategory.value)
    : toolStore.tools,
);

function chipStyle(name: string) {
  const color = categoryColor(name);
  return selectedCategory.value === name
    ? { background: color, borderColor: color, color: '#fff' }
    : { borderColor: color, color };
}

function scrollToTools() {
  document.getElementById('all-tools')?.scrollIntoView({ behavior: 'smooth' });
}

function openRandomTool() {
  const tools = toolStore.tools;
  const tool = tools[Math.floor(Math.random() * tools.length)];
  if (tool) {
    router.push(tool.path);
  }
}

// Update favorite tools order when drag is finished
function onUpdateFavoriteTools() {
  toolStore.updateFavoriteTools(favoriteTools.value); // Update the store with the new order
}
</script>

<template>
  <div class="pt-30px">
    <div class="grid-wrapper">
      <div class="hero">
        <h1 class="hero-title">
          Gjithçka që të duhet, <span class="hero-accent">në një vend</span>
        </h1>
        <p class="hero-text">
          Dekrozo bashkon vegla online falas për zhvillues dhe për këdo që punon në IT. Të shpejta, pa instalim dhe pa regjistrim.
        </p>
        <div class="hero-buttons">
          <button class="btn btn-primary" @click="scrollToTools">
            Shiko veglat
          </button>
          <button class="btn btn-pink" @click="openRandomTool">
            Vegël e rastësishme
          </button>
          <button class="btn btn-orange" disabled>
            Hyrje / Regjistrim · Së shpejti
          </button>
        </div>
      </div>

      <div class="stats">
        <div class="stat" style="background: linear-gradient(135deg, #6366f1, #8b5cf6)">
          <div class="stat-number">
            {{ toolStore.tools.length }}+
          </div>
          <div>vegla</div>
        </div>
        <div class="stat" style="background: linear-gradient(135deg, #ec4899, #f43f5e)">
          <div class="stat-number">
            {{ categories.length }}
          </div>
          <div>kategori</div>
        </div>
        <div class="stat" style="background: linear-gradient(135deg, #f59e0b, #f97316)">
          <div class="stat-number">
            100%
          </div>
          <div>falas</div>
        </div>
        <div class="stat" style="background: linear-gradient(135deg, #10b981, #06b6d4)">
          <div class="stat-number">
            0
          </div>
          <div>regjistrime të detyrueshme</div>
        </div>
      </div>

      <transition name="height">
        <div v-if="toolStore.favoriteTools.length > 0">
          <h3 class="mb-5px mt-25px text-neutral-400 font-500">
            {{ $t('home.categories.favoriteTools') }}
            <c-tooltip :tooltip="$t('home.categories.favoritesDndToolTip')">
              <n-icon :component="IconDragDrop" size="18" />
            </c-tooltip>
          </h3>
          <Draggable
            :list="favoriteTools"
            class="grid grid-cols-1 gap-12px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4"
            ghost-class="ghost-favorites-draggable"
            item-key="name"
            @end="onUpdateFavoriteTools"
          >
            <template #item="{ element: tool }">
              <ToolCard :tool="tool" />
            </template>
          </Draggable>
        </div>
      </transition>

      <div v-if="toolStore.newTools.length > 0">
        <h3 class="mb-5px mt-25px text-neutral-400 font-500">
          {{ t('home.categories.newestTools') }}
        </h3>
        <div class="grid grid-cols-1 gap-12px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4">
          <ToolCard v-for="tool in toolStore.newTools" :key="tool.name" :tool="tool" />
        </div>
      </div>

      <h3 id="all-tools" class="mb-10px mt-25px text-neutral-400 font-500">
        {{ $t('home.categories.allTools') }}
      </h3>
      <div class="chips">
        <button class="chip" :class="{ 'chip-active': !selectedCategory }" @click="selectedCategory = ''">
          Të gjitha
        </button>
        <button
          v-for="name in categories"
          :key="name"
          class="chip"
          :style="chipStyle(name)"
          @click="selectedCategory = name"
        >
          {{ name }}
        </button>
      </div>
      <div class="grid grid-cols-1 gap-12px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4">
        <ToolCard v-for="tool in shownTools" :key="tool.name" :tool="tool" />
      </div>

      <h3 class="mb-10px mt-40px text-neutral-400 font-500">
        Pse Dekrozo?
      </h3>
      <div class="features">
        <div class="feature" style="background: linear-gradient(135deg, #6366f1, #8b5cf6)">
          <div class="feature-icon">
            ⚡
          </div>
          <div class="feature-title">
            Të shpejta
          </div>
          <div>Hapen menjëherë dhe punojnë direkt në shfletuesin tënd.</div>
        </div>
        <div class="feature" style="background: linear-gradient(135deg, #ec4899, #f43f5e)">
          <div class="feature-icon">
            🔒
          </div>
          <div class="feature-title">
            Private
          </div>
          <div>Shumica e veglave punojnë në pajisjen tënde, pa dërguar të dhëna askund.</div>
        </div>
        <div class="feature" style="background: linear-gradient(135deg, #f59e0b, #f97316)">
          <div class="feature-icon">
            🎁
          </div>
          <div class="feature-title">
            Falas
          </div>
          <div>Pa abonim dhe pa kufizime. Përdori sa herë të duash.</div>
        </div>
      </div>

      <div class="soon">
        <div>
          <div class="soon-title">
            🚀 Së shpejti: llogaritë e klientëve
          </div>
          <div>Krijo llogari, hyr dhe përdor Dekrozo me më shumë mundësi.</div>
        </div>
        <button class="btn btn-orange" disabled>
          Së shpejti
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.height-enter-active,
.height-leave-active {
  transition: all 0.5s ease-in-out;
  overflow: hidden;
  max-height: 500px;
}

.height-enter-from,
.height-leave-to {
  max-height: 42px;
  overflow: hidden;
  opacity: 0;
  margin-bottom: 0;
}

.ghost-favorites-draggable {
  opacity: 0.4;
  background-color: #ccc;
  border: 2px dashed #666;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.2);
  transform: scale(1.1);
  animation: ghost-favorites-draggable-animation 0.2s ease-out;
}

@keyframes ghost-favorites-draggable-animation {
  0% {
    opacity: 0;
    transform: scale(0.9);
  }
  100% {
    opacity: 0.4;
    transform: scale(1.0);
  }
}

.hero {
  border-radius: 20px;
  padding: 48px 28px;
  text-align: center;
  color: #fff;
  background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 45%, #db2777 100%);
}

.hero-title {
  font-size: 40px;
  line-height: 1.15;
  margin: 0 0 14px;
}

.hero-accent {
  color: #fde68a;
}

.hero-text {
  max-width: 620px;
  margin: 0 auto 26px;
  font-size: 17px;
  opacity: 0.92;
}

.hero-buttons {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.btn {
  border: none;
  border-radius: 999px;
  padding: 12px 22px;
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
  }

  &:disabled {
    opacity: 0.8;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
}

.btn-primary {
  background: linear-gradient(135deg, #6366f1, #3b82f6);
}

.btn-pink {
  background: linear-gradient(135deg, #ec4899, #f43f5e);
}

.btn-orange {
  background: linear-gradient(135deg, #f59e0b, #f97316);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.stat {
  border-radius: 14px;
  padding: 16px;
  text-align: center;
  color: #fff;
}

.stat-number {
  font-size: 30px;
  font-weight: 700;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.chip {
  border: 2px solid #6366f1;
  background: transparent;
  color: #6366f1;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease;

  &:hover {
    transform: translateY(-2px);
  }
}

.chip-active {
  background: #6366f1;
  color: #fff;
}

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.feature {
  border-radius: 16px;
  padding: 22px;
  color: #fff;
}

.feature-icon {
  font-size: 30px;
}

.feature-title {
  font-size: 20px;
  font-weight: 700;
  margin: 6px 0;
}

.soon {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin: 30px 0 20px;
  padding: 22px 26px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(135deg, #0ea5e9, #6366f1);
}

.soon-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 4px;
}
</style>
""")

# Colors: indigo/violet instead of green
edit('src/ui/theme/themes.ts',
     "      color: '#18a058',\n      colorHover: '#1ea54c',\n      colorPressed: '#0C7A43',\n      colorFaded: '#18a0582f',\n    },\n    warning",
     "      color: '#6366f1',\n      colorHover: '#818cf8',\n      colorPressed: '#4f46e5',\n      colorFaded: '#6366f12f',\n    },\n    warning")
edit('src/ui/theme/themes.ts',
     "      color: '#1ea54c',\n      colorHover: '#36AD6A',\n      colorPressed: '#0C7A43',\n      colorFaded: '#18a0582f',",
     "      color: '#818cf8',\n      colorHover: '#a5b4fc',\n      colorPressed: '#6366f1',\n      colorFaded: '#818cf82f',")
for f in ['src/ui/c-select/c-select.theme.ts', 'src/ui/c-input-text/c-input-text.theme.ts']:
    edit(f, '#1ea54c1a', '#6366f11a', 0)
edit('src/themes.ts', "export const lightThemeOverrides: GlobalThemeOverrides = {\n  Menu: {",
     "export const lightThemeOverrides: GlobalThemeOverrides = {\n  common: {\n    primaryColor: '#6366f1FF',\n    primaryColorHover: '#818cf8FF',\n    primaryColorPressed: '#4f46e5FF',\n    primaryColorSuppl: '#818cf8FF',\n  },\n\n  Menu: {")
edit('src/themes.ts',
     "    primaryColor: '#1ea54cFF',\n    primaryColorHover: '#36AD6AFF',\n    primaryColorPressed: '#0C7A43FF',\n    primaryColorSuppl: '#36AD6AFF',",
     "    primaryColor: '#818cf8FF',\n    primaryColorHover: '#a5b4fcFF',\n    primaryColorPressed: '#6366f1FF',\n    primaryColorSuppl: '#a5b4fcFF',")
edit('src/layouts/base.layout.vue',
     "  background: rgb(37, 99, 108);\n  background: linear-gradient(48deg, rgba(37, 99, 108, 1) 0%, rgba(59, 149, 111, 1) 60%, rgba(20, 160, 88, 1) 100%);",
     "  background: linear-gradient(48deg, #f59e0b 0%, #f43f5e 60%, #ec4899 100%);")
edit('src/layouts/base.layout.vue', "  .gradient {\n    margin-top: -65px;", "  .gradient {\n    filter: hue-rotate(95deg);\n    margin-top: -65px;")
