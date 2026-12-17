export type Lang = 'zh' | 'en';

const DICT = {
  'app.name': { zh: '拾稿 Compose', en: 'Compose Draft' },
  'nav.list': { zh: '写稿', en: 'Draft' },
  'nav.settings': { zh: '设置', en: 'Settings' },

  'draft.capture': { zh: '采集当前页正文', en: 'Capture this page' },
  'draft.capturing': { zh: '采集中…', en: 'Capturing…' },
  'draft.badge.local': { zh: '全部在本地', en: 'All on this device' },
  'draft.badge.noAccount': { zh: '无需账号', en: 'No account' },
  'draft.idle': { zh: '把读过的网页，填成一份报告', en: 'Turn pages you read into a structured report' },
  'draft.idleHint': { zh: '打开一篇文章点「采集」，再到「写稿」选模板、填字段。模板只规定结构，结论由你写。', en: 'Capture an article, pick a template, and write the fields yourself. Templates define structure, not conclusions.' },
  'draft.noArticle': { zh: '这页没有可采集的正文', en: 'No article text found on this page' },
  'draft.noArticleHint': { zh: '试试选中一段文字后再采集，或换一个正文页。', en: 'Try selecting some text first, or open a different article page.' },
  'draft.added': { zh: '已加入素材库', en: 'Added to sources' },
  'draft.duplicate': { zh: '这页已在素材库中', en: 'Already in sources' },
  'draft.words': { zh: '{n} 字', en: '{n} words' },
  'draft.captured': { zh: '采集于 {d}', en: 'Captured {d}' },

  'doc.titleLabel': { zh: '报告标题', en: 'Report title' },
  'doc.titlePlaceholder': { zh: '给这份报告起个名字', en: 'Name this report' },
  'doc.enabled': { zh: '素材库 {n} 篇', en: '{n} sources' },
  'doc.empty': { zh: '还没有素材', en: 'No sources yet' },
  'doc.emptyHint': { zh: '采集的网页正文会变成一张卡片，出现在下面。', en: 'Captured pages become cards here.' },
  'doc.up': { zh: '上移', en: 'Move up' },
  'doc.down': { zh: '下移', en: 'Move down' },
  'doc.toggle': { zh: '启用/停用', en: 'Enable or disable' },
  'doc.rename': { zh: '重命名', en: 'Rename' },
  'doc.remove': { zh: '移除', en: 'Remove' },
  'doc.clear': { zh: '清空素材库', en: 'Clear sources' },
  'doc.clearConfirm': { zh: '确定清空全部素材和已填内容？此操作不可撤销。', en: 'Clear all sources and draft content? This cannot be undone.' },

  'tpl.select': { zh: '报告模板', en: 'Report template' },
  'tpl.hint': { zh: '模板只规定结构与字段；内容和判断都由你填写，不会自动生成。', en: 'Templates define structure only. You write every field; nothing is generated.' },
  'tpl.notePlaceholder': { zh: '写这一节的结论或要点…', en: 'Write your findings for this field…' },
  'tpl.sources': { zh: '引用素材 ({n})', en: 'Cited sources ({n})' },
  'tpl.bind': { zh: '勾选的素材会按卡片顺序编号，导出时附在字段之后。', en: 'Checked sources are numbered in card order and appended to the field on export.' },
  'tpl.noSources': { zh: '还没有素材。先到「素材」页采集网页。', en: 'No sources yet. Capture pages on the Sources tab first.' },
  'tpl.updated': { zh: '已保存到本机', en: 'Saved on this device' },
  'tpl.progress': { zh: '已填 {n}/{m} 项', en: '{n}/{m} fields written' },
  'tpl.todo': { zh: '待补充', en: 'To be filled' },
  'tpl.onlySources': { zh: '（未填写文字，以下为绑定的来源）', en: '(No text written; bound sources below)' },
  'tpl.switchConfirm': { zh: '切换模板会保留其它模板已填的内容。继续？', en: 'Fields in other templates are preserved. Continue?' },

  'pane.draft': { zh: '写稿', en: 'Write' },
  'pane.sources': { zh: '素材', en: 'Sources' },
  'pane.preview': { zh: '预览', en: 'Preview' },
  'out.preview': { zh: '汇编预览', en: 'Compiled preview' },
  'out.back': { zh: '返回写稿', en: 'Back to draft' },
  'out.exportMd': { zh: '导出 Markdown', en: 'Export Markdown' },
  'out.exportHtml': { zh: '导出 HTML', en: 'Export HTML' },
  'out.copy': { zh: '复制 Markdown', en: 'Copy Markdown' },
  'out.includeToc': { zh: '包含目录', en: 'Include table of contents' },
  'out.includeSources': { zh: '包含来源清单', en: 'Include source list' },
  'out.emptyExport': { zh: '至少填写一个字段或绑定一条素材才能导出', en: 'Write a field or bind a source before exporting' },
  'out.downloaded': { zh: '已下载', en: 'Downloaded' },
  'out.copied': { zh: '已复制到剪贴板', en: 'Copied to clipboard' },
  'out.previewHint': { zh: '下面是导出内容的预览。', en: 'This is a preview of the exported report.' },
  'list.save': { zh: '保存', en: 'Save' },
  'list.cancel': { zh: '取消', en: 'Cancel' },

  'settings.appearance': { zh: '外观', en: 'Appearance' },
  'settings.theme': { zh: '主题', en: 'Theme' },
  'settings.theme.auto': { zh: '跟随系统', en: 'Follow system' },
  'settings.theme.light': { zh: '浅色', en: 'Light' },
  'settings.theme.sepia': { zh: '米黄', en: 'Sepia' },
  'settings.theme.dark': { zh: '深色', en: 'Dark' },
  'settings.language': { zh: '语言', en: 'Language' },
  'settings.ads': { zh: '广告与赞助', en: 'Ads & sponsorship' },
  'settings.ads.show': { zh: '显示赞助内容', en: 'Show sponsored content' },
  'settings.ads.hint': { zh: '关掉之后功能完全不变。赞助位只出现在扩展界面内。', en: 'Turning this off changes nothing else. Sponsored slots appear only inside the extension.' },
  'settings.about': { zh: '关于', en: 'About' },
  'settings.about.body': { zh: '拾稿在你自己的浏览器里完成正文提取、模板填充与汇编。没有服务器，没有账号，没有统计；正文不上传，报告只存在本机。模板不会替你写结论，未填的字段会明确标为待补充。', en: 'Compose Draft extracts, fills, and assembles everything inside your own browser. No server, no account, no tracking; text is never uploaded and your report stays on this device. Templates never write conclusions for you; empty fields are marked as to-be-filled.' },
  'settings.shortcut': { zh: '快捷键', en: 'Shortcut' },

  'ad.pro.title': { zh: 'Compose Pro 计划中', en: 'Compose Pro is planned' },
  'ad.pro.body': { zh: '更多中文模板、整站批量采集、自定义字段。尚未开放购买。', en: 'More Chinese templates, site-wide batches, custom fields. Not for sale yet.' },
  'ad.pro.cta': { zh: '查看方案', en: 'See the plan' },
  'empty.title': { zh: '这里还空着', en: 'Nothing here yet' },
} as const;

export type TKey = keyof typeof DICT;

export function detectLang(pref: string): Lang {
  if (pref === 'zh' || pref === 'en') return pref;
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function translator(lang: Lang) {
  return (key: TKey): string => DICT[key]?.[lang] ?? key;
}
