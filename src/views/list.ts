import type { AppCtx } from '../app';
import { esc } from '../app';
import type { PageSnap } from '../reader';
import { parseArticle } from '../lib/article';
import {
  getDoc, addClip, saveDoc, clearDoc, enabledClips, filledCount,
  type DocState, type Clip, type FieldValue,
} from '../lib/store';
import { getTemplate, templateList, l10n } from '../lib/templates';
import { buildMarkdown, buildHtml } from '../lib/composer';
import { pickAd, dismissAd, trackImpression, trackClick, type AdCreative } from '../lib/ads';

type Pane = 'draft' | 'sources' | 'preview';

interface State {
  doc: DocState;
  capturing: boolean;
  pane: Pane;
  error: string;
}

const state: State = {
  doc: {
    title: '', templateId: 'research', fields: {}, includeToc: true, includeSources: true,
    clips: [], updatedAt: 0,
  },
  capturing: false,
  pane: 'draft',
  error: '',
};

let editingId: string | null = null;

/** 注入读取器；预览环境走 mock 钩子。 */
async function readPage(selectionOnly = false): Promise<{ data: PageSnap | null; error: string }> {
  const g = globalThis as unknown as { __MOCK_READ__?: (sel?: boolean) => unknown };
  if (g.__MOCK_READ__) return { data: g.__MOCK_READ__(selectionOnly) as PageSnap, error: '' };

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !tab.url || !/^https?:\/\//.test(tab.url)) {
    return { data: null, error: 'need-tab' };
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['reader.js'] });
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => (window as unknown as { __COMPOSE_READER__?: unknown }).__COMPOSE_READER__,
    });
    const data = result?.[0]?.result as PageSnap | undefined;
    if (!data?.ok) return { data: null, error: data?.error || 'read-failed' };
    return { data, error: '' };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : String(err) };
  }
}

function adHtml(ad: AdCreative | null, t: AppCtx['t']): string {
  if (!ad) return '';
  return `<div class="ad-card" data-ad-id="${esc(ad.id)}">
    <button class="ad-close" type="button" data-act="ad-dismiss" title="×">×</button>
    <div class="ad-sponsor">${esc(ad.sponsor)} · ${esc(t('ad.pro.title'))}</div>
    <div class="ad-body">${esc(t('ad.pro.body'))}</div>
    <a class="ad-cta" href="${esc(ad.url)}" target="_blank" rel="noopener">${esc(t('ad.pro.cta'))} →</a>
  </div>`;
}

