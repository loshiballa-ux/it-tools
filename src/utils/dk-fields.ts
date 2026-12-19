// Helpers to find and fill the editable text fields of the tool that is currently open.
export type DkField = HTMLInputElement | HTMLTextAreaElement;

const SELECTOR = 'textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=number]):not([type=hidden]):not([type=password])';

export function getFields(): DkField[] {
  const root = document.querySelector('.tool-content');
  if (!root) {
    return [];
  }
  return [...root.querySelectorAll<DkField>(SELECTOR)].filter(el => !el.readOnly && !el.disabled && el.offsetParent !== null);
}

export function setFieldValue(el: DkField, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
