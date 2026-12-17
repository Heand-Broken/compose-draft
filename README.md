# Compose Draft / 拾稿

把多个网页的正文采集成素材卡片，按中文模板填成一份结构化报告的浏览器扩展。**第三系列「拾 Compose」第二款**。

**一句话**：采集网页 → 选模板 → 自己填字段并勾选来源 → 导出带目录、引用编号与来源清单的报告——全程在本机完成。

---

## 与拾文 Extract Compose 的边界

- **拾文**：自由编排全文，输出通用文稿（带目录与来源的文章）。
- **拾稿**：按固定模板填字段，输出有规定结构的交付物（调研报告 / 读书笔记 / 会议纪要 / 竞品简报）。

拾文回答"我想把这些文章合成一篇"；拾稿回答"我要交一份符合格式的报告"。两者共享采集层，但交付物不同。

## 与竞品的差别

多源汇编已有大量产品，但普遍走账号 + 积分 + 云端 AI 路线；本地优先的证据包工具（如 Redline、SourceTrail）功能完整却以英文场景为主。拾稿的切口是：

- **中文模板 + 字段级来源**：四套中文模板，每个字段可单独勾选支撑素材，导出时按卡片顺序编号
- **不生成内容**：模板只给结构和填写提示；未填字段明确标为"待补充"，不猜测、不摘要、不排名
- **零账号、零后端、正文不上传**：读取、填充、汇编全在本机

注：该细分市场用户量普遍很小，属于"差异化明确、需求待验证"型产品。

## 功能

- **正文提取**：复用 Shelf 验证过的 Readability + 白名单清洗；选中文本也可采集；无正文时回退 DOM 清理
- **素材库**：卡片排序、重命名、启用/停用、按 URL 去重；移除素材时同步清理字段引用
- **四套模板**：调研报告（背景/发现/结论边界）、读书笔记（材料/观点/判断）、会议纪要（信息/讨论/行动项）、竞品简报（对象/对比/判断），共 24 个字段，每个字段带中文填写提示
- **模板切换不丢数据**：字段 ID 全局唯一，切换模板后其它模板已填内容原样保留
- **汇编**：自动目录（章节锚点）、待补充标记、字段级引用编号、来源清单（标题/站点/采集日期）；可开关目录与来源
- **导出**：Markdown（.md）与 HTML（自带样式、可打印为 PDF）；可复制 Markdown
- **本地持久化**：草稿和素材存 `chrome.storage.local`；内存状态为唯一真源，单向写回，避免防抖与勾选互相覆盖

## 权限设计（审核友好）

| 权限 | 用途 |
|---|---|
| `activeTab` `scripting` | 点击采集时只读注入，读取当前页正文与元信息 |
| `storage` | 存素材卡与报告草稿 |
| `downloads` | 保存 .md / .html |
| `contextMenus` | 右键采集选中文字 |

另有 `sidePanel` / `tabs` 用于打开侧栏。**零 host 权限、零可选权限**——不 fetch 任何页面，不上传任何内容。

## 快捷键与 ID

- 快捷键：**Alt+Shift+D**
- Firefox ID：`compose-draft@localfirst.dev`

## 开发

```bash
npm install
npm run typecheck        # tsc 严格模式
npm run build:all        # Chrome + Firefox 双产物
node build.mjs --out=dist-opera --no-minify   # Opera 未压缩产物
npm run pack             # 四渠道 zip
node scripts/pack-source.mjs                  # 源码包
node scripts/make-icons.mjs                   # 纯代码绘制图标
node scripts/make-store-shots.mjs             # 四张商店宣传图
node scripts/verify-preview.mjs               # 预览主链路自动验证（需本机 Chrome）
```

预览：`python -m http.server 9361` 后访问 `preview/index.html`；`?view=preview` 跑采集→汇编预览全链路，`?lang=zh` 切中文，`?ads=0` 关赞助位。

## 目录

- `src/reader.ts` — 注入脚本，只读抓取页面 HTML 原文与元信息
- `src/lib/article.ts` — Readability 正文解析 + 清洗 + Markdown 转换
- `src/lib/templates.ts` — 四套模板与 24 个字段定义（中英双语，只给结构不生成内容）
- `src/lib/store.ts` — 素材卡与草稿持久化、去重、排序、字段引用清理
- `src/lib/composer.ts` — 结构化汇编：目录锚点、待补充标记、引用编号、Markdown/HTML 生成
- `src/views/list.ts` — 写稿 / 素材 / 预览三页主界面

## 明确不做

- 不做 AI 摘要、分类、排序或自动填写（需上传正文，违背本地优先）
- 不做账号、云同步、跨设备
- 不做 PDF 直出（HTML 打印即可覆盖）
- 不替用户下结论：所有字段必须本人填写

## 发布状态

四渠道包 + 源码包 + 四张商店图齐备；已纳入 `release-kit/` 作为第十一款发布材料。商店上传需账号持有人登录。
