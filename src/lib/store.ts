/** 报告草稿的本地持久化。所有数据留在本机 chrome.storage.local。 */
import type { Article } from './article';
import { DEFAULT_TEMPLATE_ID, templateFields, getTemplate } from './templates';

export interface Clip extends Article {
  id: string;
  url: string;
  canonical: string;
  enabled: boolean;
  addedAt: number;
}

/** 一个字段：用户自己写的文字 + 绑定的素材 id。 */
export interface FieldValue {
  note: string;
  clipIds: string[];
}

export interface DocState {
  title: string;
  templateId: string;
  fields: Record<string, FieldValue>;
  includeToc: boolean;
  includeSources: boolean;
  clips: Clip[];
  updatedAt: number;
}

const KEY = 'compose-draft-doc';
const EMPTY: DocState = {
  title: '',
  templateId: DEFAULT_TEMPLATE_ID,
  fields: {},
  includeToc: true,
  includeSources: true,
  clips: [],
  updatedAt: 0,
};

export async function getDoc(): Promise<DocState> {
  const got = await chrome.storage.local.get(KEY);
  const raw = got[KEY] as Partial<DocState> | undefined;
  if (!raw || !Array.isArray(raw.clips)) return { ...EMPTY, clips: [], fields: {} };
  return {
    ...EMPTY,
    ...raw,
    fields: raw.fields && typeof raw.fields === 'object' ? raw.fields : {},
    clips: raw.clips,
  };
}

export async function saveDoc(state: DocState): Promise<DocState> {
  const next = { ...state, updatedAt: Date.now() };
  await chrome.storage.local.set({ [KEY]: next });
  return next;
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeUrl(url: string): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    u.hash = '';
    for (const k of Array.from(u.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid|ref$|source$|tracking$)/i.test(k)) u.searchParams.delete(k);
    }
    u.searchParams.sort();
    return `${u.origin}${u.pathname.replace(/\/$/, '')}${u.search}`;
  } catch {
    return url.replace(/#.*$/, '').replace(/\/$/, '');
  }
}

/** 并入一篇正文；按归一化 URL 去重。 */
export async function addClip(article: Article, url: string, canonical: string): Promise<{ state: DocState; added: boolean }> {
  const cur = await getDoc();
  const key = normalizeUrl(canonical || url);
  if (key && cur.clips.some((c) => normalizeUrl(c.canonical || c.url) === key)) {
    return { state: cur, added: false };
  }
  const clip: Clip = {
    ...article,
    id: makeId(),
    url,
    canonical,
    enabled: true,
    addedAt: Date.now(),
  };
  return { state: await saveDoc({ ...cur, clips: [...cur.clips, clip] }), added: true };
}

export async function removeClip(id: string): Promise<DocState> {
  const cur = await getDoc();
  return saveDoc({ ...cur, clips: cur.clips.filter((c) => c.id !== id) });
}

export async function setEnabled(id: string, enabled: boolean): Promise<DocState> {
  const cur = await getDoc();
  return saveDoc({ ...cur, clips: cur.clips.map((c) => (c.id === id ? { ...c, enabled } : c)) });
}

/** 移动卡片位置：dir = -1 上移 / +1 下移。 */
export async function moveClip(id: string, dir: -1 | 1): Promise<DocState> {
  const cur = await getDoc();
  const arr = [...cur.clips];
  const i = arr.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= arr.length) return cur;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return saveDoc({ ...cur, clips: arr });
}

export async function renameClip(id: string, title: string): Promise<DocState> {
  const cur = await getDoc();
  return saveDoc({ ...cur, clips: cur.clips.map((c) => (c.id === id ? { ...c, title } : c)) });
}

export async function setDocMeta(patch: Partial<Pick<DocState, 'title' | 'includeToc' | 'includeSources'>>): Promise<DocState> {
  const cur = await getDoc();
  return saveDoc({ ...cur, ...patch });
}

/** 切换模板只改变当前选择；其它模板已填字段原样保留。 */
export async function setTemplate(templateId: string): Promise<DocState> {
  const cur = await getDoc();
  return saveDoc({ ...cur, templateId: getTemplate(templateId).id });
}

/** 写入一个字段；note 与绑定素材一起保存。 */
export async function setField(fieldId: string, patch: Partial<FieldValue>): Promise<DocState> {
  const cur = await getDoc();
  const old = cur.fields[fieldId] || { note: '', clipIds: [] };
  return saveDoc({
    ...cur,
    fields: { ...cur.fields, [fieldId]: { ...old, ...patch } },
  });
}

/** 移除素材时同步清理所有字段对它的引用，避免导出指向不存在的来源。 */
export async function removeClipEverywhere(id: string): Promise<DocState> {
  const cur = await getDoc();
  const fields: Record<string, FieldValue> = {};
  for (const [key, value] of Object.entries(cur.fields)) {
    fields[key] = { ...value, clipIds: value.clipIds.filter((c) => c !== id) };
  }
  return saveDoc({ ...cur, clips: cur.clips.filter((c) => c.id !== id), fields });
}

export async function clearDoc(): Promise<DocState> {
  return saveDoc({ ...EMPTY, clips: [], fields: {} });
}

/** 已填写（有文字或已绑定素材）的字段数。 */
export function filledCount(state: DocState, templateId = state.templateId): number {
  const fields = templateFields(getTemplate(templateId));
  return fields.filter((f) => {
    const v = state.fields[f.id];
    return !!v && (!!v.note.trim() || v.clipIds.length > 0);
  }).length;
}

export function enabledClips(state: DocState): Clip[] {
  return state.clips.filter((c) => c.enabled);
}

/** 生成 URL 安全、基本唯一的锚点。 */
export function anchorOf(clip: Clip, index: number): string {
  const base = clip.title.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `${base || 'section'}-${index + 1}`;
}