function wordCount(s: string): number {
  const cjk = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = (s.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  return cjk + words;
}

function clipRowHtml(c: Clip, idx: number, ctx: AppCtx): string {
  const t = ctx.t;
  if (editingId === c.id) {
    return `<div class="clip-card is-editing" data-id="${esc(c.id)}">
      <label class="edit-field"><span>${esc(t('doc.rename'))}</span><input type="text" data-field="title" value="${esc(c.title)}" /></label>
      <div class="edit-actions">
        <button class="primary-btn" type="button" data-act="save-title">${esc(t('list.save'))}</button>
        <button class="ghost-btn" type="button" data-act="cancel-title">${esc(t('list.cancel'))}</button>
      </div>
    </div>`;
  }
  return `<div class="clip-card ${c.enabled ? '' : 'is-disabled'}" data-id="${esc(c.id)}">
    <div class="clip-top">
      <button class="clip-check" type="button" data-act="toggle" title="${esc(t('doc.toggle'))}">${c.enabled ? '✓' : ''}</button>
      <div class="clip-main">
        <div class="clip-title">${esc(c.title)}</div>
        <div class="clip-meta">${esc(c.siteName || (() => { try { return new URL(c.url).hostname; } catch { return ''; } })())} · ${esc(t('draft.words', { n: wordCount(c.text) }))} · ${esc(t('draft.captured', { d: new Date(c.addedAt).toLocaleDateString() }))}</div>
      </div>
      <div class="clip-ops">
        <button class="mini-btn" type="button" data-act="up" ${idx === 0 ? 'disabled' : ''} title="${esc(t('doc.up'))}">↑</button>
        <button class="mini-btn" type="button" data-act="down" ${idx === state.doc.clips.length - 1 ? 'disabled' : ''} title="${esc(t('doc.down'))}">↓</button>
        <button class="mini-btn" type="button" data-act="rename" title="${esc(t('doc.rename'))}">✎</button>
        <button class="mini-btn danger" type="button" data-act="remove" title="${esc(t('doc.remove'))}">×</button>
      </div>
    </div>
  </div>`;
}

function sourceCheckboxes(fieldId: string, ctx: AppCtx): string {
  const clips = enabledClips(state.doc);
  if (!clips.length) return `<div class="bind-empty">${esc(ctx.t('tpl.noSources'))}</div>`;
  const bound = state.doc.fields[fieldId]?.clipIds || [];
  return `<p class="bind-hint">${esc(ctx.t('tpl.bind'))}</p>${clips.map((c, i) => `
    <label class="bind-row">
      <input type="checkbox" data-bind="${esc(fieldId)}" data-clip="${esc(c.id)}" ${bound.includes(c.id) ? 'checked' : ''} />
      <span class="bind-num">[${i + 1}]</span>
      <span class="bind-title">${esc(c.title)}</span>
    </label>`).join('')}`;
}

function fieldHtml(fieldId: string, label: string, hint: string, ctx: AppCtx): string {
  const value: FieldValue = state.doc.fields[fieldId] || { note: '', clipIds: [] };
  return `<div class="tpl-field" data-field-id="${esc(fieldId)}">
    <div class="tpl-field-head">
      <span class="tpl-field-label">${esc(label)}</span>
      <span class="tpl-field-hint" title="${esc(hint)}">${esc(hint)}</span>
    </div>
    <textarea class="tpl-input" data-note="${esc(fieldId)}" rows="3" placeholder="${esc(ctx.t('tpl.notePlaceholder'))}">${esc(value.note)}</textarea>
    <details class="bind-box" data-bind-box="${esc(fieldId)}">
      <summary>${esc(ctx.t('tpl.sources', { n: value.clipIds.length }))}</summary>
      <div class="bind-list">${sourceCheckboxes(fieldId, ctx)}</div>
    </details>
  </div>`;
}

function draftPaneHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const tpl = getTemplate(state.doc.templateId);
  const filled = filledCount(state.doc);
  const total = tpl.sections.reduce((n, s) => n + s.fields.length, 0);
  const selector = templateList(ctx.lang).map((item) => `
    <button class="chip ${item.id === tpl.id ? 'is-active' : ''}" type="button" data-act="template" data-tpl="${esc(item.id)}" title="${esc(item.desc)}">${esc(item.name)}</button>`).join('');

  const sections = tpl.sections.map((section) => `
    <div class="tpl-section">
      <h3 class="tpl-section-title">${esc(l10n(section.title, ctx.lang))}</h3>
      ${section.fields.map((f) => fieldHtml(f.id, l10n(f.label, ctx.lang), l10n(f.hint, ctx.lang), ctx)).join('')}
    </div>`).join('');

  return `<div class="doc-meta">
      <label class="edit-field"><span>${esc(t('doc.titleLabel'))}</span><input id="doc-title" type="text" placeholder="${esc(t('doc.titlePlaceholder'))}" value="${esc(state.doc.title)}" /></label>
      <div class="doc-stat"><span id="progress">${esc(t('tpl.progress', { n: filled, m: total }))}</span> · ${esc(t('doc.enabled', { n: enabledClips(state.doc).length }))}</div>
    </div>
    <div class="tpl-picker"><div class="tpl-picker-label">${esc(t('tpl.select'))}</div><div class="chips">${selector}</div><p class="tpl-tip">${esc(t('tpl.hint'))}</p></div>
    <div class="tpl-body">${sections}</div>
    <div class="list-actions">
      <label class="switch-row"><span>${esc(t('out.includeToc'))}</span><input id="opt-toc" type="checkbox" ${state.doc.includeToc ? 'checked' : ''} /></label>
      <label class="switch-row"><span>${esc(t('out.includeSources'))}</span><input id="opt-src" type="checkbox" ${state.doc.includeSources ? 'checked' : ''} /></label>
      <div class="action-row">
        <button class="primary-btn" type="button" data-act="preview">${esc(t('out.preview'))}</button>
      </div>
      <div class="action-row">
        <button class="ghost-btn" type="button" data-act="export-md">${esc(t('out.exportMd'))}</button>
        <button class="ghost-btn" type="button" data-act="export-html">${esc(t('out.exportHtml'))}</button>
        <button class="ghost-btn" type="button" data-act="copy">${esc(t('out.copy'))}</button>
      </div>
    </div>`;
}

function sourcesPaneHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const list = state.doc.clips.length
    ? `<div class="clip-list">${state.doc.clips.map((c, i) => clipRowHtml(c, i, ctx)).join('')}</div>`
    : `<div class="idle"><div class="idle-title">${esc(t('doc.empty'))}</div><div class="idle-hint">${esc(t('doc.emptyHint'))}</div></div>`;
  return `<div class="list-head"><div class="list-title">${esc(t('pane.sources'))}</div><div class="list-sub">${esc(t('draft.idleHint'))}</div></div>
    ${list}
    ${state.doc.clips.length ? `<div class="list-actions"><button class="ghost-btn danger wide" type="button" data-act="clear">${esc(t('doc.clear'))}</button></div>` : ''}`;
}

function previewPaneHtml(ctx: AppCtx): string {
  const t = ctx.t;
  const md = buildMarkdown(state.doc, ctx.lang);
  return `<div class="preview-head">
      <button class="ghost-btn" type="button" data-act="back">← ${esc(t('out.back'))}</button>
      <span class="preview-label">${esc(t('out.previewHint'))}</span>
    </div>
    <pre class="md-preview" id="md-preview">${esc(md)}</pre>
    <div class="list-actions">
      <div class="action-row">
        <button class="primary-btn" type="button" data-act="export-md">${esc(t('out.exportMd'))}</button>
        <button class="ghost-btn" type="button" data-act="export-html">${esc(t('out.exportHtml'))}</button>
        <button class="ghost-btn" type="button" data-act="copy">${esc(t('out.copy'))}</button>
      </div>
    </div>`;
}

async function download(text: string, filename: string, mime: string): Promise<void> {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  await chrome.downloads.download({ url, filename, conflictAction: 'uniquify' });
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** 内存状态是唯一真源：所有修改先落到 state.doc，再单向写回本地存储。
 *  这样文字防抖与来源勾选不会互相覆盖彼此尚未落盘的改动。 */
function localField(fieldId: string, patch: Partial<FieldValue>): void {
  const old = state.doc.fields[fieldId] || { note: '', clipIds: [] };
  state.doc = {
    ...state.doc,
    fields: { ...state.doc.fields, [fieldId]: { ...old, ...patch } },
  };
}

async function commit(): Promise<void> {
  state.doc = await saveDoc(state.doc);
}

function moveLocal(id: string, dir: -1 | 1): void {
  const clips = [...state.doc.clips];
  const i = clips.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= clips.length) return;
  [clips[i], clips[j]] = [clips[j], clips[i]];
  state.doc = { ...state.doc, clips };
}

function removeLocal(id: string): void {
  const fields: Record<string, FieldValue> = {};
  for (const [key, value] of Object.entries(state.doc.fields)) {
    fields[key] = { ...value, clipIds: value.clipIds.filter((c) => c !== id) };
  }
  state.doc = {
    ...state.doc,
    clips: state.doc.clips.filter((c) => c.id !== id),
    fields,
  };
}

