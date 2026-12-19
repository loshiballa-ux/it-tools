<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useHead } from '@vueuse/head';
import { useRouter } from 'vue-router';
import { initials, loadMe, logout, me, postJ } from '../utils/dk-account';
import { eur, getJson, refreshWallet, wallet } from '../utils/dk-bets';
import DkIcon from '../components/DkIcon.vue';

useHead({ title: 'Profili · Dekrozo' });
const { locale } = useI18n();
const router = useRouter();
const T = (sq: string, en: string) => (locale.value === 'en' ? en : sq);

const fn = ref('');
const ln = ref('');
const phone = ref('');
const msg = ref<Record<string, { t: string; ok: boolean }>>({});
const busy = ref('');
const cur = ref('');
const nxt = ref('');
const nxt2 = ref('');
const showPw = ref(false);
const delPw = ref('');
const delOpen = ref(false);
const notify = ref(false);
const hidden = ref(false);

const ERR: Record<string, [string, string]> = {
  invalid_input: ['Kontrollo emrin, mbiemrin dhe numrin e telefonit.', 'Check the first name, last name and phone number.'],
  wrong_password: ['Fjalëkalimi aktual nuk është i saktë.', 'The current password is not correct.'],
  weak_password: ['Fjalëkalimi duhet të ketë të paktën 8 shenja, me shkronja dhe numra.', 'The password needs at least 8 characters, with letters and numbers.'],
  confirm_needed: ['Shkruaj FSHIJE për ta konfirmuar.', 'Type DELETE to confirm.'],
  cannot_delete_admin: ['Llogaria e administratorit nuk fshihet nga këtu.', 'An administrator account cannot be deleted here.'],
  network: ['Nuk ka lidhje. Provo përsëri.', 'No connection. Try again.'],
};
const errText = (e?: string) => (e && ERR[e] ? T(ERR[e][0], ERR[e][1]) : T('Ndodhi një gabim. Provo përsëri.', 'Something went wrong. Try again.'));
function say(k: string, t: string, ok = true) {
  msg.value = { ...msg.value, [k]: { t, ok } };
}
const since = computed(() => (me.value ? new Date(me.value.created).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'sq-AL', { day: 'numeric', month: 'long', year: 'numeric' }) : ''));
const strength = computed(() => {
  const p = nxt.value;
  let s = 0;
  if (p.length >= 8) {
    s++;
  }
  if (p.length >= 12) {
    s++;
  }
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) {
    s++;
  }
  if (/\d/.test(p)) {
    s++;
  }
  if (/[^A-Za-z0-9]/.test(p)) {
    s++;
  }
  return s;
});

async function saveInfo() {
  busy.value = 'info';
  const r = await postJ('/api/profile', { firstName: fn.value, lastName: ln.value, phone: phone.value });
  busy.value = '';
  if (r.ok) {
    await loadMe(true);
    say('info', T('U ruajt.', 'Saved.'));
  }
  else {
    say('info', errText(r.data.error), false);
  }
}
async function savePw() {
  if (nxt.value !== nxt2.value) {
    say('pw', T('Fjalëkalimet nuk përputhen.', 'The passwords do not match.'), false);
    return;
  }
  busy.value = 'pw';
  const r = await postJ('/api/profile/password', { current: cur.value, next: nxt.value });
  busy.value = '';
  if (r.ok) {
    cur.value = '';
    nxt.value = '';
    nxt2.value = '';
    await loadMe(true);
    say('pw', T('Fjalëkalimi u ndryshua. Pajisjet e tjera u nxorën nga llogaria.', 'Password changed. Other devices were signed out.'));
  }
  else {
    say('pw', errText(r.data.error), false);
  }
}
async function logoutAll() {
  busy.value = 'all';
  const r = await postJ('/api/profile/logout-all', {});
  busy.value = '';
  say('sec', r.ok ? T('U nxorën të gjitha pajisjet e tjera.', 'All other devices were signed out.') : errText(r.data.error), r.ok);
}
async function del() {
  busy.value = 'del';
  const r = await postJ('/api/profile/delete', me.value?.hasPassword ? { password: delPw.value } : { confirm: delPw.value });
  busy.value = '';
  if (r.ok) {
    location.href = '/';
  }
  else {
    say('del', errText(r.data.error), false);
  }
}
async function savePref(k: 'notify' | 'hidden', v: boolean) {
  const r = await postJ('/api/bets/prefs', { [k]: v, lang: locale.value === 'en' ? 'en' : 'sq' });
  say('pref', r.ok ? T('U ruajt.', 'Saved.') : errText(r.data.error), r.ok);
}
function setLang(l: 'sq' | 'en') {
  locale.value = l;
  try {
    localStorage.setItem('locale', l);
    localStorage.setItem('dk_lang', l);
    document.cookie = `dk_lang=${l};path=/;max-age=31536000`;
  }
  catch {}
}
onMounted(async () => {
  await loadMe(true);
  if (me.value) {
    fn.value = me.value.firstName;
    ln.value = me.value.lastName;
    phone.value = me.value.phone;
  }
  void refreshWallet();
  const p = await getJson<{ notify: boolean; hidden: boolean }>('/api/bets/prefs');
  if (p) {
    notify.value = p.notify;
    hidden.value = p.hidden;
  }
  if (location.hash === '#settings') {
    setTimeout(() => document.getElementById('settings')?.scrollIntoView({ behavior: 'smooth' }), 300);
  }
});
</script>

