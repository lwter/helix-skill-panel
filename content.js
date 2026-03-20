/**
 * Helix Skill Hub 联动搜索 - Content Script
 */

let debounceTimer = null;
const DEBOUNCE_DELAY = 500;

// 触发搜索 - 打开侧边栏并搜索
function triggerSearch(keyword) {
  if (!chrome.runtime?.id) {
    console.log('[HelixSkill] 扩展上下文无效，跳过');
    return;
  }
  console.log('[HelixSkill] 触发搜索:', keyword);
  try {
    chrome.runtime.sendMessage({
      type: 'OPEN_PANEL_SEARCH',
      keyword: keyword
    }, (resp) => {
      // 忽略连接错误
      if (chrome.runtime.lastError?.message?.includes('Could not')) {
        return;
      }
      if (chrome.runtime.lastError) {
        console.log('[HelixSkill] 发送跳过:', chrome.runtime.lastError.message);
      }
    });
  } catch (e) {
    console.log('[HelixSkill] 发送异常跳过');
  }
}

// 绑定输入框
function bindInput(input) {
  if (input._helixBound) return;
  input._helixBound = true;
  
  console.log('[HelixSkill] 已绑定输入框:', input.outerHTML.substring(0, 100));
  
  input.addEventListener('input', () => {
    const keyword = input.value.trim();
    clearTimeout(debounceTimer);
    if (!keyword) return;
    debounceTimer = setTimeout(() => triggerSearch(keyword), DEBOUNCE_DELAY);
  });
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(debounceTimer);
      const keyword = input.value.trim();
      if (keyword) triggerSearch(keyword);
    }
  });
}

// 初始化
function init() {
  const selector = 'input[data-slot="input"]';
  
  function tryBind() {
    const input = document.querySelector(selector);
    if (input) {
      console.log('[HelixSkill] 找到输入框');
      bindInput(input);
    } else {
      console.log('[HelixSkill] 未找到输入框，等待中...');
      const observer = new MutationObserver(() => {
        const input = document.querySelector(selector);
        if (input) {
          console.log('[HelixSkill] 发现输入框');
          bindInput(input);
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }
  
  // 立即尝试绑定
  tryBind();
  
  // 监听 URL 变化（SPA 页面）
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      console.log('[HelixSkill] URL 变化，重新绑定');
      tryBind();
    }
  }).observe(document.body, { childList: true, subtree: true });
  
  console.log('[HelixSkill] content.js 已启动');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