export async function mountList(root: HTMLElement, ctx: AppCtx): Promise<void> {
  const t = ctx.t;
  state.doc = await getDoc();
  state.pane = 'draft';
  editingId = null;

  root.innerHTML = `
    <div class="grocery-toolbar">
      <button class="scan-btn" id="capture-btn" type="button">${esc(t('draft.capture'))}</button>
      <div class="pane-chips" id="pane-chips">
        <button class="chip is-active" type="button" data-pane="draft">${esc(t('pane.draft'))}</button>
        <button class="chip" type="button" data-pane="sources">${esc(t('pane.sources'))}</button>
        <button class="chip" type="button" data-pane="preview">${esc(t('pane.preview'))}</button>
      </div>
      <div class="tool-badges">
        <span class="tool-badge">${esc(t('draft.badge.local'))}</span>
        <span class="tool-badge">${esc(t('draft.badge.noAccount'))}</span>
      </div>
    </div>
    <div class="grocery-scroll" id="compose-scroll">
      <div id="clips-slot"></div>
      <div id="ad-slot"></div>
    </div>
  `;

  const slot = root.querySelector<HTMLElement>('#clips-slot')!;
  const adSlot = root.querySelector<HTMLElement>('#ad-slot')!;
  const captureBtn = root.querySelector<HTMLButtonElement>('#capture-btn')!;
  const paneChips = root.querySelector<HTMLElement>('#pane-chips')!;
  const scroll = root.querySelector<HTMLElement>('#compose-scroll')!;

  function render() {
    slot.innerHTML = state.pane === 'preview'
      ? previewPaneHtml(ctx)
      : state.pane === 'sources' ? sourcesPaneHtml(ctx) : draftPaneHtml(ctx);
    captureBtn.style.display = state.pane === 'preview' ? 'none' : '';
    paneChips.querySelectorAll<HTMLButtonElement>('[data-pane]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.pane === state.pane);
    });
  }

  async function loadAd() {
    const ad = await pickAd('list-footer', ctx.settings.showAds);
    adSlot.innerHTML = adHtml(ad, t);
    if (ad) trackImpression(ad.id).catch(() => {});
  }
  await loadAd();
  render();

  async function capture(selectionOnly: boolean) {
    if (state.capturing) return;
    state.capturing = true;
    captureBtn.disabled = true;
    captureBtn.textContent = t('draft.capturing');
    const { data, error } = await readPage(selectionOnly);
    captureBtn.disabled = false;
    captureBtn.textContent = t('draft.capture');
    state.capturing = false;
    if (!data) {
      state.error = error;
      slot.insertAdjacentHTML('afterbegin', `<div class="no-article"><div class="idle-title">${esc(t('draft.noArticle'))}</div><div class="idle-hint">${esc(t('draft.noArticleHint'))}</div></div>`);
      return;
    }
    const article = parseArticle(data);
    if (!article) {
      slot.insertAdjacentHTML('afterbegin', `<div class="no-article"><div class="idle-title">${esc(t('draft.noArticle'))}</div><div class="idle-hint">${esc(t('draft.noArticleHint'))}</div></div>`);
      return;
    }
    const { state: next, added } = await addClip(article, data.url, data.canonical);
    state.doc = next;
    state.pane = 'sources';
    render();
    ctx.toast(t(added ? 'draft.added' : 'draft.duplicate'));
  }

  captureBtn.addEventListener('click', () => { void capture(false); });

  paneChips.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-pane]');
    if (!btn?.dataset.pane) return;
    state.pane = btn.dataset.pane as Pane;
    render();
    scroll.scrollTop = 0;
  });

  type RuntimeWithListener = typeof chrome.runtime & {
    onMessage: { addListener: (fn: (m: { action?: string }) => void) => void };
  };
  try {
    (chrome.runtime as RuntimeWithListener).onMessage.addListener((msg) => {
      if (msg?.action === 'capture-selection') void capture(true);
    });
  } catch { /* 预览环境无 runtime.onMessage */ }

  scroll.addEventListener('click', async (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!target) return;
    const act = target.dataset.act;
    const id = target.closest<HTMLElement>('[data-id]')?.dataset.id;

    if (act === 'toggle' && id) {
      const c = state.doc.clips.find((x) => x.id === id);
      if (c) { c.enabled = !c.enabled; await commit(); render(); }
      return;
    }
    if (act === 'up' && id) { moveLocal(id, -1); await commit(); render(); return; }
    if (act === 'down' && id) { moveLocal(id, 1); await commit(); render(); return; }
    if (act === 'remove' && id) { removeLocal(id); await commit(); render(); return; }
    if (act === 'rename' && id) { editingId = id; render(); return; }
    if (act === 'cancel-title') { editingId = null; render(); return; }
    if (act === 'save-title' && id) {
      const inp = target.closest<HTMLElement>('[data-id]')?.querySelector<HTMLInputElement>('input[data-field="title"]');
      const c = state.doc.clips.find((x) => x.id === id);
      if (inp?.value.trim() && c) c.title = inp.value.trim();
      await commit();
      editingId = null;
      render();
      return;
    }
    if (act === 'clear') {
      if (!window.confirm(t('doc.clearConfirm'))) return;
      state.doc = await clearDoc();
      render();
      return;
    }
    if (act === 'template' && target.dataset.tpl) {
      state.doc = { ...state.doc, templateId: getTemplate(target.dataset.tpl).id };
      await commit();
      render();
      return;
    }
    if (act === 'preview') { state.pane = 'preview'; render(); scroll.scrollTop = 0; return; }
    if (act === 'back') { state.pane = 'draft'; render(); scroll.scrollTop = 0; return; }

    if (act === 'export-md' || act === 'export-html' || act === 'copy') {
      const filled = filledCount(state.doc);
      const bound = Object.values(state.doc.fields).some((v) => v.clipIds.length > 0);
      if (!filled && !bound) { ctx.toast(t('out.emptyExport')); return; }
      if (act === 'export-html') {
        await download(buildHtml(state.doc, ctx.lang), '拾稿/报告.html', 'text/html;charset=utf-8');
        ctx.toast(t('out.downloaded'));
      } else {
        const md = buildMarkdown(state.doc, ctx.lang);
        if (act === 'copy') {
          try { await navigator.clipboard.writeText(md); }
          catch {
            const ta = document.createElement('textarea');
            ta.value = md;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          }
          ctx.toast(t('out.copied'));
        } else {
          await download(md, '拾稿/报告.md', 'text/markdown;charset=utf-8');
          ctx.toast(t('out.downloaded'));
        }
      }
      return;
    }
    if (act === 'ad-dismiss') {
      const card = target.closest<HTMLElement>('[data-ad-id]');
      if (card?.dataset.adId) { await dismissAd(card.dataset.adId); card.remove(); }
      return;
    }
    if (act === 'ad-cta') {
      const card = target.closest<HTMLElement>('[data-ad-id]');
      if (card?.dataset.adId) trackClick(card.dataset.adId).catch(() => {});
    }
  });

  // 字段来源勾选：只更新计数，不重建 DOM，保留 details 展开状态。
  scroll.addEventListener('change', async (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.bind && el.dataset.clip) {
      const fieldId = el.dataset.bind;
      const value = state.doc.fields[fieldId] || { note: '', clipIds: [] };
      const clipIds = el.checked
        ? Array.from(new Set([...value.clipIds, el.dataset.clip]))
        : value.clipIds.filter((c) => c !== el.dataset.clip);
      localField(fieldId, { clipIds });
      await commit();
      const box = scroll.querySelector<HTMLElement>(`[data-bind-box="${fieldId}"]`);
      const summary = box?.querySelector('summary');
      if (summary) summary.textContent = t('tpl.sources', { n: clipIds.length });
      const progress = scroll.querySelector<HTMLElement>('#progress');
      if (progress) {
        const tpl = getTemplate(state.doc.templateId);
        const total = tpl.sections.reduce((n, s) => n + s.fields.length, 0);
        progress.textContent = t('tpl.progress', { n: filledCount(state.doc), m: total });
      }
      return;
    }
    if (el.id === 'doc-title') { state.doc = { ...state.doc, title: el.value }; await commit(); }
    else if (el.id === 'opt-toc') { state.doc = { ...state.doc, includeToc: el.checked }; await commit(); }
    else if (el.id === 'opt-src') { state.doc = { ...state.doc, includeSources: el.checked }; await commit(); }
  });

  // 标题与字段文字输入：本地即时、落盘防抖。
  const timers = new Map<string, number>();
  function scheduleSave(key: string, save: () => Promise<void>): void {
    const prev = timers.get(key);
    if (prev) window.clearTimeout(prev);
    timers.set(key, window.setTimeout(() => { void save(); }, 350));
  }
  scroll.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (el.id === 'doc-title') {
      state.doc = { ...state.doc, title: el.value };
      scheduleSave('title', () => commit());
      return;
    }
    if (el.dataset.note) {
      const fieldId = el.dataset.note;
      localField(fieldId, { note: el.value });
      scheduleSave(`note:${fieldId}`, () => commit());
      const progress = scroll.querySelector<HTMLElement>('#progress');
      if (progress) {
        const tpl = getTemplate(state.doc.templateId);
        const total = tpl.sections.reduce((n, s) => n + s.fields.length, 0);
        progress.textContent = t('tpl.progress', { n: filledCount(state.doc), m: total });
      }
    }
  });

  (ctx as unknown as { _rerun?: () => void })._rerun = () => { render(); };
}
