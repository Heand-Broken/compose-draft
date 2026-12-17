declare const __FIREFOX__: boolean;

/** Firefox 没有 sidePanel API，用 sidebarAction 兜底；与 Shelf 系列保持一致。 */
function initSidebar(): void {
  if (__FIREFOX__) return;
  try {
    chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  } catch {
    /* 旧版本不支持时忽略 */
  }
}

/** 右键菜单：把选中文字采集进文稿。仅在安装时创建一次。 */
function initContextMenu(): void {
  try {
    chrome.contextMenus?.create({
      id: 'capture-selection',
      title: '采集到拾稿素材库',
      contexts: ['selection', 'page'],
    });
  } catch {
    /* 已存在或不支持时忽略 */
  }
}

chrome.runtime.onInstalled.addListener(() => {
  initSidebar();
  initContextMenu();
});
chrome.runtime.onStartup.addListener(() => {
  initSidebar();
  initContextMenu();
});

chrome.contextMenus?.onClicked.addListener((info) => {
  if (info.menuItemId !== 'capture-selection') return;
  void (async () => {
    try {
      // 打开侧栏，让视图收到消息后执行采集
      if (__FIREFOX__) {
        const g = globalThis as unknown as { browser?: { sidebarAction?: { open?: () => Promise<void> } } };
        await g.browser?.sidebarAction?.open?.();
      } else {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        if (tab?.id !== undefined) await chrome.sidePanel.open({ tabId: tab.id });
      }
      await chrome.runtime.sendMessage({ action: 'capture-selection' }).catch(() => {});
    } catch {
      /* 忽略 */
    }
  })();
});

if (__FIREFOX__) {
  try {
    chrome.action.onClicked.addListener(() => {
      const g = globalThis as unknown as { browser?: { sidebarAction?: { open?: () => Promise<void> } } };
      g.browser?.sidebarAction?.open?.().catch(() => {});
    });
  } catch {
    /* 不支持时忽略 */
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'open-panel') return;
  if (__FIREFOX__) {
    const g = globalThis as unknown as { browser?: { sidebarAction?: { open?: () => Promise<void> } } };
    void g.browser?.sidebarAction?.open?.().catch(() => {});
    return;
  }
  void (async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab?.id !== undefined) await chrome.sidePanel.open({ tabId: tab.id });
    } catch {
      /* 快捷键在非用户手势场景可能失败，忽略 */
    }
  })();
});
