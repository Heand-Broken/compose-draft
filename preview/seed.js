(function () {
  const q = new URLSearchParams(location.search);
  const theme = q.get('theme') || 'light';
  const lang = q.get('lang') || 'en';
  const view = q.get('view') || 'list';

  chrome.storage.local.set({ settings: {
    theme, showAds: q.get('ads') !== '0', locale: lang,
  }});

  // 三篇示例正文页（HTML 片段），模拟 Readability 解析后的页面原文
  const pages = [
    {
      title: 'The Case for Local-First Software',
      url: 'https://example.com/local-first',
      canonical: 'https://example.com/local-first',
      siteName: 'Example Journal',
      byline: 'A. Developer',
      excerpt: 'Why software should keep your data on your device.',
      lang: 'en',
      html: `<html><head><title>The Case for Local-First Software</title><base href="https://example.com/local-first"></head><body><article><h1>The Case for Local-First Software</h1><p>Local-first software keeps the primary copy of your data on your own device. The network becomes an optional enhancement rather than a requirement.</p><p>This shift changes the trust model. When your data never leaves the machine, privacy is a property of the architecture, not a promise in a policy page.</p><h2>What it enables</h2><ul><li>Offline-first workflows that never block</li><li>Instant search over data already on disk</li><li>Export that is genuinely portable</li></ul><p>The tradeoff is synchronization: when you do want multiple devices, you must design it explicitly. That cost is worth paying for the clarity it buys.</p></article></body></html>`,
    },
    {
      title: 'Designing Calm Interfaces',
      url: 'https://notes.example.org/calm-interfaces',
      canonical: 'https://notes.example.org/calm-interfaces',
      siteName: 'Notes',
      byline: 'M. Reader',
      excerpt: 'Interfaces should inform, not interrupt.',
      lang: 'en',
      html: `<html><head><title>Designing Calm Interfaces</title><base href="https://notes.example.org/calm-interfaces"></head><body><main><h1>Designing Calm Interfaces</h1><p>A calm interface conveys information without demanding attention. It waits until you need it, then gets out of the way.</p><p>Color is a scarce resource. Reserve accent colors for state changes that matter, and let typography carry the hierarchy instead.</p><h2>Practical rules</h2><ol><li>Prefer whitespace over borders</li><li>Animate only what changes meaning</li><li>Never use motion for decoration alone</li></ol><p>The result is software that feels quiet even when it is doing a great deal.</p></main></body></html>`,
    },
    {
      title: '批量采集与本地编排',
      url: 'https://zh.example.net/compose',
      canonical: 'https://zh.example.net/compose',
      siteName: '中文示例',
      byline: '拾文示例',
      excerpt: '把多篇文章汇编成一份可交付文档。',
      lang: 'zh-CN',
      html: `<html><head><title>批量采集与本地编排</title><base href="https://zh.example.net/compose"></head><body><article><h1>批量采集与本地编排</h1><p>研究工作中常常需要阅读大量网页，然后把要点整理成一份文档。手动复制粘贴既慢又容易出错。</p><p>本地编排的思路是：先把每篇文章的正文采集成独立的稿件卡片，确认无误后再把它们拼成一份带目录和来源链接的文稿。</p><h2>为什么在本地完成</h2><p>正文不需要上传到任何服务器。所有解析和汇编都在浏览器里完成，既保护隐私，也让整个过程可以离线进行。</p></article></body></html>`,
    },
  ];

  let idx = 0;
  window.__MOCK_READ__ = (selectionOnly) => {
    const p = pages[idx % pages.length];
    idx++;
    return {
      ok: true,
      html: p.html,
      title: p.title,
      url: p.url + (idx > pages.length ? '?dup=1' : ''),
      canonical: p.canonical,
      siteName: p.siteName,
      byline: p.byline,
      excerpt: p.excerpt,
      lang: p.lang,
      selection: selectionOnly ? '这是一段选中的文字，用来模拟右键采集选中文本的场景。' : '',
      at: Date.now(),
    };
  };

  const waitFor = (fn, cb, tries = 120) => {
    let n = 0;
    const timer = setInterval(() => {
      const hit = fn();
      if (hit) { clearInterval(timer); cb(hit); }
      else if (++n > tries) { clearInterval(timer); document.body.dataset.ready = 'timeout'; }
    }, 100);
  };

  function captureOne(cb) {
    const btn = document.querySelector('#capture-btn');
    if (!btn) return cb();
    btn.click();
    waitFor(() => document.querySelectorAll('.clip-card').length >= 1, () => cb(), 40);
  }

  waitFor(() => document.querySelector('.tab[data-view]'), () => {
    document.documentElement.dataset.theme = theme;
    if (view === 'settings') {
      const btn = document.querySelector('.tab[data-view="settings"]');
      if (btn) btn.click();
      document.body.dataset.ready = '1';
      return;
    }
    if (view === 'draft') {
      waitFor(() => document.querySelector('#capture-btn'), () => {
        captureOne(() => {
          const waitCount = (n, cb2) => {
            const cur = document.querySelectorAll('.clip-card').length;
            if (cur >= n) return cb2();
            captureOne(() => waitCount(n, cb2));
          };
          waitCount(3, () => {
            const draftTab = document.querySelector('[data-pane="draft"]');
            if (draftTab) draftTab.click();
            waitFor(() => document.querySelector('[data-note]'), () => {
              document.body.dataset.ready = '1';
            }, 30);
          });
        });
      }, 40);
      return;
    }
    if (view === 'preview') {
      waitFor(() => document.querySelector('#capture-btn'), () => {
        captureOne(() => {
          const waitCount = (n, cb2) => {
            const cur = document.querySelectorAll('.clip-card').length;
            if (cur >= n) return cb2();
            captureOne(() => waitCount(n, cb2));
          };
          waitCount(3, () => {
            const draftTab = document.querySelector('[data-pane="draft"]');
            if (draftTab) draftTab.click();
            waitFor(() => document.querySelector('[data-act="preview"]'), () => {
              const fill = (id, text) => {
                const el = document.querySelector('[data-note="' + id + '"]');
                if (!el) return;
                const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
                setter.call(el, text);
                el.dispatchEvent(new Event('input', { bubbles: true }));
              };
              fill('r-background', 'Local-first tools keep the primary copy of data on your own device. The network becomes optional.');
              fill('r-findings', 'All three sources agree: extraction and assembly happen in the browser, and text is never uploaded.');
              const bind = document.querySelector('[data-bind="r-findings"]');
              if (bind) bind.click();
              setTimeout(() => {
                const pv = document.querySelector('[data-act="preview"]');
                if (pv) pv.click();
                waitFor(() => document.querySelector('#md-preview'), () => {
                  document.body.dataset.ready = '1';
                }, 30);
              }, 520);
            }, 40);
          });
        });
      }, 40);
      return;
    }
    // 默认：采集三篇
    waitFor(() => document.querySelector('#capture-btn'), () => {
      captureOne(() => {
        const waitCount = (n, cb2) => {
          const cur = document.querySelectorAll('.clip-card').length;
          if (cur >= n) return cb2();
          captureOne(() => waitCount(n, cb2));
        };
        waitCount(3, () => { document.body.dataset.ready = '1'; });
      });
    }, 40);
  });
})();
