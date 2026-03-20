/**
 * Helix → SkillHub 联动搜索 - Background Service Worker
 */

const API_BASE = 'https://lightmake.site';

// 点击扩展图标打开侧边栏
chrome.action.onClicked.addListener(async (tab) => {
  console.log('[HelixSkill] 图标被点击');
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (e) {
    console.error('[HelixSkill] 侧边栏打开失败:', e.message);
  }
});

// 消息处理
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log('[HelixSkill] 收到消息:', msg.type, msg.keyword || '');
  
  if (msg.type === 'OPEN_PANEL_SEARCH') {
    const keyword = msg.keyword;
    const tabId = sender.tab?.id;
    
    // 打开侧边面板（添加错误处理）
    (async () => {
      try {
        if (tabId) {
          await chrome.sidePanel.open({ tabId });
        } else {
          await chrome.sidePanel.open({});
        }
        console.log('[HelixSkill] 侧边栏已打开');
      } catch (e) {
        console.log('[HelixSkill] 侧边栏打开跳过:', e.message);
      }
    })();
    
    // 执行搜索
    doSearch(keyword);
    
    sendResponse({ ok: true });
    return true;
  }
  
  if (msg.type === 'MANUAL_SEARCH') {
    doSearch(msg.keyword, 1);
    sendResponse({ ok: true });
    return true;
  }
  
  if (msg.type === 'PAGE_SEARCH') {
    doSearch(msg.keyword, msg.page);
    sendResponse({ ok: true });
    return true;
  }
  
  if (msg.type === 'INSTALL_TO_HELIX') {
    handleInstallToHelix(msg.item);
    sendResponse({ ok: true });
    return true;
  }
});

async function doSearch(keyword, page = 1) {
  // 通知面板开始搜索
  chrome.runtime.sendMessage({ type: 'SEARCH_START', keyword, page }).catch(() => {});
  
  try {
    const apiUrl = `${API_BASE}/api/skills?page=${page}&pageSize=24&sortBy=score&order=desc&keyword=${encodeURIComponent(keyword)}`;
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data = await response.json();
    const total = data?.data?.total || 0;
    const items = parseResults(data);
    
    // 发送结果到面板
    if (items.length > 0) {
      chrome.runtime.sendMessage({ type: 'SEARCH_DONE', items, total, page, keyword }).catch(() => {});
    } else {
      chrome.runtime.sendMessage({ type: 'SEARCH_EMPTY', total: 0 }).catch(() => {});
    }
    
  } catch (err) {
    console.error('[HelixSkill] 搜索失败:', err);
    chrome.runtime.sendMessage({ type: 'SEARCH_ERROR', error: err.message }).catch(() => {});
  }
}

function parseResults(data) {
  const skills = data?.data?.skills;
  if (!Array.isArray(skills)) return [];
  
  return skills.map((skill) => ({
    title: skill.name || skill.slug,
    slug: skill.slug,
    repo: skill.ownerName,
    description: skill.description_zh || skill.description,
    installs: formatNumber(skill.installs),
    downloads: formatNumber(skill.downloads),
    stars: formatNumber(skill.stars),
    version: skill.version,
    icon: skill.icon,
    url: `${API_BASE}/skills/${skill.slug}`,
    homepage: skill.homepage || '',
    downloadUrl: `https://wry-manatee-359.convex.site/api/v1/download?slug=${skill.slug}`
  }));
}

function formatNumber(num) {
  if (!num && num !== 0) return '';
  if (num >= 10000) return (num / 10000).toFixed(1) + '万';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return String(num);
}

// 安装到 Helix
async function handleInstallToHelix(item) {
  console.log('[HelixSkill] 开始安装到 Helix:', item.slug);
  
  try {
    const helixUrl = 'https://bot.helix.qq.com/bot/skill/create';
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const tabId = tab.id;
    
    // 1. 跳转页面
    await chrome.tabs.update(tabId, { url: helixUrl });
    console.log('[HelixSkill] 已跳转 Helix 页面');
    
    // 2. 页面加载完成后执行脚本（用 tabs.onUpdated 监听）
    const onTabUpdated = (tabId, info) => {
      if (info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(onTabUpdated);
        console.log('[HelixSkill] 页面加载完成');
        // 立即执行，由 fillHelixForm 内部轮询检查 DOM
        chrome.scripting.executeScript({
          target: { tabId },
          func: fillHelixForm,
          args: [item]
        });
      }
    };
    chrome.tabs.onUpdated.addListener(onTabUpdated);
    
    // 3. 立即返回，不等待下载
    setTimeout(() => {
      chrome.downloads.download({
        url: item.downloadUrl,
        filename: `${item.slug}.zip`,
        saveAs: false
      }).then(id => console.log('[HelixSkill] 下载开始 id:', id))
        .catch(err => console.log('[HelixSkill] 下载失败:', err));
    }, 500);
    
  } catch (err) {
    console.error('[HelixSkill] 安装到 Helix 失败:', err);
  }
}

// 在 Helix 创建页面填写表单
function fillHelixForm(item) {
  console.log('[HelixSkill] 开始填写表单, item:', item.slug);
  
  // 轮询检查元素并点击
  function tryFill() {
    const uploadTab = document.querySelector('[id$="-trigger-upload"]');
    const createTab = document.querySelector('[id$="-trigger-create"]');
    const nameInput = document.getElementById('skill-name');
    
    console.log('[HelixSkill] 检查元素: uploadTab=', uploadTab?.id, 'nameInput=', nameInput ? '有' : '无');
    
    if (!uploadTab || !nameInput) {
      setTimeout(tryFill, 200);
      return;
    }
    
    // 1. 先把创建 tab 设为未选中
    if (createTab) {
      createTab.setAttribute('aria-selected', 'false');
      createTab.setAttribute('data-state', 'inactive');
    }
    
    // 2. 设置上传 tab 为选中状态
    uploadTab.setAttribute('aria-selected', 'true');
    uploadTab.setAttribute('data-state', 'active');
    
    // 3. 模拟完整点击事件
    console.log('[HelixSkill] 点击上传 tab:', uploadTab.id);
    uploadTab.focus();
    uploadTab.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    uploadTab.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    uploadTab.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    uploadTab.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    uploadTab.click();
    
    // 4. 触发键盘事件（有些框架需要）
    uploadTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    uploadTab.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    
    // 4. 等待切换后填写
    setTimeout(() => {
      nameInput.value = item.slug;
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      nameInput.dispatchEvent(new Event('change', { bubbles: true }));
      console.log('[HelixSkill] 已填写名称:', item.slug);
      
      const descInput = document.getElementById('skill-description');
      if (descInput) {
        descInput.value = item.description || '';
        descInput.dispatchEvent(new Event('input', { bubbles: true }));
        descInput.dispatchEvent(new Event('change', { bubbles: true }));
        console.log('[HelixSkill] 已填写描述');
      }
    }, 300);
  }
  
  // 初始等待后开始轮询
  setTimeout(tryFill, 800);
}
