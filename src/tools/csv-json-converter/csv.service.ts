export function detectDelimiter(text: string): string {
  const line = text.split(/\r?\n/).find(l => l.trim()) || '';
  const options = [',', ';', '\t', '|'];
  let best = ',';
  let max = -1;
  for (const d of options) {
    const n = line.split(d).length - 1;
    if (n > max) {
      max = n;
      best = d;
    }
  }
  return best;
}

export function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        }
        else {
          quoted = false;
        }
      }
      else {
        field += c;
      }
    }
    else if (c === '"') {
      quoted = true;
    }
    else if (c === delimiter) {
      row.push(field);
      field = '';
    }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    }
    else {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter(r => !(r.length === 1 && r[0].trim() === ''));
}

function typed(value: string): string | number | boolean | null {
  const v = value.trim();
  if (v === '') {
    return '';
  }
  if (/^-?\d+(\.\d+)?$/.test(v) && !/^0\d/.test(v) && v.length < 16) {
    return Number(v);
  }
  if (v === 'true') {
    return true;
  }
  if (v === 'false') {
    return false;
  }
  if (v === 'null') {
    return null;
  }
  return value;
}

export function csvToJson(text: string, delimiter: string, header: boolean, convert: boolean): string {
  const rows = parseCsv(text, delimiter);
  if (!rows.length) {
    return '[]';
  }
  const cast = (v: string) => (convert ? typed(v) : v);
  if (!header) {
    return JSON.stringify(rows.map(r => r.map(cast)), null, 2);
  }
  const names = rows[0].map((n, i) => n.trim() || `column${i + 1}`);
  const out = rows.slice(1).map((r) => {
    const o: Record<string, unknown> = {};
    names.forEach((n, i) => {
      o[n] = cast(r[i] ?? '');
    });
    return o;
  });
  return JSON.stringify(out, null, 2);
}

export function jsonToCsv(text: string, delimiter: string): string {
  const data = JSON.parse(text) as unknown;
  const list = Array.isArray(data) ? data : [data];
  const q = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /["\n\r]/.test(s) || s.includes(delimiter) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  if (list.every(Array.isArray)) {
    return (list as unknown[][]).map(r => r.map(q).join(delimiter)).join('\n');
  }
  const keys: string[] = [];
  for (const item of list) {
    if (item && typeof item === 'object') {
      for (const k of Object.keys(item as object)) {
        if (!keys.includes(k)) {
          keys.push(k);
        }
      }
    }
  }
  const rows = list.map(item => keys.map(k => q((item as Record<string, unknown>)?.[k])).join(delimiter));
  return [keys.map(q).join(delimiter), ...rows].join('\n');
}
