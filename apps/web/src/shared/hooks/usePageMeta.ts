import { useEffect } from 'react';

export interface PageMeta {
  title: string;
  description?: string;
  /** Absolute URL. Omit to leave the canonical tag as it is. */
  canonical?: string;
  /** e.g. "noindex, nofollow" for the editor and admin. */
  robots?: string;
}

function ensureTag(selector: string, create: () => HTMLElement): HTMLElement {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

/**
 * Sets the document title and head tags for the current route and restores the previous values on
 * leave. index.html carries the landing page's tags (injected at build time); other routes of the
 * single-page app override them here.
 */
export function usePageMeta(meta: PageMeta): void {
  const { title, description, canonical, robots } = meta;
  useEffect(() => {
    const restore: Array<() => void> = [];
    const prevTitle = document.title;
    document.title = title;
    restore.push(() => {
      document.title = prevTitle;
    });

    const setAttr = (selector: string, make: () => HTMLElement, attr: string, value: string | undefined, remove = false) => {
      if (value === undefined) return;
      const existed = document.head.querySelector<HTMLElement>(selector);
      const el = ensureTag(selector, make);
      const prev = el.getAttribute(attr);
      el.setAttribute(attr, value);
      restore.push(() => {
        if (!existed && remove) el.remove();
        else if (prev === null) el.removeAttribute(attr);
        else el.setAttribute(attr, prev);
      });
    };

    setAttr('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', description);
    setAttr('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', canonical);
    setAttr('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }), 'content', robots, true);
    return () => restore.reverse().forEach((fn) => fn());
  }, [title, description, canonical, robots]);
}
