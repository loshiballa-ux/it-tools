// The signed-in person (shared by the avatar menu and the profile page).
import { ref } from 'vue';

export interface Me { firstName: string; lastName: string; email: string; phone: string; created: number; hasPassword: boolean; admin: boolean }
export const me = ref<Me | null>(null);
// Pages that people without an account may open (the worker serves them too); there they browse as a visitor
export const PUBLIC_PATHS = ['/sports', '/markets', '/learn', '/status'];
export const isPublicPath = (p: string) => PUBLIC_PATHS.includes(p.replace(/\/+$/, '') || '/');
// true once the server said "not signed in" on a public page
export const visitor = ref(false);
let loading: Promise<void> | null = null;
export function loadMe(force = false) {
  if (loading && !force) {
    return loading;
  }
  loading = (async () => {
    try {
      const r = await fetch('/api/profile');
      if (r.status === 401) {
        if (isPublicPath(location.pathname)) {
          visitor.value = true;
          return;
        }
        location.href = '/';
        return;
      }
      if (r.ok) {
        me.value = await r.json();
      }
    }
    catch {}
  })();
  return loading;
}
export function initials(m: Me | null) {
  if (!m) {
    return '·';
  }
  const fromName = `${m.firstName?.[0] ?? ''}${m.lastName?.[0] ?? ''}`;
  return (fromName || m.email?.[0] || '·').toUpperCase();
}
export async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
  }
  catch {}
  try {
    localStorage.removeItem('dk_slip_v1');
  }
  catch {}
  location.href = '/';
}
export async function postJ(path: string, body: unknown) {
  try {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data: d as Record<string, any> };
  }
  catch {
    return { ok: false, status: 0, data: { error: 'network' } as Record<string, any> };
  }
}
