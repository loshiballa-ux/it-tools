type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function pascal(text: string): string {
  const words = text.replace(/[^a-z0-9]+/gi, ' ').trim().split(' ').filter(Boolean);
  const name = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
  if (name === '') {
    return 'Item';
  }
  return /^\d/.test(name) ? `N${name}` : name;
}

function singular(text: string): string {
  if (/ies$/i.test(text)) {
    return text.replace(/ies$/i, 'y');
  }
  if (/[^s]s$/i.test(text)) {
    return text.slice(0, -1);
  }
  return text;
}

function key(name: string): string {
  return /^[a-z_$][\w$]*$/i.test(name) ? name : JSON.stringify(name);
}

function isObject(value: Json): value is { [key: string]: Json } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function jsonToTypescript(input: string, rootName = 'Root'): string {
  const parsed = JSON.parse(input) as Json;
  const used = new Set<string>();
  const blocks: string[] = [];

  function uniqueName(base: string): string {
    let name = pascal(base);
    let counter = 2;
    while (used.has(name)) {
      name = `${pascal(base)}${counter++}`;
    }
    used.add(name);
    return name;
  }

  function typeOfMany(values: Json[], name: string): string {
    const types: string[] = [];
    const add = (type: string) => {
      if (!types.includes(type)) {
        types.push(type);
      }
    };
    const objects = values.filter(isObject);
    const arrays = values.filter((v): v is Json[] => Array.isArray(v));
    for (const value of values) {
      if (value === null) {
        add('null');
      }
      else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        add(typeof value);
      }
    }
    if (objects.length > 0) {
      add(buildInterface(objects, name));
    }
    if (arrays.length > 0) {
      const elements = arrays.flat();
      const inner = elements.length === 0 ? 'unknown' : typeOfMany(elements, singular(name));
      add(inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`);
    }
    return types.length === 0 ? 'unknown' : types.join(' | ');
  }

  function buildInterface(objects: { [key: string]: Json }[], name: string): string {
    const interfaceName = uniqueName(name);
    const keys: string[] = [];
    for (const object of objects) {
      for (const k of Object.keys(object)) {
        if (!keys.includes(k)) {
          keys.push(k);
        }
      }
    }
    const index = blocks.length;
    blocks.push('');
    const lines = keys.map((k) => {
      const present = objects.filter(object => k in object);
      const optional = present.length < objects.length ? '?' : '';
      const type = typeOfMany(present.map(object => object[k] as Json), k);
      return `  ${key(k)}${optional}: ${type};`;
    });
    blocks[index] = `export interface ${interfaceName} {\n${lines.join('\n')}\n}`;
    return interfaceName;
  }

  if (isObject(parsed)) {
    buildInterface([parsed], rootName);
    return blocks.join('\n\n');
  }
  const type = typeOfMany([parsed], rootName);
  return [...blocks, `export type ${pascal(rootName)} = ${type};`].join('\n\n');
}
