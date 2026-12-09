/** Applies the active locale to the static page (elements marked with data-i18n). */
import { getLocale, t, type MessageKey } from '../i18n/index.ts';

/**
 * data-i18n="key": replaces the element's own text, keeping child elements (e.g. <small>).
 * data-i18n-attr="aria-label:key,title:key": translates attributes.
 */
export function translatePage(root: ParentNode = document): void {
  document.documentElement.lang = getLocale();
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = t(el.dataset.i18n as MessageKey);
    const own = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
    if (own) own.textContent = text;
    else el.prepend(document.createTextNode(text));
  }
  for (const el of root.querySelectorAll<HTMLElement>('[data-i18n-attr]'))
    for (const pair of el.dataset.i18nAttr!.split(',')) {
      const [attr, key] = pair.split(':') as [string, MessageKey];
      el.setAttribute(attr, t(key));
    }
  const desc = document.querySelector('meta[name="description"]');
  if (getLocale() === 'en-US')
    desc?.setAttribute(
      'content',
      'A puzzle of light, prisms and colours inspired by Newton. Guide beams, mix colours and open doors across 30 levels.',
    );
}
