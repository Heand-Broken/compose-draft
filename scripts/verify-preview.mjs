/**
 * 预览主链路验证（Chrome CDP，无第三方依赖）。
 * 跑通：采集三页 → 切模板写稿 → 填字段 → 绑定来源 → 汇编预览 → 导出 .md/.html。
 * 用法：node scripts/verify-preview.mjs
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const root = process.cwd();
const PORT = 9381;
const TYPES = {
  '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8', '.png': 'image/png', '.json': 'application/json',
};

const server = createServer(async (req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  try {
    const buf = await readFile(path.join(root, p));
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const child = spawn(CHROME, [
  '--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT + 1}`,
  `--user-data-dir=${path.join(root, '..', '.shots', 'profile-draft-verify')}`,
  '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

async function waitHttp(url, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url); if (r.ok) return r.json(); } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error('CDP not ready');
}

function connect(url) {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    const pending = new Map();
    let seq = 0;
    ws.onopen = () => resolve({
      send(method, params = {}) {
        const id = ++seq;
        ws.send(JSON.stringify({ id, method, params }));
        return new Promise((res, rej) => pending.set(id, { res, rej }));
      },
    });
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id); pending.delete(msg.id);
        if (msg.error) p.rej(new Error(JSON.stringify(msg.error))); else p.res(msg.result);
      }
    };
  });
}

let browser;
try {
  const version = await waitHttp(`http://127.0.0.1:${PORT + 1}/json/version`);
  const target = await (await fetch(`http://127.0.0.1:${PORT + 1}/json/new?about:blank`, { method: 'PUT' })).json();
  const page = await connect(target.webSocketDebuggerUrl);
  await page.send('Runtime.enable');
  await page.send('Page.enable');
  await page.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/preview/index.html?lang=zh&ads=0` });
  await sleep(600);

  const evaluate = async (expression) => {
    const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const waitFor = async (expression, label, tries = 100) => {
    for (let i = 0; i < tries; i++) {
      if (await evaluate(expression)) return;
      await sleep(100);
    }
    throw new Error(`timeout: ${label}`);
  };

  await waitFor(`!!document.body && document.body.dataset.ready === '1'`, 'seed capture 3 pages');
  const captured = await evaluate(`document.querySelectorAll('.clip-card').length`);

  await evaluate(`document.querySelector('[data-pane="draft"]').click()`);
  await waitFor(`!!document.querySelector('[data-note]')`, 'draft pane');
  const templateCount = await evaluate(`document.querySelectorAll('[data-act="template"]').length`);

  // 切到竞品简报模板，验证模板切换保留字段数据
  await evaluate(`document.querySelector('[data-tpl="compete"]').click()`);
  await waitFor(`!!document.querySelector('[data-note="c-opportunity"]')`, 'compete template');
  const switchedLabel = await evaluate(`document.querySelector('[data-note="c-opportunity"]').closest('.tpl-field').querySelector('.tpl-field-label').textContent`);

  // 填写字段并绑定来源
  await evaluate(`(() => {
    const el = document.querySelector('[data-note="c-opportunity"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(el, '本地填写：零账号与字段级来源是可占位置。');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return el.value;
  })()`);
  await evaluate(`document.querySelector('[data-bind="c-opportunity"]').click()`);
  await sleep(700);

  const summary = await evaluate(`document.querySelector('[data-bind-box="c-opportunity"] summary').textContent`);
  const progress = await evaluate(`document.querySelector('#progress').textContent`);

  await evaluate(`document.querySelector('[data-act="preview"]').click()`);
  await waitFor(`!!document.querySelector('#md-preview')`, 'preview pane');
  const md = await evaluate(`document.querySelector('#md-preview').textContent`);

  const checks = {
    capturedThree: captured === 3,
    fourTemplates: templateCount === 4,
    templateSwitched: switchedLabel.includes('我们的机会'),
    sourceBound: summary.includes('1'),
    progressUpdated: /1\/\d/.test(progress),
    heading: md.includes('# 未命名报告'),
    templateName: md.includes('模板：竞品简报'),
    sectionToc: md.includes('- [一、对象概览](#c-base)') && md.includes('- [三、判断](#c-close)'),
    fieldWritten: md.includes('本地填写：零账号与字段级来源是可占位置。'),
    citation: md.includes('> 来源：[1]'),
    pendingMarked: md.includes('*待补充*'),
    sourceList: md.includes('## 来源') && md.includes('[1] [') && md.includes('采集于'),
  };

  // 导出 Markdown 与 HTML（预览环境把下载记录到 window.__PREVIEW_DOWNLOADS__）
  await evaluate(`document.querySelector('[data-act="export-md"]').click()`);
  await sleep(250);
  await evaluate(`document.querySelector('[data-act="back"]').click()`);
  await waitFor(`!!document.querySelector('[data-act="export-html"]')`, 'back to draft');
  await evaluate(`document.querySelector('[data-act="export-html"]').click()`);
  await sleep(250);
  const downloads = await evaluate(`window.__PREVIEW_DOWNLOADS__.map(d => d.filename)`);
  checks.exportMd = downloads.some((f) => f.endsWith('.md'));
  checks.exportHtml = downloads.some((f) => f.endsWith('.html'));

  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  console.log(JSON.stringify({
    captured, templateCount, switchedLabel, summary, progress,
    downloads, checks, failed, result: failed.length ? 'FAIL' : 'PASS',
  }, null, 2));

  browser = await connect(version.webSocketDebuggerUrl);
  await browser.send('Browser.close').catch(() => {});
  if (failed.length) process.exitCode = 1;
} finally {
  child.kill();
  server.close();
}
