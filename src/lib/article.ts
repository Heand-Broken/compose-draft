/**
 * 正文解析与清洗。复用 Shelf 验证过的 Readability + sanitize 白名单。
 * 全部在本机完成，不发任何请求。
 */
import { Readability } from '@mozilla/readability';
import { sanitizeHtml } from './sanitize';
import TurndownService from 'turndown';
import type { PageSnap } from '../reader';

export interface Article {
  title: string;
  html: string;
  text: string;
  markdown: string;
  byline: string;
  siteName: string;
  excerpt: string;
  lang: string;
}

const JUNK_SELECTORS = [
  'script', 'style', 'noscript', 'iframe', 'form', 'button',
  'video', 'audio', 'canvas', '.ad', '.ads', '.advert', '.advertisement',
  '[class*="newsletter"]', '[class*="subscribe"]',
  '[id*="comment"]', '[class*="comment"]', '[class*="share"]', '[class*="related-posts"]',
];

function cleanup(html: string, baseUrl: string): { html: string; text: string } {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const base = doc.createElement('base');
  base.href = baseUrl;
  doc.head.prepend(base);
  for (const sel of JUNK_SELECTORS) {
    try { doc.querySelectorAll(sel).forEach((n) => n.remove()); } catch { /* 忽略非法选择器 */ }
  }
  doc.querySelectorAll('img').forEach((node) => {
    const img = node as HTMLImageElement;
    const w = Number(img.getAttribute('width') || 0);
    const h = Number(img.getAttribute('height') || 0);
    if ((w > 0 && w <= 2) || (h > 0 && h <= 2)) img.remove();
  });
  doc.querySelectorAll('a').forEach((a) => {
    try { a.setAttribute('href', new URL(a.getAttribute('href') || '', baseUrl).toString()); }
    catch { a.removeAttribute('href'); }
  });
  const text = (doc.body?.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  return { html: doc.body ? doc.body.innerHTML : '', text };
}

let td: TurndownService | null = null;
function toMarkdown(html: string, baseUrl: string): string {
  if (!td) {
    td = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-',
      emDelimiter: '*',
    });
    td.keep(['table', 'thead', 'tbody', 'tr', 'th', 'td']);
  }
  // 先过白名单再转 Markdown，杜绝事件属性与脚本协议
  const safe = sanitizeHtml(html, baseUrl);
  try { return td.turndown(safe).replace(/\n{3,}/g, '\n\n').trim(); }
  catch { return ''; }
}

/** 把页面快照解析成一篇可汇编的正文。选中文本优先（右键采集场景）。 */
export function parseArticle(snap: PageSnap): Article | null {
  if (!snap?.ok || !snap.html) return null;
  const baseUrl = snap.canonical || snap.url;

  let contentHtml = '';
  let contentText = '';
  let title = snap.title || snap.url;
  let byline = snap.byline;
  let siteName = snap.siteName;
  let excerpt = snap.excerpt;
  let lang = snap.lang;

  if (snap.selection && snap.selection.length >= 20) {
    // 选中文本：包成段落，标题沿用页面标题
    contentHtml = `<p>${snap.selection.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n{2,}/g, '</p><p>')}</p>`;
    contentText = snap.selection;
    excerpt = contentText.slice(0, 200);
  } else {
    try {
      const doc = new DOMParser().parseFromString(snap.html, 'text/html');
      const base = doc.createElement('base');
      base.href = baseUrl;
      if (doc.head) doc.head.prepend(base);
      const reader = new Readability(doc, {
        charThreshold: 120,
        keepClasses: false,
        disableJSONLD: false,
      });
      const article = reader.parse();
      if (article?.content) contentHtml = article.content;
      if (article?.textContent) contentText = article.textContent;
      if (article?.title) title = article.title;
      if (article?.byline) byline = article.byline;
      if (article?.siteName) siteName = article.siteName;
      if (article?.excerpt) excerpt = article.excerpt;
      if (article?.lang) lang = article.lang;
    } catch {
      /* Readability 失败走兜底 */
    }
    if (!contentText) {
      const fallback = cleanup(snap.html, baseUrl);
      contentHtml = fallback.html;
      contentText = fallback.text;
    }
  }

  if (!contentText.trim()) return null;
  return {
    title: title.trim(),
    html: sanitizeHtml(contentHtml, baseUrl),
    text: contentText.trim(),
    markdown: toMarkdown(contentHtml, baseUrl),
    byline: byline.trim(),
    siteName: siteName.trim(),
    excerpt: excerpt.trim().slice(0, 400),
    lang: lang.trim(),
  };
}
