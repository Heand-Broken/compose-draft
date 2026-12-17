/**
 * 结构化汇编器：把模板字段与素材卡拼成一份可交付的中文报告。
 * 纯函数、零网络。不会替用户生成任何结论；未填字段一律显式标为待补充。
 */
import type { DocState, Clip } from './store';
import { getTemplate, templateFields, l10n } from './templates';
import type { Lang } from './i18n';

export interface NumberedSource {
  num: number;
  clip: Clip;
}

export interface ReportFieldModel {
  id: string;
  label: string;
  note: string;
  todo: boolean;
  onlySources: boolean;
  citations: number[];
}

export interface ReportSectionModel {
  id: string;
  title: string;
  fields: ReportFieldModel[];
}

export interface ReportModel {
  title: string;
  templateName: string;
  sections: ReportSectionModel[];
  sources: NumberedSource[];
  includeToc: boolean;
  includeSources: boolean;
  pendingCount: number;
  fieldCount: number;
  lang: Lang;
}

function dateText(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 构造导出模型。来源编号按素材卡顺序，只给「启用且被字段引用」的素材。 */
export function buildReportModel(state: DocState, lang: Lang): ReportModel {
  const tpl = getTemplate(state.templateId);
  const enabled = state.clips.filter((c) => c.enabled);
  const usedIds = new Set<string>();
  for (const field of templateFields(tpl)) {
    for (const id of state.fields[field.id]?.clipIds || []) usedIds.add(id);
  }
  const numbered = enabled.filter((c) => usedIds.has(c.id));
  const numOf = new Map<string, number>();
  const sources: NumberedSource[] = numbered.map((clip, i) => {
    const num = i + 1;
    numOf.set(clip.id, num);
    return { num, clip };
  });

  let pendingCount = 0;
  let fieldCount = 0;
  const sections: ReportSectionModel[] = tpl.sections.map((section) => ({
    id: section.id,
    title: l10n(section.title, lang),
    fields: section.fields.map((field) => {
      const value = state.fields[field.id] || { note: '', clipIds: [] };
      const note = value.note.trim();
      const citations = Array.from(new Set(value.clipIds))
        .map((id) => numOf.get(id))
        .filter((n): n is number => typeof n === 'number');
      const todo = !note && citations.length === 0;
      const onlySources = !note && citations.length > 0;
      if (todo) pendingCount++;
      fieldCount++;
      return {
        id: field.id,
        label: l10n(field.label, lang),
        note,
        todo,
        onlySources,
        citations,
      };
    }),
  }));

  return {
    title: state.title.trim() || (lang === 'zh' ? '未命名报告' : 'Untitled report'),
    templateName: l10n(tpl.name, lang),
    sections,
    sources,
    includeToc: state.includeToc,
    includeSources: state.includeSources,
    pendingCount,
    fieldCount,
    lang,
  };
}

/** 来源行：Markdown 链接 + 站点 + 采集日期。 */
function sourceLine(src: NumberedSource, lang: Lang): string {
  const url = src.clip.canonical || src.clip.url;
  const label = src.clip.title || (lang === 'zh' ? '未命名来源' : 'Untitled source');
  const host = src.clip.siteName || (() => {
    try { return new URL(url).hostname; } catch { return 'source'; }
  })();
  const link = url ? `[${label}](${url})` : label;
  return `[${src.num}] ${link} — ${host} · ${lang === 'zh' ? '采集于' : 'captured'} ${dateText(src.clip.addedAt)}`;
}

export function buildMarkdown(state: DocState, lang: Lang = 'zh'): string {
  const model = buildReportModel(state, lang);
  const zh = model.lang === 'zh';
  const out: string[] = [`# ${model.title}`, ''];
  out.push(`> ${zh ? '模板' : 'Template'}：${model.templateName} · ${zh ? '待补充字段' : 'fields to fill'} ${model.pendingCount}/${model.fieldCount}`, '');

  if (model.includeToc) {
    out.push(`## ${zh ? '目录' : 'Contents'}`, '');
    model.sections.forEach((s) => out.push(`- [${s.title}](#${s.id})`));
    out.push('');
  }

  model.sections.forEach((section) => {
    out.push(`<a id="${section.id}"></a>`, '', `## ${section.title}`, '');
    section.fields.forEach((field) => {
      out.push(`### ${field.label}`, '');
      if (field.todo) {
        out.push(`*${zh ? '待补充' : 'To be filled'}*`, '');
      } else {
        if (field.note) {
          out.push(field.note, '');
        } else if (field.onlySources) {
          out.push(zh ? '（未填写文字，以下为绑定的来源）' : '(No text written; bound sources below)', '');
        }
        if (model.includeSources && field.citations.length) {
          out.push(`> ${zh ? '来源' : 'Sources'}：${field.citations.map((n) => `[${n}]`).join(' ')}`, '');
        }
      }
    });
  });

  if (model.includeSources && model.sources.length) {
    out.push(`## ${zh ? '来源' : 'Sources'}`, '');
    model.sources.forEach((src) => out.push(sourceLine(src, model.lang), ''));
  }

  return out.join('\n').replace(/\n{4,}/g, '\n\n\n').trim() + '\n';
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escAttr(s: string): string {
  return escHtml(s).replace(/'/g, '&#39;');
}

function withBreaks(s: string): string {
  return escHtml(s).replace(/\r?\n/g, '<br>');
}

export function buildHtml(state: DocState, lang: Lang = 'zh'): string {
  const model = buildReportModel(state, lang);
  const zh = model.lang === 'zh';
  const toc = model.includeToc
    ? `<nav class="toc"><h2>${zh ? '目录' : 'Contents'}</h2><ol>${model.sections
        .map((s) => `<li><a href="#${escAttr(s.id)}">${escHtml(s.title)}</a></li>`)
        .join('')}</ol></nav>`
    : '';

  const sections = model.sections.map((section) => {
    const fields = section.fields.map((field) => {
      let body = '';
      if (field.todo) {
        body = `<p class="todo">${zh ? '待补充' : 'To be filled'}</p>`;
      } else {
        if (field.note) body += `<p class="note">${withBreaks(field.note)}</p>`;
        else if (field.onlySources) {
          body += `<p class="muted">${zh ? '（未填写文字，以下为绑定的来源）' : '(No text written; bound sources below)'}</p>`;
        }
        if (model.includeSources && field.citations.length) {
          body += `<p class="cite">${zh ? '来源' : 'Sources'}：${field.citations.map((n) => `[${n}]`).join(' ')}</p>`;
        }
      }
      return `<div class="field"><h3>${escHtml(field.label)}</h3>${body}</div>`;
    }).join('\n');
    return `<section id="${escAttr(section.id)}"><h2>${escHtml(section.title)}</h2>${fields}</section>`;
  }).join('\n');

  const sourceList = model.includeSources && model.sources.length
    ? `<section class="sources"><h2>${zh ? '来源' : 'Sources'}</h2><ol>${model.sources
        .map((src) => {
          const url = src.clip.canonical || src.clip.url;
          const label = escHtml(src.clip.title || (zh ? '未命名来源' : 'Untitled source'));
          const link = url ? `<a href="${escAttr(url)}">${label}</a>` : label;
          const host = escHtml(src.clip.siteName || '');
          return `<li id="src-${src.num}">${link}${host ? ` — ${host}` : ''} · ${zh ? '采集于' : 'captured'} ${dateText(src.clip.addedAt)}</li>`;
        }).join('')}</ol></section>`
    : '';

  return `<!DOCTYPE html>
<html lang="${zh ? 'zh-CN' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(model.title)}</title>
<style>
:root{--ink:#1d2230;--ink2:#545c6e;--line:rgba(29,34,48,.14);--accent:#3358c4;--paper:#fff;--wash:#f4f6fb}
*{box-sizing:border-box}body{margin:0 auto;padding:52px 26px 96px;max-width:780px;color:var(--ink);background:var(--paper);font:400 16px/1.85 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
h1{font-size:30px;line-height:1.35;margin:0 0 10px}h2{font-size:21px;margin:42px 0 12px;padding-bottom:7px;border-bottom:1px solid var(--line)}
h3{font-size:14px;margin:22px 0 6px;color:var(--accent);font-weight:600}
.sub{color:var(--ink2);font-size:12.5px;margin:0 0 26px}
.toc{background:var(--wash);border-radius:10px;padding:14px 22px;margin-bottom:36px}
.toc h2{font-size:14px;margin:0 0 8px;border:0;padding:0}.toc ol{margin:0;padding-left:22px}.toc li{margin:3px 0}.toc a{color:var(--accent);text-decoration:none}
section{break-inside:avoid}.field{margin:0 0 18px;padding:0 0 0 12px;border-left:2px solid var(--line)}
.note{margin:0;white-space:normal}.muted{color:var(--ink2);font-size:13px;margin:0}
.todo{color:#9a6a15;background:#fbf4e4;display:inline-block;padding:1px 8px;border-radius:4px;font-size:12.5px;margin:0}
.cite{font-size:12px;color:var(--accent);margin:6px 0 0}
.sources{font-size:12.5px;color:var(--ink2)}.sources li{margin:5px 0;word-break:break-word}.sources a{color:var(--accent)}
@media print{body{padding:0;max-width:none;font-size:11pt}.toc{break-after:page}h2{break-after:avoid}}
</style></head><body>
<h1>${escHtml(model.title)}</h1>
<p class="sub">${zh ? '模板' : 'Template'}：${escHtml(model.templateName)} · ${zh ? '待补充字段' : 'fields to fill'} ${model.pendingCount}/${model.fieldCount}</p>
${toc}
${sections}
${sourceList}
</body></html>`;
}
