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

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
  }
  finally {
    window.location.href = '/';
  }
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
          Dekrozo bashkon vegla online falas për zhvillues dhe për këdo që punon në IT. Të shpejta dhe pa instalim.
        </p>
        <div class="hero-buttons">
          <button class="btn btn-primary" @click="scrollToTools">
            Shiko veglat
          </button>
          <button class="btn btn-pink" @click="openRandomTool">
            Vegël e rastësishme
          </button>
          <button class="btn btn-orange" @click="logout">
            Dil nga llogaria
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
            🎉 Mirë se erdhe në Dekrozo
          </div>
          <div>Je i kyçur. Të gjitha veglat janë të hapura për ty, pa kufi.</div>
        </div>
        <button class="btn btn-orange" @click="logout">
          Dil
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


write('worker/index.js', '// Dekrozo backend: sign-up + login by emailed code, sessions, and a gate that hides the tools until login.\n// Sends a 6-digit code with Resend, verifies it, then sends a welcome email.\n// Needs: D1 binding "DB", secrets RESEND_API_KEY and CODE_PEPPER (any long random text).\nimport { verificationEmail, welcomeEmail } from \'./emails.js\';\nimport LANDING from \'./landing.js\';\n\nconst CODE_TTL = 10 * 60; // seconds\nconst COOLDOWN = 60; // seconds between codes for the same email\nconst MAX_ATTEMPTS = 5;\nconst IP_LIMIT = 10; // codes per IP per hour\nconst IP_WINDOW = 60 * 60;\nconst SESSION_TTL = 14 * 24 * 60 * 60; // seconds\nconst COOKIE = \'dk_session\';\nconst ALLOWED_ORIGINS = [\'https://dekrozo.com\', \'https://www.dekrozo.com\'];\n\nconst json = (data, status = 200, headers = {}) =>\n  new Response(JSON.stringify(data), {\n    status,\n    headers: { \'content-type\': \'application/json; charset=utf-8\', \'cache-control\': \'no-store\', ...headers },\n  });\n\n// ---- sessions: signed cookie (no database read per request) ----\nconst b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\\+/g, \'-\').replace(/\\//g, \'_\').replace(/=+$/, \'\');\nconst unb64url = text => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, \'+\').replace(/_/g, \'/\')), c => c.charCodeAt(0)));\n\nasync function sign(env, text) {\n  const secret = env.SESSION_SECRET || env.CODE_PEPPER;\n  const key = await crypto.subtle.importKey(\'raw\', new TextEncoder().encode(`dekrozo-session:${secret}`), { name: \'HMAC\', hash: \'SHA-256\' }, false, [\'sign\']);\n  return b64url(await crypto.subtle.sign(\'HMAC\', key, new TextEncoder().encode(text)));\n}\n\nasync function makeSessionCookie(env, email) {\n  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;\n  const payload = `v1.${b64url(new TextEncoder().encode(email))}.${exp}`;\n  const value = `${payload}.${await sign(env, payload)}`;\n  return `${COOKIE}=${value}; Max-Age=${SESSION_TTL}; Path=/; HttpOnly; Secure; SameSite=Lax`;\n}\n\nconst clearCookie = () => `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;\n\nasync function getSession(request, env) {\n  if (!(env.SESSION_SECRET || env.CODE_PEPPER)) {\n    return null;\n  }\n  const header = request.headers.get(\'Cookie\') || \'\';\n  const match = header.split(/;\\s*/).find(part => part.startsWith(`${COOKIE}=`));\n  if (!match) {\n    return null;\n  }\n  const parts = match.slice(COOKIE.length + 1).split(\'.\');\n  if (parts.length !== 4 || parts[0] !== \'v1\') {\n    return null;\n  }\n  const [version, emailPart, exp, signature] = parts;\n  const expected = await sign(env, `${version}.${emailPart}.${exp}`);\n  if (!safeEqual(expected, signature) || Number(exp) < Math.floor(Date.now() / 1000)) {\n    return null;\n  }\n  try {\n    return { email: unb64url(emailPart) };\n  }\n  catch {\n    return null;\n  }\n}\n\nfunction cleanName(value) {\n  if (typeof value !== \'string\') {\n    return null;\n  }\n  const name = value.normalize(\'NFC\').trim().replace(/\\s+/g, \' \');\n  if (name.length < 1 || name.length > 60 || !/^[\\p{L}\\p{M}][\\p{L}\\p{M}\' .-]*$/u.test(name)) {\n    return null;\n  }\n  return name;\n}\n\nfunction cleanEmail(value) {\n  if (typeof value !== \'string\') {\n    return null;\n  }\n  const email = value.trim().toLowerCase();\n  if (email.length > 254 || !/^[^\\s@<>"\',;:\\\\]{1,64}@[^\\s@<>"\',;:\\\\]+\\.[a-z]{2,}$/.test(email)) {\n    return null;\n  }\n  return email;\n}\n\nfunction randomCode() {\n  const buffer = new Uint32Array(1);\n  const limit = Math.floor(0x100000000 / 1000000) * 1000000; // avoids modulo bias\n  let n;\n  do {\n    crypto.getRandomValues(buffer);\n    n = buffer[0];\n  } while (n >= limit);\n  return String(n % 1000000).padStart(6, \'0\');\n}\n\nasync function hashCode(email, code, pepper) {\n  const data = new TextEncoder().encode(`${email}:${code}:${pepper}`);\n  const digest = await crypto.subtle.digest(\'SHA-256\', data);\n  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, \'0\')).join(\'\');\n}\n\nfunction safeEqual(a, b) {\n  if (a.length !== b.length) {\n    return false;\n  }\n  let diff = 0;\n  for (let i = 0; i < a.length; i++) {\n    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);\n  }\n  return diff === 0;\n}\n\nasync function sendEmail(env, { to, subject, html, text }) {\n  if (!env.RESEND_API_KEY) {\n    const error = new Error(\'RESEND_API_KEY is not set\');\n    error.reason = \'missing_RESEND_API_KEY\';\n    throw error;\n  }\n  const response = await fetch(\'https://api.resend.com/emails\', {\n    method: \'POST\',\n    headers: { \'Authorization\': `Bearer ${env.RESEND_API_KEY}`, \'Content-Type\': \'application/json\' },\n    body: JSON.stringify({ from: env.MAIL_FROM || \'Dekrozo <no-reply@dekrozo.com>\', to: [to], subject, html, text }),\n  });\n  if (!response.ok) {\n    // Only the error *name* from Resend is kept (e.g. invalid_api_key) - never the email body or the code.\n    let name = \'\';\n    try {\n      const data = await response.json();\n      name = String(data?.name || \'\').replace(/[^a-z_]/gi, \'\').slice(0, 40);\n    }\n    catch {}\n    const error = new Error(`Resend error ${response.status} ${name}`);\n    error.reason = `resend_${response.status}${name ? `_${name}` : \'\'}`;\n    throw error;\n  }\n}\n\n// Optional anti-bot check: active only when the secret TURNSTILE_SECRET is set in Cloudflare.\nasync function checkTurnstile(env, token, ip) {\n  if (typeof token !== \'string\' || token.length < 10 || token.length > 4096) {\n    return false;\n  }\n  try {\n    const response = await fetch(\'https://challenges.cloudflare.com/turnstile/v0/siteverify\', {\n      method: \'POST\',\n      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),\n    });\n    const result = await response.json();\n    return result.success === true;\n  } catch {\n    return false;\n  }\n}\n\n// Optional: tell the site owner about new sign-ups. Active only when the secret WEBHOOK_URL is set (https only).\n// Discord and Slack webhook URLs get their native format; any other URL receives plain JSON.\nasync function notifyWebhook(env, user) {\n  const url = env.WEBHOOK_URL;\n  if (typeof url !== \'string\' || !url.startsWith(\'https://\')) {\n    return;\n  }\n  const line = `Regjistrim i ri në Dekrozo: ${user.firstName} ${user.lastName} <${user.email}>`;\n  let payload;\n  if (url.includes(\'discord.com/api/webhooks\') || url.includes(\'discordapp.com/api/webhooks\')) {\n    payload = { content: `🎉 ${line}`, allowed_mentions: { parse: [] } };\n  }\n  else if (url.includes(\'hooks.slack.com\')) {\n    payload = { text: `🎉 ${line}` };\n  }\n  else {\n    payload = { event: \'signup\', firstName: user.firstName, lastName: user.lastName, email: user.email, at: new Date().toISOString(), text: line };\n  }\n  try {\n    await fetch(url, { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(payload) });\n  }\n  catch (error) {\n    console.error(\'webhook failed\');\n  }\n}\n\nasync function readBody(request) {\n  const raw = await request.text();\n  if (raw.length > 2000) {\n    return null;\n  }\n  try {\n    const data = JSON.parse(raw);\n    return data && typeof data === \'object\' ? data : null;\n  } catch {\n    return null;\n  }\n}\n\nasync function requestCode(request, env, mode = \'signup\') {\n  const body = await readBody(request);\n  let firstName = mode === \'login\' ? \'x\' : cleanName(body?.firstName);\n  let lastName = mode === \'login\' ? \'x\' : cleanName(body?.lastName);\n  const email = cleanEmail(body?.email);\n  if (!firstName || !lastName || !email) {\n    return json({ error: \'invalid_input\' }, 400);\n  }\n\n  const ip = request.headers.get(\'CF-Connecting-IP\') || \'unknown\';\n  if (env.TURNSTILE_SECRET && !(await checkTurnstile(env, body?.turnstileToken, ip))) {\n    return json({ error: \'captcha_failed\' }, 400);\n  }\n\n  const now = Math.floor(Date.now() / 1000);\n  await env.DB.prepare(\'DELETE FROM send_log WHERE sent_at < ?\').bind(now - IP_WINDOW).run();\n  await env.DB.prepare(\'DELETE FROM signup_codes WHERE expires_at < ?\').bind(now - 3600).run();\n\n  const recent = await env.DB.prepare(\'SELECT COUNT(*) AS n FROM send_log WHERE ip = ? AND sent_at >= ?\').bind(ip, now - IP_WINDOW).first();\n  if (recent.n >= IP_LIMIT) {\n    return json({ error: \'too_many_requests\' }, 429);\n  }\n\n  // Same answer whether or not the email already has an account, so nobody can probe who is registered.\n  const existing = await env.DB.prepare(\'SELECT first_name, last_name FROM users WHERE email = ?\').bind(email).first();\n  if (mode === \'login\') {\n    if (!existing) {\n      return json({ ok: true });\n    }\n    firstName = existing.first_name;\n    lastName = existing.last_name;\n  }\n  else if (existing) {\n    return json({ ok: true });\n  }\n\n  const previous = await env.DB.prepare(\'SELECT last_sent_at FROM signup_codes WHERE email = ?\').bind(email).first();\n  if (previous && previous.last_sent_at > now - COOLDOWN) {\n    return json({ error: \'wait_before_retry\', retryAfter: previous.last_sent_at + COOLDOWN - now }, 429);\n  }\n\n  const code = randomCode();\n  const codeHash = await hashCode(email, code, env.CODE_PEPPER);\n  await env.DB.prepare(\n    `INSERT INTO signup_codes (email, first_name, last_name, code_hash, expires_at, attempts, last_sent_at)\n     VALUES (?, ?, ?, ?, ?, 0, ?)\n     ON CONFLICT(email) DO UPDATE SET first_name = excluded.first_name, last_name = excluded.last_name,\n       code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, last_sent_at = excluded.last_sent_at`,\n  ).bind(email, firstName, lastName, codeHash, now + CODE_TTL, now).run();\n  await env.DB.prepare(\'INSERT INTO send_log (ip, sent_at) VALUES (?, ?)\').bind(ip, now).run();\n\n  try {\n    await sendEmail(env, { to: email, ...verificationEmail({ firstName, lastName, code, purpose: mode }) });\n  } catch (error) {\n    console.error(error.message);\n    await env.DB.prepare(\'DELETE FROM signup_codes WHERE email = ?\').bind(email).run();\n    return json({ error: \'email_failed\', reason: error.reason || \'unknown\' }, 502);\n  }\n  return json({ ok: true });\n}\n\nasync function verifyCode(request, env, ctx) {\n  const body = await readBody(request);\n  const email = cleanEmail(body?.email);\n  const code = typeof body?.code === \'string\' ? body.code.trim() : \'\';\n  if (!email || !/^\\d{6}$/.test(code)) {\n    return json({ error: \'invalid_input\' }, 400);\n  }\n\n  const now = Math.floor(Date.now() / 1000);\n  // Counts the attempt first, in one step, so parallel guesses cannot bypass the limit.\n  const row = await env.DB.prepare(\n    \'UPDATE signup_codes SET attempts = attempts + 1 WHERE email = ? AND attempts < ? AND expires_at >= ? RETURNING *\',\n  ).bind(email, MAX_ATTEMPTS, now).first();\n  if (!row) {\n    return json({ error: \'invalid_or_expired_code\' }, 400);\n  }\n\n  const submitted = await hashCode(email, code, env.CODE_PEPPER);\n  if (!safeEqual(submitted, row.code_hash)) {\n    return json({ error: \'invalid_or_expired_code\' }, 400);\n  }\n\n  await env.DB.prepare(\'DELETE FROM signup_codes WHERE email = ?\').bind(email).run();\n  const inserted = await env.DB.prepare(\'INSERT OR IGNORE INTO users (email, first_name, last_name, created_at) VALUES (?, ?, ?, ?)\')\n    .bind(email, row.first_name, row.last_name, now).run();\n  const isNewUser = (inserted?.meta?.changes ?? inserted?.changes ?? 0) > 0;\n\n  if (isNewUser) {\n    ctx.waitUntil(\n      sendEmail(env, { to: email, ...welcomeEmail({ firstName: row.first_name, lastName: row.last_name, email }) })\n        .catch(error => console.error(error.message)),\n    );\n    ctx.waitUntil(notifyWebhook(env, { firstName: row.first_name, lastName: row.last_name, email }));\n  }\n  return json(\n    { ok: true, user: { firstName: row.first_name, lastName: row.last_name, email } },\n    200,\n    { \'Set-Cookie\': await makeSessionCookie(env, email) },\n  );\n}\n\nconst KILL_SW = `self.addEventListener(\'install\', () => self.skipWaiting());\nself.addEventListener(\'activate\', event => {\n  event.waitUntil((async () => {\n    for (const key of await caches.keys()) { await caches.delete(key); }\n    await self.registration.unregister();\n    for (const client of await self.clients.matchAll({ type: \'window\' })) { client.navigate(client.url); }\n  })());\n});\n`;\n\nconst landingResponse = (request, env, status = 200) => {\n  const siteKey = /^[0-9A-Za-z_-]{10,}$/.test(env.TURNSTILE_SITE_KEY || \'\') ? env.TURNSTILE_SITE_KEY : \'\';\n  return new Response(request.method === \'HEAD\' ? null : LANDING.replaceAll(\'__TURNSTILE_SITE_KEY__\', siteKey), {\n    status,\n    headers: { \'content-type\': \'text/html; charset=utf-8\', \'cache-control\': \'no-store\', \'x-robots-tag\': \'index\' },\n  });\n};\n\nasync function handleApi(request, env, ctx, pathname) {\n  const origin = request.headers.get(\'Origin\');\n  if (origin && !ALLOWED_ORIGINS.includes(origin)) {\n    return json({ error: \'forbidden\' }, 403);\n  }\n  if (pathname === \'/api/me\' && request.method === \'GET\') {\n    const session = await getSession(request, env);\n    const user = session && await env.DB.prepare(\'SELECT first_name, last_name, email FROM users WHERE email = ?\').bind(session.email).first();\n    return user ? json({ user: { firstName: user.first_name, lastName: user.last_name, email: user.email } }) : json({ error: \'unauthorized\' }, 401);\n  }\n  if (request.method !== \'POST\') {\n    return json({ error: \'not_found\' }, 404);\n  }\n  switch (pathname) {\n    case \'/api/signup/request\': return requestCode(request, env, \'signup\');\n    case \'/api/login/request\': return requestCode(request, env, \'login\');\n    case \'/api/signup/verify\':\n    case \'/api/login/verify\': return verifyCode(request, env, ctx);\n    case \'/api/logout\': return json({ ok: true }, 200, { \'Set-Cookie\': clearCookie() });\n    default: return json({ error: \'not_found\' }, 404);\n  }\n}\n\nexport default {\n  async fetch(request, env, ctx) {\n    const { pathname } = new URL(request.url);\n    if (pathname.startsWith(\'/api/\')) {\n      return handleApi(request, env, ctx, pathname);\n    }\n    // Everything else: the tools are only served to people who are logged in.\n    if (await getSession(request, env)) {\n      return env.ASSETS.fetch(request);\n    }\n    if (pathname === \'/sw.js\' || pathname === \'/service-worker.js\') {\n      // Visitors who opened the old public app earlier may still have its service worker: replace it with one that removes itself.\n      return new Response(KILL_SW, { headers: { \'content-type\': \'text/javascript; charset=utf-8\', \'cache-control\': \'no-store\' } });\n    }\n    if (request.method === \'GET\' || request.method === \'HEAD\') {\n      return landingResponse(request, env);\n    }\n    return json({ error: \'not_found\' }, 404);\n  },\n};\n')


