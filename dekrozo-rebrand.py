import re, pathlib, sys, json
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
          <button class="btn btn-orange" @click="router.push('/signup')">
            Regjistrohu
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
            🚀 Krijo llogarinë tënde
          </div>
          <div>Regjistrohu me emrin, mbiemrin dhe email-in tënd. Merr një kod 6-shifror dhe je gati.</div>
        </div>
        <button class="btn btn-orange" @click="router.push('/signup')">
          Regjistrohu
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


write('worker/index.js', '// Dekrozo sign-up backend: sends a 6-digit code with Resend, verifies it, then sends a welcome email.\n// Needs: D1 binding "DB", secrets RESEND_API_KEY and CODE_PEPPER (any long random text).\nimport { verificationEmail, welcomeEmail } from \'./emails.js\';\n\nconst CODE_TTL = 10 * 60; // seconds\nconst COOLDOWN = 60; // seconds between codes for the same email\nconst MAX_ATTEMPTS = 5;\nconst IP_LIMIT = 10; // codes per IP per hour\nconst IP_WINDOW = 60 * 60;\nconst ALLOWED_ORIGINS = [\'https://dekrozo.com\', \'https://www.dekrozo.com\'];\n\nconst json = (data, status = 200) =>\n  new Response(JSON.stringify(data), {\n    status,\n    headers: { \'content-type\': \'application/json; charset=utf-8\', \'cache-control\': \'no-store\' },\n  });\n\nfunction cleanName(value) {\n  if (typeof value !== \'string\') {\n    return null;\n  }\n  const name = value.normalize(\'NFC\').trim().replace(/\\s+/g, \' \');\n  if (name.length < 1 || name.length > 60 || !/^[\\p{L}\\p{M}][\\p{L}\\p{M}\' .-]*$/u.test(name)) {\n    return null;\n  }\n  return name;\n}\n\nfunction cleanEmail(value) {\n  if (typeof value !== \'string\') {\n    return null;\n  }\n  const email = value.trim().toLowerCase();\n  if (email.length > 254 || !/^[^\\s@<>"\',;:\\\\]{1,64}@[^\\s@<>"\',;:\\\\]+\\.[a-z]{2,}$/.test(email)) {\n    return null;\n  }\n  return email;\n}\n\nfunction randomCode() {\n  const buffer = new Uint32Array(1);\n  const limit = Math.floor(0x100000000 / 1000000) * 1000000; // avoids modulo bias\n  let n;\n  do {\n    crypto.getRandomValues(buffer);\n    n = buffer[0];\n  } while (n >= limit);\n  return String(n % 1000000).padStart(6, \'0\');\n}\n\nasync function hashCode(email, code, pepper) {\n  const data = new TextEncoder().encode(`${email}:${code}:${pepper}`);\n  const digest = await crypto.subtle.digest(\'SHA-256\', data);\n  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, \'0\')).join(\'\');\n}\n\nfunction safeEqual(a, b) {\n  if (a.length !== b.length) {\n    return false;\n  }\n  let diff = 0;\n  for (let i = 0; i < a.length; i++) {\n    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);\n  }\n  return diff === 0;\n}\n\nasync function sendEmail(env, { to, subject, html, text }) {\n  if (!env.RESEND_API_KEY) {\n    const error = new Error(\'RESEND_API_KEY is not set\');\n    error.reason = \'missing_RESEND_API_KEY\';\n    throw error;\n  }\n  const response = await fetch(\'https://api.resend.com/emails\', {\n    method: \'POST\',\n    headers: { \'Authorization\': `Bearer ${env.RESEND_API_KEY}`, \'Content-Type\': \'application/json\' },\n    body: JSON.stringify({ from: env.MAIL_FROM || \'Dekrozo <no-reply@dekrozo.com>\', to: [to], subject, html, text }),\n  });\n  if (!response.ok) {\n    // Only the error *name* from Resend is kept (e.g. invalid_api_key) - never the email body or the code.\n    let name = \'\';\n    try {\n      const data = await response.json();\n      name = String(data?.name || \'\').replace(/[^a-z_]/gi, \'\').slice(0, 40);\n    }\n    catch {}\n    const error = new Error(`Resend error ${response.status} ${name}`);\n    error.reason = `resend_${response.status}${name ? `_${name}` : \'\'}`;\n    throw error;\n  }\n}\n\n// Optional anti-bot check: active only when the secret TURNSTILE_SECRET is set in Cloudflare.\nasync function checkTurnstile(env, token, ip) {\n  if (typeof token !== \'string\' || token.length < 10 || token.length > 4096) {\n    return false;\n  }\n  try {\n    const response = await fetch(\'https://challenges.cloudflare.com/turnstile/v0/siteverify\', {\n      method: \'POST\',\n      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),\n    });\n    const result = await response.json();\n    return result.success === true;\n  } catch {\n    return false;\n  }\n}\n\n// Optional: tell the site owner about new sign-ups. Active only when the secret WEBHOOK_URL is set (https only).\n// Discord and Slack webhook URLs get their native format; any other URL receives plain JSON.\nasync function notifyWebhook(env, user) {\n  const url = env.WEBHOOK_URL;\n  if (typeof url !== \'string\' || !url.startsWith(\'https://\')) {\n    return;\n  }\n  const line = `Regjistrim i ri në Dekrozo: ${user.firstName} ${user.lastName} <${user.email}>`;\n  let payload;\n  if (url.includes(\'discord.com/api/webhooks\') || url.includes(\'discordapp.com/api/webhooks\')) {\n    payload = { content: `🎉 ${line}`, allowed_mentions: { parse: [] } };\n  }\n  else if (url.includes(\'hooks.slack.com\')) {\n    payload = { text: `🎉 ${line}` };\n  }\n  else {\n    payload = { event: \'signup\', firstName: user.firstName, lastName: user.lastName, email: user.email, at: new Date().toISOString(), text: line };\n  }\n  try {\n    await fetch(url, { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(payload) });\n  }\n  catch (error) {\n    console.error(\'webhook failed\');\n  }\n}\n\nasync function readBody(request) {\n  const raw = await request.text();\n  if (raw.length > 2000) {\n    return null;\n  }\n  try {\n    const data = JSON.parse(raw);\n    return data && typeof data === \'object\' ? data : null;\n  } catch {\n    return null;\n  }\n}\n\nasync function requestCode(request, env) {\n  const body = await readBody(request);\n  const firstName = cleanName(body?.firstName);\n  const lastName = cleanName(body?.lastName);\n  const email = cleanEmail(body?.email);\n  if (!firstName || !lastName || !email) {\n    return json({ error: \'invalid_input\' }, 400);\n  }\n\n  const ip = request.headers.get(\'CF-Connecting-IP\') || \'unknown\';\n  if (env.TURNSTILE_SECRET && !(await checkTurnstile(env, body?.turnstileToken, ip))) {\n    return json({ error: \'captcha_failed\' }, 400);\n  }\n\n  const now = Math.floor(Date.now() / 1000);\n  await env.DB.prepare(\'DELETE FROM send_log WHERE sent_at < ?\').bind(now - IP_WINDOW).run();\n  await env.DB.prepare(\'DELETE FROM signup_codes WHERE expires_at < ?\').bind(now - 3600).run();\n\n  const recent = await env.DB.prepare(\'SELECT COUNT(*) AS n FROM send_log WHERE ip = ? AND sent_at >= ?\').bind(ip, now - IP_WINDOW).first();\n  if (recent.n >= IP_LIMIT) {\n    return json({ error: \'too_many_requests\' }, 429);\n  }\n\n  // Same answer whether or not the email already has an account, so nobody can probe who is registered.\n  const existing = await env.DB.prepare(\'SELECT 1 AS found FROM users WHERE email = ?\').bind(email).first();\n  if (existing) {\n    return json({ ok: true });\n  }\n\n  const previous = await env.DB.prepare(\'SELECT last_sent_at FROM signup_codes WHERE email = ?\').bind(email).first();\n  if (previous && previous.last_sent_at > now - COOLDOWN) {\n    return json({ error: \'wait_before_retry\', retryAfter: previous.last_sent_at + COOLDOWN - now }, 429);\n  }\n\n  const code = randomCode();\n  const codeHash = await hashCode(email, code, env.CODE_PEPPER);\n  await env.DB.prepare(\n    `INSERT INTO signup_codes (email, first_name, last_name, code_hash, expires_at, attempts, last_sent_at)\n     VALUES (?, ?, ?, ?, ?, 0, ?)\n     ON CONFLICT(email) DO UPDATE SET first_name = excluded.first_name, last_name = excluded.last_name,\n       code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, last_sent_at = excluded.last_sent_at`,\n  ).bind(email, firstName, lastName, codeHash, now + CODE_TTL, now).run();\n  await env.DB.prepare(\'INSERT INTO send_log (ip, sent_at) VALUES (?, ?)\').bind(ip, now).run();\n\n  try {\n    await sendEmail(env, { to: email, ...verificationEmail({ firstName, lastName, code }) });\n  } catch (error) {\n    console.error(error.message);\n    await env.DB.prepare(\'DELETE FROM signup_codes WHERE email = ?\').bind(email).run();\n    return json({ error: \'email_failed\', reason: error.reason || \'unknown\' }, 502);\n  }\n  return json({ ok: true });\n}\n\nasync function verifyCode(request, env, ctx) {\n  const body = await readBody(request);\n  const email = cleanEmail(body?.email);\n  const code = typeof body?.code === \'string\' ? body.code.trim() : \'\';\n  if (!email || !/^\\d{6}$/.test(code)) {\n    return json({ error: \'invalid_input\' }, 400);\n  }\n\n  const now = Math.floor(Date.now() / 1000);\n  // Counts the attempt first, in one step, so parallel guesses cannot bypass the limit.\n  const row = await env.DB.prepare(\n    \'UPDATE signup_codes SET attempts = attempts + 1 WHERE email = ? AND attempts < ? AND expires_at >= ? RETURNING *\',\n  ).bind(email, MAX_ATTEMPTS, now).first();\n  if (!row) {\n    return json({ error: \'invalid_or_expired_code\' }, 400);\n  }\n\n  const submitted = await hashCode(email, code, env.CODE_PEPPER);\n  if (!safeEqual(submitted, row.code_hash)) {\n    return json({ error: \'invalid_or_expired_code\' }, 400);\n  }\n\n  await env.DB.prepare(\'DELETE FROM signup_codes WHERE email = ?\').bind(email).run();\n  await env.DB.prepare(\'INSERT OR IGNORE INTO users (email, first_name, last_name, created_at) VALUES (?, ?, ?, ?)\')\n    .bind(email, row.first_name, row.last_name, now).run();\n\n  ctx.waitUntil(\n    sendEmail(env, { to: email, ...welcomeEmail({ firstName: row.first_name, lastName: row.last_name, email }) })\n      .catch(error => console.error(error.message)),\n  );\n  ctx.waitUntil(notifyWebhook(env, { firstName: row.first_name, lastName: row.last_name, email }));\n  return json({ ok: true, user: { firstName: row.first_name, lastName: row.last_name, email } });\n}\n\nexport default {\n  async fetch(request, env, ctx) {\n    const { pathname } = new URL(request.url);\n    if (request.method !== \'POST\' || !(pathname === \'/api/signup/request\' || pathname === \'/api/signup/verify\')) {\n      return json({ error: \'not_found\' }, 404);\n    }\n    const origin = request.headers.get(\'Origin\');\n    if (origin && !ALLOWED_ORIGINS.includes(origin)) {\n      return json({ error: \'forbidden\' }, 403);\n    }\n    return pathname === \'/api/signup/request\' ? requestCode(request, env) : verifyCode(request, env, ctx);\n  },\n};\n')


