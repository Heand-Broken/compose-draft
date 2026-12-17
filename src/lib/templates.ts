/**
 * 中文报告模板定义。模板只规定结构与字段提示，绝不生成内容或替用户下判断。
 * 字段 id 全局唯一，切换模板时其它模板已填内容原样保留。
 */
import type { Lang } from './i18n';

export interface L10n { zh: string; en: string }

export interface TemplateField {
  id: string;
  label: L10n;
  hint: L10n;
}

export interface TemplateSection {
  id: string;
  title: L10n;
  fields: TemplateField[];
}

export interface ReportTemplate {
  id: string;
  name: L10n;
  desc: L10n;
  sections: TemplateSection[];
}

export const TEMPLATES: ReportTemplate[] = [
  {
    id: 'research',
    name: { zh: '调研报告', en: 'Research report' },
    desc: { zh: '从多来源事实到有边界的初步结论', en: 'From multi-source facts to a bounded conclusion' },
    sections: [
      {
        id: 'r-context',
        title: { zh: '一、背景与目标', en: '1. Context and goal' },
        fields: [
          {
            id: 'r-background',
            label: { zh: '调研背景', en: 'Background' },
            hint: { zh: '是什么问题促使你做这次调研？写你自己的上下文，不要复制摘要。', en: 'What prompted this research? Write your own context, not a copied summary.' },
          },
          {
            id: 'r-question',
            label: { zh: '要回答的问题', en: 'Question to answer' },
            hint: { zh: '用一两句写清楚这次调研必须回答的问题，越具体越好。', en: 'State the question this report must answer, as concretely as possible.' },
          },
        ],
      },
      {
        id: 'r-evidence',
        title: { zh: '二、关键发现', en: '2. Key findings' },
        fields: [
          {
            id: 'r-findings',
            label: { zh: '发现与证据', en: 'Findings and evidence' },
            hint: { zh: '每条发现写一句判断，再勾选支撑它的素材。不同来源说法不一致时分开写。', en: 'One judgment per finding; check the sources that support it. Split conflicting claims.' },
          },
          {
            id: 'r-counter',
            label: { zh: '反例或不同说法', en: 'Counterexamples and dissent' },
            hint: { zh: '主动记录与主流说法相反的材料；没有也写「未找到」，不要留空。', en: 'Record material that contradicts the common account. If none, write "none found".' },
          },
        ],
      },
      {
        id: 'r-closing',
        title: { zh: '三、结论与边界', en: '3. Conclusion and limits' },
        fields: [
          {
            id: 'r-conclusion',
            label: { zh: '初步结论', en: 'Tentative conclusion' },
            hint: { zh: '只写证据能支持的结论；推断要明确标成推断。', en: 'Write only what the evidence supports; label inferences as inferences.' },
          },
          {
            id: 'r-open',
            label: { zh: '待确认问题', en: 'Open questions' },
            hint: { zh: '还缺什么证据、需要问谁、下一步怎么验证。', en: 'What evidence is missing, who to ask, and how to verify next.' },
          },
        ],
      },
    ],
  },
  {
    id: 'reading',
    name: { zh: '读书笔记', en: 'Reading notes' },
    desc: { zh: '把读过的多篇材料整理成自己的判断', en: 'Turn several readings into your own judgment' },
    sections: [
      {
        id: 'b-base',
        title: { zh: '一、阅读信息', en: '1. Reading context' },
        fields: [
          {
            id: 'b-info',
            label: { zh: '材料与来源', en: 'Materials' },
            hint: { zh: '这几篇材料分别是什么？记标题、作者与出处即可。', en: 'What are these pieces? Record title, author, and publication.' },
          },
          {
            id: 'b-purpose',
            label: { zh: '阅读目的', en: 'Why you read them' },
            hint: { zh: '你带着什么问题读？读完要拿它做什么？', en: 'What question did you bring, and what will you use it for?' },
          },
        ],
      },
      {
        id: 'b-core',
        title: { zh: '二、核心观点', en: '2. Core ideas' },
        fields: [
          {
            id: 'b-claims',
            label: { zh: '作者主张', en: 'Author’s claims' },
            hint: { zh: '用你自己的话复述作者的核心论点，不要整段摘录。', en: 'Restate the core argument in your own words; avoid long quotes.' },
          },
          {
            id: 'b-quotes',
            label: { zh: '关键摘录', en: 'Key passages' },
            hint: { zh: '只留真正需要原文的句子，勾选它来自哪篇素材。', en: 'Keep only passages you must quote verbatim and check their source.' },
          },
        ],
      },
      {
        id: 'b-judge',
        title: { zh: '三、我的判断', en: '3. My assessment' },
        fields: [
          {
            id: 'b-agree',
            label: { zh: '赞同与可用之处', en: 'What holds up' },
            hint: { zh: '哪些观点经得起推敲，能用到你当前的工作里？', en: 'Which claims hold up and can be used in your current work?' },
          },
          {
            id: 'b-doubt',
            label: { zh: '存疑与不适用', en: 'Doubts and limits' },
            hint: { zh: '哪些论证缺证据、样本偏窄，或在你的场景下不成立？', en: 'Where is evidence thin, the sample narrow, or the claim inapplicable?' },
          },
        ],
      },
    ],
  },
  {
    id: 'meeting',
    name: { zh: '会议纪要', en: 'Meeting notes' },
    desc: { zh: '把会前材料与会中结论收进同一份纪要', en: 'Collect pre-reads and decisions in one record' },
    sections: [
      {
        id: 'm-base',
        title: { zh: '一、会议信息', en: '1. Meeting details' },
        fields: [
          {
            id: 'm-topic',
            label: { zh: '会议主题', en: 'Topic' },
            hint: { zh: '这次会议要解决什么，不是议程标题的复制。', en: 'What this meeting is meant to resolve, not a copied agenda title.' },
          },
          {
            id: 'm-meta',
            label: { zh: '时间、地点与参会人', en: 'Time, place, attendees' },
            hint: { zh: '按你的记录习惯填写；缺项写「未记录」。', en: 'Fill as you see fit; write "not recorded" for missing items.' },
          },
        ],
      },
      {
        id: 'm-body',
        title: { zh: '二、讨论与结论', en: '2. Discussion and decisions' },
        fields: [
          {
            id: 'm-agenda',
            label: { zh: '议题与讨论要点', en: 'Agenda and discussion' },
            hint: { zh: '每个议题一段；会前材料可用勾选来源附上。', en: 'One paragraph per topic; attach pre-reads as checked sources.' },
          },
          {
            id: 'm-decisions',
            label: { zh: '已定事项', en: 'Decisions' },
            hint: { zh: '只写已经明确的决定；模糊共识放到下面的待决项。', en: 'Only settled decisions; vague consensus belongs in open items.' },
          },
          {
            id: 'm-conflicts',
            label: { zh: '分歧与待决', en: 'Disagreements and open items' },
            hint: { zh: '谁赞成、谁反对、卡在哪里；没有分歧写「无」。', en: 'Who argued what and what is blocked; write "none" if none.' },
          },
        ],
      },
      {
        id: 'm-follow',
        title: { zh: '三、行动项', en: '3. Action items' },
        fields: [
          {
            id: 'm-actions',
            label: { zh: '任务与负责人', en: 'Tasks and owners' },
            hint: { zh: '一条任务一个负责人；没定负责人的写「待定」。', en: 'One owner per task; write "TBD" if undecided.' },
          },
          {
            id: 'm-deadlines',
            label: { zh: '截止与检查方式', en: 'Deadlines and check-in' },
            hint: { zh: '什么时候交、由谁验收、下次什么时候同步。', en: 'When it is due, who reviews it, and when to sync next.' },
          },
        ],
      },
    ],
  },
  {
    id: 'compete',
    name: { zh: '竞品简报', en: 'Competitor brief' },
    desc: { zh: '把散落的产品页整理成可交接的对比', en: 'Turn scattered product pages into a handoff-ready brief' },
    sections: [
      {
        id: 'c-base',
        title: { zh: '一、对象概览', en: '1. Subjects' },
        fields: [
          {
            id: 'c-subject',
            label: { zh: '竞品与定位', en: 'Products and positioning' },
            hint: { zh: '每个竞品一句话说清它服务谁、解决什么。', en: 'One line per product: whom it serves and what it solves.' },
          },
          {
            id: 'c-sources',
            label: { zh: '信息来源', en: 'Sources' },
            hint: { zh: '官网、定价页、评测各来自哪里；注意厂商自述的偏向。', en: 'Which pages are official, pricing, or third-party; note vendor bias.' },
          },
        ],
      },
      {
        id: 'c-compare',
        title: { zh: '二、对比维度', en: '2. Comparison' },
        fields: [
          {
            id: 'c-features',
            label: { zh: '功能与体验', en: 'Features and experience' },
            hint: { zh: '只比较你实际看到的功能，不要照搬宣传语。', en: 'Compare what you actually observed, not marketing copy.' },
          },
          {
            id: 'c-price',
            label: { zh: '定价与限制', en: 'Pricing and limits' },
            hint: { zh: '记录价格、免费额度、账号与平台限制，并注明查看日期。', en: 'Record price, free quota, account and platform limits, with the date seen.' },
          },
          {
            id: 'c-limits',
            label: { zh: '共同短板', en: 'Shared weaknesses' },
            hint: { zh: '所有竞品都没做好的地方，往往才是机会。', en: 'What every product misses is often the real opportunity.' },
          },
        ],
      },
      {
        id: 'c-close',
        title: { zh: '三、判断', en: '3. Assessment' },
        fields: [
          {
            id: 'c-opportunity',
            label: { zh: '我们的机会', en: 'Our opening' },
            hint: { zh: '如果进入这个方向，最值得占的一个位置是什么？', en: 'If we enter, which single position is worth occupying?' },
          },
          {
            id: 'c-risks',
            label: { zh: '风险与不确定', en: 'Risks and unknowns' },
            hint: { zh: '哪些判断证据不足，哪些平台或成本风险尚未验证。', en: 'Which judgments are thin, and which platform or cost risks are untested.' },
          },
        ],
      },
    ],
  },
];

export const DEFAULT_TEMPLATE_ID = TEMPLATES[0].id;

export function getTemplate(id: string): ReportTemplate {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function templateFields(tpl: ReportTemplate): TemplateField[] {
  return tpl.sections.flatMap((s) => s.fields);
}

export function templateList(lang: Lang): Array<{ id: string; name: string; desc: string }> {
  return TEMPLATES.map((t) => ({ id: t.id, name: t.name[lang], desc: t.desc[lang] }));
}

export function l10n(value: L10n, lang: Lang): string {
  return value[lang];
}