write('worker/emails.js', '// Email templates for Dekrozo (Albanian). Table-based HTML with inline CSS so it works in Gmail, Outlook and Apple Mail.\n\nconst SITE = \'https://dekrozo.com\';\n\nexport function escapeHtml(value) {\n  return String(value)\n    .replace(/&/g, \'&amp;\')\n    .replace(/</g, \'&lt;\')\n    .replace(/>/g, \'&gt;\')\n    .replace(/"/g, \'&quot;\')\n    .replace(/\'/g, \'&#39;\');\n}\n\nfunction layout({ preheader, title, bodyHtml }) {\n  const year = new Date().getFullYear();\n  return `<!DOCTYPE html>\n<html lang="sq">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<meta name="color-scheme" content="light">\n<title>${escapeHtml(title)}</title>\n</head>\n<body style="margin:0;padding:0;background:#f1f5f9;">\n<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f1f5f9;">${escapeHtml(preheader)}</div>\n<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;">\n<tr><td align="center" style="padding:28px 12px;">\n  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(79,70,229,0.15);">\n    <tr><td align="center" bgcolor="#6366f1" style="background:#6366f1;background-image:linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#db2777 100%);padding:34px 24px;">\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:800;letter-spacing:6px;color:#ffffff;">DEKROZO</div>\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#e0e7ff;margin-top:6px;">Gjithçka që të duhet, në një vend</div>\n    </td></tr>\n    <tr><td style="padding:34px 36px 10px 36px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#334155;">\n      ${bodyHtml}\n    </td></tr>\n    <tr><td style="padding:10px 36px 30px 36px;">\n      <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 16px 0;">\n      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#94a3b8;">\n        <strong style="color:#64748b;">Autenticiteti i Dekrozo.</strong>\n        Ky email është dërguar nga Dekrozo (dekrozo.com). Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\n        Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}. Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\n      </p>\n      <p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#94a3b8;">© ${year} Dekrozo · dekrozo.com</p>\n    </td></tr>\n  </table>\n</td></tr>\n</table>\n</body>\n</html>`;\n}\n\nfunction authenticityText() {\n  return [\n    \'--\',\n    \'Autenticiteti i Dekrozo: Ky email është dërguar nga Dekrozo (dekrozo.com).\',\n    \'Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\',\n    `Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}.`,\n    \'Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\',\n  ].join(\'\\n\');\n}\n\nexport function verificationEmail({ firstName, lastName, code, purpose = \'signup\' }) {\n  const login = purpose === \'login\';\n  const fullName = `${firstName} ${lastName}`;\n  const digits = String(code)\n    .split(\'\')\n    .map(d => `<td align="center" width="46" style="width:46px;height:58px;background:#eef2ff;border:2px solid #c7d2fe;border-radius:12px;font-family:\'Courier New\',monospace;font-size:32px;font-weight:700;color:#4f46e5;">${escapeHtml(d)}</td>`)\n    .join(\'<td width="8" style="width:8px;"></td>\');\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.3;color:#1e1b4b;">${login ? \'Hyr në Dekrozo\' : \'Verifiko email-in tënd\'}</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">${login ? \'Dikush (shpresojmë ti) po provon të hyjë në llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të hyrë:\' : \'Faleminderit që po krijon llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të përfunduar regjistrimin:\'}</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 22px auto;"><tr>${digits}</tr></table>\n      <p style="margin:0 0 8px 0;text-align:center;font-size:14px;color:#64748b;">Kodi vlen <strong>10 minuta</strong>. Mos e ndaj me askënd.</p>`;\n\n  const text = [\n    `Përshëndetje ${fullName},`,\n    \'\',\n    login ? \'Po provon të hysh në llogarinë tënde në Dekrozo.\' : \'Faleminderit që po krijon llogarinë tënde në Dekrozo.\',\n    `Kodi yt i verifikimit është: ${code}`,\n    \'Kodi vlen 10 minuta. Mos e ndaj me askënd.\',\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: login ? \'Kodi yt i hyrjes në Dekrozo\' : \'Kodi yt i verifikimit në Dekrozo\',\n    html: layout({ preheader: login ? \'Kodi yt 6-shifror për të hyrë.\' : \'Kodi yt 6-shifror për të përfunduar regjistrimin.\', title: login ? \'Hyr në Dekrozo\' : \'Verifiko email-in tënd\', bodyHtml }),\n    text,\n  };\n}\n\nexport function welcomeEmail({ firstName, lastName, email }) {\n  const fullName = `${firstName} ${lastName}`;\n  const item = (color, emoji, title, text) => `\n      <tr>\n        <td width="48" valign="top" style="padding:0 0 14px 0;"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background:${color};font-size:20px;">${emoji}</div></td>\n        <td valign="top" style="padding:0 0 14px 6px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#334155;"><strong style="color:#1e1b4b;">${title}</strong><br>${text}</td>\n      </tr>`;\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:26px;line-height:1.3;color:#1e1b4b;">Mirë se erdhe në Dekrozo, ${escapeHtml(firstName)}! 🎉</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">Llogaria jote u krijua me sukses me email-in <strong>${escapeHtml(email)}</strong>. Jemi të lumtur që je me ne!</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 10px 0;">\n        ${item(\'#e0e7ff\', \'⚡\', \'Vegla të shpejta\', \'Dhjetëra vegla që hapen menjëherë, direkt në shfletuesin tënd.\')}\n        ${item(\'#fce7f3\', \'⭐\', \'Të preferuarat\', \'Ruaj veglat që përdor më shumë dhe gjeji lehtë çdo herë.\')}\n        ${item(\'#ffedd5\', \'🚀\', \'Gjithmonë diçka e re\', \'Po punojmë për më shumë mundësi për klientët tanë.\')}\n      </table>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:10px auto 24px auto;"><tr>\n        <td align="center" bgcolor="#6366f1" style="border-radius:999px;background:#6366f1;background-image:linear-gradient(135deg,#6366f1,#8b5cf6);">\n          <a href="${SITE}" style="display:inline-block;padding:14px 34px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">Hap Dekrozo</a>\n        </td>\n      </tr></table>`;\n\n  const text = [\n    `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    \'\',\n    `Përshëndetje ${fullName},`,\n    `Llogaria jote u krijua me sukses me email-in ${email}.`,\n    `Hap Dekrozo: ${SITE}`,\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    html: layout({ preheader: \'Llogaria jote u krijua me sukses.\', title: \'Mirë se erdhe në Dekrozo\', bodyHtml }),\n    text,\n  };\n}\n')


