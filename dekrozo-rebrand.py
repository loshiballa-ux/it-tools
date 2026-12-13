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


write('worker/emails.js', '// Email templates for Dekrozo (Albanian). Table-based HTML with inline CSS so it works in Gmail, Outlook and Apple Mail.\n\nconst SITE = \'https://dekrozo.com\';\n\nexport function escapeHtml(value) {\n  return String(value)\n    .replace(/&/g, \'&amp;\')\n    .replace(/</g, \'&lt;\')\n    .replace(/>/g, \'&gt;\')\n    .replace(/"/g, \'&quot;\')\n    .replace(/\'/g, \'&#39;\');\n}\n\nfunction layout({ preheader, title, bodyHtml }) {\n  const year = new Date().getFullYear();\n  return `<!DOCTYPE html>\n<html lang="sq">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<meta name="color-scheme" content="light">\n<title>${escapeHtml(title)}</title>\n</head>\n<body style="margin:0;padding:0;background:#f1f5f9;">\n<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f1f5f9;">${escapeHtml(preheader)}</div>\n<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;">\n<tr><td align="center" style="padding:28px 12px;">\n  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(79,70,229,0.15);">\n    <tr><td align="center" bgcolor="#6366f1" style="background:#6366f1;background-image:linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#db2777 100%);padding:34px 24px;">\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:30px;font-weight:800;letter-spacing:6px;color:#ffffff;">DEKROZO</div>\n      <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#e0e7ff;margin-top:6px;">Gjithçka që të duhet, në një vend</div>\n    </td></tr>\n    <tr><td style="padding:34px 36px 10px 36px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#334155;">\n      ${bodyHtml}\n    </td></tr>\n    <tr><td style="padding:10px 36px 30px 36px;">\n      <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 16px 0;">\n      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.6;color:#94a3b8;">\n        <strong style="color:#64748b;">Autenticiteti i Dekrozo.</strong>\n        Ky email është dërguar nga Dekrozo (dekrozo.com). Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\n        Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}. Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\n      </p>\n      <p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#94a3b8;">© ${year} Dekrozo · dekrozo.com</p>\n    </td></tr>\n  </table>\n</td></tr>\n</table>\n</body>\n</html>`;\n}\n\nfunction authenticityText() {\n  return [\n    \'--\',\n    \'Autenticiteti i Dekrozo: Ky email është dërguar nga Dekrozo (dekrozo.com).\',\n    \'Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.\',\n    `Lidhjet tona zyrtare fillojnë gjithmonë me ${SITE}.`,\n    \'Nëse nuk e ke kërkuar ti këtë email, mund ta injorosh pa problem.\',\n  ].join(\'\\n\');\n}\n\nexport function verificationEmail({ firstName, lastName, code, purpose = \'signup\' }) {\n  const login = purpose === \'login\';\n  const fullName = `${firstName} ${lastName}`;\n  const digits = String(code)\n    .split(\'\')\n    .map(d => `<td align="center" width="46" style="width:46px;height:58px;background:#eef2ff;border:2px solid #c7d2fe;border-radius:12px;font-family:\'Courier New\',monospace;font-size:32px;font-weight:700;color:#4f46e5;">${escapeHtml(d)}</td>`)\n    .join(\'<td width="8" style="width:8px;"></td>\');\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.3;color:#1e1b4b;">${login ? \'Hyr në Dekrozo\' : \'Verifiko email-in tënd\'}</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">${login ? \'Dikush (shpresojmë ti) po provon të hyjë në llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të hyrë:\' : \'Faleminderit që po krijon llogarinë tënde në Dekrozo. Përdor kodin më poshtë për të përfunduar regjistrimin:\'}</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 22px auto;"><tr>${digits}</tr></table>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;"><tr>\n        <td align="center" bgcolor="#6366f1" style="border-radius:999px;background:#6366f1;background-image:linear-gradient(135deg,#6366f1,#8b5cf6);padding:11px 26px;font-family:\'Courier New\',monospace;font-size:20px;font-weight:700;letter-spacing:4px;color:#ffffff;"><span style="font-size:12px;letter-spacing:1px;font-family:Arial,Helvetica,sans-serif;font-weight:600;opacity:.9;">KOPJO KODIN &nbsp;</span>${escapeHtml(code)}</td>\n      </tr></table>\n      <p style="margin:0 0 14px 0;text-align:center;font-size:13px;color:#64748b;">Prek dhe mbaj shtypur kodin për ta kopjuar, pastaj ngjite te <a href="${SITE}/signup" style="color:#4f46e5;font-weight:700;">dekrozo.com/signup</a>.</p>\n      <p style="margin:0 0 8px 0;text-align:center;font-size:14px;color:#64748b;">Kodi vlen <strong>10 minuta</strong>. Mos e ndaj me askënd.</p>`;\n\n  const text = [\n    `Përshëndetje ${fullName},`,\n    \'\',\n    login ? \'Po provon të hysh në llogarinë tënde në Dekrozo.\' : \'Faleminderit që po krijon llogarinë tënde në Dekrozo.\',\n    `Kodi yt i verifikimit është: ${code}`,\n    \'Kodi vlen 10 minuta. Mos e ndaj me askënd.\',\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: login ? \'Kodi yt i hyrjes në Dekrozo\' : \'Kodi yt i verifikimit në Dekrozo\',\n    html: layout({ preheader: login ? \'Kodi yt 6-shifror për të hyrë.\' : \'Kodi yt 6-shifror për të përfunduar regjistrimin.\', title: login ? \'Hyr në Dekrozo\' : \'Verifiko email-in tënd\', bodyHtml }),\n    text,\n  };\n}\n\nexport function welcomeEmail({ firstName, lastName, email }) {\n  const fullName = `${firstName} ${lastName}`;\n  const item = (color, emoji, title, text) => `\n      <tr>\n        <td width="48" valign="top" style="padding:0 0 14px 0;"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:12px;background:${color};font-size:20px;">${emoji}</div></td>\n        <td valign="top" style="padding:0 0 14px 6px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#334155;"><strong style="color:#1e1b4b;">${title}</strong><br>${text}</td>\n      </tr>`;\n\n  const bodyHtml = `\n      <h1 style="margin:0 0 14px 0;font-size:26px;line-height:1.3;color:#1e1b4b;">Mirë se erdhe në Dekrozo, ${escapeHtml(firstName)}! 🎉</h1>\n      <p style="margin:0 0 14px 0;">Përshëndetje <strong>${escapeHtml(fullName)}</strong>,</p>\n      <p style="margin:0 0 22px 0;">Llogaria jote u krijua me sukses me email-in <strong>${escapeHtml(email)}</strong>. Jemi të lumtur që je me ne!</p>\n      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 10px 0;">\n        ${item(\'#e0e7ff\', \'⚡\', \'Vegla të shpejta\', \'Dhjetëra vegla që hapen menjëherë, direkt në shfletuesin tënd.\')}\n        ${item(\'#fce7f3\', \'⭐\', \'Të preferuarat\', \'Ruaj veglat që përdor më shumë dhe gjeji lehtë çdo herë.\')}\n        ${item(\'#ffedd5\', \'🚀\', \'Gjithmonë diçka e re\', \'Po punojmë për më shumë mundësi për klientët tanë.\')}\n      </table>\n      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:10px auto 24px auto;"><tr>\n        <td align="center" bgcolor="#6366f1" style="border-radius:999px;background:#6366f1;background-image:linear-gradient(135deg,#6366f1,#8b5cf6);">\n          <a href="${SITE}" style="display:inline-block;padding:14px 34px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">Hap Dekrozo</a>\n        </td>\n      </tr></table>`;\n\n  const text = [\n    `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    \'\',\n    `Përshëndetje ${fullName},`,\n    `Llogaria jote u krijua me sukses me email-in ${email}.`,\n    `Hap Dekrozo: ${SITE}`,\n    \'\',\n    authenticityText(),\n  ].join(\'\\n\');\n\n  return {\n    subject: `Mirë se erdhe në Dekrozo, ${firstName}!`,\n    html: layout({ preheader: \'Llogaria jote u krijua me sukses.\', title: \'Mirë se erdhe në Dekrozo\', bodyHtml }),\n    text,\n  };\n}\n')