write('worker/emails.js', '// Email templates for Dekrozo (Albanian). Table-based HTML with inline CSS so it works in Gmail, Outlook and Apple Mail.\n\nconst SITE = \'https://dekrozo.com\';\n\nexport function escapeHtml(value) {\n  return String(value)\n    .replace(/&/g, \'&amp;\')\n    .replace(/</g, \'&lt;\')\n    .replace(/>/g, \'&gt;\')\n    .replace(/"/g, \'&quot;\')\n    .replace(/\'/g, \'&#39;\');\n}\n\nfunction layout({ preheader, title, bodyHtml }) {\n  const year = new Date().getFullYear();\n  return `<!DOCTYPE html>\n<html lang="sq">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<meta name="color-scheme" content="light">\n<title>${escapeHtml(title)}</title>\n</head>\n<body style="margin:0;padding:0;background:#f1f5f9;">\n<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f1f5f9;">${escapeHtml(preheader)}</div>\n<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;">\n<tr><td align="center" style="padding:28px 12px;">\n  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(79,70,229,0.15);">\n    <tr><td align="center" bgcolor="#6366f1" style="background:#6366f1;background-image:linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#db2777 100%);padding:34px 24px;">\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:800;letter-spacing:6px;color:#ffffff;">DEKROZO</div>\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#e0e7ff;margin-top:6px;">Gjithçka që të duhet, në një vend</div>\n    </td></tr>\n    <tr><td style="padding:34px 36px 10px 36px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#334155;">\n      ${bodyHtml}\n    </td></tr>\n    <tr><td style="padding:10px 36px 30px 36px;">\n      <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 16px 0;">\n      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#94a3b8;">\n        <strong style="color:#64748b;">Autenticiteti i Dekrozo.</strong>\n        Ky email është dërguar nga Dekrozo (dekrozo.com). Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\n        Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}. Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\n      </p>\n      <p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#94a3b8;">© ${year} Dekrozo · dekrozo.com</p>\n    </td></tr>\n  </table>\n</td></tr>\n</table>\n</body>\n</html>`;\n}\n\nfunction authenticityText() {\n  return [\n    \'--\',\n    \'Autenticiteti i Dekrozo: Ky email është dërguar nga Dekrozo (dekrozo.com).\',\n    \'Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\',\n    `Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}.`,\n    \'Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\',\n  ].join(\'\\n\');\n}\n\nexport function verificationEmail({ firstName, lastName, code }) {\n  const fullName = `${firstName} ${lastName}`;\n  const digits = String(code)\n    .split(\'\')\n    .map(d => `<td align="center" width="46" style="width:46px;height:58px;background:#eef2ff;border:2px solid #c7d2fe;border-radius:12px;font-family:\'Courier New\',monospace;font-size:32px;font-weight:700;color:#4f46e5;">${escapeHtml(d)}</td>`)\n    .join(\'<td width="8" style="width:8px;"></td>\');\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.3;color:#1e1b4b;">Verifiko email-in tënd</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">Faleminderit që po krijon llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të përfunduar regjistrimin:</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 22px auto;"><tr>${digits}</tr></table>\n      <p style="margin:0 0 8px 0;text-align:center;font-size:14px;color:#64748b;">Kodi vlen <strong>10 minuta</strong>. Mos e ndaj me askënd.</p>`;\n\n  const text = [\n    `Përshëndetje ${fullName},`,\n    \'\',\n    \'Faleminderit që po krijon llogarinë tënde në Dekrozo.\',\n    `Kodi yt i verifikimit është: ${code}`,\n    \'Kodi vlen 10 minuta. Mos e ndaj me askënd.\',\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: \'Kodi yt i verifikimit në Dekrozo\',\n    html: layout({ preheader: \'Kodi yt 6-shifror për të përfunduar regjistrimin.\', title: \'Verifiko email-in tënd\', bodyHtml }),\n    text,\n  };\n}\n\nexport function welcomeEmail({ firstName, lastName, email }) {\n  const fullName = `${firstName} ${lastName}`;\n  const item = (color, emoji, title, text) => `\n      <tr>\n        <td width="48" valign="top" style="padding:0 0 14px 0;"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background:${color};font-size:20px;">${emoji}</div></td>\n        <td valign="top" style="padding:0 0 14px 6px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#334155;"><strong style="color:#1e1b4b;">${title}</strong><br>${text}</td>\n      </tr>`;\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:26px;line-height:1.3;color:#1e1b4b;">Mirë se erdhe në Dekrozo, ${escapeHtml(firstName)}! 🎉</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">Llogaria jote u krijua me sukses me email-in <strong>${escapeHtml(email)}</strong>. Jemi të lumtur që je me ne!</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 10px 0;">\n        ${item(\'#e0e7ff\', \'⚡\', \'Vegla të shpejta\', \'Dhjetëra vegla që hapen menjëherë, direkt në shfletuesin tënd.\')}\n        ${item(\'#fce7f3\', \'⭐\', \'Të preferuarat\', \'Ruaj veglat që përdor më shumë dhe gjeji lehtë çdo herë.\')}\n        ${item(\'#ffedd5\', \'🚀\', \'Gjithmonë diçka e re\', \'Po punojmë për më shumë mundësi për klientët tanë.\')}\n      </table>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:10px auto 24px auto;"><tr>\n        <td align="center" bgcolor="#6366f1" style="border-radius:999px;background:#6366f1;background-image:linear-gradient(135deg,#6366f1,#8b5cf6);">\n          <a href="${SITE}" style="display:inline-block;padding:14px 34px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">Hap Dekrozo</a>\n        </td>\n      </tr></table>`;\n\n  const text = [\n    `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    \'\',\n    `Përshëndetje ${fullName},`,\n    `Llogaria jote u krijua me sukses me email-in ${email}.`,\n    `Hap Dekrozo: ${SITE}`,\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    html: layout({ preheader: \'Llogaria jote u krijua me sukses.\', title: \'Mirë se erdhe në Dekrozo\', bodyHtml }),\n    text,\n  };\n}\n')