write('worker/landing.js', '// Generated from landing.html - the public page shown before login.\nexport default "<!doctype html>\\n<html lang=\\"sq\\">\\n<head>\\n<meta charset=\\"utf-8\\">\\n<meta name=\\"viewport\\" content=\\"width=device-width, initial-scale=1\\">\\n<title>Dekrozo – Gjithçka që të duhet, në një vend</title>\\n<meta name=\\"description\\" content=\\"Dekrozo bashkon dhjetëra vegla online për zhvillues dhe punonjës të IT-së. Regjistrohu falas dhe i përdor të gjitha.\\">\\n<style>\\n*{box-sizing:border-box}\\n:root{--bg:#0e0f2e;--card:rgba(255,255,255,.07);--line:rgba(255,255,255,.14);--tx:#eef0ff;--mut:#aab0d8;--p:#6366f1;--k:#ec4899;--o:#f59e0b}\\nhtml{scroll-behavior:smooth}\\nbody{margin:0;font-family:-apple-system,BlinkMacSystemFont,\\"Segoe UI\\",Roboto,Arial,sans-serif;background:var(--bg);color:var(--tx);line-height:1.55;overflow-x:hidden}\\nbody:before{content:\\"\\";position:fixed;inset:0;background:radial-gradient(600px 400px at 85% -5%,#6366f155,transparent),radial-gradient(500px 400px at -5% 30%,#ec489944,transparent),radial-gradient(500px 400px at 60% 100%,#f59e0b33,transparent);pointer-events:none;z-index:-1}\\n.wrap{max-width:1040px;margin:0 auto;padding:0 18px}\\nnav{display:flex;justify-content:space-between;align-items:center;padding:18px 0}\\n.logo{font-weight:800;letter-spacing:5px;font-size:20px}\\n.btn{display:inline-block;border:0;border-radius:14px;padding:13px 22px;font-size:16px;font-weight:700;color:#fff;cursor:pointer;text-decoration:none;background:linear-gradient(135deg,var(--p),var(--k));transition:transform .15s,box-shadow .15s}\\n.btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px #6366f155}\\n.btn.ghost{background:transparent;border:1px solid var(--line)}\\n.btn.orange{background:linear-gradient(135deg,var(--o),var(--k))}\\n.btn:disabled{opacity:.6;cursor:default;transform:none}\\n.hero{text-align:center;padding:38px 0 30px}\\n.pill{display:inline-block;padding:6px 14px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-size:13px;color:var(--mut)}\\nh1{font-size:clamp(34px,7vw,60px);line-height:1.1;margin:18px 0 14px;font-weight:800}\\n.grad{background:linear-gradient(90deg,#818cf8,#f472b6,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent}\\n.lead{max-width:620px;margin:0 auto 24px;color:var(--mut);font-size:18px}\\n.cta{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}\\n.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:34px 0}\\n.stat{border-radius:18px;padding:18px;text-align:center;font-weight:700}\\n.stat b{display:block;font-size:30px}\\nh2{font-size:clamp(24px,4.5vw,34px);margin:46px 0 8px;text-align:center}\\n.sub{text-align:center;color:var(--mut);margin:0 auto 24px;max-width:600px}\\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}\\n.tool{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;overflow:hidden;transition:transform .15s,border-color .15s}\\n.tool:hover{transform:translateY(-4px);border-color:var(--c)}\\n.tool:before{content:\\"\\";position:absolute;inset:0 0 auto 0;height:4px;background:var(--c)}\\n.ico{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;background:color-mix(in srgb,var(--c) 28%,transparent);margin-bottom:10px}\\n.tool h3{margin:0 0 4px;font-size:17px}\\n.tool p{margin:0;color:var(--mut);font-size:14px}\\n.lock{margin-top:10px;font-size:12px;color:var(--c);font-weight:700}\\n.feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}\\n.f{border-radius:20px;padding:22px;color:#fff}\\n.f b{display:block;font-size:19px;margin:6px 0}\\n.auth{max-width:460px;margin:0 auto;background:var(--card);border:1px solid var(--line);border-radius:24px;padding:24px;backdrop-filter:blur(8px)}\\n.tabs{display:flex;background:#0003;border-radius:14px;padding:4px;margin-bottom:16px}\\n.tab{flex:1;border:0;background:transparent;color:var(--mut);padding:10px;border-radius:11px;font-size:15px;font-weight:700;cursor:pointer}\\n.tab.on{background:linear-gradient(135deg,var(--p),var(--k));color:#fff}\\nlabel{display:block;margin:12px 0 6px;font-weight:600;font-size:14px}\\ninput{width:100%;padding:13px 14px;font-size:16px;border-radius:12px;border:1px solid var(--line);background:#0004;color:var(--tx);outline:none}\\ninput:focus{border-color:var(--p);box-shadow:0 0 0 3px #6366f144}\\n.row{display:flex;gap:10px}.row>*{flex:1}\\ninput.code{text-align:center;letter-spacing:10px;font-size:28px;font-weight:800}\\n.err{color:#fb7185;font-size:14px;margin:12px 0 0;min-height:1em}\\n.ok{color:#34d399}\\n.full{width:100%;margin-top:14px}\\n.link{display:block;width:100%;margin-top:12px;background:none;border:0;color:#a5b4fc;cursor:pointer;font-size:14px}\\n.hide{display:none!important}\\n\\n.tool{transform-style:preserve-3d;transition:transform .2s ease-out,border-color .15s}\\n.ill{height:104px;border-radius:14px;margin:4px 0 12px;background:linear-gradient(135deg,color-mix(in srgb,var(--c) 32%,transparent),rgba(0,0,0,.25));color:var(--c);overflow:hidden;transform:translateZ(24px);box-shadow:0 10px 20px #0004}\\n.ill svg{width:100%;height:100%;display:block}\\n.use{margin-top:8px!important;font-size:13px!important;color:#d6d9ff!important}\\n@keyframes fl{0%,100%{transform:translateY(-3px)}50%{transform:translateY(3px)}}\\n.fl{animation:fl 2.6s ease-in-out infinite}\\n@keyframes bl{0%,49%{opacity:1}50%,100%{opacity:0}}\\n.bl{animation:bl 3s steps(1) infinite}\\n.bl2{animation:bl 3s steps(1) infinite;animation-delay:-1.5s}\\n@keyframes pu{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}\\n.pu{transform-box:fill-box;transform-origin:center;animation:pu 2s ease-in-out infinite}\\n@keyframes sl{0%{transform:translateX(-14px);opacity:0}30%,80%{transform:translateX(0);opacity:1}100%{opacity:0}}\\n.sl{animation:sl 3s ease-out infinite}\\n@keyframes y3{0%,100%{transform:rotateY(-35deg)}50%{transform:rotateY(35deg)}}\\n.y3{transform-box:fill-box;transform-origin:center;animation:y3 3s ease-in-out infinite}\\n@media (prefers-reduced-motion:reduce){.fl,.bl,.bl2,.pu,.sl,.y3{animation:none!important}.bl2{opacity:0}}\\nfooter{text-align:center;color:var(--mut);font-size:13px;padding:40px 0 30px}\\n</style>\\n</head>\\n<body>\\n<div class=\\"wrap\\">\\n  <nav><div class=\\"logo\\">DEKROZO</div><a class=\\"btn ghost\\" href=\\"#auth\\" data-tab=\\"login\\">Hyr</a></nav>\\n\\n  <section class=\\"hero\\">\\n    <span class=\\"pill\\">✨ Falas për çdo klient të regjistruar</span>\\n    <h1>Gjithçka që të duhet,<br><span class=\\"grad\\">në një vend</span></h1>\\n    <p class=\\"lead\\">Dekrozo bashkon dhjetëra vegla online për zhvillues dhe për këdo që punon në IT: të shpejta, pa instalim, dhe që punojnë direkt në shfletuesin tënd.</p>\\n    <div class=\\"cta\\">\\n      <a class=\\"btn\\" href=\\"#auth\\" data-tab=\\"signup\\">Regjistrohu falas</a>\\n      <a class=\\"btn orange\\" href=\\"#veglat\\">Shiko çfarë ofrojmë</a>\\n    </div>\\n  </section>\\n\\n  <div class=\\"stats\\">\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#6366f1,#8b5cf6)\\"><b>Dhjetëra</b>vegla</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#ec4899,#f43f5e)\\"><b>100%</b>falas</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#f59e0b,#f97316)\\"><b>0</b>instalime</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#10b981,#06b6d4)\\"><b>6 shifra</b>hyrje e sigurt</div>\\n  </div>\\n\\n  <h2 id=\\"veglat\\">Çfarë gjen brenda</h2>\\n  <p class=\\"sub\\">Një përzgjedhje e veglave që të presin pasi të hysh. Të gjitha janë të hapura për ty, pa kufi.</p>\\n  <div class=\\"grid\\">\\n    <div class=\\"tool\\" style=\\"--c:#6366f1\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g class=\\"fl\\"><g class=\\"y3\\"><circle cx=\\"52\\" cy=\\"36\\" r=\\"15\\" fill=\\"none\\" stroke=\\"currentColor\\" stroke-width=\\"6\\"/><rect x=\\"65\\" y=\\"33\\" width=\\"48\\" height=\\"6\\" rx=\\"3\\" fill=\\"currentColor\\"/><rect x=\\"96\\" y=\\"39\\" width=\\"6\\" height=\\"11\\" rx=\\"2\\" fill=\\"currentColor\\"/><rect x=\\"84\\" y=\\"39\\" width=\\"6\\" height=\\"8\\" rx=\\"2\\" fill=\\"currentColor\\"/></g></g><g font-family=\\"monospace\\" font-size=\\"12\\" font-weight=\\"700\\" fill=\\"#fff\\" text-anchor=\\"middle\\"><text x=\\"80\\" y=\\"80\\" class=\\"bl\\">a9F3-xK2p-Qz7</text><text x=\\"80\\" y=\\"80\\" class=\\"bl2\\">Zr4!-m8Tq-L0e</text></g></svg></div><h3>Gjenerues tokenësh</h3><p>Krijon tokenë dhe fjalëkalime të rastësishme e të forta me një klik.</p><p class=\\"use\\">💡 Të duhet kur hap një llogari, një API ose do një akses të sigurt.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#ec4899\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g fill=\\"currentColor\\" font-size=\\"64\\" font-family=\\"monospace\\" font-weight=\\"700\\"><text x=\\"22\\" y=\\"62\\">{</text><text x=\\"118\\" y=\\"62\\">}</text></g><g fill=\\"#fff\\"><rect class=\\"sl\\" x=\\"56\\" y=\\"24\\" width=\\"40\\" height=\\"7\\" rx=\\"3\\"/><rect class=\\"sl\\" style=\\"animation-delay:.4s\\" x=\\"64\\" y=\\"38\\" width=\\"32\\" height=\\"7\\" rx=\\"3\\"/><rect class=\\"sl\\" style=\\"animation-delay:.8s\\" x=\\"64\\" y=\\"52\\" width=\\"44\\" height=\\"7\\" rx=\\"3\\"/><rect class=\\"sl\\" style=\\"animation-delay:1.2s\\" x=\\"56\\" y=\\"66\\" width=\\"26\\" height=\\"7\\" rx=\\"3\\"/></g></svg></div><h3>Formatues JSON</h3><p>Rregullon, vlerëson dhe minifikon JSON në sekonda.</p><p class=\\"use\\">💡 Të duhet kur një përgjigje API të vjen e palexueshme.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#f59e0b\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g font-family=\\"monospace\\" font-weight=\\"700\\"><rect x=\\"10\\" y=\\"30\\" width=\\"48\\" height=\\"30\\" rx=\\"8\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><text x=\\"34\\" y=\\"49\\" font-size=\\"13\\" text-anchor=\\"middle\\" fill=\\"#111\\">Hello</text><rect x=\\"98\\" y=\\"30\\" width=\\"54\\" height=\\"30\\" rx=\\"8\\" fill=\\"currentColor\\"/><text x=\\"125\\" y=\\"49\\" font-size=\\"10\\" text-anchor=\\"middle\\" fill=\\"#fff\\">SGVsbG8=</text></g><path class=\\"pu\\" d=\\"M64 45h28m-8-8 8 8-8 8\\" stroke=\\"#fff\\" stroke-width=\\"4\\" fill=\\"none\\" stroke-linecap=\\"round\\" stroke-linejoin=\\"round\\"/></svg></div><h3>Base64 &amp; URL</h3><p>Kodon dhe dekodon tekst dhe lidhje.</p><p class=\\"use\\">💡 Të duhet kur dërgon të dhëna në lidhje, header ose email.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#10b981\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g font-family=\\"monospace\\" font-weight=\\"700\\"><rect x=\\"8\\" y=\\"32\\" width=\\"40\\" height=\\"26\\" rx=\\"7\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><text x=\\"28\\" y=\\"49\\" font-size=\\"12\\" text-anchor=\\"middle\\" fill=\\"#111\\">abc</text><g class=\\"pu\\"><circle cx=\\"80\\" cy=\\"45\\" r=\\"15\\" fill=\\"currentColor\\"/><text x=\\"80\\" y=\\"53\\" font-size=\\"22\\" text-anchor=\\"middle\\" fill=\\"#fff\\">#</text></g><rect x=\\"110\\" y=\\"32\\" width=\\"44\\" height=\\"26\\" rx=\\"7\\" fill=\\"currentColor\\" fill-opacity=\\".85\\"/><text x=\\"132\\" y=\\"49\\" font-size=\\"10\\" text-anchor=\\"middle\\" fill=\\"#fff\\" class=\\"bl\\">9f2c1e…</text><text x=\\"132\\" y=\\"49\\" font-size=\\"10\\" text-anchor=\\"middle\\" fill=\\"#fff\\" class=\\"bl2\\">7ab04d…</text></g><path d=\\"M50 45h13M98 45h10\\" stroke=\\"#fff\\" stroke-width=\\"3\\" stroke-linecap=\\"round\\"/></svg></div><h3>Hash &amp; Kriptim</h3><p>Nxjerr MD5, SHA ose HMAC nga çdo tekst, direkt në pajisjen tënde.</p><p class=\\"use\\">💡 Të duhet kur kontrollon nëse një skedar ose tekst është ndryshuar.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#06b6d4\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g class=\\"fl\\"><rect x=\\"12\\" y=\\"30\\" width=\\"38\\" height=\\"30\\" rx=\\"8\\" fill=\\"#ef4444\\"/><rect x=\\"60\\" y=\\"30\\" width=\\"38\\" height=\\"30\\" rx=\\"8\\" fill=\\"#a855f7\\"/><rect x=\\"108\\" y=\\"30\\" width=\\"38\\" height=\\"30\\" rx=\\"8\\" fill=\\"currentColor\\"/><g fill=\\"#fff\\"><circle cx=\\"55\\" cy=\\"45\\" r=\\"2.5\\"/><circle cx=\\"103\\" cy=\\"45\\" r=\\"2.5\\"/></g><g font-size=\\"10\\" fill=\\"#fff\\" font-family=\\"monospace\\" text-anchor=\\"middle\\" font-weight=\\"700\\"><text x=\\"31\\" y=\\"49\\">head</text><text x=\\"79\\" y=\\"49\\">data</text><text x=\\"127\\" y=\\"49\\">sign</text></g></g></svg></div><h3>JWT &amp; UUID</h3><p>Lexon JWT-të dhe gjeneron UUID/ULID.</p><p class=\\"use\\">💡 Të duhet kur debugon hyrjen në një aplikacion ose të duhet një ID unike.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#8b5cf6\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><rect x=\\"25\\" y=\\"30\\" width=\\"10\\" height=\\"24\\" rx=\\"5\\" fill=\\"currentColor\\"><animate attributeName=\\"x\\" values=\\"25;42;67;25\\" dur=\\"4.5s\\" calcMode=\\"discrete\\" repeatCount=\\"indefinite\\"/><animate attributeName=\\"width\\" values=\\"10;18;26;10\\" dur=\\"4.5s\\" calcMode=\\"discrete\\" repeatCount=\\"indefinite\\"/></rect><text x=\\"18\\" y=\\"48\\" font-family=\\"monospace\\" font-size=\\"14\\" font-weight=\\"700\\" fill=\\"#fff\\">a1b22c333</text><text x=\\"80\\" y=\\"78\\" font-family=\\"monospace\\" font-size=\\"12\\" text-anchor=\\"middle\\" fill=\\"#fff\\" fill-opacity=\\".85\\">/\\\\d+/g</text></svg></div><h3>Regex &amp; Cron</h3><p>Teston shprehje të rregullta dhe ndërton kohëzime cron.</p><p class=\\"use\\">💡 Të duhet kur kërkon modele në tekst ose planifikon detyra automatike.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#ef4444\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g style=\\"mix-blend-mode:screen\\"><circle class=\\"pu\\" cx=\\"38\\" cy=\\"38\\" r=\\"20\\" fill=\\"#ef4444\\" fill-opacity=\\".85\\"/><circle class=\\"pu\\" style=\\"animation-delay:-.7s\\" cx=\\"58\\" cy=\\"38\\" r=\\"20\\" fill=\\"#3b82f6\\" fill-opacity=\\".85\\"/><circle class=\\"pu\\" style=\\"animation-delay:-1.4s\\" cx=\\"48\\" cy=\\"56\\" r=\\"20\\" fill=\\"#facc15\\" fill-opacity=\\".85\\"/></g><g fill=\\"#fff\\"><rect x=\\"104\\" y=\\"22\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\"/><rect x=\\"120\\" y=\\"22\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\" class=\\"bl\\"/><rect x=\\"136\\" y=\\"22\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\"/><rect x=\\"104\\" y=\\"38\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\" class=\\"bl2\\"/><rect x=\\"120\\" y=\\"38\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\"/><rect x=\\"136\\" y=\\"38\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\" class=\\"bl\\"/><rect x=\\"104\\" y=\\"54\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\"/><rect x=\\"120\\" y=\\"54\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\" class=\\"bl2\\"/><rect x=\\"136\\" y=\\"54\\" width=\\"12\\" height=\\"12\\" rx=\\"2\\"/></g></svg></div><h3>Ngjyra &amp; QR</h3><p>Konverton ngjyra dhe krijon QR kode.</p><p class=\\"use\\">💡 Të duhet kur dizajnon një faqe ose do një QR për lidhjen tënde.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#14b8a6\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g stroke=\\"#fff\\" stroke-opacity=\\".5\\" stroke-width=\\"2\\"><path d=\\"M30 45L80 22M30 45L80 68M80 22L130 45M80 68L130 45\\"/></g><g fill=\\"currentColor\\"><circle cx=\\"30\\" cy=\\"45\\" r=\\"9\\"/><circle cx=\\"80\\" cy=\\"22\\" r=\\"9\\"/><circle cx=\\"80\\" cy=\\"68\\" r=\\"9\\"/><circle cx=\\"130\\" cy=\\"45\\" r=\\"9\\"/></g><circle r=\\"4\\" fill=\\"#fff\\"><animateMotion dur=\\"2.4s\\" repeatCount=\\"indefinite\\" path=\\"M30 45L80 22L130 45\\"/></circle><circle r=\\"4\\" fill=\\"#fde047\\"><animateMotion dur=\\"2.4s\\" begin=\\"1.2s\\" repeatCount=\\"indefinite\\" path=\\"M30 45L80 68L130 45\\"/></circle></svg></div><h3>Rrjet &amp; IP</h3><p>Llogarit subnet, IPv4 dhe MAC.</p><p class=\\"use\\">💡 Të duhet kur konfiguron një rrjet ose server.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#f97316\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><circle cx=\\"80\\" cy=\\"45\\" r=\\"32\\" fill=\\"#fff\\" fill-opacity=\\".93\\"/><circle cx=\\"80\\" cy=\\"45\\" r=\\"32\\" fill=\\"none\\" stroke=\\"currentColor\\" stroke-width=\\"5\\"/><g stroke=\\"#222\\" stroke-linecap=\\"round\\"><line x1=\\"80\\" y1=\\"45\\" x2=\\"80\\" y2=\\"28\\" stroke-width=\\"4\\"><animateTransform attributeName=\\"transform\\" type=\\"rotate\\" from=\\"0 80 45\\" to=\\"360 80 45\\" dur=\\"14s\\" repeatCount=\\"indefinite\\"/></line><line x1=\\"80\\" y1=\\"45\\" x2=\\"80\\" y2=\\"21\\" stroke-width=\\"3\\"><animateTransform attributeName=\\"transform\\" type=\\"rotate\\" from=\\"0 80 45\\" to=\\"360 80 45\\" dur=\\"2.5s\\" repeatCount=\\"indefinite\\"/></line></g><circle cx=\\"80\\" cy=\\"45\\" r=\\"3\\" fill=\\"#222\\"/></svg></div><h3>Datë &amp; Kohë</h3><p>Konverton timestamp, zona kohore dhe formate datash.</p><p class=\\"use\\">💡 Të duhet kur punon me të dhëna nga vende të ndryshme.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#3b82f6\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g font-family=\\"Arial\\" font-weight=\\"800\\" fill=\\"#fff\\" text-anchor=\\"middle\\" font-size=\\"30\\"><text x=\\"80\\" y=\\"44\\" class=\\"bl\\">Hello</text><text x=\\"80\\" y=\\"44\\" class=\\"bl2\\">HELLO</text></g><g fill=\\"currentColor\\"><rect class=\\"sl\\" x=\\"40\\" y=\\"58\\" width=\\"80\\" height=\\"6\\" rx=\\"3\\"/><rect class=\\"sl\\" style=\\"animation-delay:.5s\\" x=\\"50\\" y=\\"70\\" width=\\"60\\" height=\\"6\\" rx=\\"3\\"/></g></svg></div><h3>Tekst</h3><p>Ndryshon shkronjat, krahason tekste dhe numëron fjalë.</p><p class=\\"use\\">💡 Të duhet kur pastron ose përgatit një tekst të kopjuar.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#84cc16\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g transform=\\"translate(50,44)\\"><g class=\\"fl\\"><polygon points=\\"0,-22 24,-10 0,2 -24,-10\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><polygon points=\\"-24,-10 0,2 0,26 -24,14\\" fill=\\"currentColor\\"/><polygon points=\\"24,-10 0,2 0,26 24,14\\" fill=\\"currentColor\\"/><polygon points=\\"24,-10 0,2 0,26 24,14\\" fill=\\"#000\\" fill-opacity=\\".28\\"/></g></g><g transform=\\"translate(110,44)\\"><g class=\\"fl\\" style=\\"animation-delay:-1.3s\\"><polygon points=\\"0,-22 24,-10 0,2 -24,-10\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><polygon points=\\"-24,-10 0,2 0,26 -24,14\\" fill=\\"currentColor\\"/><polygon points=\\"24,-10 0,2 0,26 24,14\\" fill=\\"currentColor\\"/><polygon points=\\"24,-10 0,2 0,26 24,14\\" fill=\\"#000\\" fill-opacity=\\".28\\"/></g></g></svg></div><h3>Docker &amp; Kod</h3><p>Konverton Docker compose, YAML/JSON dhe formaton SQL.</p><p class=\\"use\\">💡 Të duhet kur ngre një projekt ose rregullon skedarë konfigurimi.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#d946ef\\"><div class=\\"ill\\" aria-hidden=\\"true\\"><svg viewBox=\\"0 0 160 90\\"><g font-family=\\"Arial\\" font-weight=\\"800\\" font-size=\\"26\\" text-anchor=\\"middle\\"><g class=\\"fl\\"><rect x=\\"12\\" y=\\"24\\" width=\\"38\\" height=\\"38\\" rx=\\"10\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><text x=\\"31\\" y=\\"52\\" fill=\\"#111\\">+</text></g><g class=\\"fl\\" style=\\"animation-delay:-.9s\\"><rect x=\\"61\\" y=\\"24\\" width=\\"38\\" height=\\"38\\" rx=\\"10\\" fill=\\"currentColor\\"/><text x=\\"80\\" y=\\"52\\" fill=\\"#fff\\">×</text></g><g class=\\"fl\\" style=\\"animation-delay:-1.8s\\"><rect x=\\"110\\" y=\\"24\\" width=\\"38\\" height=\\"38\\" rx=\\"10\\" fill=\\"#fff\\" fill-opacity=\\".92\\"/><text x=\\"129\\" y=\\"52\\" fill=\\"#111\\">=</text></g></g></svg></div><h3>Matematikë</h3><p>Llogarit shprehje, baza numrash, përqindje dhe njësi.</p><p class=\\"use\\">💡 Të duhet kur do një përgjigje të shpejtë pa kalkulator.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n  </div>\\n\\n  <h2>✨ Të reja në Dekrozo</h2>\\n  <p class=\\"sub\\">Vegla profesionale që nuk i gjen në vende të tjera, të gjitha të hapura pas regjistrimit.</p>\\n  <div class=\\"grid\\">\\n    <div class=\\"tool\\" style=\\"--c:#10b981\\"><div class=\\"ico\\">📈</div><h3>Financë &amp; Trading</h3><p>Konvertues odds, kriteri i Kelly, risk/reward dhe interes i përbërë me grafik.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#ec4899\\"><div class=\\"ico\\">🎨</div><h3>Dizajn</h3><p>Gradiente CSS, paleta harmonike ngjyrash dhe hije me pamje të drejtpërdrejtë.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#06b6d4\\"><div class=\\"ico\\">🖼️</div><h3>Kompresor imazhesh</h3><p>Zvogëlo fotot deri në 90% direkt në shfletues, pa i ngarkuar askund.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#f59e0b\\"><div class=\\"ico\\">🎡</div><h3>Rrota &amp; Pomodoro</h3><p>Zgjidh fitues të rastësishëm dhe punoni me sesione fokusi.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n  </div>\\n\\n  <h2>Pse Dekrozo?</h2>\\n  <div class=\\"feat\\">\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#6366f1,#8b5cf6)\\">⚡<b>Të shpejta</b>Hapen menjëherë, pa pritje e pa instalim.</div>\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#ec4899,#f43f5e)\\">🔒<b>Private</b>Shumica e veglave punojnë në pajisjen tënde, pa dërguar të dhëna askund.</div>\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#f59e0b,#f97316)\\">🎁<b>Falas</b>Regjistrohu një herë dhe i përdor të gjitha pa kufizime.</div>\\n  </div>\\n\\n  <h2 id=\\"auth-title\\">Hyr ose regjistrohu</h2>\\n  <p class=\\"sub\\">Pa fjalëkalim: të dërgojmë një kod 6-shifror në email.</p>\\n  <div class=\\"auth\\" id=\\"auth\\">\\n    <div class=\\"tabs\\">\\n      <button class=\\"tab on\\" id=\\"tab-signup\\" type=\\"button\\">Regjistrohu</button>\\n      <button class=\\"tab\\" id=\\"tab-login\\" type=\\"button\\">Hyr</button>\\n    </div>\\n\\n    <form id=\\"f-signup\\" class=\\"step\\">\\n      <div class=\\"row\\"><div><label for=\\"fn\\">Emri</label><input id=\\"fn\\" autocomplete=\\"given-name\\" maxlength=\\"60\\" required></div>\\n      <div><label for=\\"ln\\">Mbiemri</label><input id=\\"ln\\" autocomplete=\\"family-name\\" maxlength=\\"60\\" required></div></div>\\n      <label for=\\"em\\">Email</label><input id=\\"em\\" type=\\"email\\" autocomplete=\\"email\\" maxlength=\\"254\\" required>\\n      <button class=\\"btn full\\" type=\\"submit\\">Dërgo kodin</button>\\n    </form>\\n\\n    <form id=\\"f-login\\" class=\\"step hide\\">\\n      <label for=\\"em2\\">Email</label><input id=\\"em2\\" type=\\"email\\" autocomplete=\\"email\\" maxlength=\\"254\\" required>\\n      <button class=\\"btn full\\" type=\\"submit\\">Dërgo kodin e hyrjes</button>\\n    </form>\\n\\n    <form id=\\"f-code\\" class=\\"step hide\\">\\n      <p id=\\"code-msg\\" style=\\"margin:0 0 6px;color:var(--mut)\\"></p>\\n      <label for=\\"code\\">Kodi 6-shifror</label>\\n      <input id=\\"code\\" class=\\"code\\" inputmode=\\"numeric\\" autocomplete=\\"one-time-code\\" maxlength=\\"6\\" placeholder=\\"000000\\" required>\\n      <button class=\\"btn orange full\\" type=\\"submit\\">Verifiko</button>\\n      <button class=\\"link\\" type=\\"button\\" id=\\"back\\">Ndrysho email-in ose kërko kod të ri</button>\\n    </form>\\n\\n    <div id=\\"cf\\" style=\\"margin-top:12px\\"></div>\\n    <p class=\\"err\\" id=\\"err\\" role=\\"alert\\"></p>\\n  </div>\\n\\n  <footer>© <span id=\\"y\\"></span> Dekrozo · dekrozo.com<br>Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.</footer>\\n</div>\\n\\n<script>\\n(function () {\\n  var SITEKEY = \'__TURNSTILE_SITE_KEY__\';\\n  var $ = function (id) { return document.getElementById(id); };\\n  var mode = \'signup\', email = \'\', token = \'\', wid = null;\\n  $(\'y\').textContent = new Date().getFullYear();\\n\\n  var MSG = {\\n    invalid_input: \'Kontrollo të dhënat e shkruara.\',\\n    too_many_requests: \'Shumë kërkesa. Provo përsëri më vonë.\',\\n    captcha_failed: \'Verifikimi anti-robot dështoi. Provo përsëri.\',\\n    email_failed: \'Nuk e dërguam dot email-in. Provo pas pak.\',\\n    invalid_or_expired_code: \'Kodi është i gabuar ose ka skaduar.\',\\n    network: \'Probleme me lidhjen. Provo përsëri.\'\\n  };\\n  function show(step) {\\n    [\'f-signup\', \'f-login\', \'f-code\'].forEach(function (id) { $(id).classList.toggle(\'hide\', id !== step); });\\n    $(\'cf\').classList.toggle(\'hide\', step === \'f-code\');\\n    $(\'err\').textContent = \'\';\\n    $(\'err\').className = \'err\';\\n  }\\n  function setMode(m) {\\n    mode = m;\\n    $(\'tab-signup\').classList.toggle(\'on\', m === \'signup\');\\n    $(\'tab-login\').classList.toggle(\'on\', m === \'login\');\\n    show(m === \'signup\' ? \'f-signup\' : \'f-login\');\\n  }\\n  function fail(d) {\\n    var t = MSG[d.error] || \'Ndodhi një gabim. Provo përsëri.\';\\n    if (d.error === \'wait_before_retry\') t = \'Prit \' + (d.retryAfter || 60) + \' sekonda para se të kërkosh kod të ri.\';\\n    $(\'err\').className = \'err\'; $(\'err\').textContent = t;\\n    resetCaptcha();\\n  }\\n  function post(url, body) {\\n    return fetch(url, { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(body) })\\n      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })\\n      .catch(function () { return { ok: false, d: { error: \'network\' } }; });\\n  }\\n  function busy(form, on) { var b = form.querySelector(\'button[type=submit]\'); if (b) b.disabled = on; }\\n\\n  document.querySelectorAll(\'[data-tab]\').forEach(function (a) {\\n    a.addEventListener(\'click\', function () { setMode(a.getAttribute(\'data-tab\')); });\\n  });\\n  $(\'tab-signup\').onclick = function () { setMode(\'signup\'); };\\n  $(\'tab-login\').onclick = function () { setMode(\'login\'); };\\n\\n  function requestCode(form, payload, url) {\\n    busy(form, true);\\n    payload.turnstileToken = token;\\n    post(url, payload).then(function (x) {\\n      busy(form, false);\\n      if (!x.ok) return fail(x.d);\\n      email = payload.email;\\n      $(\'code\').value = \'\';\\n      $(\'code-msg\').textContent = mode === \'signup\'\\n        ? \'Të dërguam një kod 6-shifror te \' + email + \'. Vlen 10 minuta.\'\\n        : \'Nëse \' + email + \' ka llogari, të dërguam një kod 6-shifror. Vlen 10 minuta.\';\\n      show(\'f-code\');\\n    });\\n  }\\n  $(\'f-signup\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    requestCode(e.target, { firstName: $(\'fn\').value.trim(), lastName: $(\'ln\').value.trim(), email: $(\'em\').value.trim() }, \'/api/signup/request\');\\n  });\\n  $(\'f-login\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    requestCode(e.target, { email: $(\'em2\').value.trim() }, \'/api/login/request\');\\n  });\\n  $(\'f-code\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    busy(e.target, true);\\n    post(mode === \'signup\' ? \'/api/signup/verify\' : \'/api/login/verify\', { email: email, code: $(\'code\').value.trim() }).then(function (x) {\\n      busy(e.target, false);\\n      if (!x.ok) return fail(x.d);\\n      $(\'err\').className = \'err ok\'; $(\'err\').textContent = \'U verifikua! Po hapim Dekrozo...\';\\n      location.href = \'/\';\\n    });\\n  });\\n  $(\'code\').addEventListener(\'input\', function () {\\n    this.value = this.value.replace(/\\\\D/g, \'\').slice(0, 6);\\n  });\\n  $(\'back\').onclick = function () { setMode(mode); };\\n\\n\\n  if (window.matchMedia && !window.matchMedia(\'(prefers-reduced-motion: reduce)\').matches) {\\n    document.querySelectorAll(\'.tool\').forEach(function (card) {\\n      card.addEventListener(\'pointermove\', function (e) {\\n        var r = card.getBoundingClientRect();\\n        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;\\n        card.style.transform = \'perspective(700px) rotateX(\' + (-y * 12) + \'deg) rotateY(\' + (x * 12) + \'deg) translateY(-4px)\';\\n      });\\n      card.addEventListener(\'pointerleave\', function () { card.style.transform = \'\'; });\\n    });\\n  }\\n\\n  function resetCaptcha() { token = \'\'; if (window.turnstile && wid !== null) window.turnstile.reset(wid); }\\n  if (/^[0-9A-Za-z_-]{10,}$/.test(SITEKEY)) {\\n    var s = document.createElement(\'script\');\\n    s.src = \'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit\';\\n    s.async = true;\\n    s.onload = function () {\\n      wid = window.turnstile.render(\'#cf\', { sitekey: SITEKEY, callback: function (t) { token = t; }, \'expired-callback\': function () { token = \'\'; } });\\n    };\\n    document.head.appendChild(s);\\n  }\\n})();\\n</script>\\n</body>\\n</html>\\n";\n')