<template>
  <div class="pf" data-no-translate>
    <section class="pf-hero">
      <span class="pf-av">{{ initials(me) }}</span>
      <div class="pf-id">
        <h1>{{ me ? `${me.firstName} ${me.lastName}` : '…' }}</h1>
        <p>{{ me?.email }}</p>
        <small v-if="me">{{ T('Anëtar që nga', 'Member since') }} {{ since }}<template v-if="me.admin"> · Admin</template></small>
      </div>
      <div class="pf-stats">
        <div><small>{{ T('Balanca virtuale', 'Virtual balance') }}</small><b>{{ wallet ? eur(wallet.balance) : '—' }}</b></div>
        <div><small>{{ T('Kuponë', 'Tickets') }}</small><b>{{ wallet ? wallet.tickets.length : '—' }}</b></div>
        <div><small>{{ T('Në lojë', 'Open') }}</small><b>{{ wallet ? wallet.stat.open || 0 : '—' }}</b></div>
      </div>
      <div class="pf-quick">
        <button type="button" @click="router.push('/sports?tab=bets')">
          <DkIcon name="ticket" /> {{ T('Kuponët e mi', 'My bets') }}
        </button>
        <button type="button" @click="router.push('/bankroll-manager')">
          <DkIcon name="shield" /> {{ T('Trajneri', 'Coach') }}
        </button>
        <button type="button" class="out" @click="logout">
          ↪ {{ T('Dil', 'Sign out') }}
        </button>
      </div>
    </section>

    <section class="pf-card">
      <h2><DkIcon name="user" /> {{ T('Të dhënat personale', 'Personal details') }}</h2>
      <div class="pf-grid">
        <label>{{ T('Emri', 'First name') }}<input v-model="fn" maxlength="60" autocomplete="given-name"></label>
        <label>{{ T('Mbiemri', 'Last name') }}<input v-model="ln" maxlength="60" autocomplete="family-name"></label>
        <label>Email<input :value="me?.email" disabled></label>
        <label>{{ T('Numri i telefonit', 'Phone number') }}<input v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+355 69 123 4567"></label>
      </div>
      <p class="pf-n">
        {{ T('Email-i është identiteti i llogarisë dhe nuk ndryshohet nga këtu; për ta ndryshuar shkruaj te support@dekrozo.com. Telefoni është opsional dhe nuk përdoret për reklama.', 'The email is your account identity and cannot be changed here; to change it write to support@dekrozo.com. The phone is optional and never used for marketing.') }}
      </p>
      <button type="button" class="pf-btn" :disabled="busy === 'info'" @click="saveInfo">
        {{ T('Ruaj ndryshimet', 'Save changes') }}
      </button>
      <p v-if="msg.info" class="pf-m" :class="{ err: !msg.info.ok }">
        {{ msg.info.t }}
      </p>
    </section>

    <section id="settings" class="pf-card">
      <h2><DkIcon name="key" /> {{ me?.hasPassword ? T('Ndrysho fjalëkalimin', 'Change password') : T('Vendos një fjalëkalim', 'Set a password') }}</h2>
      <p v-if="me && !me.hasPassword" class="pf-n">
        {{ T('Llogaria jote ende hyn vetëm me kod në email. Vendos një fjalëkalim që të hysh më shpejt me email + fjalëkalim.', 'Your account still signs in only with an email code. Set a password to sign in faster with email + password.') }}
      </p>
      <div class="pf-grid">
        <label v-if="me?.hasPassword">{{ T('Fjalëkalimi aktual', 'Current password') }}<input v-model="cur" :type="showPw ? 'text' : 'password'" autocomplete="current-password"></label>
        <label>{{ T('Fjalëkalimi i ri', 'New password') }}<input v-model="nxt" :type="showPw ? 'text' : 'password'" autocomplete="new-password"></label>
        <label>{{ T('Përsërit fjalëkalimin', 'Repeat password') }}<input v-model="nxt2" :type="showPw ? 'text' : 'password'" autocomplete="new-password"></label>
      </div>
      <div v-if="nxt" class="pf-str">
        <i v-for="i in 5" :key="i" :class="{ on: i <= strength, ok: strength >= 4 }" />
        <small>{{ strength >= 4 ? T('I fortë', 'Strong') : strength >= 3 ? T('Mesatar', 'Medium') : T('I dobët', 'Weak') }}</small>
      </div>
      <label class="pf-ck"><input v-model="showPw" type="checkbox"> {{ T('Shfaq fjalëkalimet', 'Show passwords') }}</label>
      <button type="button" class="pf-btn" :disabled="busy === 'pw' || !nxt" @click="savePw">
        {{ T('Ruaj fjalëkalimin', 'Save password') }}
      </button>
      <p v-if="msg.pw" class="pf-m" :class="{ err: !msg.pw.ok }">
        {{ msg.pw.t }}
      </p>
    </section>

    <section class="pf-card">
      <h2><DkIcon name="settings" /> {{ T('Preferencat', 'Preferences') }}</h2>
      <div class="pf-row">
        <span>{{ T('Gjuha', 'Language') }}</span>
        <div class="pf-seg">
          <button type="button" :class="{ on: locale !== 'en' }" @click="setLang('sq')">
            🇦🇱 Shqip
          </button>
          <button type="button" :class="{ on: locale === 'en' }" @click="setLang('en')">
            🇬🇧 English
          </button>
        </div>
      </div>
      <label class="pf-ck"><input v-model="notify" type="checkbox" @change="savePref('notify', notify)"> {{ T('Më dërgo email kur mbyllen kuponët e mi', 'Email me when my tickets close') }}</label>
      <label class="pf-ck"><input v-model="hidden" type="checkbox" @change="savePref('hidden', hidden)"> {{ T('Fshihmë nga renditja publike', 'Hide me from the public ranking') }}</label>
      <button type="button" class="pf-link" @click="router.push('/sports?tab=bets')">
        <DkIcon name="shield" /> {{ T('Kufijtë e lojës dhe pauza → Kuponët e mi → Kufijtë', 'Play limits and breaks → My bets → Limits') }}
      </button>
      <p v-if="msg.pref" class="pf-m" :class="{ err: !msg.pref.ok }">
        {{ msg.pref.t }}
      </p>
    </section>

    <section class="pf-card">
      <h2><DkIcon name="shield" /> {{ T('Siguria', 'Security') }}</h2>
      <p class="pf-n">
        {{ T('Ke hyrë nga një pajisje që nuk e njeh? Nxirri të gjitha të tjerat; kjo pajisje mbetet e kyçur.', 'Signed in somewhere you do not recognise? Sign out every other device; this one stays signed in.') }}
      </p>
      <button type="button" class="pf-btn ghost" :disabled="busy === 'all'" @click="logoutAll">
        {{ T('Dil nga të gjitha pajisjet e tjera', 'Sign out of all other devices') }}
      </button>
      <p v-if="msg.sec" class="pf-m" :class="{ err: !msg.sec.ok }">
        {{ msg.sec.t }}
      </p>
    </section>

    <section class="pf-card danger">
      <h2><DkIcon name="trash" /> {{ T('Fshi llogarinë', 'Delete account') }}</h2>
      <p class="pf-n">
        {{ T('Fshihen përgjithmonë llogaria, kuponët, balanca virtuale, statistikat dhe preferencat. Nuk kthehet mbrapsht.', 'Your account, tickets, virtual balance, statistics and preferences are deleted for good. This cannot be undone.') }}
      </p>
      <button v-if="!delOpen" type="button" class="pf-btn red" @click="delOpen = true">
        {{ T('Dua ta fshij llogarinë', 'I want to delete my account') }}
      </button>
      <template v-else>
        <label>{{ me?.hasPassword ? T('Fjalëkalimi yt', 'Your password') : T('Shkruaj FSHIJE', 'Type DELETE') }}<input v-model="delPw" :type="me?.hasPassword ? 'password' : 'text'"></label>
        <div class="pf-row2">
          <button type="button" class="pf-btn red" :disabled="busy === 'del' || !delPw" @click="del">
            {{ T('Fshije përgjithmonë', 'Delete for good') }}
          </button>
          <button type="button" class="pf-btn ghost" @click="delOpen = false; delPw = ''">
            {{ T('Anulo', 'Cancel') }}
          </button>
        </div>
      </template>
      <p v-if="msg.del" class="pf-m err">
        {{ msg.del.t }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.pf { max-width: 760px; margin: 0 auto; padding-bottom: 40px; }
.pf-hero { border-radius: 26px; padding: 20px; margin-bottom: 14px; color: #fff; background: radial-gradient(120% 140% at 0% 0%, #4d7a63 0%, #2f4a3c 55%, #1d2f26 100%); box-shadow: 0 12px 34px rgba(31, 51, 41, 0.3); display: grid; grid-template-columns: auto 1fr; gap: 14px 16px; align-items: center; }
.pf-av { width: 72px; height: 72px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, 0.85); display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 900; background: linear-gradient(135deg, #7fd6a5, #2f8f6a); }
.pf-id h1 { margin: 0; font-size: 22px; }
.pf-id p { margin: 2px 0; opacity: 0.85; font-size: 14px; word-break: break-all; }
.pf-id small { opacity: 0.7; font-size: 12px; }
.pf-stats { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pf-stats div { border-radius: 14px; padding: 10px; background: rgba(255, 255, 255, 0.1); }
.pf-stats small { display: block; font-size: 11px; opacity: 0.75; }
.pf-stats b { font-size: 17px; }
.pf-quick { grid-column: 1 / -1; display: flex; gap: 8px; flex-wrap: wrap; }
.pf-quick button { border: 0; border-radius: 999px; padding: 8px 14px; font-weight: 800; cursor: pointer; background: rgba(255, 255, 255, 0.92); color: #1f3329; }
.pf-quick .out { background: rgba(255, 255, 255, 0.12); color: #ffd6d6; border: 1px solid rgba(255, 214, 214, 0.4); }
.pf-card { border-radius: 20px; padding: 16px; margin-bottom: 12px; background: #fff; border: 1.5px solid rgba(134, 187, 160, 0.5); color: #1f2d26; }
.dark .pf-card { background: #24322b; color: #e3f1e9; }
.pf-card h2 { margin: 0 0 10px; font-size: 17px; }
.pf-card.danger { border-color: rgba(214, 69, 69, 0.4); }
.pf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.pf-card label { display: block; font-size: 12.5px; font-weight: 800; opacity: 0.85; }
.pf-card input:not([type='checkbox']) { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; border: 1.5px solid rgba(134, 187, 160, 0.8); border-radius: 12px; padding: 10px 12px; font-size: 16px; background: #fff; color: #1f2d26; }
.pf-card input:disabled { background: #f1f4f2; color: #6b7a72; }
.pf-ck { display: flex !important; align-items: center; gap: 8px; margin: 10px 0; font-weight: 700 !important; opacity: 1 !important; }
.pf-n { font-size: 12.5px; opacity: 0.75; line-height: 1.45; margin: 8px 0; }
.pf-btn { margin-top: 10px; border: 0; border-radius: 999px; padding: 10px 18px; font-weight: 800; cursor: pointer; color: #fff; background: linear-gradient(180deg, #4d6f5d, #2f4a3c); box-shadow: 0 3px 0 #1f3329; }
.pf-btn.ghost { background: #fff; color: #2f4a3c; border: 1.5px solid #2f4a3c; box-shadow: none; }
.pf-btn.red { background: linear-gradient(180deg, #e25555, #b71c1c); box-shadow: 0 3px 0 #7f1212; }
.pf-btn:disabled { opacity: 0.5; }
.pf-m { font-size: 13px; font-weight: 700; color: #1f7a45; margin: 8px 0 0; }
.pf-m.err { color: #c62828; }
.pf-str { display: flex; gap: 4px; align-items: center; margin-top: 8px; }
.pf-str i { width: 30px; height: 5px; border-radius: 9px; background: rgba(134, 187, 160, 0.3); }
.pf-str i.on { background: #e09b1c; }
.pf-str i.on.ok { background: #1f9d55; }
.pf-str small { margin-left: 6px; font-size: 12px; font-weight: 700; }
.pf-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.pf-seg { display: flex; border: 1.5px solid rgba(134, 187, 160, 0.7); border-radius: 999px; overflow: hidden; }
.pf-seg button { border: 0; padding: 7px 12px; font-weight: 800; cursor: pointer; background: transparent; color: inherit; }
.pf-seg button.on { background: #2f4a3c; color: #fff; }
.pf-link { border: 0; background: transparent; color: #2f8f6a; font-weight: 800; cursor: pointer; padding: 4px 0; text-align: left; }
.pf-row2 { display: flex; gap: 8px; flex-wrap: wrap; }
</style>
