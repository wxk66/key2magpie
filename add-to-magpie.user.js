// ==UserScript==
// @name         Sub2API / NewAPI 添加到 Magpie
// @namespace    local.add-to-magpie
// @version      1.2.0
// @description  在 Sub2API / NewAPI 的每个 API Key 行添加 Magpie 导入按钮
// @match        http://*/*
// @match        https://*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const BUTTON_MARK = 'data-add-to-magpie-row-button';
  const FULL_KEY_PATTERN = /\bsk-[A-Za-z0-9_-]{8,}\b/g;
  const MASKED_KEY_PATTERN = /\bsk-[^\s"'<>]*(?:\*+|•+|…+|\.{3,}|·{2,})[^\s"'<>]*/i;
  const KEY_LABEL_PATTERN = /api\s*key|api\s*密钥|密钥|令牌|token/i;
  const KEY_PAGE_PATTERN = /(?:api[-_\s]?keys?|tokens?|credentials?|key[-_\s]?management)/i;
  const COPY_PATTERN = /copy|复制|拷贝|clipboard/i;

  function isVisible(element) {
    if (!(element instanceof HTMLElement)) return false;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' &&
      Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
  }

  function isSupportedPage() {
    const routeLooksLikeKeys = KEY_PAGE_PATTERN.test(location.pathname) || KEY_PAGE_PATTERN.test(document.title);
    if (routeLooksLikeKeys) return true;
    const headings = document.querySelectorAll('h1, h2, h3, h4, label, th, [role="columnheader"]');
    for (const heading of headings) {
      if (KEY_LABEL_PATTERN.test(heading.textContent || '')) return true;
    }
    return false;
  }

  function fullKeyFromText(text) {
    if (!text || MASKED_KEY_PATTERN.test(text)) return null;
    const match = String(text).match(FULL_KEY_PATTERN);
    return match ? match[0] : null;
  }

  function fullKeyFromElement(element) {
    const values = [
      element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement ? element.value : '',
      element.getAttribute?.('data-key') || '',
      element.getAttribute?.('data-token') || '',
      element.getAttribute?.('data-clipboard-text') || '',
      element.getAttribute?.('data-value') || '',
      element.getAttribute?.('title') || '',
      element.getAttribute?.('aria-label') || '',
    ];
    for (const value of values) {
      const key = fullKeyFromText(value);
      if (key) return key;
    }
    return null;
  }

  function rowForElement(element) {
    const directRow = element.closest('tr, [role="row"], li');
    if (directRow) return directRow;
    let current = element.parentElement;
    while (current && current !== document.body) {
      const text = current.innerText || '';
      if (text.length <= 1600 && current.querySelector('button, [role="button"], a')) return current;
      current = current.parentElement;
    }
    return element.parentElement;
  }

  function keyDisplayElements() {
    const result = [];
    for (const element of document.querySelectorAll('input, textarea, code, pre, td, [role="cell"], span, p, div')) {
      const text = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
        ? element.value : element.textContent || '';
      if (/\bsk-[A-Za-z0-9_*•·.…xX_-]{3,}\b/.test(text) &&
        (FULL_KEY_PATTERN.test(text) || MASKED_KEY_PATTERN.test(text))) {
        if (!isVisible(element)) {
          FULL_KEY_PATTERN.lastIndex = 0;
          continue;
        }
        const hasKeyDescendant = [...element.children].some((child) =>
          /\bsk-[A-Za-z0-9_*•·.…xX_-]{3,}\b/.test(child.textContent || ''));
        if (!hasKeyDescendant && !result.some((item) => item.contains(element))) result.push(element);
      }
      FULL_KEY_PATTERN.lastIndex = 0;
    }
    return result;
  }

  function copyButtonsInRow(row) {
    return [...row.querySelectorAll('button, [role="button"], a')].filter((button) => {
      if (button.hasAttribute(BUTTON_MARK)) return false;
      const description = [button.textContent, button.getAttribute('title'), button.getAttribute('aria-label')]
        .filter(Boolean).join(' ');
      return COPY_PATTERN.test(description);
    });
  }

  async function readCopiedKey(row) {
    let captured = null;
    let restoreWriteText = null;
    const captureCopy = (event) => {
      const text = event.clipboardData?.getData('text/plain');
      if (text) captured = text;
    };
    document.addEventListener('copy', captureCopy, true);
    // 兼容现代页面只调用 navigator.clipboard.writeText 的复制实现。
    try {
      const clipboard = navigator.clipboard;
      const originalWriteText = clipboard?.writeText;
      if (clipboard && originalWriteText) {
        clipboard.writeText = async (text) => {
          captured = text;
          return originalWriteText.call(clipboard, text);
        };
        restoreWriteText = () => { clipboard.writeText = originalWriteText; };
      }
    } catch {
      // 某些浏览器将 clipboard 属性设为只读，继续使用 copy 事件方案。
    }
    try {
      for (const copyButton of copyButtonsInRow(row)) {
        copyButton.click();
        await new Promise((resolve) => setTimeout(resolve, 80));
        const key = fullKeyFromText(captured);
        if (key) return key;
      }
      try {
        const clipboardText = await navigator.clipboard?.readText();
        const key = fullKeyFromText(clipboardText);
        if (key) return key;
      } catch {
        // 浏览器拒绝剪贴板读取时，交给按钮提示处理。
      }
    } finally {
      document.removeEventListener('copy', captureCopy, true);
      restoreWriteText?.();
    }
    return null;
  }

  function keyFromRow(row) {
    for (const element of row.querySelectorAll('input, textarea, [data-key], [data-token], [data-clipboard-text]')) {
      const key = fullKeyFromElement(element);
      if (key) return key;
    }
    return fullKeyFromText(row.innerText || '');
  }

  function findBaseUrl() {
    const candidates = [];
    for (const element of document.querySelectorAll('input, textarea, a')) {
      if (!isVisible(element)) continue;
      const value = element instanceof HTMLAnchorElement ? element.href : element.value;
      if (value) candidates.push(value);
    }
    candidates.push(document.body?.innerText || '');
    for (const text of candidates) {
      const urls = text.match(/https?:\/\/[^\s"'<>`]+/g) || [];
      for (const rawUrl of urls) {
        try {
          const url = new URL(rawUrl.replace(/[),.;，。；]+$/, ''));
          if (url.origin !== location.origin || !/\/v1(?:\/|$)/i.test(url.pathname)) continue;
          url.search = '';
          url.hash = '';
          url.pathname = url.pathname.replace(/\/+$/, '');
          return url.toString();
        } catch {
          // 忽略页面中的非 URL 文本。
        }
      }
    }
    return `${location.origin}/v1`;
  }

  function providerNameForRow(row) {
    const heading = row.querySelector('h1, h2, h3, h4, [data-name]');
    const headingValue = heading?.getAttribute('data-name') || heading?.textContent?.trim();
    if (headingValue) return headingValue.slice(0, 80);

    const firstCell = row.querySelector('td, [role="cell"]');
    const cellValue = firstCell?.innerText?.trim();
    if (cellValue && !/\bsk-/i.test(cellValue) && cellValue.length <= 80) return cellValue;

    return document.title.replace(/\s*[|｜-].*$/, '').trim().slice(0, 80) || location.hostname;
  }

  function createImportUrl(apiKey, row) {
    const params = new URLSearchParams({ name: providerNameForRow(row), chat: findBaseUrl(), key: apiKey });
    return `magpie://import?${params.toString()}`;
  }

  function setButtonMessage(button, message, color = '#b45309') {
    button.textContent = message;
    button.style.background = color;
    window.setTimeout(() => {
      if (button.isConnected) {
        button.textContent = '添加到 Magpie';
        button.style.background = '#276ef1';
      }
    }, 2600);
  }

  function addRowButton(row) {
    if (!row || row.querySelector(`[${BUTTON_MARK}]`)) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute(BUTTON_MARK, 'true');
    button.textContent = '添加到 Magpie';
    button.title = '将这一行的完整 API Key 和 /v1 地址导入 Magpie';
    Object.assign(button.style, {
      marginLeft: '8px', padding: '5px 9px', border: '0', borderRadius: '6px',
      background: '#276ef1', color: '#fff', font: '600 12px/1.2 system-ui, sans-serif',
      cursor: 'pointer', whiteSpace: 'nowrap', position: 'relative', zIndex: '2',
    });
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      button.disabled = true;
      button.textContent = '读取完整 Key…';
      let key = keyFromRow(row);
      if (!key) key = await readCopiedKey(row);
      button.disabled = false;
      if (!key) {
        setButtonMessage(button, '请先用原按钮复制完整 Key');
        return;
      }
      window.location.href = createImportUrl(key, row);
    });
    const actionCell = row.querySelector('td:last-child, [role="cell"]:last-child');
    (actionCell || row).append(button);
  }

  function scanRows() {
    if (!isSupportedPage()) return;
    const rows = new Set();
    for (const element of keyDisplayElements()) {
      const row = rowForElement(element);
      if (row) rows.add(row);
    }
    rows.forEach(addRowButton);
  }

  scanRows();
  let scanTimer = 0;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = window.setTimeout(() => {
      scanTimer = 0;
      scanRows();
    }, 120);
  }

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  window.addEventListener('hashchange', scheduleScan);
  window.addEventListener('popstate', scheduleScan);
})();
