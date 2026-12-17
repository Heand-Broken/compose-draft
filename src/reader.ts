/**
 * 注入到当前标签页的只读读取器。抓取页面 HTML 原文与元信息，
 * 不 fetch、不上传、不改动页面 DOM。正文解析在侧栏完成。
 * 执行后把结果挂到 window.__COMPOSE_READER__，由侧栏读取。
 */

export interface PageSnap {
  ok: boolean;
  error?: string;
  html: string;
  title: string;
  url: string;
  canonical: string;
  siteName: string;
  byline: string;
  excerpt: string;
  lang: string;
  selection: string;
  at: number;
}

function read(): PageSnap {
  const doc = document;
  const metaOf = (sel: string): string => {
    const el = doc.querySelector(sel) as HTMLMetaElement | null;
    return el && el.content ? el.content : '';
  };
  const abs = (href: string): string => {
    if (!href) return '';
    try { return new URL(href, location.href).toString(); } catch { return ''; }
  };

  const canonicalEl = doc.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  const title = metaOf('meta[property="og:title"]') || doc.title || location.href;
  const canonical = abs((canonicalEl && canonicalEl.href) || location.href);
  const siteName = metaOf('meta[property="og:site_name"]') || location.hostname.replace(/^www\./, '');
  const byline = metaOf('meta[name="author"]') || metaOf('meta[property="article:author"]');
  const excerpt = metaOf('meta[name="description"]') || metaOf('meta[property="og:description"]');
  const lang = doc.documentElement.lang || '';
  const sel = window.getSelection?.()?.toString().trim() || '';

  const clone = doc.documentElement.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('script,style,noscript,svg,iframe,object,embed,template,link[rel="manifest"],link[rel="preload"]')
    .forEach((n) => n.remove());
  clone.querySelectorAll('img').forEach((node) => {
    const img = node as HTMLImageElement;
    if (img.getAttribute('src')) return;
    const lazy =
      img.getAttribute('data-src') ||
      img.getAttribute('data-original') ||
      img.getAttribute('data-lazy-src') ||
      img.getAttribute('data-actualsrc');
    if (lazy) img.setAttribute('src', lazy);
  });
  const head = clone.querySelector('head');
  if (head) {
    Array.from(head.children).forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag !== 'meta' && tag !== 'title' && tag !== 'base') el.remove();
    });
    const existingBase = head.querySelector('base');
    if (existingBase) existingBase.remove();
    const base = doc.createElement('base');
    base.setAttribute('href', location.href);
    head.prepend(base);
  }

  return {
    ok: true,
    html: clone.outerHTML.slice(0, 3000000),
    title,
    url: location.href,
    canonical,
    siteName,
    byline,
    excerpt,
    lang,
    selection: sel.slice(0, 200000),
    at: Date.now(),
  };
}

try {
  (window as unknown as { __COMPOSE_READER__: PageSnap }).__COMPOSE_READER__ = read();
} catch (err) {
  (window as unknown as { __COMPOSE_READER__: PageSnap }).__COMPOSE_READER__ = {
    ok: false,
    error: err instanceof Error ? err.message : String(err),
    html: '', title: document.title, url: location.href, canonical: '',
    siteName: '', byline: '', excerpt: '', lang: '', selection: '', at: Date.now(),
  };
}