write('src/components/DkCopy.vue', '<script setup lang="ts">\nimport { ref } from \'vue\';\nimport { dkCopy } from \'@/utils/dk-copy\';\n\nconst props = defineProps<{ text: string; label?: string }>();\nconst done = ref(false);\n\nasync function copy() {\n  if (await dkCopy(props.text)) {\n    done.value = true;\n    setTimeout(() => {\n      done.value = false;\n    }, 1500);\n  }\n}\n</script>\n\n<template>\n  <button type="button" class="dk-btn alt" @click="copy">\n    {{ done ? \'Kopjuar ✓\' : (label ?? \'Kopjo\') }}\n  </button>\n</template>\n')


write('src/components/DkTool.vue', '<template>\n  <div class="dk">\n    <slot />\n  </div>\n</template>\n\n<style>\n.dk { display: flex; flex-direction: column; gap: 16px; max-width: 900px; margin: 0 auto; }\n.dk-card { border: 1px solid rgba(128, 128, 128, 0.3); border-radius: 16px; padding: 18px; background: rgba(128, 128, 128, 0.06); }\n.dk-title { font-weight: 800; font-size: 16px; margin: 0 0 12px; }\n.dk-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }\n.dk-l { display: block; font-size: 13px; font-weight: 600; margin: 0 0 6px; opacity: 0.85; }\n.dk-in { width: 100%; box-sizing: border-box; padding: 10px 12px; font-size: 15px; border-radius: 10px; border: 1px solid rgba(128, 128, 128, 0.4); background: transparent; color: inherit; outline: none; font-family: inherit; }\n.dk-in:focus { border-color: #6366f1; box-shadow: 0 0 0 3px #6366f133; }\ntextarea.dk-in { min-height: 120px; resize: vertical; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; }\n.dk-btn { border: 0; border-radius: 10px; padding: 10px 16px; font-weight: 700; color: #fff; cursor: pointer; background: linear-gradient(135deg, #6366f1, #ec4899); font-size: 14px; transition: transform 0.15s, box-shadow 0.15s; }\n.dk-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px #6366f155; }\n.dk-btn:disabled { opacity: 0.55; cursor: default; transform: none; box-shadow: none; }\n.dk-btn.alt { background: rgba(128, 128, 128, 0.25); color: inherit; }\n.dk-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }\n.dk-out { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; padding: 12px; border-radius: 10px; background: rgba(128, 128, 128, 0.14); }\n.dk-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }\n.dk-stat { border-radius: 14px; padding: 14px; color: #fff; }\n.dk-stat small { display: block; opacity: 0.85; font-size: 12px; }\n.dk-stat b { display: block; font-size: 22px; margin-top: 2px; word-break: break-word; }\n.dk-s1 { background: linear-gradient(135deg, #6366f1, #8b5cf6); }\n.dk-s2 { background: linear-gradient(135deg, #ec4899, #f43f5e); }\n.dk-s3 { background: linear-gradient(135deg, #f59e0b, #f97316); }\n.dk-s4 { background: linear-gradient(135deg, #10b981, #06b6d4); }\n.dk-warn { color: #f43f5e; font-size: 14px; }\n.dk-muted { opacity: 0.7; font-size: 13px; }\n</style>\n')


