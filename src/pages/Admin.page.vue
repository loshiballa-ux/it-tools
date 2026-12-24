<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useHead } from '@vueuse/head';
import { eur, pickText } from '../utils/dk-bets';

interface UserRow { email: string; firstName: string; lastName: string; created: number; lastSeen: number; online: boolean; path: string; country: string; visits: number; status: 'active' | 'suspended' | 'banned'; until: number; reason: string; balance: number; tickets: number; open: number; staked: number; net: number; admin: boolean }
interface Leg { home: string; away: string; league?: string; date?: string; pick: string; line: number | null; odds: number; lab: { en: string; sq: string } | null; res: string | null; score: string }
interface Tk { id: string; email?: string; name?: string; stake: number; odds: number; potential: number; status: string; payout: number; created: number; settled: number; legs: Leg[] }
interface Ev { id: number; email: string; name: string; ts: number; kind: string; detail: string }
interface Overview { users: Record<string, number>; tickets: Record<string, number>; now: number }
interface Detail { user: { email: string; firstName: string; lastName: string; created: number; admin: boolean }; seen: { lastSeen: number; firstSeen: number; path: string; country: string; ua: string; visits: number; online: boolean } | null; status: { status: string; reason?: string; until?: number; by?: string; at?: number }; wallet: { balance: number; deposited: number }; prefs: { hidden: boolean; notify: boolean; maxStake: number; dailyLoss: number; pauseUntil: number } | null; stats: { settled: number; won: number; lost: number; staked: number; returned: number; net: number; hit: number; roi: number; avgOdds: number }; tickets: Tk[]; activity: { id: number; ts: number; kind: string; detail: string }[]; audit: { ts: number; admin: string; action: string; detail: string }[] }

useHead({ title: 'Admin · Dekrozo' });
const { locale } = useI18n();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);
const en = () => locale.value === 'en';

const denied = ref(false);
const myEmail = ref('');
const tab = ref<'users' | 'tickets' | 'feed' | 'audit' | 'traffic'>('users');
interface Traffic { days: { day: string; member: number; visitor: number }[]; pages: { path: string; n: number; visitor: number }[]; refs: { host: string; n: number }[] }
const traffic = ref<Traffic | null>(null);
const tMax = computed(() => Math.max(1, ...(traffic.value?.days || []).map(d => d.member + d.visitor)));
const tSum = computed(() => (traffic.value?.days || []).reduce((a, d) => ({ m: a.m + d.member, v: a.v + d.visitor }), { m: 0, v: 0 }));
async function loadTraffic() {
  const d = await api('/api/admin/traffic');
  if (d) {
    traffic.value = d;
  }
}
const ov = ref<Overview | null>(null);
const users = ref<UserRow[]>([]);
const total = ref(0);
const q = ref('');
const filter = ref('all');
const sort = ref('seen');
const limit = ref(50);
const tickets = ref<Tk[]>([]);
const tFilter = ref('');
const feed = ref<Ev[]>([]);
const audit = ref<{ ts: number; admin: string; action: string; target: string; detail: string }[]>([]);
const sel = ref<Detail | null>(null);
const selErr = ref('');
const reason = ref('');
const msg = ref('');
const confirmAct = ref('');
const updated = ref(0);
let timer: ReturnType<typeof setInterval>;
let lastFeed = 0;

