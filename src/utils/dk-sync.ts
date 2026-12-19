// Keeps favorites, bet journal, bankroll and recent tools in the signed-in user's account (D1), and mirrors them in localStorage.
const KEYS = ['favoriteToolsName', 'dk_journal', 'dk_bankroll', 'dk_recent'];
const META = 'dk_sync_meta';

type Meta = Record<string, { h: string; t: number }>;

function readMeta(): Meta {
  try {
    return JSON.parse(localStorage.getItem(META) || '{}') as Meta;
  }
  catch {
    return {};
  }
}
function writeMeta(meta: Meta) {
  try {
    localStorage.setItem(META, JSON.stringify(meta));
  }
  catch {}
}
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  }
  return `${text.length}:${h}`;
}
function local(key: string): string | null {
  try {
    return localStorage.getItem(key);
  }
  catch {
    return null;
  }
}

async function push(key: string, value: string, meta: Meta) {
  try {
    const res = await fetch('/api/data', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: key, v: value }), keepalive: true });
    if (res.ok) {
      const data = await res.json() as { t?: number };
      meta[key] = { h: hash(value), t: data.t || Date.now() };
      writeMeta(meta);
    }
  }
  catch {}
}

function mergeValues(mine: string, remote: string): string {
  try {
    const a = JSON.parse(mine) as unknown;
    const b = JSON.parse(remote) as unknown;
    if (Array.isArray(a) && Array.isArray(b)) {
      const seen = new Set<string>();
      const out: unknown[] = [];
      for (const item of [...b, ...a]) {
        const id = typeof item === 'object' && item !== null && 'id' in item ? String((item as { id: unknown }).id) : JSON.stringify(item);
        if (!seen.has(id)) {
          seen.add(id);
          out.push(item);
        }
      }
      return JSON.stringify(out);
    }
  }
  catch {}
  return remote;
}

/** Runs before the app is mounted: server values replace older local ones. */
export async function dkPull(): Promise<void> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 1500);
  try {
    const res = await fetch('/api/data', { signal: ctl.signal });
    if (!res.ok) {
      return;
    }
    const { items } = await res.json() as { items: Record<string, { v: string; t: number }> };
    const meta = readMeta();
    for (const key of KEYS) {
      const remote = items[key];
      if (!remote) {
        continue;
      }
      const mine = local(key);
      const known = meta[key];
      let next: string | null = null;
      if (mine === null) {
        next = remote.v;
      }
      else if (known && known.h === hash(mine)) {
        if (remote.t > known.t) {
          next = remote.v;
        }
      }
      else if (!known) {
        next = mergeValues(mine, remote.v);
      }
      if (next !== null) {
        try {
          localStorage.setItem(key, next);
        }
        catch {}
        meta[key] = next === remote.v ? { h: hash(next), t: remote.t } : { h: '', t: remote.t };
      }
    }
    writeMeta(meta);
  }
  catch {}
  finally {
    clearTimeout(timer);
  }
}

export function startDkSync(router: { afterEach: (fn: (to: { path: string }) => void) => void }) {
  // recent tools
  router.afterEach((to) => {
    if (to.path === '/' || to.path.startsWith('/company') || to.path.startsWith('/about') || to.path.length < 2) {
      return;
    }
    try {
      const list = JSON.parse(local('dk_recent') || '[]') as string[];
      const next = [to.path, ...list.filter(p => p !== to.path)].slice(0, 8);
      localStorage.setItem('dk_recent', JSON.stringify(next));
    }
    catch {}
  });

  let signedIn = false;
  fetch('/api/me').then((r) => {
    signedIn = r.ok;
  }).catch(() => {});

  const flush = () => {
    if (!signedIn) {
      return;
    }
    const meta = readMeta();
    for (const key of KEYS) {
      const value = local(key);
      if (value !== null && hash(value) !== meta[key]?.h && value.length < 200000) {
        void push(key, value, meta);
      }
    }
  };
  setInterval(flush, 6000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flush();
    }
  });
}