write('src/tools/box-shadow-generator/box-shadow-generator.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport DkCopy from \'@/components/DkCopy.vue\';\nimport { buildShadow } from \'./shadow.service\';\n\nconst x = ref(0);\nconst y = ref(12);\nconst blur = ref(32);\nconst spread = ref(-4);\nconst color = ref(\'#6366f1\');\nconst opacity = ref(35);\nconst inset = ref(false);\nconst radius = ref(20);\n\nconst shadow = computed(() => buildShadow({\n  x: Number(x.value),\n  y: Number(y.value),\n  blur: Number(blur.value),\n  spread: Number(spread.value),\n  color: color.value,\n  opacity: Number(opacity.value),\n  inset: inset.value,\n}));\nconst css = computed(() => `box-shadow: ${shadow.value};\\nborder-radius: ${radius.value}px;`);\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card" style="display: flex; justify-content: center; padding: 50px 18px">\n      <div :style="{ width: \'180px\', height: \'120px\', background: \'rgba(128,128,128,.15)\', borderRadius: `${radius}px`, boxShadow: shadow }" />\n    </div>\n\n    <div class="dk-card">\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Horizontal (X): {{ x }}px</label>\n          <input v-model.number="x" type="range" min="-60" max="60" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Vertikal (Y): {{ y }}px</label>\n          <input v-model.number="y" type="range" min="-60" max="60" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Turbullim (blur): {{ blur }}px</label>\n          <input v-model.number="blur" type="range" min="0" max="120" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Përhapje (spread): {{ spread }}px</label>\n          <input v-model.number="spread" type="range" min="-40" max="60" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Opaciteti: {{ opacity }}%</label>\n          <input v-model.number="opacity" type="range" min="0" max="100" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Këndet: {{ radius }}px</label>\n          <input v-model.number="radius" type="range" min="0" max="60" style="width: 100%">\n        </div>\n        <div>\n          <label class="dk-l">Ngjyra</label>\n          <input v-model="color" type="color" style="width: 64px; height: 40px; border: 0; background: none">\n        </div>\n        <div>\n          <label class="dk-l">Brenda (inset)</label>\n          <input v-model="inset" type="checkbox" style="width: 22px; height: 22px">\n        </div>\n      </div>\n    </div>\n\n    <div class="dk-card">\n      <p class="dk-title">\n        Kodi CSS\n      </p>\n      <div class="dk-out">\n        {{ css }}\n      </div>\n      <div class="dk-row" style="margin-top: 10px">\n        <DkCopy :text="css" label="Kopjo CSS" />\n      </div>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/box-shadow-generator/index.ts', "import { Adjustments } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Gjenerues Hijesh (Box Shadow)',\n  path: '/box-shadow-generator',\n  description: 'Rregullo hijen e një elementi me rrëshqitës dhe merr kodin CSS menjëherë.',\n  keywords: ['css', 'shadow', 'box-shadow', 'design', 'hije'],\n  component: () => import('./box-shadow-generator.tool.vue'),\n  icon: Adjustments,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/box-shadow-generator/shadow.service.ts', "export interface ShadowInput {\n  x: number\n  y: number\n  blur: number\n  spread: number\n  color: string\n  opacity: number\n  inset: boolean\n}\n\nexport function hexToRgba(hex: string, opacity: number): string {\n  const r = Number.parseInt(hex.slice(1, 3), 16);\n  const g = Number.parseInt(hex.slice(3, 5), 16);\n  const b = Number.parseInt(hex.slice(5, 7), 16);\n  return `rgba(${r}, ${g}, ${b}, ${Math.round(opacity) / 100})`;\n}\n\nexport function buildShadow(input: ShadowInput): string {\n  const parts = [input.inset ? 'inset' : '', `${input.x}px`, `${input.y}px`, `${input.blur}px`, `${input.spread}px`, hexToRgba(input.color, input.opacity)];\n  return parts.filter(Boolean).join(' ');\n}\n")


write('src/tools/color-palette-generator/color-palette-generator.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport DkCopy from \'@/components/DkCopy.vue\';\nimport { dkCopy } from \'@/utils/dk-copy\';\nimport { harmonies, normalizeHex, readableTextColor } from \'./palette.service\';\n\nconst picked = ref(\'#6366f1\');\nconst typed = ref(\'#6366f1\');\nconst flash = ref(\'\');\n\nconst hex = computed(() => normalizeHex(typed.value) ?? normalizeHex(picked.value) ?? \'#6366f1\');\nconst groups = computed(() => harmonies(hex.value));\n\nfunction onPick() {\n  typed.value = picked.value;\n}\nasync function copyColor(color: string) {\n  if (await dkCopy(color)) {\n    flash.value = color;\n    setTimeout(() => {\n      flash.value = \'\';\n    }, 1200);\n  }\n}\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <div class="dk-row">\n        <input v-model="picked" type="color" style="width: 64px; height: 48px; border: 0; background: none" @input="onPick">\n        <input v-model="typed" class="dk-in" style="max-width: 180px" maxlength="7" placeholder="#6366f1">\n        <span v-if="!normalizeHex(typed)" class="dk-warn">Shkruaj një ngjyrë hex të vlefshme (p.sh. #6366f1).</span>\n      </div>\n    </div>\n\n    <div v-for="group in groups" :key="group.name" class="dk-card">\n      <p class="dk-title">\n        {{ group.name }}\n      </p>\n      <div class="dk-row" style="gap: 0; border-radius: 14px; overflow: hidden">\n        <button\n          v-for="color in group.colors" :key="color" type="button"\n          :style="{ background: color, color: readableTextColor(color), flex: 1, minWidth: \'70px\', height: \'92px\', border: 0, cursor: \'pointer\', fontWeight: 700, fontFamily: \'monospace\' }"\n          @click="copyColor(color)"\n        >\n          {{ flash === color ? \'Kopjuar ✓\' : color }}\n        </button>\n      </div>\n      <div class="dk-row" style="margin-top: 10px">\n        <DkCopy :text="group.colors.join(\', \')" label="Kopjo të gjitha" />\n      </div>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/color-palette-generator/index.ts', "import { Palette } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Gjenerues Paletash',\n  path: '/color-palette-generator',\n  description: 'Nga një ngjyrë bazë krijo paleta harmonike: plotësuese, analoge, triadike dhe më shumë.',\n  keywords: ['color', 'palette', 'harmony', 'triadic', 'analogous', 'complementary', 'ngjyra'],\n  component: () => import('./color-palette-generator.tool.vue'),\n  icon: Palette,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/color-palette-generator/palette.service.ts', "export interface Hsl { h: number; s: number; l: number }\n\nexport function normalizeHex(input: string): string | null {\n  const text = input.trim().replace(/^#/, '');\n  if (/^[0-9a-f]{3}$/i.test(text)) {\n    return `#${text.split('').map(c => c + c).join('').toLowerCase()}`;\n  }\n  return /^[0-9a-f]{6}$/i.test(text) ? `#${text.toLowerCase()}` : null;\n}\n\nexport function hexToHsl(hex: string): Hsl {\n  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;\n  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;\n  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;\n  const max = Math.max(r, g, b);\n  const min = Math.min(r, g, b);\n  const l = (max + min) / 2;\n  const d = max - min;\n  let h = 0;\n  let s = 0;\n  if (d !== 0) {\n    s = d / (1 - Math.abs(2 * l - 1));\n    if (max === r) {\n      h = ((g - b) / d) % 6;\n    }\n    else if (max === g) {\n      h = (b - r) / d + 2;\n    }\n    else {\n      h = (r - g) / d + 4;\n    }\n    h *= 60;\n    if (h < 0) {\n      h += 360;\n    }\n  }\n  return { h, s: s * 100, l: l * 100 };\n}\n\nexport function hslToHex({ h, s, l }: Hsl): string {\n  const hue = ((h % 360) + 360) % 360;\n  const sat = Math.min(100, Math.max(0, s)) / 100;\n  const light = Math.min(100, Math.max(0, l)) / 100;\n  const c = (1 - Math.abs(2 * light - 1)) * sat;\n  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));\n  const m = light - c / 2;\n  let rgb: [number, number, number];\n  if (hue < 60) {\n    rgb = [c, x, 0];\n  }\n  else if (hue < 120) {\n    rgb = [x, c, 0];\n  }\n  else if (hue < 180) {\n    rgb = [0, c, x];\n  }\n  else if (hue < 240) {\n    rgb = [0, x, c];\n  }\n  else if (hue < 300) {\n    rgb = [x, 0, c];\n  }\n  else {\n    rgb = [c, 0, x];\n  }\n  return `#${rgb.map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;\n}\n\nexport function readableTextColor(hex: string): string {\n  const r = Number.parseInt(hex.slice(1, 3), 16);\n  const g = Number.parseInt(hex.slice(3, 5), 16);\n  const b = Number.parseInt(hex.slice(5, 7), 16);\n  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#111111' : '#ffffff';\n}\n\nexport interface Harmony { name: string; colors: string[] }\n\nexport function harmonies(hex: string): Harmony[] {\n  const base = hexToHsl(hex);\n  const rotate = (deg: number) => hslToHex({ ...base, h: base.h + deg });\n  return [\n    { name: 'Plotësuese', colors: [hex, rotate(180)] },\n    { name: 'Analoge', colors: [rotate(-30), hex, rotate(30)] },\n    { name: 'Triadike', colors: [hex, rotate(120), rotate(240)] },\n    { name: 'Tetradike', colors: [hex, rotate(90), rotate(180), rotate(270)] },\n    { name: 'Plotësuese e ndarë', colors: [hex, rotate(150), rotate(210)] },\n    {\n      name: 'Monokromatike',\n      colors: [20, 35, 50, 65, 80].map(l => hslToHex({ ...base, l })),\n    },\n  ];\n}\n")


write('src/tools/compound-interest/compound-interest.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport { compound } from \'./compound.service\';\n\nconst principal = ref(5000);\nconst monthly = ref(200);\nconst rate = ref(7);\nconst years = ref(20);\nconst perYear = ref(12);\n\nconst rows = computed(() => compound({\n  principal: Number(principal.value),\n  monthly: Number(monthly.value),\n  annualRate: Number(rate.value),\n  years: Number(years.value),\n  compoundsPerYear: Number(perYear.value),\n}));\nconst last = computed(() => (rows.value && rows.value.length > 0 ? rows.value[rows.value.length - 1] : null));\nconst maxBalance = computed(() => (last.value ? last.value.balance : 1));\nconst money = (n: number) => n.toLocaleString(\'en-US\', { maximumFractionDigits: 0 });\nconst chart = computed(() => {\n  const list = rows.value ?? [];\n  const width = 100 / Math.max(list.length, 1);\n  return list.map((row, i) => {\n    const total = (row.balance / maxBalance.value) * 100;\n    const contribution = (row.contributions / maxBalance.value) * 100;\n    return { x: i * width, w: width * 0.8, total, contribution, year: row.year };\n  });\n});\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <p class="dk-title">\n        Interes i përbërë\n      </p>\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Shuma fillestare</label>\n          <input v-model.number="principal" class="dk-in" type="number" min="0" step="100">\n        </div>\n        <div>\n          <label class="dk-l">Kontribut mujor</label>\n          <input v-model.number="monthly" class="dk-in" type="number" min="0" step="10">\n        </div>\n        <div>\n          <label class="dk-l">Norma vjetore (%)</label>\n          <input v-model.number="rate" class="dk-in" type="number" min="0" step="0.1">\n        </div>\n        <div>\n          <label class="dk-l">Vite</label>\n          <input v-model.number="years" class="dk-in" type="number" min="1" max="100" step="1">\n        </div>\n        <div>\n          <label class="dk-l">Përbërja</label>\n          <select v-model.number="perYear" class="dk-in">\n            <option :value="12">\n              Mujore\n            </option>\n            <option :value="4">\n              Tremujore\n            </option>\n            <option :value="2">\n              Gjashtëmujore\n            </option>\n            <option :value="1">\n              Vjetore\n            </option>\n            <option :value="365">\n              Ditore\n            </option>\n          </select>\n        </div>\n      </div>\n    </div>\n\n    <p v-if="!rows || !last" class="dk-warn">\n      Plotëso vlera të vlefshme (vite 1-100, norma ≥ 0).\n    </p>\n    <template v-else>\n      <div class="dk-stats">\n        <div class="dk-stat dk-s1">\n          <small>Vlera përfundimtare</small><b>{{ money(last.balance) }}</b>\n        </div>\n        <div class="dk-stat dk-s2">\n          <small>Të hedhura gjithsej</small><b>{{ money(last.contributions) }}</b>\n        </div>\n        <div class="dk-stat dk-s4">\n          <small>Interesi i fituar</small><b>{{ money(last.interest) }}</b>\n        </div>\n      </div>\n\n      <div class="dk-card">\n        <p class="dk-title">\n          Rritja vit pas viti\n        </p>\n        <svg viewBox="0 0 100 50" preserveAspectRatio="none" style="width: 100%; height: 220px">\n          <g v-for="bar in chart" :key="bar.year">\n            <rect :x="bar.x" :y="50 - bar.total / 2" :width="bar.w" :height="bar.total / 2" fill="#10b981" rx="0.6" />\n            <rect :x="bar.x" :y="50 - bar.contribution / 2" :width="bar.w" :height="bar.contribution / 2" fill="#6366f1" rx="0.6" />\n          </g>\n        </svg>\n        <p class="dk-muted">\n          <span style="color: #6366f1">■</span> të hedhura &nbsp; <span style="color: #10b981">■</span> interes\n        </p>\n      </div>\n    </template>\n  </DkTool>\n</template>\n')


write('src/tools/compound-interest/compound.service.ts', 'export interface CompoundInput {\n  principal: number\n  monthly: number\n  annualRate: number\n  years: number\n  compoundsPerYear: number\n}\n\nexport interface CompoundRow {\n  year: number\n  contributions: number\n  interest: number\n  balance: number\n}\n\nexport function compound({ principal, monthly, annualRate, years, compoundsPerYear }: CompoundInput): CompoundRow[] | null {\n  if (!(principal >= 0) || !(monthly >= 0) || !(annualRate >= 0) || !(years > 0 && years <= 100) || !(compoundsPerYear >= 1)) {\n    return null;\n  }\n  const effectiveMonthly = (1 + annualRate / 100 / compoundsPerYear) ** (compoundsPerYear / 12) - 1;\n  const rows: CompoundRow[] = [];\n  let balance = principal;\n  let contributions = principal;\n  const months = Math.round(years * 12);\n  for (let month = 1; month <= months; month++) {\n    balance = balance * (1 + effectiveMonthly) + monthly;\n    contributions += monthly;\n    if (month % 12 === 0 || month === months) {\n      rows.push({ year: Math.ceil(month / 12), contributions, interest: balance - contributions, balance });\n    }\n  }\n  return rows;\n}\n')


write('src/tools/compound-interest/index.ts', "import { FileInvoice } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Interes i përbërë',\n  path: '/compound-interest',\n  description: 'Shiko si rritet kapitali yt me interes të përbërë dhe kontribute mujore, me grafik vit pas viti.',\n  keywords: ['interest', 'compound', 'invest', 'savings', 'interes', 'kursim', 'investim'],\n  component: () => import('./compound-interest.tool.vue'),\n  icon: FileInvoice,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/css-gradient-generator/css-gradient-generator.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport DkCopy from \'@/components/DkCopy.vue\';\nimport { type GradientStop, type GradientType, buildGradient, randomHex } from \'./gradient.service\';\n\nconst type = ref<GradientType>(\'linear\');\nconst angle = ref(135);\nconst stops = ref<GradientStop[]>([\n  { color: \'#6366f1\', position: 0 },\n  { color: \'#ec4899\', position: 55 },\n  { color: \'#f59e0b\', position: 100 },\n]);\n\nconst gradient = computed(() => buildGradient(type.value, Number(angle.value), stops.value));\nconst css = computed(() => `background: ${gradient.value};`);\n\nfunction addStop() {\n  if (stops.value.length < 6) {\n    stops.value.push({ color: randomHex(), position: 100 });\n  }\n}\nfunction removeStop(index: number) {\n  if (stops.value.length > 2) {\n    stops.value.splice(index, 1);\n  }\n}\nfunction randomize() {\n  stops.value = stops.value.map((_, i, list) => ({ color: randomHex(), position: Math.round((i / (list.length - 1)) * 100) }));\n  angle.value = Math.floor(Math.random() * 360);\n}\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <div :style="{ background: gradient, height: \'200px\', borderRadius: \'14px\' }" />\n    </div>\n\n    <div class="dk-card">\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Lloji</label>\n          <select v-model="type" class="dk-in">\n            <option value="linear">\n              Linear\n            </option>\n            <option value="radial">\n              Radial\n            </option>\n            <option value="conic">\n              Conic\n            </option>\n          </select>\n        </div>\n        <div v-if="type !== \'radial\'">\n          <label class="dk-l">Këndi: {{ angle }}°</label>\n          <input v-model.number="angle" type="range" min="0" max="360" style="width: 100%">\n        </div>\n      </div>\n\n      <p class="dk-title" style="margin-top: 16px">\n        Ngjyrat\n      </p>\n      <div v-for="(stop, i) in stops" :key="i" class="dk-row" style="margin-bottom: 10px">\n        <input v-model="stop.color" type="color" style="width: 48px; height: 38px; border: 0; background: none">\n        <input v-model.number="stop.position" type="range" min="0" max="100" style="flex: 1; min-width: 120px">\n        <span class="dk-muted" style="width: 40px">{{ stop.position }}%</span>\n        <button type="button" class="dk-btn alt" :disabled="stops.length <= 2" @click="removeStop(i)">\n          ✕\n        </button>\n      </div>\n      <div class="dk-row">\n        <button type="button" class="dk-btn alt" :disabled="stops.length >= 6" @click="addStop">\n          + Shto ngjyrë\n        </button>\n        <button type="button" class="dk-btn" @click="randomize">\n          🎲 Të rastësishme\n        </button>\n      </div>\n    </div>\n\n    <div class="dk-card">\n      <p class="dk-title">\n        Kodi CSS\n      </p>\n      <div class="dk-out">\n        {{ css }}\n      </div>\n      <div class="dk-row" style="margin-top: 10px">\n        <DkCopy :text="css" label="Kopjo CSS" />\n      </div>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/css-gradient-generator/gradient.service.ts', "export type GradientType = 'linear' | 'radial' | 'conic';\n\nexport interface GradientStop { color: string; position: number }\n\nexport function buildGradient(type: GradientType, angle: number, stops: GradientStop[]): string {\n  const sorted = [...stops].sort((a, b) => a.position - b.position);\n  const list = sorted.map(stop => `${stop.color} ${Math.round(stop.position)}%`).join(', ');\n  if (type === 'radial') {\n    return `radial-gradient(circle at center, ${list})`;\n  }\n  if (type === 'conic') {\n    return `conic-gradient(from ${Math.round(angle)}deg at 50% 50%, ${list})`;\n  }\n  return `linear-gradient(${Math.round(angle)}deg, ${list})`;\n}\n\nexport function randomHex(): string {\n  const bytes = new Uint8Array(3);\n  crypto.getRandomValues(bytes);\n  return `#${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`;\n}\n")


write('src/tools/css-gradient-generator/index.ts', "import { Artboard } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Gjenerues Gradient CSS',\n  path: '/css-gradient-generator',\n  description: 'Krijo gradiente të bukura (linear, radial, conic) me pamje të drejtpërdrejtë dhe kod CSS gati.',\n  keywords: ['css', 'gradient', 'linear', 'radial', 'conic', 'background', 'color'],\n  component: () => import('./css-gradient-generator.tool.vue'),\n  icon: Artboard,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/image-compressor/image-compressor.tool.vue', '<script setup lang="ts">\nimport { onBeforeUnmount, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\n\ntype OutFormat = \'image/webp\' | \'image/jpeg\' | \'image/png\';\n\nconst quality = ref(80);\nconst maxWidth = ref(1600);\nconst format = ref<OutFormat>(\'image/webp\');\nconst fileName = ref(\'\');\nconst originalSize = ref(0);\nconst originalUrl = ref(\'\');\nconst resultUrl = ref(\'\');\nconst resultSize = ref(0);\nconst resultDims = ref(\'\');\nconst error = ref(\'\');\nconst busy = ref(false);\nlet source: File | null = null;\n\nfunction revoke() {\n  if (originalUrl.value) {\n    URL.revokeObjectURL(originalUrl.value);\n  }\n  if (resultUrl.value) {\n    URL.revokeObjectURL(resultUrl.value);\n  }\n}\nonBeforeUnmount(revoke);\n\nconst kb = (bytes: number) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`);\nconst extension = () => (format.value === \'image/webp\' ? \'webp\' : format.value === \'image/jpeg\' ? \'jpg\' : \'png\');\n\nfunction loadImage(url: string): Promise<HTMLImageElement> {\n  return new Promise((resolve, reject) => {\n    const image = new Image();\n    image.onload = () => resolve(image);\n    image.onerror = () => reject(new Error(\'Skedari nuk është imazh i vlefshëm.\'));\n    image.src = url;\n  });\n}\n\nasync function compress() {\n  if (!source) {\n    return;\n  }\n  busy.value = true;\n  error.value = \'\';\n  try {\n    const image = await loadImage(originalUrl.value);\n    const limit = Math.max(16, Number(maxWidth.value) || image.naturalWidth);\n    const scale = Math.min(1, limit / image.naturalWidth);\n    const width = Math.max(1, Math.round(image.naturalWidth * scale));\n    const height = Math.max(1, Math.round(image.naturalHeight * scale));\n    const canvas = document.createElement(\'canvas\');\n    canvas.width = width;\n    canvas.height = height;\n    const context = canvas.getContext(\'2d\');\n    if (!context) {\n      throw new Error(\'Shfletuesi nuk e mbështet përpunimin e imazhit.\');\n    }\n    if (format.value === \'image/jpeg\') {\n      context.fillStyle = \'#ffffff\';\n      context.fillRect(0, 0, width, height);\n    }\n    context.drawImage(image, 0, 0, width, height);\n    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, format.value, Number(quality.value) / 100));\n    if (!blob) {\n      throw new Error(\'Nuk u krijua dot imazhi i ri. Provo një format tjetër.\');\n    }\n    if (resultUrl.value) {\n      URL.revokeObjectURL(resultUrl.value);\n    }\n    resultUrl.value = URL.createObjectURL(blob);\n    resultSize.value = blob.size;\n    resultDims.value = `${width} × ${height}px`;\n  }\n  catch (e) {\n    error.value = e instanceof Error ? e.message : \'Ndodhi një gabim.\';\n  }\n  finally {\n    busy.value = false;\n  }\n}\n\nfunction onFile(event: Event) {\n  const input = event.target as HTMLInputElement;\n  const file = input.files && input.files[0];\n  if (!file) {\n    return;\n  }\n  if (!file.type.startsWith(\'image/\')) {\n    error.value = \'Zgjidh një skedar imazhi (JPG, PNG, WebP...).\';\n    return;\n  }\n  revoke();\n  resultUrl.value = \'\';\n  source = file;\n  fileName.value = file.name.replace(/\\.[^.]+$/, \'\');\n  originalSize.value = file.size;\n  originalUrl.value = URL.createObjectURL(file);\n  compress();\n}\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <p class="dk-title">\n        Kompresor imazhesh\n      </p>\n      <p class="dk-muted">\n        Imazhi përpunohet vetëm në pajisjen tënde. Nuk ngarkohet askund.\n      </p>\n      <input class="dk-in" type="file" accept="image/*" @change="onFile">\n      <div class="dk-grid" style="margin-top: 14px">\n        <div>\n          <label class="dk-l">Formati</label>\n          <select v-model="format" class="dk-in" @change="compress">\n            <option value="image/webp">\n              WebP (më i vogli)\n            </option>\n            <option value="image/jpeg">\n              JPEG\n            </option>\n            <option value="image/png">\n              PNG (pa humbje)\n            </option>\n          </select>\n        </div>\n        <div>\n          <label class="dk-l">Cilësia: {{ quality }}%</label>\n          <input v-model.number="quality" type="range" min="10" max="100" style="width: 100%" @change="compress">\n        </div>\n        <div>\n          <label class="dk-l">Gjerësia maksimale (px)</label>\n          <input v-model.number="maxWidth" class="dk-in" type="number" min="16" step="100" @change="compress">\n        </div>\n      </div>\n      <p v-if="error" class="dk-warn">\n        {{ error }}\n      </p>\n    </div>\n\n    <template v-if="originalUrl && resultUrl">\n      <div class="dk-stats">\n        <div class="dk-stat dk-s1">\n          <small>Para</small><b>{{ kb(originalSize) }}</b>\n        </div>\n        <div class="dk-stat dk-s4">\n          <small>Pas ({{ resultDims }})</small><b>{{ kb(resultSize) }}</b>\n        </div>\n        <div class="dk-stat dk-s3">\n          <small>Kursimi</small><b>{{ originalSize > 0 ? Math.round((1 - resultSize / originalSize) * 100) : 0 }}%</b>\n        </div>\n      </div>\n      <div class="dk-card">\n        <div class="dk-grid">\n          <div>\n            <p class="dk-title">\n              Origjinali\n            </p>\n            <img :src="originalUrl" alt="Origjinali" style="max-width: 100%; border-radius: 10px">\n          </div>\n          <div>\n            <p class="dk-title">\n              Pas kompresimit\n            </p>\n            <img :src="resultUrl" alt="Rezultati" style="max-width: 100%; border-radius: 10px">\n          </div>\n        </div>\n        <div class="dk-row" style="margin-top: 12px">\n          <a class="dk-btn" style="text-decoration: none" :href="resultUrl" :download="`${fileName || \'imazh\'}-dekrozo.${extension()}`">⬇ Shkarko</a>\n          <span v-if="busy" class="dk-muted">Po përpunohet...</span>\n        </div>\n      </div>\n    </template>\n  </DkTool>\n</template>\n')


write('src/tools/image-compressor/index.ts', "import { Camera } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Kompresor Imazhesh',\n  path: '/image-compressor',\n  description: 'Zvogëlo madhësinë e fotove direkt në shfletues: ndrysho cilësinë, përmasat dhe formatin, pa i ngarkuar askund.',\n  keywords: ['image', 'compress', 'resize', 'webp', 'jpeg', 'png', 'photo', 'foto'],\n  component: () => import('./image-compressor.tool.vue'),\n  icon: Camera,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/json-to-typescript/index.ts', "import { Braces } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'JSON në TypeScript',\n  path: '/json-to-typescript',\n  description: 'Ngjit një JSON dhe merr menjëherë interfejsat TypeScript, me fusha opsionale dhe objekte të ndërtuara.',\n  keywords: ['json', 'typescript', 'interface', 'types', 'ts', 'generator'],\n  component: () => import('./json-to-typescript.tool.vue'),\n  icon: Braces,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/json-to-typescript/json-to-typescript.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport DkCopy from \'@/components/DkCopy.vue\';\nimport { jsonToTypescript } from \'./jsonts.service\';\n\nconst input = ref(\'{\\n  "id": 1,\\n  "name": "Dekrozo",\\n  "tags": ["tools", "dev"],\\n  "owner": { "email": "me@dekrozo.com", "admin": true },\\n  "items": [{ "sku": "a1", "price": 9.9 }, { "sku": "b2", "price": 4, "note": null }]\\n}\');\nconst rootName = ref(\'Root\');\n\nconst output = computed(() => {\n  try {\n    return { ok: true as const, text: jsonToTypescript(input.value, rootName.value.trim() || \'Root\') };\n  }\n  catch (error) {\n    return { ok: false as const, text: error instanceof Error ? error.message : \'JSON i pavlefshëm\' };\n  }\n});\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <div style="margin-bottom: 12px; max-width: 260px">\n        <label class="dk-l">Emri i interfejsit kryesor</label>\n        <input v-model="rootName" class="dk-in" maxlength="40">\n      </div>\n      <label class="dk-l">JSON</label>\n      <textarea v-model="input" class="dk-in" rows="12" spellcheck="false" />\n    </div>\n\n    <div class="dk-card">\n      <p class="dk-title">\n        TypeScript\n      </p>\n      <p v-if="!output.ok" class="dk-warn">\n        JSON i pavlefshëm: {{ output.text }}\n      </p>\n      <template v-else>\n        <div class="dk-out" style="word-break: normal">\n          {{ output.text }}\n        </div>\n        <div class="dk-row" style="margin-top: 10px">\n          <DkCopy :text="output.text" label="Kopjo kodin" />\n        </div>\n      </template>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/json-to-typescript/jsonts.service.ts', "type Json = string | number | boolean | null | Json[] | { [key: string]: Json };\n\nfunction pascal(text: string): string {\n  const words = text.replace(/[^a-z0-9]+/gi, ' ').trim().split(' ').filter(Boolean);\n  const name = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');\n  if (name === '') {\n    return 'Item';\n  }\n  return /^\\d/.test(name) ? `N${name}` : name;\n}\n\nfunction singular(text: string): string {\n  if (/ies$/i.test(text)) {\n    return text.replace(/ies$/i, 'y');\n  }\n  if (/[^s]s$/i.test(text)) {\n    return text.slice(0, -1);\n  }\n  return text;\n}\n\nfunction key(name: string): string {\n  return /^[a-z_$][\\w$]*$/i.test(name) ? name : JSON.stringify(name);\n}\n\nfunction isObject(value: Json): value is { [key: string]: Json } {\n  return typeof value === 'object' && value !== null && !Array.isArray(value);\n}\n\nexport function jsonToTypescript(input: string, rootName = 'Root'): string {\n  const parsed = JSON.parse(input) as Json;\n  const used = new Set<string>();\n  const blocks: string[] = [];\n\n  function uniqueName(base: string): string {\n    let name = pascal(base);\n    let counter = 2;\n    while (used.has(name)) {\n      name = `${pascal(base)}${counter++}`;\n    }\n    used.add(name);\n    return name;\n  }\n\n  function typeOfMany(values: Json[], name: string): string {\n    const types: string[] = [];\n    const add = (type: string) => {\n      if (!types.includes(type)) {\n        types.push(type);\n      }\n    };\n    const objects = values.filter(isObject);\n    const arrays = values.filter((v): v is Json[] => Array.isArray(v));\n    for (const value of values) {\n      if (value === null) {\n        add('null');\n      }\n      else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {\n        add(typeof value);\n      }\n    }\n    if (objects.length > 0) {\n      add(buildInterface(objects, name));\n    }\n    if (arrays.length > 0) {\n      const elements = arrays.flat();\n      const inner = elements.length === 0 ? 'unknown' : typeOfMany(elements, singular(name));\n      add(inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`);\n    }\n    return types.length === 0 ? 'unknown' : types.join(' | ');\n  }\n\n  function buildInterface(objects: { [key: string]: Json }[], name: string): string {\n    const interfaceName = uniqueName(name);\n    const keys: string[] = [];\n    for (const object of objects) {\n      for (const k of Object.keys(object)) {\n        if (!keys.includes(k)) {\n          keys.push(k);\n        }\n      }\n    }\n    const index = blocks.length;\n    blocks.push('');\n    const lines = keys.map((k) => {\n      const present = objects.filter(object => k in object);\n      const optional = present.length < objects.length ? '?' : '';\n      const type = typeOfMany(present.map(object => object[k] as Json), k);\n      return `  ${key(k)}${optional}: ${type};`;\n    });\n    blocks[index] = `export interface ${interfaceName} {\\n${lines.join('\\n')}\\n}`;\n    return interfaceName;\n  }\n\n  if (isObject(parsed)) {\n    buildInterface([parsed], rootName);\n    return blocks.join('\\n\\n');\n  }\n  const type = typeOfMany([parsed], rootName);\n  return [...blocks, `export type ${pascal(rootName)} = ${type};`].join('\\n\\n');\n}\n")


write('src/tools/kelly-criterion/index.ts', "import { Math } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Kriteri i Kelly',\n  path: '/kelly-criterion',\n  description: 'Llogarit sa duhet të vësh në lojë nga kapitali, sipas avantazhit dhe odds.',\n  keywords: ['kelly', 'stake', 'bankroll', 'betting', 'edge', 'kapital', 'vlera'],\n  component: () => import('./kelly-criterion.tool.vue'),\n  icon: Math,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/kelly-criterion/kelly-criterion.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport { kelly } from \'./kelly.service\';\n\nconst bankroll = ref(1000);\nconst odds = ref(2.1);\nconst probability = ref(55);\nconst fraction = ref(0.5);\n\nconst result = computed(() => kelly({\n  bankroll: Number(bankroll.value),\n  decimalOdds: Number(odds.value),\n  winProbability: Number(probability.value) / 100,\n  fraction: Number(fraction.value),\n}));\nconst money = (n: number) => n.toLocaleString(\'en-US\', { maximumFractionDigits: 2, minimumFractionDigits: 2 });\nconst pct = (n: number) => `${(n * 100).toFixed(2)}%`;\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <p class="dk-title">\n        Kriteri i Kelly\n      </p>\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Kapitali (bankroll)</label>\n          <input v-model.number="bankroll" class="dk-in" type="number" min="0" step="10">\n        </div>\n        <div>\n          <label class="dk-l">Odds decimal</label>\n          <input v-model.number="odds" class="dk-in" type="number" min="1.01" step="0.01">\n        </div>\n        <div>\n          <label class="dk-l">Probabiliteti yt për të fituar (%)</label>\n          <input v-model.number="probability" class="dk-in" type="number" min="1" max="99" step="0.5">\n        </div>\n        <div>\n          <label class="dk-l">Pjesa e Kelly</label>\n          <select v-model.number="fraction" class="dk-in">\n            <option :value="1">\n              E plotë (agresive)\n            </option>\n            <option :value="0.5">\n              Gjysmë Kelly (e rekomanduar)\n            </option>\n            <option :value="0.25">\n              Çerek Kelly (e kujdesshme)\n            </option>\n          </select>\n        </div>\n      </div>\n    </div>\n\n    <p v-if="!result" class="dk-warn">\n      Plotëso vlera të vlefshme (kapital > 0, odds > 1, probabilitet 1-99%).\n    </p>\n    <template v-else>\n      <div class="dk-stats">\n        <div class="dk-stat dk-s1">\n          <small>Shuma e sugjeruar</small><b>{{ money(result.stake) }}</b>\n        </div>\n        <div class="dk-stat dk-s2">\n          <small>% e kapitalit</small><b>{{ pct(result.appliedKelly) }}</b>\n        </div>\n        <div class="dk-stat dk-s3">\n          <small>Avantazhi (edge)</small><b>{{ pct(result.edge) }}</b>\n        </div>\n        <div class="dk-stat dk-s4">\n          <small>Vlera e pritur</small><b>{{ money(result.expectedValue) }}</b>\n        </div>\n      </div>\n      <p v-if="!result.hasEdge" class="dk-warn">\n        Sipas këtyre vlerave nuk ke avantazh: Kelly sugjeron të mos vësh asgjë.\n      </p>\n      <p class="dk-muted">\n        Kelly e plotë: {{ pct(Math.max(0, result.fullKelly)) }} e kapitalit. Vlerat varen nga probabiliteti që vlerëson ti, prandaj shumë profesionistë përdorin gjysmën ose çerekun. Ky është vegël llogaritëse, jo këshillë financiare.\n      </p>\n    </template>\n  </DkTool>\n</template>\n')


write('src/tools/kelly-criterion/kelly.service.ts', 'export interface KellyInput {\n  bankroll: number\n  decimalOdds: number\n  winProbability: number\n  fraction: number\n}\n\nexport interface KellyResult {\n  edge: number\n  fullKelly: number\n  appliedKelly: number\n  stake: number\n  expectedValue: number\n  hasEdge: boolean\n}\n\nexport function kelly({ bankroll, decimalOdds, winProbability, fraction }: KellyInput): KellyResult | null {\n  if (!(bankroll > 0) || !(decimalOdds > 1) || !(winProbability > 0 && winProbability < 1) || !(fraction > 0 && fraction <= 1)) {\n    return null;\n  }\n  const b = decimalOdds - 1;\n  const q = 1 - winProbability;\n  const fullKelly = (b * winProbability - q) / b;\n  const appliedKelly = Math.max(0, fullKelly) * fraction;\n  const stake = appliedKelly * bankroll;\n  return {\n    edge: winProbability * decimalOdds - 1,\n    fullKelly,\n    appliedKelly,\n    stake,\n    expectedValue: stake * (winProbability * b - q),\n    hasEdge: fullKelly > 0,\n  };\n}\n')


write('src/tools/odds-converter/index.ts', "import { Percentage } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Konvertues Odds',\n  path: '/odds-converter',\n  description: 'Konverto odds mes formateve decimal, fraksional dhe amerikan, shiko probabilitetin e nënkuptuar dhe marzhin e bookmaker-it.',\n  keywords: ['odds', 'kuota', 'decimal', 'american', 'fractional', 'betting', 'probability', 'margin', 'overround'],\n  component: () => import('./odds-converter.tool.vue'),\n  icon: Percentage,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/odds-converter/odds-converter.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport DkCopy from \'@/components/DkCopy.vue\';\nimport { type OddsFormat, describeOdds, overround, parseDecimalList, parseOdds, payout } from \'./odds.service\';\n\nconst format = ref<OddsFormat>(\'decimal\');\nconst value = ref(\'2.50\');\nconst stake = ref(10);\nconst listText = ref(\'1.90\\n3.60\\n4.20\');\n\nconst decimal = computed(() => parseOdds(format.value, value.value));\nconst view = computed(() => (decimal.value === null ? null : describeOdds(decimal.value)));\nconst result = computed(() => (decimal.value === null ? null : payout(Number(stake.value) || 0, decimal.value)));\nconst market = computed(() => {\n  const list = parseDecimalList(listText.value);\n  return list.length >= 2 ? { list, ...overround(list) } : null;\n});\n\nconst placeholders: Record<OddsFormat, string> = {\n  decimal: \'p.sh. 2.50\',\n  fractional: \'p.sh. 3/2\',\n  american: \'p.sh. +150 ose -200\',\n  implied: \'p.sh. 40 (për qind)\',\n};\nconst money = (n: number) => n.toLocaleString(\'en-US\', { maximumFractionDigits: 2, minimumFractionDigits: 2 });\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <p class="dk-title">\n        Konverto odds\n      </p>\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Formati</label>\n          <select v-model="format" class="dk-in">\n            <option value="decimal">\n              Decimal (2.50)\n            </option>\n            <option value="fractional">\n              Fraksional (3/2)\n            </option>\n            <option value="american">\n              Amerikan (+150)\n            </option>\n            <option value="implied">\n              Probabilitet % (40)\n            </option>\n          </select>\n        </div>\n        <div>\n          <label class="dk-l">Vlera</label>\n          <input v-model="value" class="dk-in" :placeholder="placeholders[format]">\n        </div>\n        <div>\n          <label class="dk-l">Shuma e vënë</label>\n          <input v-model.number="stake" class="dk-in" type="number" min="0" step="1">\n        </div>\n      </div>\n      <p v-if="!view" class="dk-warn">\n        Shkruaj një vlerë të vlefshme për formatin e zgjedhur.\n      </p>\n    </div>\n\n    <div v-if="view && result" class="dk-stats">\n      <div class="dk-stat dk-s1">\n        <small>Decimal</small><b>{{ view.decimal.toFixed(2) }}</b>\n      </div>\n      <div class="dk-stat dk-s2">\n        <small>Fraksional</small><b>{{ view.fractional }}</b>\n      </div>\n      <div class="dk-stat dk-s3">\n        <small>Amerikan</small><b>{{ view.american }}</b>\n      </div>\n      <div class="dk-stat dk-s4">\n        <small>Probabilitet i nënkuptuar</small><b>{{ view.implied.toFixed(2) }}%</b>\n      </div>\n      <div class="dk-stat dk-s1">\n        <small>Fitimi nëse fiton</small><b>{{ money(result.profit) }}</b>\n      </div>\n      <div class="dk-stat dk-s2">\n        <small>Kthimi total</small><b>{{ money(result.returns) }}</b>\n      </div>\n    </div>\n\n    <div class="dk-card">\n      <p class="dk-title">\n        Marzhi i bookmaker-it (overround)\n      </p>\n      <p class="dk-muted">\n        Shkruaj odds decimal të të gjitha rezultateve të një ndeshjeje, një për rresht.\n      </p>\n      <textarea v-model="listText" class="dk-in" rows="4" />\n      <div v-if="market" style="margin-top: 12px">\n        <div class="dk-stats">\n          <div class="dk-stat dk-s3">\n            <small>Marzhi</small><b>{{ market.margin.toFixed(2) }}%</b>\n          </div>\n          <div class="dk-stat dk-s4">\n            <small>Shuma e probabiliteteve</small><b>{{ (market.sum * 100).toFixed(2) }}%</b>\n          </div>\n        </div>\n        <p class="dk-title" style="margin-top: 14px">\n          Odds të drejta (pa marzh)\n        </p>\n        <div class="dk-out">\n          <div v-for="(odd, i) in market.list" :key="i">\n            {{ odd.toFixed(2) }} → {{ market.fairOdds[i]?.toFixed(2) }} ({{ market.fairProbabilities[i]?.toFixed(1) }}%)\n          </div>\n        </div>\n        <div class="dk-row" style="margin-top: 10px">\n          <DkCopy :text="market.fairOdds.map((o) => o.toFixed(2)).join(\', \')" label="Kopjo odds të drejta" />\n        </div>\n      </div>\n      <p v-else class="dk-warn">\n        Duhen të paktën dy odds decimal më të mëdha se 1.\n      </p>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/odds-converter/odds.service.ts', "export type OddsFormat = 'decimal' | 'fractional' | 'american' | 'implied';\n\nexport interface OddsView {\n  decimal: number\n  fractional: string\n  american: string\n  implied: number\n}\n\nfunction gcd(a: number, b: number): number {\n  return b === 0 ? a : gcd(b, a % b);\n}\n\nexport function toFraction(value: number, maxDenominator = 100): string {\n  let best = { n: Math.round(value), d: 1, err: Math.abs(value - Math.round(value)) };\n  for (let d = 1; d <= maxDenominator; d++) {\n    const n = Math.round(value * d);\n    const err = Math.abs(value - n / d);\n    if (err < best.err - 1e-9) {\n      best = { n, d, err };\n    }\n  }\n  const g = gcd(best.n, best.d) || 1;\n  return `${best.n / g}/${best.d / g}`;\n}\n\nexport function parseOdds(format: OddsFormat, raw: string): number | null {\n  const text = raw.trim().replace(',', '.');\n  if (text === '') {\n    return null;\n  }\n  if (format === 'fractional') {\n    const match = text.match(/^(\\d+(?:\\.\\d+)?)\\s*[/-]\\s*(\\d+(?:\\.\\d+)?)$/);\n    if (!match) {\n      return null;\n    }\n    const num = Number(match[1]);\n    const den = Number(match[2]);\n    return den > 0 && num > 0 ? 1 + num / den : null;\n  }\n  const value = Number(text.replace('%', ''));\n  if (!Number.isFinite(value)) {\n    return null;\n  }\n  if (format === 'decimal') {\n    return value > 1 ? value : null;\n  }\n  if (format === 'american') {\n    if (Math.abs(value) < 100) {\n      return null;\n    }\n    return value > 0 ? 1 + value / 100 : 1 + 100 / Math.abs(value);\n  }\n  return value > 0 && value < 100 ? 100 / value : null;\n}\n\nexport function describeOdds(decimal: number): OddsView {\n  const profit = decimal - 1;\n  const american = decimal >= 2 ? `+${Math.round(profit * 100)}` : `-${Math.round(100 / profit)}`;\n  return {\n    decimal,\n    fractional: toFraction(profit),\n    american,\n    implied: (1 / decimal) * 100,\n  };\n}\n\nexport function overround(decimals: number[]) {\n  const sum = decimals.reduce((total, d) => total + 1 / d, 0);\n  return {\n    sum,\n    margin: (sum - 1) * 100,\n    fairOdds: decimals.map(d => d * sum),\n    fairProbabilities: decimals.map(d => (1 / d / sum) * 100),\n  };\n}\n\nexport function parseDecimalList(raw: string): number[] {\n  return raw\n    .split(/[\\s,;]+/)\n    .map(part => Number(part.replace(',', '.')))\n    .filter(value => Number.isFinite(value) && value > 1);\n}\n\nexport function payout(stake: number, decimal: number) {\n  return { returns: stake * decimal, profit: stake * (decimal - 1) };\n}\n")


write('src/tools/pomodoro-timer/index.ts', "import { Alarm } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Kohëmatës Pomodoro',\n  path: '/pomodoro-timer',\n  description: 'Punoni në sesione fokusi me pushime të shkurtra. Me tingull njoftimi dhe numërues sesionesh.',\n  keywords: ['pomodoro', 'timer', 'focus', 'productivity', 'study', 'koha'],\n  component: () => import('./pomodoro-timer.tool.vue'),\n  icon: Alarm,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/pomodoro-timer/pomodoro-timer.tool.vue', '<script setup lang="ts">\nimport { computed, onBeforeUnmount, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\n\ntype Mode = \'focus\' | \'short\' | \'long\';\n\nconst minutes = ref<Record<Mode, number>>({ focus: 25, short: 5, long: 15 });\nconst mode = ref<Mode>(\'focus\');\nconst remaining = ref(25 * 60);\nconst running = ref(false);\nconst done = ref(0);\nlet timer: ReturnType<typeof setInterval> | null = null;\nlet endsAt = 0;\nconst originalTitle = document.title;\n\nconst labels: Record<Mode, string> = { focus: \'🎯 Fokus\', short: \'☕ Pushim i shkurtër\', long: \'🌴 Pushim i gjatë\' };\nconst display = computed(() => {\n  const m = Math.floor(remaining.value / 60);\n  const s = remaining.value % 60;\n  return `${String(m).padStart(2, \'0\')}:${String(s).padStart(2, \'0\')}`;\n});\nconst progress = computed(() => 100 - (remaining.value / Math.max(1, minutes.value[mode.value] * 60)) * 100);\n\nfunction beep() {\n  try {\n    const Ctx = window.AudioContext;\n    const audio = new Ctx();\n    [0, 0.25, 0.5].forEach((offset) => {\n      const osc = audio.createOscillator();\n      const gain = audio.createGain();\n      osc.frequency.value = 880;\n      gain.gain.value = 0.15;\n      osc.connect(gain);\n      gain.connect(audio.destination);\n      osc.start(audio.currentTime + offset);\n      osc.stop(audio.currentTime + offset + 0.15);\n    });\n  }\n  catch {\n    // audio is optional\n  }\n}\n\nfunction stop() {\n  running.value = false;\n  if (timer !== null) {\n    clearInterval(timer);\n    timer = null;\n  }\n  document.title = originalTitle;\n}\n\nfunction setMode(next: Mode) {\n  stop();\n  mode.value = next;\n  remaining.value = Math.max(1, Number(minutes.value[next]) || 1) * 60;\n}\n\nfunction tick() {\n  remaining.value = Math.max(0, Math.round((endsAt - Date.now()) / 1000));\n  document.title = `${display.value} · Dekrozo`;\n  if (remaining.value <= 0) {\n    stop();\n    beep();\n    if (mode.value === \'focus\') {\n      done.value += 1;\n      setMode(done.value % 4 === 0 ? \'long\' : \'short\');\n    }\n    else {\n      setMode(\'focus\');\n    }\n  }\n}\n\nfunction toggle() {\n  if (running.value) {\n    stop();\n    return;\n  }\n  running.value = true;\n  endsAt = Date.now() + remaining.value * 1000;\n  timer = setInterval(tick, 500);\n}\n\nfunction reset() {\n  setMode(mode.value);\n}\n\nonBeforeUnmount(stop);\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card" style="text-align: center">\n      <div class="dk-row" style="justify-content: center; margin-bottom: 16px">\n        <button v-for="m in ([\'focus\', \'short\', \'long\'] as Mode[])" :key="m" type="button" class="dk-btn" :class="{ alt: mode !== m }" @click="setMode(m)">\n          {{ labels[m] }}\n        </button>\n      </div>\n      <div style="font-size: clamp(64px, 18vw, 120px); font-weight: 800; font-family: ui-monospace, Menlo, monospace; line-height: 1">\n        {{ display }}\n      </div>\n      <div style="height: 10px; border-radius: 99px; background: rgba(128, 128, 128, 0.25); margin: 18px auto; max-width: 420px; overflow: hidden">\n        <div :style="{ width: `${progress}%`, height: \'100%\', background: \'linear-gradient(90deg,#6366f1,#ec4899)\', transition: \'width .5s linear\' }" />\n      </div>\n      <div class="dk-row" style="justify-content: center">\n        <button type="button" class="dk-btn" @click="toggle">\n          {{ running ? \'⏸ Pauzë\' : \'▶ Fillo\' }}\n        </button>\n        <button type="button" class="dk-btn alt" @click="reset">\n          ↺ Rivendos\n        </button>\n      </div>\n      <p class="dk-muted" style="margin-top: 14px">\n        Sesione fokusi të përfunduara: <b>{{ done }}</b> {{ \'🍅\'.repeat(Math.min(done, 12)) }}\n      </p>\n    </div>\n\n    <div class="dk-card">\n      <p class="dk-title">\n        Cakto kohët (minuta)\n      </p>\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Fokus</label>\n          <input v-model.number="minutes.focus" class="dk-in" type="number" min="1" max="180" @change="setMode(mode)">\n        </div>\n        <div>\n          <label class="dk-l">Pushim i shkurtër</label>\n          <input v-model.number="minutes.short" class="dk-in" type="number" min="1" max="60" @change="setMode(mode)">\n        </div>\n        <div>\n          <label class="dk-l">Pushim i gjatë</label>\n          <input v-model.number="minutes.long" class="dk-in" type="number" min="1" max="90" @change="setMode(mode)">\n        </div>\n      </div>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/risk-reward-calculator/index.ts', "import { ArrowsLeftRight } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Risk / Reward (Trading)',\n  path: '/risk-reward-calculator',\n  description: 'Llogarit madhësinë e pozicionit, rrezikun dhe raportin risk/reward para se të hysh në një tregti.',\n  keywords: ['trading', 'risk', 'reward', 'position', 'stop', 'target', 'forex', 'crypto', 'stocks'],\n  component: () => import('./risk-reward-calculator.tool.vue'),\n  icon: ArrowsLeftRight,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/risk-reward-calculator/risk-reward-calculator.tool.vue', '<script setup lang="ts">\nimport { computed, ref } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport { positionSize } from \'./risk.service\';\n\nconst account = ref(10000);\nconst riskPercent = ref(1);\nconst entry = ref(100);\nconst stop = ref(95);\nconst target = ref<number | null>(115);\n\nconst result = computed(() => positionSize({\n  account: Number(account.value),\n  riskPercent: Number(riskPercent.value),\n  entry: Number(entry.value),\n  stop: Number(stop.value),\n  target: target.value === null || String(target.value) === \'\' ? null : Number(target.value),\n}));\nconst num = (n: number, digits = 2) => n.toLocaleString(\'en-US\', { maximumFractionDigits: digits, minimumFractionDigits: 0 });\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card">\n      <p class="dk-title">\n        Madhësia e pozicionit dhe Risk / Reward\n      </p>\n      <div class="dk-grid">\n        <div>\n          <label class="dk-l">Kapitali i llogarisë</label>\n          <input v-model.number="account" class="dk-in" type="number" min="0" step="100">\n        </div>\n        <div>\n          <label class="dk-l">Rreziku për tregti (%)</label>\n          <input v-model.number="riskPercent" class="dk-in" type="number" min="0.1" max="100" step="0.1">\n        </div>\n        <div>\n          <label class="dk-l">Çmimi i hyrjes</label>\n          <input v-model.number="entry" class="dk-in" type="number" step="any">\n        </div>\n        <div>\n          <label class="dk-l">Stop loss</label>\n          <input v-model.number="stop" class="dk-in" type="number" step="any">\n        </div>\n        <div>\n          <label class="dk-l">Objektivi (opsional)</label>\n          <input v-model.number="target" class="dk-in" type="number" step="any">\n        </div>\n      </div>\n    </div>\n\n    <p v-if="!result" class="dk-warn">\n      Plotëso kapitalin, hyrjen dhe stop loss (të ndryshme nga njëra-tjetra).\n    </p>\n    <template v-else>\n      <div class="dk-stats">\n        <div class="dk-stat dk-s1">\n          <small>Drejtimi</small><b>{{ result.direction === \'long\' ? \'Long (blerje)\' : \'Short (shitje)\' }}</b>\n        </div>\n        <div class="dk-stat dk-s2">\n          <small>Rreziku në para</small><b>{{ num(result.riskAmount) }}</b>\n        </div>\n        <div class="dk-stat dk-s3">\n          <small>Njësi / sasi</small><b>{{ num(result.units, 6) }}</b>\n        </div>\n        <div class="dk-stat dk-s4">\n          <small>Vlera e pozicionit</small><b>{{ num(result.positionValue) }}</b>\n        </div>\n        <div class="dk-stat dk-s1">\n          <small>Leva e nevojshme</small><b>{{ num(result.leverage) }}x</b>\n        </div>\n        <div v-if="result.rewardRatio !== null" class="dk-stat dk-s2">\n          <small>Risk / Reward</small><b>1 : {{ num(result.rewardRatio) }}</b>\n        </div>\n        <div v-if="result.potentialProfit !== null" class="dk-stat dk-s3">\n          <small>Fitimi potencial</small><b>{{ num(result.potentialProfit) }}</b>\n        </div>\n        <div v-if="result.breakEvenWinRate !== null" class="dk-stat dk-s4">\n          <small>Fitore të nevojshme për zero</small><b>{{ num(result.breakEvenWinRate, 1) }}%</b>\n        </div>\n      </div>\n      <p v-if="result.targetOnWrongSide" class="dk-warn">\n        Objektivi është nga ana e gabuar e hyrjes për këtë drejtim.\n      </p>\n      <p class="dk-muted">\n        Ky është vegël llogaritëse. Nuk përfshin komisione, rrëshqitje çmimi apo kosto financimi, dhe nuk është këshillë financiare.\n      </p>\n    </template>\n  </DkTool>\n</template>\n')


write('src/tools/risk-reward-calculator/risk.service.ts', "export interface RiskInput {\n  account: number\n  riskPercent: number\n  entry: number\n  stop: number\n  target: number | null\n}\n\nexport interface RiskResult {\n  direction: 'long' | 'short'\n  riskAmount: number\n  riskPerUnit: number\n  units: number\n  positionValue: number\n  leverage: number\n  rewardRatio: number | null\n  potentialProfit: number | null\n  breakEvenWinRate: number | null\n  targetOnWrongSide: boolean\n}\n\nexport function positionSize({ account, riskPercent, entry, stop, target }: RiskInput): RiskResult | null {\n  if (!(account > 0) || !(riskPercent > 0 && riskPercent <= 100) || !(entry > 0) || !(stop > 0) || entry === stop) {\n    return null;\n  }\n  const direction = entry > stop ? 'long' : 'short';\n  const riskPerUnit = Math.abs(entry - stop);\n  const riskAmount = (account * riskPercent) / 100;\n  const units = riskAmount / riskPerUnit;\n  const positionValue = units * entry;\n\n  let rewardRatio: number | null = null;\n  let potentialProfit: number | null = null;\n  let breakEvenWinRate: number | null = null;\n  let targetOnWrongSide = false;\n  if (target !== null && target > 0) {\n    const reward = direction === 'long' ? target - entry : entry - target;\n    if (reward > 0) {\n      rewardRatio = reward / riskPerUnit;\n      potentialProfit = reward * units;\n      breakEvenWinRate = (1 / (1 + rewardRatio)) * 100;\n    }\n    else {\n      targetOnWrongSide = true;\n    }\n  }\n\n  return {\n    direction,\n    riskAmount,\n    riskPerUnit,\n    units,\n    positionValue,\n    leverage: positionValue / account,\n    rewardRatio,\n    potentialProfit,\n    breakEvenWinRate,\n    targetOnWrongSide,\n  };\n}\n")


write('src/tools/wheel-of-names/index.ts', "import { ArrowsShuffle } from '@vicons/tabler';\nimport { defineTool } from '../tool';\n\nexport const tool = defineTool({\n  name: 'Rrota e Emrave',\n  path: '/wheel-of-names',\n  description: 'Shkruaj emra ose opsione, rrotulloje rrotën dhe zgjidh një fitues krejt të rastësishëm.',\n  keywords: ['wheel', 'random', 'picker', 'giveaway', 'raffle', 'rrota', 'fitues'],\n  component: () => import('./wheel-of-names.tool.vue'),\n  icon: ArrowsShuffle,\n  createdAt: new Date('2026-12-13'),\n});\n")


write('src/tools/wheel-of-names/wheel-of-names.tool.vue', '<script setup lang="ts">\nimport { computed, onBeforeUnmount, onMounted, ref, watch } from \'vue\';\nimport DkTool from \'@/components/DkTool.vue\';\nimport { WHEEL_COLORS, parseNames, randomIndex } from \'./wheel.service\';\n\nconst text = ref(\'Arben\\nBlerta\\nDrita\\nEndri\\nFlori\\nGenta\');\nconst removeWinner = ref(false);\nconst winner = ref(\'\');\nconst spinning = ref(false);\nconst canvas = ref<HTMLCanvasElement | null>(null);\nconst names = computed(() => parseNames(text.value));\nlet rotation = 0;\nlet frame = 0;\n\nfunction draw() {\n  const el = canvas.value;\n  if (!el) {\n    return;\n  }\n  const context = el.getContext(\'2d\');\n  if (!context) {\n    return;\n  }\n  const size = el.width;\n  const center = size / 2;\n  context.clearRect(0, 0, size, size);\n  const list = names.value.length > 0 ? names.value : [\'?\'];\n  const slice = (Math.PI * 2) / list.length;\n  list.forEach((name, i) => {\n    const start = rotation + i * slice;\n    context.beginPath();\n    context.moveTo(center, center);\n    context.arc(center, center, center - 8, start, start + slice);\n    context.closePath();\n    context.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length] as string;\n    context.fill();\n    context.save();\n    context.translate(center, center);\n    context.rotate(start + slice / 2);\n    context.fillStyle = \'#ffffff\';\n    context.font = `bold ${list.length > 24 ? 12 : 18}px sans-serif`;\n    context.textAlign = \'right\';\n    context.textBaseline = \'middle\';\n    context.fillText(name.length > 18 ? `${name.slice(0, 17)}…` : name, center - 24, 0);\n    context.restore();\n  });\n  context.beginPath();\n  context.arc(center, center, 26, 0, Math.PI * 2);\n  context.fillStyle = \'#ffffff\';\n  context.fill();\n  // pointer at the top\n  context.beginPath();\n  context.moveTo(center - 14, 2);\n  context.lineTo(center + 14, 2);\n  context.lineTo(center, 34);\n  context.closePath();\n  context.fillStyle = \'#111827\';\n  context.fill();\n}\n\nfunction spin() {\n  const list = names.value;\n  if (spinning.value || list.length < 2) {\n    return;\n  }\n  spinning.value = true;\n  winner.value = \'\';\n  const index = randomIndex(list.length);\n  const slice = (Math.PI * 2) / list.length;\n  // The pointer is at the top (-90deg): rotate so the chosen slice centre lands there.\n  const target = -Math.PI / 2 - (index + 0.5) * slice;\n  const turns = Math.PI * 2 * (6 + (randomIndex(3)));\n  const current = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);\n  const wanted = ((target % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);\n  const delta = turns + ((wanted - current + Math.PI * 2) % (Math.PI * 2));\n  const from = rotation;\n  const duration = 5200;\n  const begin = performance.now();\n  const step = (now: number) => {\n    const t = Math.min(1, (now - begin) / duration);\n    const eased = 1 - (1 - t) ** 4;\n    rotation = from + delta * eased;\n    draw();\n    if (t < 1) {\n      frame = requestAnimationFrame(step);\n      return;\n    }\n    spinning.value = false;\n    winner.value = list[index] as string;\n    if (removeWinner.value) {\n      text.value = list.filter((_, i) => i !== index).join(\'\\n\');\n    }\n  };\n  frame = requestAnimationFrame(step);\n}\n\nonMounted(draw);\nonBeforeUnmount(() => cancelAnimationFrame(frame));\nwatch(names, () => {\n  if (!spinning.value) {\n    draw();\n  }\n});\n</script>\n\n<template>\n  <DkTool>\n    <div class="dk-card" style="text-align: center">\n      <canvas ref="canvas" width="520" height="520" style="max-width: 100%; height: auto" />\n      <div class="dk-row" style="justify-content: center; margin-top: 12px">\n        <button type="button" class="dk-btn" :disabled="spinning || names.length < 2" @click="spin">\n          🎡 {{ spinning ? \'Po rrotullohet...\' : \'Rrotullo\' }}\n        </button>\n      </div>\n      <div v-if="winner" class="dk-stat dk-s2" style="margin: 16px auto 0; max-width: 360px">\n        <small>🎉 Fituesi</small><b>{{ winner }}</b>\n      </div>\n    </div>\n\n    <div class="dk-card">\n      <label class="dk-l">Emrat (një për rresht, deri në 60)</label>\n      <textarea v-model="text" class="dk-in" rows="8" />\n      <label class="dk-row" style="margin-top: 10px; gap: 8px">\n        <input v-model="removeWinner" type="checkbox" style="width: 20px; height: 20px">\n        <span>Hiqe fituesin nga lista pas çdo rrotullimi</span>\n      </label>\n      <p v-if="names.length < 2" class="dk-warn">\n        Shkruaj të paktën dy emra.\n      </p>\n      <p class="dk-muted">\n        Zgjedhja bëhet me gjenerator të sigurt të rastësishëm. Rrota rrotullohet vetëm që të duket bukur.\n      </p>\n    </div>\n  </DkTool>\n</template>\n')


write('src/tools/wheel-of-names/wheel.service.ts', "export function parseNames(raw: string): string[] {\n  return raw.split(/\\r?\\n/).map(line => line.trim()).filter(Boolean).slice(0, 60);\n}\n\nexport function randomIndex(length: number): number {\n  if (length <= 0) {\n    return -1;\n  }\n  const limit = Math.floor(4294967296 / length) * length;\n  const buffer = new Uint32Array(1);\n  let value = 0;\n  do {\n    crypto.getRandomValues(buffer);\n    value = buffer[0] as number;\n  } while (value >= limit);\n  return value % length;\n}\n\nexport const WHEEL_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#3b82f6', '#84cc16', '#d946ef'];\n")


write('src/utils/dk-copy.ts', "export async function dkCopy(text: string): Promise<boolean> {\n  try {\n    await navigator.clipboard.writeText(text);\n    return true;\n  }\n  catch {\n    try {\n      const area = document.createElement('textarea');\n      area.value = text;\n      area.style.position = 'fixed';\n      area.style.opacity = '0';\n      document.body.appendChild(area);\n      area.select();\n      const ok = document.execCommand('copy');\n      document.body.removeChild(area);\n      return ok;\n    }\n    catch {\n      return false;\n    }\n  }\n}\n")

edit('src/tools/index.ts', "import { tool as base64FileConverter } from './base64-file-converter';", "import { tool as oddsConverter } from './odds-converter';\nimport { tool as kellyCriterion } from './kelly-criterion';\nimport { tool as riskRewardCalculator } from './risk-reward-calculator';\nimport { tool as compoundInterest } from './compound-interest';\nimport { tool as cssGradientGenerator } from './css-gradient-generator';\nimport { tool as colorPaletteGenerator } from './color-palette-generator';\nimport { tool as boxShadowGenerator } from './box-shadow-generator';\nimport { tool as imageCompressor } from './image-compressor';\nimport { tool as jsonToTypescript } from './json-to-typescript';\nimport { tool as wheelOfNames } from './wheel-of-names';\nimport { tool as pomodoroTimer } from './pomodoro-timer';\n" + "import { tool as base64FileConverter } from './base64-file-converter';")
edit('src/tools/index.ts', "export const toolsByCategory: ToolCategory[] = [\n  {\n    name: 'Crypto',", "export const toolsByCategory: ToolCategory[] = [\n  {\n    name: 'Financë',\n    components: [oddsConverter, kellyCriterion, riskRewardCalculator, compoundInterest],\n  },\n  {\n    name: 'Dizajn',\n    components: [cssGradientGenerator, colorPaletteGenerator, boxShadowGenerator, imageCompressor],\n  },\n  {\n    name: 'Produktivitet',\n    components: [wheelOfNames, pomodoroTimer],\n  },\n  {\n    name: 'Crypto',")
edit('src/tools/index.ts', "      regexTester,\n      regexMemo,\n    ],", "      regexTester,\n      regexMemo,\n      jsonToTypescript,\n    ],")

write('wrangler.jsonc', json.dumps({
    'name': 'it-tools',
    'main': 'worker/index.js',
    'compatibility_date': '2026-12-07',
    'assets': {'directory': './dist', 'binding': 'ASSETS', 'not_found_handling': 'single-page-application', 'run_worker_first': True},
    'd1_databases': [{'binding': 'DB', 'database_name': 'dekrozo-db', 'database_id': '4a303bc9-79fd-43fd-b0f4-28e335f2bf22'}],
}, indent=2) + '\n')