async function api(path: string, body?: unknown) {
  try {
    const r = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 403 || r.status === 401) {
      denied.value = true;
      try {
        const me = await (await fetch('/api/me')).json();
        myEmail.value = me?.user?.email || '';
      }
      catch {}
      return null;
    }
    return r.ok ? await r.json() : null;
  }
  catch {
    return null;
  }
}
async function loadOv() {
  const d = await api('/api/admin/overview');
  if (d) {
    ov.value = d;
  }
}
async function loadUsers() {
  const p = new URLSearchParams({ q: q.value, filter: filter.value, sort: sort.value, limit: String(limit.value) });
  const d = await api(`/api/admin/users?${p}`);
  if (d) {
    users.value = d.users;
    total.value = d.total;
  }
}
async function loadTickets() {
  const d = await api(`/api/admin/tickets?status=${tFilter.value}`);
  if (d) {
    tickets.value = d.tickets;
  }
}
async function loadFeed() {
  const d = await api(`/api/admin/feed?since=${lastFeed}`);
  if (d?.events?.length) {
    feed.value = [...d.events, ...feed.value].slice(0, 200);
    lastFeed = Math.max(lastFeed, d.events[0].id);
  }
}
async function loadAudit() {
  const d = await api('/api/admin/audit');
  if (d) {
    audit.value = d.audit;
  }
}
async function openUser(email: string) {
  selErr.value = '';
  msg.value = '';
  confirmAct.value = '';
  reason.value = '';
  const d = await api(`/api/admin/user?email=${encodeURIComponent(email)}`);
  if (d) {
    sel.value = d;
  }
  else {
    selErr.value = T('Nuk u ngarkua.', 'Could not load.');
  }
}
async function refresh() {
  if (document.visibilityState !== 'visible' || denied.value) {
    return;
  }
  await loadOv();
  if (sel.value) {
    const d = await api(`/api/admin/user?email=${encodeURIComponent(sel.value.user.email)}`);
    if (d) {
      sel.value = d;
    }
  }
  else if (tab.value === 'users') {
    await loadUsers();
  }
  else if (tab.value === 'tickets') {
    await loadTickets();
  }
  else if (tab.value === 'feed') {
    await loadFeed();
  }
  else {
    await loadAudit();
  }
  updated.value = Date.now();
}
async function act(action: 'suspend' | 'ban' | 'unban', days = 0) {
  if (!sel.value) {
    return;
  }
  const key = `${action}${days}`;
  if (confirmAct.value !== key) {
    confirmAct.value = key; // first click asks, second click does it
    return;
  }
  const r = await api('/api/admin/status', { email: sel.value.user.email, action, days, reason: reason.value });
  confirmAct.value = '';
  msg.value = r ? T('U ruajt.', 'Saved.') : T('Veprimi dështoi.', 'The action failed.');
  await openUser(sel.value.user.email);
  await loadOv();
}
function ago(ms: number) {
  if (!ms) {
    return '—';
  }
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  return s < 60 ? T(`${s}s më parë`, `${s}s ago`) : s < 3600 ? T(`${Math.round(s / 60)} min më parë`, `${Math.round(s / 60)} min ago`) : s < 86400 ? T(`${Math.round(s / 3600)} orë më parë`, `${Math.round(s / 3600)} h ago`) : T(`${Math.round(s / 86400)} ditë më parë`, `${Math.round(s / 86400)} d ago`);
}
const dt = (ms: number) => (ms ? new Date(ms).toLocaleString(en() ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const money = (c: number) => `${c < 0 ? '−' : ''}${eur(Math.abs(c))}`;
const ST: Record<string, [string, string]> = { open: ['NË LOJË', 'OPEN'], won: ['FITUAR', 'WON'], lost: ['HUMBUR', 'LOST'], void: ['ANULUAR', 'VOID'], cashed: ['CASH-OUT', 'CASHED'] };
const stText = (s: string) => (ST[s] ? (en() ? ST[s][1] : ST[s][0]) : s);
const KIND: Record<string, [string, string]> = { page: ['hapi faqen', 'opened page'], login: ['u kyç', 'signed in'], signup: ['u regjistrua', 'signed up'], place: ['vendosi kupon', 'placed a ticket'], deposit: ['shtoi para virtuale', 'added play money'], cashout: ['bëri cash-out', 'cashed out'] };
const kindText = (k: string) => (KIND[k] ? (en() ? KIND[k][1] : KIND[k][0]) : k);
const legText = (l: Leg) => pickText({ pick: l.pick, home: l.home, away: l.away, line: l.line, lab: l.lab || undefined }, en());
const mark = (r: string | null) => (r === 'won' ? '✓' : r === 'lost' ? '✗' : r === 'void' ? '↩' : '…');
const full = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName}`;
const canAct = computed(() => sel.value && !sel.value.user.admin);

watch([q, filter, sort], () => {
  void loadUsers();
});
watch(tFilter, loadTickets);
watch(tab, () => {
  sel.value = null;
  void refresh();
});
onMounted(() => {
  void refresh();
  timer = setInterval(refresh, 5000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="ad">
    <div v-if="denied" class="ad-deny">
      <h2>⛔ {{ T('Nuk ke akses', 'No access') }}</h2>
      <p>{{ T('Kjo faqe është vetëm për administratorët e Dekrozo.', 'This page is for Dekrozo administrators only.') }}</p>
      <p v-if="myEmail">
        {{ T('Je kyçur si', 'You are signed in as') }} <b>{{ myEmail }}</b>. {{ T('Ky email duhet të jetë te variabli ADMIN_EMAILS në Cloudflare (lloji Secret).', 'This email must be in the ADMIN_EMAILS variable in Cloudflare (type Secret).') }}
      </p>
      <p v-else>
        {{ T('Nuk je kyçur. Hyr me llogarinë tënde dhe hape përsëri /admin.', 'You are not signed in. Sign in and open /admin again.') }}
      </p>
    </div>
    <template v-else>
      <div class="ad-top">
        <h1>🛠 Dekrozo Admin</h1>
        <small><i class="ad-live" /> LIVE · {{ T('përditësuar', 'updated') }} {{ ago(updated) }}</small>
      </div>
      <div v-if="ov" class="ad-cards">
        <div><small>{{ T('Klientë', 'Customers') }}</small><b>{{ ov.users.total }}</b><em>+{{ ov.users.new24h }} {{ T('sot', '24h') }} · +{{ ov.users.new7d }} {{ T('javë', '7d') }}</em></div>
        <div class="on">
          <small>{{ T('Online tani', 'Online now') }}</small><b>{{ ov.users.online }}</b><em>{{ ov.users.active15m }} / 15 min · {{ ov.users.active24h }} / 24h</em>
        </div>
        <div><small>{{ T('Kuponë', 'Tickets') }}</small><b>{{ ov.tickets.total }}</b><em>{{ ov.tickets.open }} {{ T('në lojë', 'open') }} · {{ ov.tickets.last24h }} / 24h</em></div>
        <div><small>{{ T('Në lojë (virtuale)', 'Staked (virtual)') }}</small><b>{{ eur(ov.tickets.staked) }}</b><em>{{ T('Lojtarët neto', 'Players net') }} {{ money(ov.tickets.playersNet) }}</em></div>
        <div class="bad">
          <small>{{ T('Pezulluar / Banuar', 'Suspended / Banned') }}</small><b>{{ ov.users.suspended }} / {{ ov.users.banned }}</b>
        </div>
      </div>

      <div class="ad-tabs">
        <button type="button" :class="{ on: tab === 'users' }" @click="tab = 'users'">
          👥 {{ T('Klientët', 'Customers') }}
        </button>
        <button type="button" :class="{ on: tab === 'tickets' }" @click="tab = 'tickets'">
          🎟 {{ T('Kuponët', 'Tickets') }}
        </button>
        <button type="button" :class="{ on: tab === 'feed' }" @click="tab = 'feed'">
          ⚡ {{ T('Aktiviteti live', 'Live activity') }}
        </button>
        <button type="button" :class="{ on: tab === 'traffic' }" @click="tab = 'traffic'; loadTraffic()">
          📈 {{ T('Trafiku', 'Traffic') }}
        </button>
        <button type="button" :class="{ on: tab === 'audit' }" @click="tab = 'audit'">
          📜 {{ T('Auditi', 'Audit') }}
        </button>
      </div>

      <!-- customer detail -->
      <div v-if="sel" class="ad-det">
        <button type="button" class="ad-back" @click="sel = null; loadUsers()">
          ← {{ T('Kthehu', 'Back') }}
        </button>
        <h2>
          {{ full(sel.user) }} <span v-if="sel.seen?.online" class="on pill">● online</span>
          <span v-if="sel.status.status === 'banned'" class="pill bad">BAN</span>
          <span v-else-if="sel.status.status === 'suspended' && (!sel.status.until || sel.status.until > Date.now())" class="pill warn">{{ T('PEZULLUAR', 'SUSPENDED') }}</span>
        </h2>
        <p class="ad-sub">
          {{ sel.user.email }} · {{ T('regjistruar', 'joined') }} {{ dt(sel.user.created) }}
        </p>
        <div class="ad-kv">
          <div><small>{{ T('Parë së fundi', 'Last seen') }}</small><b>{{ ago(sel.seen?.lastSeen || 0) }}</b></div>
          <div><small>{{ T('Faqja e fundit', 'Last page') }}</small><b>{{ sel.seen?.path || '—' }}</b></div>
          <div><small>{{ T('Shteti · vizita', 'Country · visits') }}</small><b>{{ sel.seen?.country || '—' }} · {{ sel.seen?.visits || 0 }}</b></div>
          <div><small>{{ T('Balanca (virtuale)', 'Balance (virtual)') }}</small><b>{{ eur(sel.wallet.balance) }}</b></div>
          <div><small>{{ T('Fitim/humbje neto', 'Net profit / loss') }}</small><b :class="sel.stats.net >= 0 ? 'up' : 'dn'">{{ money(sel.stats.net) }}</b></div>
          <div><small>{{ T('Kupona të mbyllur · fituar', 'Closed tickets · won') }}</small><b>{{ sel.stats.settled }} · {{ sel.stats.hit }}%</b></div>
        </div>
        <p v-if="sel.seen?.ua" class="ad-sub">
          {{ sel.seen.ua }}
        </p>
        <p v-if="sel.prefs && (sel.prefs.maxStake || sel.prefs.dailyLoss || sel.prefs.pauseUntil)" class="ad-sub">
          {{ T('Kufijtë e vet:', 'Own limits:') }} <template v-if="sel.prefs.maxStake">
            stake {{ eur(sel.prefs.maxStake) }}
          </template> <template v-if="sel.prefs.dailyLoss">
            {{ T('humbje 24h', '24h loss') }} {{ eur(sel.prefs.dailyLoss) }}
          </template> <template v-if="sel.prefs.pauseUntil > Date.now()">
            {{ T('pauzë deri', 'break until') }} {{ dt(sel.prefs.pauseUntil) }}
          </template>
        </p>

        <div v-if="canAct" class="ad-act">
          <h3>{{ T('Moderim', 'Moderation') }}</h3>
          <p v-if="sel.status.status !== 'active'" class="ad-sub">
            {{ T('Statusi:', 'Status:') }} <b>{{ sel.status.status }}</b> <template v-if="sel.status.until">
              {{ T('deri', 'until') }} {{ dt(sel.status.until) }}
            </template> · {{ sel.status.reason || '—' }} · {{ sel.status.by }}
          </p>
          <input v-model="reason" maxlength="200" :placeholder="T('Arsyeja (shfaqet te përdoruesi dhe në audit)', 'Reason (shown to the user and in the audit)')">
          <div class="ad-btns">
            <button v-for="d in [1, 7, 30, 0]" :key="d" type="button" class="warnb" @click="act('suspend', d)">
              <template v-if="confirmAct === `suspend${d}`">
                {{ T('Konfirmo', 'Confirm') }}?
              </template>
              <template v-else>
                ⏸ {{ d ? `${d} ${T('ditë', d === 1 ? 'day' : 'days')}` : T('Pezullo pa afat', 'Suspend until lifted') }}
              </template>
            </button>
            <button type="button" class="badb" @click="act('ban')">
              <template v-if="confirmAct === 'ban0'">
                {{ T('Konfirmo BAN përgjithmonë', 'Confirm permanent BAN') }}?
              </template>
              <template v-else>
                🚫 {{ T('Ban përgjithmonë', 'Ban for good') }}
              </template>
            </button>
            <button v-if="sel.status.status !== 'active'" type="button" class="okb" @click="act('unban')">
              <template v-if="confirmAct === 'unban0'">
                {{ T('Konfirmo', 'Confirm') }}?
              </template>
              <template v-else>
                ✅ {{ T('Hiq pezullimin / ban-in', 'Lift suspension / ban') }}
              </template>
            </button>
          </div>
          <p v-if="msg" class="ad-sub">
            {{ msg }}
          </p>
          <p class="ad-sub">
            {{ T('Ban = nuk merr më kod hyrjeje dhe sesioni mbyllet. Pezullim = sheh vetëm faqen e pezullimit.', 'Ban = no more sign-in codes and the session is closed. Suspension = they only see the suspension page.') }}
          </p>
        </div>
        <p v-else class="ad-sub">
          {{ T('Administratorët nuk mund të pezullohen nga paneli.', 'Administrators cannot be moderated from the panel.') }}
        </p>

        <h3>{{ T('Kuponët', 'Tickets') }} ({{ sel.tickets.length }})</h3>
        <div v-for="t in sel.tickets" :key="t.id" class="ad-t" :class="t.status">
          <div class="ad-th">
            <b>{{ t.legs.length > 1 ? `Multi · ${t.legs.length}` : 'Single' }} · {{ t.odds.toFixed(2) }}</b>
            <span class="pill" :class="t.status">{{ stText(t.status) }}</span>
          </div>
          <div v-for="(l, i) in t.legs" :key="i" class="ad-l">
            {{ mark(l.res) }} {{ l.home }} – {{ l.away }}<template v-if="l.score">
              ({{ l.score }})
            </template>: <b>{{ legText(l) }}</b> @ {{ l.odds.toFixed(2) }}
          </div>
          <div class="ad-tf">
            <span>{{ dt(t.created) }}</span><span>{{ T('Stake', 'Stake') }} {{ eur(t.stake) }}</span>
            <b v-if="t.status === 'open'">{{ T('Mund të fitojë', 'Could win') }} {{ eur(t.potential) }}</b>
            <b v-else-if="t.status === 'lost'" class="dn">−{{ eur(t.stake) }}</b>
            <b v-else class="up">{{ money(t.payout - t.stake) }}</b>
          </div>
        </div>
        <h3>{{ T('Çfarë ka bërë (30 ditët e fundit)', 'What they did (last 30 days)') }}</h3>
        <div v-for="a in sel.activity" :key="a.id" class="ad-ev">
          <span>{{ dt(a.ts) }}</span><span>{{ kindText(a.kind) }} <b>{{ a.detail }}</b></span>
        </div>
        <p v-if="!sel.activity.length" class="ad-sub">
          —
        </p>
        <h3 v-if="sel.audit.length">
          {{ T('Historiku i moderimit', 'Moderation history') }}
        </h3>
        <div v-for="(a, i) in sel.audit" :key="i" class="ad-ev">
          <span>{{ dt(a.ts) }}</span><span><b>{{ a.action }}</b> {{ a.detail }} · {{ a.admin }}</span>
        </div>
      </div>
      <p v-else-if="selErr" class="ad-sub">
        {{ selErr }}
      </p>

      <!-- customers -->
      <div v-else-if="tab === 'users'">
        <div class="ad-bar">
          <input v-model.trim="q" type="search" :placeholder="T('Kërko emër, mbiemër ose email…', 'Search name, surname or email…')">
          <select v-model="filter">
            <option value="all">
              {{ T('Të gjithë', 'All') }}
            </option>
            <option value="online">
              Online
            </option>
            <option value="betting">
              {{ T('Kanë kupona', 'With tickets') }}
            </option>
            <option value="suspended">
              {{ T('Pezulluar', 'Suspended') }}
            </option>
            <option value="banned">
              Banned
            </option>
          </select>
          <select v-model="sort">
            <option value="seen">
              {{ T('Aktivë së fundi', 'Recently active') }}
            </option>
            <option value="new">
              {{ T('Më të rinjtë', 'Newest') }}
            </option>
            <option value="net">
              {{ T('Fitim ↓', 'Profit ↓') }}
            </option>
            <option value="netasc">
              {{ T('Humbje ↓', 'Loss ↓') }}
            </option>
            <option value="tickets">
              {{ T('Më shumë kupona', 'Most tickets') }}
            </option>
            <option value="name">
              {{ T('Emri A–Z', 'Name A–Z') }}
            </option>
          </select>
          <a class="ad-exp" href="/api/admin/export">⬇ CSV</a>
        </div>
        <small class="ad-sub">{{ total }} {{ T('klientë', 'customers') }}</small>
        <div v-for="u in users" :key="u.email" class="ad-u" @click="openUser(u.email)">
          <i class="dot" :class="{ on: u.online }" />
          <div class="ad-un">
            <b>{{ full(u) }}</b>
            <span v-if="u.status === 'banned'" class="pill bad">BAN</span>
            <span v-else-if="u.status === 'suspended'" class="pill warn">{{ T('PEZULLUAR', 'SUSPENDED') }}</span>
            <small>{{ u.email }}</small>
            <small>{{ u.online ? `${T('tani te', 'now at')} ${u.path || '/'}` : `${T('parë', 'seen')} ${ago(u.lastSeen)}` }} {{ u.country ? `· ${u.country}` : '' }}</small>
          </div>
          <div class="ad-ur">
            <b :class="u.net >= 0 ? 'up' : 'dn'">{{ money(u.net) }}</b>
            <small>{{ u.tickets }} {{ T('kupona', 'tickets') }}<template v-if="u.open"> · {{ u.open }} {{ T('hapur', 'open') }}</template></small>
            <small>{{ eur(u.balance) }}</small>
          </div>
        </div>
        <button v-if="users.length < total" type="button" class="ad-more" @click="limit += 50; loadUsers()">
          {{ T('Shfaq më shumë', 'Show more') }}
        </button>
      </div>

      <!-- tickets -->
      <div v-else-if="tab === 'tickets'">
        <div class="ad-bar">
          <select v-model="tFilter">
            <option value="">
              {{ T('Të gjitha', 'All') }}
            </option>
            <option v-for="s in ['open', 'won', 'lost', 'cashed', 'void']" :key="s" :value="s">
              {{ stText(s) }}
            </option>
          </select>
        </div>
        <div v-for="t in tickets" :key="t.id" class="ad-t" :class="t.status" @click="t.email && openUser(t.email)">
          <div class="ad-th">
            <b>{{ t.name || t.email }}</b><span class="pill" :class="t.status">{{ stText(t.status) }}</span>
          </div>
          <div v-for="(l, i) in t.legs" :key="i" class="ad-l">
            {{ mark(l.res) }} {{ l.home }} – {{ l.away }}<template v-if="l.score">
              ({{ l.score }})
            </template>: <b>{{ legText(l) }}</b> @ {{ l.odds.toFixed(2) }}
          </div>
          <div class="ad-tf">
            <span>{{ dt(t.created) }}</span><span>{{ eur(t.stake) }} × {{ t.odds.toFixed(2) }}</span>
            <b v-if="t.status === 'open'">{{ eur(t.potential) }}</b><b v-else-if="t.status === 'lost'" class="dn">−{{ eur(t.stake) }}</b><b v-else class="up">{{ money(t.payout - t.stake) }}</b>
          </div>
        </div>
        <p v-if="!tickets.length" class="ad-sub">
          —
        </p>
      </div>

      <!-- traffic: Dekrozo's own cookieless counter (worker/stats.js) -->
      <div v-else-if="tab === 'traffic'">
        <p class="ad-sub">
          {{ T('Shikime faqesh në 30 ditët e fundit, pa cookies dhe pa të dhëna personale. Jeshile: anëtarë · gri: vizitorë pa llogari.', 'Page views over the last 30 days, without cookies or personal data. Green: members · grey: visitors without an account.') }}
        </p>
        <template v-if="traffic">
          <p><b>{{ tSum.m + tSum.v }}</b> {{ T('shikime', 'views') }} · {{ tSum.m }} {{ T('anëtarë', 'members') }} · {{ tSum.v }} {{ T('vizitorë', 'visitors') }}</p>
          <div class="tr-chart">
            <div v-for="d in traffic.days" :key="d.day" class="tr-col" :title="`${d.day}: ${d.member} + ${d.visitor}`">
              <i class="v" :style="{ height: `${(d.visitor / tMax) * 100}%` }" />
              <i class="m" :style="{ height: `${(d.member / tMax) * 100}%` }" />
              <small>{{ d.day.slice(8) }}</small>
            </div>
          </div>
          <div class="tr-two">
            <table class="tr-t">
              <tr><th>{{ T('Faqja', 'Page') }}</th><th>{{ T('Shikime', 'Views') }}</th><th>{{ T('Vizitorë', 'Visitors') }}</th></tr>
              <tr v-for="p in traffic.pages" :key="p.path">
                <td>{{ p.path }}</td><td>{{ p.n }}</td><td>{{ p.visitor }}</td>
              </tr>
            </table>
            <table class="tr-t">
              <tr><th>{{ T('Erdhën nga', 'Came from') }}</th><th>{{ T('Vizita', 'Visits') }}</th></tr>
              <tr v-for="x in traffic.refs" :key="x.host">
                <td>{{ x.host }}</td><td>{{ x.n }}</td>
              </tr>
              <tr v-if="!traffic.refs.length">
                <td colspan="2">
                  {{ T('Ende asnjë', 'None yet') }}
                </td>
              </tr>
            </table>
          </div>
        </template>
        <p v-else class="ad-sub">
          …
        </p>
      </div>

      <!-- live feed -->
      <div v-else-if="tab === 'feed'">
        <p class="ad-sub">
          {{ T('Çdo veprim shfaqet këtu brenda disa sekondave.', 'Every action shows up here within a few seconds.') }}
        </p>
        <div v-for="e in feed" :key="e.id" class="ad-ev link" @click="openUser(e.email)">
          <span>{{ dt(e.ts) }}</span><span><b>{{ e.name || e.email }}</b> {{ kindText(e.kind) }} <em>{{ e.detail }}</em></span>
        </div>
        <p v-if="!feed.length" class="ad-sub">
          …
        </p>
      </div>

      <!-- audit -->
      <div v-else>
        <div v-for="(a, i) in audit" :key="i" class="ad-ev">
          <span>{{ dt(a.ts) }}</span><span><b>{{ a.action }}</b> → {{ a.target }} {{ a.detail }} · {{ a.admin }}</span>
        </div>
        <p v-if="!audit.length" class="ad-sub">
          {{ T('Asnjë veprim ende.', 'No actions yet.') }}
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tr-chart { display: flex; align-items: flex-end; gap: 3px; height: 160px; padding: 8px 0 18px; border-bottom: 1px solid rgba(148, 163, 184, 0.4); }
.tr-col { flex: 1; height: 100%; display: flex; flex-direction: column-reverse; position: relative; min-width: 6px; }
.tr-col i { display: block; width: 100%; }
.tr-col i.m { background: #12916b; border-radius: 3px 3px 0 0; }
.tr-col i.v { background: #9aa8b8; }
.tr-col small { position: absolute; bottom: -18px; left: 0; right: 0; text-align: center; font-size: 9px; opacity: 0.6; }
.tr-two { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; margin-top: 22px; }
.tr-t { width: 100%; border-collapse: collapse; font-size: 13px; }
.tr-t th, .tr-t td { text-align: left; padding: 6px 8px; border-bottom: 1px solid rgba(148, 163, 184, 0.25); }
.tr-t td:not(:first-child), .tr-t th:not(:first-child) { text-align: right; }
@media (max-width: 700px) { .tr-two { grid-template-columns: 1fr; } }
.ad { max-width: 980px; margin: 0 auto; padding: 8px 4px 60px; }
.ad-top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px; }
.ad-top h1 { margin: 0; font-size: 24px; }
.ad-live { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #12916b; animation: adp 1.4s infinite; margin-right: 4px; }
@keyframes adp { 50% { opacity: 0.25; } }
.ad-deny { text-align: center; padding: 60px 10px; }
.ad-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 12px 0; }
.ad-cards div { border-radius: 14px; padding: 10px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.6); }
.dark .ad-cards div, .dark .ad-u, .dark .ad-t { background: #26303e; }
.ad-cards small { display: block; opacity: 0.7; font-size: 11px; }
.ad-cards b { font-size: 22px; }
.ad-cards em { display: block; font-style: normal; font-size: 11px; opacity: 0.7; }
.ad-cards .on b { color: #12916b; }
.ad-cards .bad b { color: #d64545; }
.ad-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px; }
.ad-tabs button, .ad-more, .ad-back { border: 1.5px solid rgba(148, 163, 184, 0.7); border-radius: 12px; padding: 8px 12px; font-weight: 800; font-size: 13px; cursor: pointer; background: #fff; color: #273852; }
.ad-tabs button.on { background: #273852; color: #fff; }
.ad-bar { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.ad-bar input, .ad-bar select, .ad-act input { border: 1.5px solid rgba(148, 163, 184, 0.8); border-radius: 12px; padding: 9px 12px; font-size: 15px; background: #fff; color: #1c2430; }
.ad-bar input { flex: 1; min-width: 180px; }
.ad-act input { width: 100%; box-sizing: border-box; }
.ad-exp { align-self: center; font-weight: 800; font-size: 13px; }
.ad-u { display: flex; gap: 10px; align-items: center; padding: 10px; margin-bottom: 6px; border-radius: 14px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.5); cursor: pointer; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #b9bdc2; flex: none; }
.dot.on { background: #12916b; box-shadow: 0 0 0 4px rgba(18, 145, 107, 0.2); }
.ad-un { flex: 1; min-width: 0; }
.ad-un small, .ad-ur small { display: block; opacity: 0.7; font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; }
.ad-ur { text-align: right; }
.up { color: #12916b; }
.dn { color: #d64545; }
.pill { display: inline-block; font-size: 10px; font-weight: 900; padding: 2px 8px; border-radius: 99px; background: rgba(148, 163, 184, 0.35); margin-left: 6px; }
.pill.on, .pill.won { background: #12916b; color: #fff; }
.pill.bad, .pill.lost { background: #d64545; color: #fff; }
.pill.warn, .pill.cashed { background: #e09b1c; color: #fff; }
.ad-sub { font-size: 12px; opacity: 0.75; line-height: 1.4; }
.ad-kv { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 10px 0; }
.ad-kv div { padding: 8px; border-radius: 12px; background: rgba(148, 163, 184, 0.18); }
.ad-kv small { display: block; opacity: 0.7; font-size: 11px; }
.ad-act { border: 2px solid rgba(214, 69, 69, 0.35); border-radius: 16px; padding: 12px; margin: 12px 0; }
.ad-act h3 { margin: 0 0 6px; }
.ad-btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.ad-btns button { border: 0; border-radius: 999px; padding: 8px 14px; font-weight: 800; cursor: pointer; color: #fff; }
.warnb { background: #e09b1c; }
.badb { background: #d64545; }
.okb { background: #12916b; }
.ad-t { border-radius: 14px; padding: 10px; margin-bottom: 8px; background: #fff; border: 1.5px solid rgba(148, 163, 184, 0.5); }
.ad-t.won { border-color: #12916b; }
.ad-t.lost { border-color: #e3a3a3; }
.ad-th, .ad-tf { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 13px; }
.ad-l { font-size: 12.5px; margin: 3px 0; opacity: 0.9; }
.ad-tf { margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(0, 0, 0, 0.15); }
.ad-ev { display: flex; gap: 10px; padding: 6px 0; border-bottom: 1px dashed rgba(0, 0, 0, 0.12); font-size: 13px; }
.ad-ev > span:first-child { flex: none; width: 110px; opacity: 0.65; }
.ad-ev.link { cursor: pointer; }
.ad-ev em { font-style: normal; opacity: 0.7; }
h3 { margin: 16px 0 6px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.8; }
</style>