write('src/pages/Signup.page.vue', '<template>\n  <div class="signup">\n    <div class="card">\n      <h1 class="title">\n        Krijo llogarinë në Dekrozo\n      </h1>\n\n      <div v-show="step === \'form\'">\n        <p class="sub">\n          Shkruaj emrin, mbiemrin dhe email-in. Do të marrësh një kod 6-shifror.\n        </p>\n        <form @submit.prevent="requestCode">\n          <label>Emri</label>\n          <input v-model="firstName" type="text" autocomplete="given-name" maxlength="60" required>\n          <label>Mbiemri</label>\n          <input v-model="lastName" type="text" autocomplete="family-name" maxlength="60" required>\n          <label>Email</label>\n          <input v-model="email" type="email" autocomplete="email" maxlength="254" required>\n          <div ref="captchaEl" class="captcha" />\n          <p v-if="error" class="error">\n            {{ error }}\n          </p>\n          <button class="btn" type="submit" :disabled="loading">\n            {{ loading ? \'Po dërgohet...\' : \'Dërgo kodin\' }}\n          </button>\n        </form>\n      </div>\n\n      <div v-if="step === \'code\'">\n        <p class="sub">\n          Të dërguam një kod 6-shifror te <b>{{ email }}</b>. Shkruaje më poshtë (vlen 10 minuta).\n        </p>\n        <form @submit.prevent="verifyCode">\n          <label>Kodi</label>\n          <input\n            v-model="code" class="code" type="text" inputmode="numeric" autocomplete="one-time-code"\n            maxlength="6" placeholder="000000" required\n          >\n          <p v-if="error" class="error">\n            {{ error }}\n          </p>\n          <button class="btn" type="submit" :disabled="loading">\n            {{ loading ? \'Po kontrollohet...\' : \'Verifiko\' }}\n          </button>\n          <button class="link" type="button" @click="backToForm">\n            Ndrysho email-in ose dërgo kodin përsëri\n          </button>\n        </form>\n      </div>\n\n      <div v-if="step === \'done\'" class="done">\n        <div class="big">\n          🎉\n        </div>\n        <p class="sub">\n          Mirë se erdhe, {{ firstName }}! Llogaria u krijua dhe të dërguam një email mirëseardhjeje.\n        </p>\n        <button class="btn" type="button" @click="router.push(\'/\')">\n          Shko te veglat\n        </button>\n      </div>\n    </div>\n  </div>\n</template>\n\n<script setup lang="ts">\nimport { onMounted, ref } from \'vue\';\nimport { useRouter } from \'vue-router\';\nimport { useHead } from \'@vueuse/head\';\n\nuseHead({ title: \'Regjistrohu - Dekrozo\' });\n\nconst router = useRouter();\nconst step = ref<\'form\' | \'code\' | \'done\'>(\'form\');\nconst firstName = ref(\'\');\nconst lastName = ref(\'\');\nconst email = ref(\'\');\nconst code = ref(\'\');\nconst error = ref(\'\');\nconst loading = ref(false);\nconst captchaEl = ref<HTMLElement | null>(null);\nlet captchaToken = \'\';\nlet widgetId: unknown = null;\n\n// @ts-ignore -- optional build variable\nconst siteKey: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? \'\';\n\nonMounted(() => {\n  if (!siteKey) {\n    return;\n  }\n  const w = window as unknown as { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => unknown } };\n  const render = () => {\n    if (w.turnstile && captchaEl.value) {\n      widgetId = w.turnstile.render(captchaEl.value, {\n        \'sitekey\': siteKey,\n        \'callback\': (t: string) => { captchaToken = t; },\n        \'expired-callback\': () => { captchaToken = \'\'; },\n      });\n    }\n  };\n  if (w.turnstile) {\n    render();\n    return;\n  }\n  const s = document.createElement(\'script\');\n  s.src = \'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit\';\n  s.async = true;\n  s.onload = render;\n  document.head.appendChild(s);\n});\n\nfunction resetCaptcha() {\n  captchaToken = \'\';\n  const w = window as unknown as { turnstile?: { reset: (id: unknown) => void } };\n  if (siteKey && w.turnstile && widgetId !== null) {\n    w.turnstile.reset(widgetId);\n  }\n}\n\nfunction message(err: string, retryAfter?: number, reason?: string): string {\n  switch (err) {\n    case \'invalid_input\': return \'Kontrollo emrin, mbiemrin dhe email-in.\';\n    case \'wait_before_retry\': return `Prit ${retryAfter ?? 60} sekonda para se të kërkosh kod të ri.`;\n    case \'too_many_requests\': return \'Shumë kërkesa. Provo përsëri më vonë.\';\n    case \'captcha_failed\': return \'Verifikimi anti-robot dështoi. Provo përsëri.\';\n    case \'email_failed\': return `Nuk e dërguam dot email-in.${reason ? ` (arsyeja: ${reason})` : \'\'}`;\n    case \'invalid_or_expired_code\': return \'Kodi është i gabuar ose ka skaduar.\';\n    default: return \'Ndodhi një gabim. Provo përsëri.\';\n  }\n}\n\nasync function post(url: string, body: Record<string, unknown>) {\n  try {\n    const res = await fetch(url, {\n      method: \'POST\',\n      headers: { \'Content-Type\': \'application/json\' },\n      body: JSON.stringify(body),\n    });\n    const data = await res.json().catch(() => ({})) as { error?: string; retryAfter?: number; reason?: string };\n    return { ok: res.ok, data };\n  }\n  catch {\n    return { ok: false, data: { error: \'network\' } as { error?: string; retryAfter?: number; reason?: string } };\n  }\n}\n\nasync function requestCode() {\n  error.value = \'\';\n  loading.value = true;\n  const { ok, data } = await post(\'/api/signup/request\', {\n    firstName: firstName.value.trim(),\n    lastName: lastName.value.trim(),\n    email: email.value.trim(),\n    turnstileToken: captchaToken,\n  });\n  loading.value = false;\n  if (ok) {\n    code.value = \'\';\n    step.value = \'code\';\n    return;\n  }\n  error.value = message(data.error ?? \'\', data.retryAfter, data.reason);\n  resetCaptcha();\n}\n\nasync function verifyCode() {\n  error.value = \'\';\n  loading.value = true;\n  const { ok, data } = await post(\'/api/signup/verify\', {\n    firstName: firstName.value.trim(),\n    lastName: lastName.value.trim(),\n    email: email.value.trim(),\n    code: code.value.trim(),\n  });\n  loading.value = false;\n  if (ok) {\n    step.value = \'done\';\n    return;\n  }\n  error.value = message(data.error ?? \'\');\n}\n\nfunction backToForm() {\n  error.value = \'\';\n  step.value = \'form\';\n  resetCaptcha();\n}\n</script>\n\n<style scoped lang="less">\n.signup { display: flex; justify-content: center; padding: 32px 16px; }\n.card { width: 100%; max-width: 440px; padding: 28px; border-radius: 20px; background: rgba(128,128,128,.08); border: 1px solid rgba(128,128,128,.25); }\n.title { margin: 0 0 8px; font-size: 26px; background: linear-gradient(90deg,#6366f1,#ec4899); -webkit-background-clip: text; background-clip: text; color: transparent; }\n.sub { opacity: .8; line-height: 1.5; }\nlabel { display: block; margin: 14px 0 6px; font-weight: 600; font-size: 14px; }\ninput { width: 100%; box-sizing: border-box; padding: 12px 14px; font-size: 16px; border-radius: 12px; border: 1px solid rgba(128,128,128,.4); background: transparent; color: inherit; outline: none; }\ninput:focus { border-color: #6366f1; box-shadow: 0 0 0 3px #6366f133; }\ninput.code { text-align: center; letter-spacing: 10px; font-size: 26px; font-weight: 700; }\n.captcha { margin-top: 14px; }\n.error { color: #ef4444; margin: 12px 0 0; font-size: 14px; }\n.btn { width: 100%; margin-top: 18px; padding: 13px; border: 0; border-radius: 12px; font-size: 16px; font-weight: 700; color: #fff; cursor: pointer; background: linear-gradient(135deg,#6366f1,#ec4899); }\n.btn:disabled { opacity: .6; cursor: default; }\n.link { display: block; width: 100%; margin-top: 12px; background: none; border: 0; color: #6366f1; cursor: pointer; font-size: 14px; }\n.done { text-align: center; }\n.big { font-size: 48px; }\n</style>\n')

edit('src/router.ts', "    ...toolsRoutes,\n", "    {\n      path: '/signup',\n      name: 'signup',\n      component: () => import('./pages/Signup.page.vue'),\n    },\n    ...toolsRoutes,\n")
write('wrangler.jsonc', json.dumps({
    'name': 'it-tools',
    'main': 'worker/index.js',
    'compatibility_date': '2026-12-07',
    'assets': {'directory': './dist', 'not_found_handling': 'single-page-application', 'run_worker_first': ['/api/*']},
    'd1_databases': [{'binding': 'DB', 'database_name': 'dekrozo-db', 'database_id': '4a303bc9-79fd-43fd-b0f4-28e335f2bf22'}],
}, indent=2) + '\n')
