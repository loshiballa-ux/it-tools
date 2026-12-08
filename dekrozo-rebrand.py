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