write('worker/landing.js', '// Generated from landing.html - the public page shown before login.\nexport default "<!doctype html>\\n<html lang=\\"sq\\">\\n<head>\\n<meta charset=\\"utf-8\\">\\n<meta name=\\"viewport\\" content=\\"width=device-width, initial-scale=1\\">\\n<title>Dekrozo – Gjithçka që të duhet, në një vend</title>\\n<meta name=\\"description\\" content=\\"Dekrozo bashkon dhjetëra vegla online për zhvillues dhe punonjës të IT-së. Regjistrohu falas dhe i përdor të gjitha.\\">\\n<style>\\n*{box-sizing:border-box}\\n:root{--bg:#0e0f2e;--card:rgba(255,255,255,.07);--line:rgba(255,255,255,.14);--tx:#eef0ff;--mut:#aab0d8;--p:#6366f1;--k:#ec4899;--o:#f59e0b}\\nhtml{scroll-behavior:smooth}\\nbody{margin:0;font-family:-apple-system,BlinkMacSystemFont,\\"Segoe UI\\",Roboto,Arial,sans-serif;background:var(--bg);color:var(--tx);line-height:1.55;overflow-x:hidden}\\nbody:before{content:\\"\\";position:fixed;inset:0;background:radial-gradient(600px 400px at 85% -5%,#6366f155,transparent),radial-gradient(500px 400px at -5% 30%,#ec489944,transparent),radial-gradient(500px 400px at 60% 100%,#f59e0b33,transparent);pointer-events:none;z-index:-1}\\n.wrap{max-width:1040px;margin:0 auto;padding:0 18px}\\nnav{display:flex;justify-content:space-between;align-items:center;padding:18px 0}\\n.logo{font-weight:800;letter-spacing:5px;font-size:20px}\\n.btn{display:inline-block;border:0;border-radius:14px;padding:13px 22px;font-size:16px;font-weight:700;color:#fff;cursor:pointer;text-decoration:none;background:linear-gradient(135deg,var(--p),var(--k));transition:transform .15s,box-shadow .15s}\\n.btn:hover{transform:translateY(-2px);box-shadow:0 10px 26px #6366f155}\\n.btn.ghost{background:transparent;border:1px solid var(--line)}\\n.btn.orange{background:linear-gradient(135deg,var(--o),var(--k))}\\n.btn:disabled{opacity:.6;cursor:default;transform:none}\\n.hero{text-align:center;padding:38px 0 30px}\\n.pill{display:inline-block;padding:6px 14px;border-radius:99px;background:var(--card);border:1px solid var(--line);font-size:13px;color:var(--mut)}\\nh1{font-size:clamp(34px,7vw,60px);line-height:1.1;margin:18px 0 14px;font-weight:800}\\n.grad{background:linear-gradient(90deg,#818cf8,#f472b6,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent}\\n.lead{max-width:620px;margin:0 auto 24px;color:var(--mut);font-size:18px}\\n.cta{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}\\n.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:34px 0}\\n.stat{border-radius:18px;padding:18px;text-align:center;font-weight:700}\\n.stat b{display:block;font-size:30px}\\nh2{font-size:clamp(24px,4.5vw,34px);margin:46px 0 8px;text-align:center}\\n.sub{text-align:center;color:var(--mut);margin:0 auto 24px;max-width:600px}\\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}\\n.tool{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;overflow:hidden;transition:transform .15s,border-color .15s}\\n.tool:hover{transform:translateY(-4px);border-color:var(--c)}\\n.tool:before{content:\\"\\";position:absolute;inset:0 0 auto 0;height:4px;background:var(--c)}\\n.ico{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;background:color-mix(in srgb,var(--c) 28%,transparent);margin-bottom:10px}\\n.tool h3{margin:0 0 4px;font-size:17px}\\n.tool p{margin:0;color:var(--mut);font-size:14px}\\n.lock{margin-top:10px;font-size:12px;color:var(--c);font-weight:700}\\n.feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}\\n.f{border-radius:20px;padding:22px;color:#fff}\\n.f b{display:block;font-size:19px;margin:6px 0}\\n.auth{max-width:460px;margin:0 auto;background:var(--card);border:1px solid var(--line);border-radius:24px;padding:24px;backdrop-filter:blur(8px)}\\n.tabs{display:flex;background:#0003;border-radius:14px;padding:4px;margin-bottom:16px}\\n.tab{flex:1;border:0;background:transparent;color:var(--mut);padding:10px;border-radius:11px;font-size:15px;font-weight:700;cursor:pointer}\\n.tab.on{background:linear-gradient(135deg,var(--p),var(--k));color:#fff}\\nlabel{display:block;margin:12px 0 6px;font-weight:600;font-size:14px}\\ninput{width:100%;padding:13px 14px;font-size:16px;border-radius:12px;border:1px solid var(--line);background:#0004;color:var(--tx);outline:none}\\ninput:focus{border-color:var(--p);box-shadow:0 0 0 3px #6366f144}\\n.row{display:flex;gap:10px}.row>*{flex:1}\\ninput.code{text-align:center;letter-spacing:10px;font-size:28px;font-weight:800}\\n.err{color:#fb7185;font-size:14px;margin:12px 0 0;min-height:1em}\\n.ok{color:#34d399}\\n.mini{background:#0003;border:1px dashed var(--line);border-radius:16px;padding:14px;margin-top:14px;text-align:center}\\n.mini small{display:block;color:var(--mut);margin-bottom:10px}\\n.full{width:100%;margin-top:14px}\\n.link{display:block;width:100%;margin-top:12px;background:none;border:0;color:#a5b4fc;cursor:pointer;font-size:14px}\\n.hide{display:none!important}\\nfooter{text-align:center;color:var(--mut);font-size:13px;padding:40px 0 30px}\\n</style>\\n</head>\\n<body>\\n<div class=\\"wrap\\">\\n  <nav><div class=\\"logo\\">DEKROZO</div><a class=\\"btn ghost\\" href=\\"#auth\\" data-tab=\\"login\\">Hyr</a></nav>\\n\\n  <section class=\\"hero\\">\\n    <span class=\\"pill\\">✨ Falas për çdo klient të regjistruar</span>\\n    <h1>Gjithçka që të duhet,<br><span class=\\"grad\\">në një vend</span></h1>\\n    <p class=\\"lead\\">Dekrozo bashkon dhjetëra vegla online për zhvillues dhe për këdo që punon në IT: të shpejta, pa instalim, dhe që punojnë direkt në shfletuesin tënd.</p>\\n    <div class=\\"cta\\">\\n      <a class=\\"btn\\" href=\\"#auth\\" data-tab=\\"signup\\">Regjistrohu falas</a>\\n      <a class=\\"btn orange\\" href=\\"#veglat\\">Shiko çfarë ofrojmë</a>\\n    </div>\\n  </section>\\n\\n  <div class=\\"stats\\">\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#6366f1,#8b5cf6)\\"><b>Dhjetëra</b>vegla</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#ec4899,#f43f5e)\\"><b>100%</b>falas</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#f59e0b,#f97316)\\"><b>0</b>instalime</div>\\n    <div class=\\"stat\\" style=\\"background:linear-gradient(135deg,#10b981,#06b6d4)\\"><b>6 shifra</b>hyrje e sigurt</div>\\n  </div>\\n\\n  <h2 id=\\"veglat\\">Çfarë gjen brenda</h2>\\n  <p class=\\"sub\\">Një përzgjedhje e veglave që të presin pasi të hysh. Të gjitha janë të hapura për ty, pa kufi.</p>\\n  <div class=\\"grid\\">\\n    <div class=\\"tool\\" style=\\"--c:#6366f1\\"><div class=\\"ico\\">🔑</div><h3>Gjenerues token-ësh</h3><p>Krijo tokenë dhe fjalëkalime të rastësishme e të forta me një klik.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#ec4899\\"><div class=\\"ico\\">🧾</div><h3>Formatues JSON</h3><p>Rregullo, vlerëso dhe minifiko JSON në sekonda.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#f59e0b\\"><div class=\\"ico\\">🔁</div><h3>Base64 &amp; URL</h3><p>Kodo dhe dekodo tekst, skedarë dhe lidhje shpejt.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#10b981\\"><div class=\\"ico\\">#️⃣</div><h3>Hash &amp; Kriptim</h3><p>MD5, SHA, HMAC, bcrypt dhe më shumë, direkt në pajisjen tënde.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#06b6d4\\"><div class=\\"ico\\">🪪</div><h3>JWT &amp; UUID</h3><p>Lexo JWT-të dhe gjenero UUID/ULID për projektet e tua.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#8b5cf6\\"><div class=\\"ico\\">🧩</div><h3>Regex &amp; Cron</h3><p>Testo shprehje të rregullta dhe ndërto kohëzime cron pa gabime.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#ef4444\\"><div class=\\"ico\\">🎨</div><h3>Ngjyra &amp; Imazhe</h3><p>Konvertues ngjyrash, QR kode dhe vegla për imazhe.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#14b8a6\\"><div class=\\"ico\\">🌐</div><h3>Rrjet &amp; IP</h3><p>Llogaritës IPv4, subnet, MAC dhe vegla të tjera rrjeti.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#f97316\\"><div class=\\"ico\\">⏱️</div><h3>Datë &amp; Kohë</h3><p>Konvertime timestamp, zona kohore dhe formate datash.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#3b82f6\\"><div class=\\"ico\\">✍️</div><h3>Tekst</h3><p>Ndrysho shkronjat, krahaso tekste, numëro fjalë, lorem ipsum.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#84cc16\\"><div class=\\"ico\\">🐳</div><h3>Docker &amp; Kod</h3><p>Docker compose, YAML/JSON/TOML, SQL dhe formatues kodi.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n    <div class=\\"tool\\" style=\\"--c:#d946ef\\"><div class=\\"ico\\">🧮</div><h3>Matematikë</h3><p>Llogaritës shprehjesh, baza numrash, përqindje dhe njësi.</p><div class=\\"lock\\">🔒 Hapet pas hyrjes</div></div>\\n  </div>\\n\\n  <h2>Pse Dekrozo?</h2>\\n  <div class=\\"feat\\">\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#6366f1,#8b5cf6)\\">⚡<b>Të shpejta</b>Hapen menjëherë, pa pritje e pa instalim.</div>\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#ec4899,#f43f5e)\\">🔒<b>Private</b>Shumica e veglave punojnë në pajisjen tënde, pa dërguar të dhëna askund.</div>\\n    <div class=\\"f\\" style=\\"background:linear-gradient(135deg,#f59e0b,#f97316)\\">🎁<b>Falas</b>Regjistrohu një herë dhe i përdor të gjitha pa kufizime.</div>\\n  </div>\\n\\n  <h2 id=\\"auth-title\\">Hyr ose regjistrohu</h2>\\n  <p class=\\"sub\\">Pa fjalëkalim: të dërgojmë një kod 6-shifror në email.</p>\\n  <div class=\\"auth\\" id=\\"auth\\">\\n    <div class=\\"tabs\\">\\n      <button class=\\"tab on\\" id=\\"tab-signup\\" type=\\"button\\">Regjistrohu</button>\\n      <button class=\\"tab\\" id=\\"tab-login\\" type=\\"button\\">Hyr</button>\\n    </div>\\n\\n    <form id=\\"f-signup\\" class=\\"step\\">\\n      <div class=\\"row\\"><div><label for=\\"fn\\">Emri</label><input id=\\"fn\\" autocomplete=\\"given-name\\" maxlength=\\"60\\" required></div>\\n      <div><label for=\\"ln\\">Mbiemri</label><input id=\\"ln\\" autocomplete=\\"family-name\\" maxlength=\\"60\\" required></div></div>\\n      <label for=\\"em\\">Email</label><input id=\\"em\\" type=\\"email\\" autocomplete=\\"email\\" maxlength=\\"254\\" required>\\n      <button class=\\"btn full\\" type=\\"submit\\">Dërgo kodin</button>\\n    </form>\\n\\n    <form id=\\"f-login\\" class=\\"step hide\\">\\n      <label for=\\"em2\\">Email</label><input id=\\"em2\\" type=\\"email\\" autocomplete=\\"email\\" maxlength=\\"254\\" required>\\n      <button class=\\"btn full\\" type=\\"submit\\">Dërgo kodin e hyrjes</button>\\n    </form>\\n\\n    <form id=\\"f-code\\" class=\\"step hide\\">\\n      <p id=\\"code-msg\\" style=\\"margin:0 0 6px;color:var(--mut)\\"></p>\\n      <label for=\\"code\\">Kodi 6-shifror</label>\\n      <input id=\\"code\\" class=\\"code\\" inputmode=\\"numeric\\" autocomplete=\\"one-time-code\\" maxlength=\\"6\\" placeholder=\\"000000\\" required>\\n      <div class=\\"mini\\">\\n        <small>E ke kopjuar kodin nga email-i? Ngjite këtu me një prekje.</small>\\n        <button class=\\"btn ghost\\" type=\\"button\\" id=\\"paste\\">📋 Ngjit kodin</button>\\n      </div>\\n      <button class=\\"btn orange full\\" type=\\"submit\\">Verifiko</button>\\n      <button class=\\"link\\" type=\\"button\\" id=\\"back\\">Ndrysho email-in ose kërko kod të ri</button>\\n    </form>\\n\\n    <div id=\\"cf\\" style=\\"margin-top:12px\\"></div>\\n    <p class=\\"err\\" id=\\"err\\" role=\\"alert\\"></p>\\n  </div>\\n\\n  <footer>© <span id=\\"y\\"></span> Dekrozo · dekrozo.com<br>Dekrozo nuk do të të kërkojë kurrë fjalëkalimin ose kodin tënd me telefon, email apo mesazh.</footer>\\n</div>\\n\\n<script>\\n(function () {\\n  var SITEKEY = \'__TURNSTILE_SITE_KEY__\';\\n  var $ = function (id) { return document.getElementById(id); };\\n  var mode = \'signup\', email = \'\', token = \'\', wid = null;\\n  $(\'y\').textContent = new Date().getFullYear();\\n\\n  var MSG = {\\n    invalid_input: \'Kontrollo të dhënat e shkruara.\',\\n    too_many_requests: \'Shumë kërkesa. Provo përsëri më vonë.\',\\n    captcha_failed: \'Verifikimi anti-robot dështoi. Provo përsëri.\',\\n    email_failed: \'Nuk e dërguam dot email-in. Provo pas pak.\',\\n    invalid_or_expired_code: \'Kodi është i gabuar ose ka skaduar.\',\\n    network: \'Probleme me lidhjen. Provo përsëri.\'\\n  };\\n  function show(step) {\\n    [\'f-signup\', \'f-login\', \'f-code\'].forEach(function (id) { $(id).classList.toggle(\'hide\', id !== step); });\\n    $(\'cf\').classList.toggle(\'hide\', step === \'f-code\');\\n    $(\'err\').textContent = \'\';\\n    $(\'err\').className = \'err\';\\n  }\\n  function setMode(m) {\\n    mode = m;\\n    $(\'tab-signup\').classList.toggle(\'on\', m === \'signup\');\\n    $(\'tab-login\').classList.toggle(\'on\', m === \'login\');\\n    show(m === \'signup\' ? \'f-signup\' : \'f-login\');\\n  }\\n  function fail(d) {\\n    var t = MSG[d.error] || \'Ndodhi një gabim. Provo përsëri.\';\\n    if (d.error === \'wait_before_retry\') t = \'Prit \' + (d.retryAfter || 60) + \' sekonda para se të kërkosh kod të ri.\';\\n    $(\'err\').className = \'err\'; $(\'err\').textContent = t;\\n    resetCaptcha();\\n  }\\n  function post(url, body) {\\n    return fetch(url, { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify(body) })\\n      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })\\n      .catch(function () { return { ok: false, d: { error: \'network\' } }; });\\n  }\\n  function busy(form, on) { var b = form.querySelector(\'button[type=submit]\'); if (b) b.disabled = on; }\\n\\n  document.querySelectorAll(\'[data-tab]\').forEach(function (a) {\\n    a.addEventListener(\'click\', function () { setMode(a.getAttribute(\'data-tab\')); });\\n  });\\n  $(\'tab-signup\').onclick = function () { setMode(\'signup\'); };\\n  $(\'tab-login\').onclick = function () { setMode(\'login\'); };\\n\\n  function requestCode(form, payload, url) {\\n    busy(form, true);\\n    payload.turnstileToken = token;\\n    post(url, payload).then(function (x) {\\n      busy(form, false);\\n      if (!x.ok) return fail(x.d);\\n      email = payload.email;\\n      $(\'code\').value = \'\';\\n      $(\'code-msg\').textContent = mode === \'signup\'\\n        ? \'Të dërguam një kod 6-shifror te \' + email + \'. Vlen 10 minuta.\'\\n        : \'Nëse \' + email + \' ka llogari, të dërguam një kod 6-shifror. Vlen 10 minuta.\';\\n      show(\'f-code\');\\n    });\\n  }\\n  $(\'f-signup\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    requestCode(e.target, { firstName: $(\'fn\').value.trim(), lastName: $(\'ln\').value.trim(), email: $(\'em\').value.trim() }, \'/api/signup/request\');\\n  });\\n  $(\'f-login\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    requestCode(e.target, { email: $(\'em2\').value.trim() }, \'/api/login/request\');\\n  });\\n  $(\'f-code\').addEventListener(\'submit\', function (e) {\\n    e.preventDefault();\\n    busy(e.target, true);\\n    post(mode === \'signup\' ? \'/api/signup/verify\' : \'/api/login/verify\', { email: email, code: $(\'code\').value.trim() }).then(function (x) {\\n      busy(e.target, false);\\n      if (!x.ok) return fail(x.d);\\n      $(\'err\').className = \'err ok\'; $(\'err\').textContent = \'U verifikua! Po hapim Dekrozo...\';\\n      location.href = \'/\';\\n    });\\n  });\\n  $(\'code\').addEventListener(\'input\', function () {\\n    this.value = this.value.replace(/\\\\D/g, \'\').slice(0, 6);\\n  });\\n  $(\'paste\').onclick = function () {\\n    function use(t) {\\n      var m = String(t || \'\').match(/\\\\d{6}/);\\n      if (m) { $(\'code\').value = m[0]; $(\'err\').textContent = \'\'; }\\n      else { $(\'err\').className = \'err\'; $(\'err\').textContent = \'Nuk gjetëm kod 6-shifror në atë që ke kopjuar.\'; }\\n    }\\n    if (navigator.clipboard && navigator.clipboard.readText) {\\n      navigator.clipboard.readText().then(use, function () {\\n        $(\'err\').className = \'err\'; $(\'err\').textContent = \'Prek fushën e kodit dhe zgjidh \\"Ngjit\\".\';\\n        $(\'code\').focus();\\n      });\\n    } else { $(\'code\').focus(); }\\n  };\\n  $(\'back\').onclick = function () { setMode(mode); };\\n\\n  function resetCaptcha() { token = \'\'; if (window.turnstile && wid !== null) window.turnstile.reset(wid); }\\n  if (/^[0-9A-Za-z_-]{10,}$/.test(SITEKEY)) {\\n    var s = document.createElement(\'script\');\\n    s.src = \'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit\';\\n    s.async = true;\\n    s.onload = function () {\\n      wid = window.turnstile.render(\'#cf\', { sitekey: SITEKEY, callback: function (t) { token = t; }, \'expired-callback\': function () { token = \'\'; } });\\n    };\\n    document.head.appendChild(s);\\n  }\\n})();\\n</script>\\n</body>\\n</html>\\n";\n')

write('wrangler.jsonc', json.dumps({
    'name': 'it-tools',
    'main': 'worker/index.js',
    'compatibility_date': '2026-12-07',
    'assets': {'directory': './dist', 'binding': 'ASSETS', 'not_found_handling': 'single-page-application', 'run_worker_first': True},
    'd1_databases': [{'binding': 'DB', 'database_name': 'dekrozo-db', 'database_id': '4a303bc9-79fd-43fd-b0f4-28e335f2bf22'}],
}, indent=2) + '\n')
