/**
 * Helix → Skills.sh 联动搜索 - Side Panel Script
 */

const kwInput   = document.getElementById('kw');
const goBtn     = document.getElementById('goBtn');
const extLink   = document.getElementById('extLink');
const dot       = document.getElementById('dot');
const statusTxt = document.getElementById('statusTxt');
const results   = document.getElementById('results');
const idleState = document.getElementById('idleState');

const SKILLS_BASE = 'https://lightmake.site';

// 当前搜索结果和分页
let currentItems = [];
let currentKeyword = sessionStorage.getItem('helix_skill_keyword') || '';
let currentPage = parseInt(sessionStorage.getItem('helix_skill_page')) || 1;
let totalItems = parseInt(sessionStorage.getItem('helix_skill_total')) || 0;
const PAGE_SIZE = 24;

// 状态更新
function setStatus(type, text) {
  dot.className = `dot ${type}`;
  statusTxt.textContent = text;
}

// 骨架屏
function showSkeleton() {
  results.innerHTML = Array.from({ length: 5 }, () => `
    <div class="skeleton">
      <div class="sk-line w80"></div>
      <div class="sk-line w50"></div>
      <div class="sk-line w90"></div>
    </div>
  `).join('');
}

// 渲染结果
function renderResults(items) {
  currentItems = items;
  
  if (!items || items.length === 0) {
    results.innerHTML = `
      <div class="state-box">
        <svg viewBox="0 0 24 24" fill="currentColor" width="40" height="40">
          <path d="M11 15h2v2h-2v-2zm0-8h2v6h-2V7zm1-5C6.47 2 2 6.5 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2zm0 18a8 8 0 0 1-8-8 8 8 0 0 1 8-8 8 8 0 0 1 8 8 8 8 0 0 1-8 8z"/>
        </svg>
        <div class="state-title">未找到结果</div>
        <div class="state-sub">换个关键词试试</div>
      </div>`;
    return;
  }

  const cardsHtml = items.map((item, index) => {
    const safeTitle = esc(item.title);
    const safeDesc = esc(item.description);
    const safeVersion = esc(item.version);
    const safeInstalls = esc(item.installs);
    const safeDownloadUrl = esc(item.downloadUrl);
    
    // 图标处理
    let iconHtml = '';
    if (item.icon) {
      if (item.icon.startsWith('http')) {
        iconHtml = `<img src="${esc(item.icon)}" class="card-icon" alt="" />`;
      } else {
        iconHtml = `<div class="card-icon-text">${safeTitle.charAt(0).toUpperCase()}</div>`;
      }
    } else {
      iconHtml = `<div class="card-icon-text">${safeTitle.charAt(0).toUpperCase()}</div>`;
    }

    // 右侧 meta 信息
    const safeDownloads = esc(item.downloads);
    const safeStars = esc(item.stars);
    let metaHtml = `
      <div class="card-stats">
        ${safeInstalls ? `<span class="stat-item"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>${safeInstalls}</span>` : ''}
        ${safeStars ? `<span class="stat-item"><svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>${safeStars}</span>` : ''}
        ${safeDownloads ? `<span class="stat-item"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>${safeDownloads}</span>` : ''}
      </div>
    `;

    // 下载按钮
    const downloadBtn = safeDownloadUrl ? `
      <a class="btn-download" href="${safeDownloadUrl}" target="_blank" title="下载 Skill">
        <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        下载
      </a>
    ` : '';
    
    // 安装到 Helix 按钮
    const helixBtn = safeDownloadUrl ? `
      <button class="btn-helix" data-index="${index}" title="安装到 Helix">
        <svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
        Helix
      </button>
    ` : '';

    return `
      <div class="skill-card">
        <div class="card-link" data-index="${index}">
          <div class="card-icon-wrap">${iconHtml}</div>
          <div class="card-body">
            <div class="card-header">
              <span class="card-title">${safeTitle}</span>
              ${safeVersion ? `<span class="card-version">v${safeVersion}</span>` : ''}
            </div>
            ${safeDesc ? `<div class="card-desc">${safeDesc}</div>` : ''}
          </div>
        </div>
        <div class="card-footer">
          ${metaHtml}
          <div class="card-actions">
            ${helixBtn}
            ${downloadBtn}
          </div>
        </div>
      </div>`;
  }).join('');

  results.innerHTML = cardsHtml;
  
  // 绑定点击事件 - 显示模态框
  results.querySelectorAll('.card-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const index = parseInt(link.dataset.index);
      showModal(currentItems[index]);
    });
  });
  
  // 绑定点击事件 - 安装到 Helix
  results.querySelectorAll('.btn-helix').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const index = parseInt(btn.dataset.index);
      installToHelix(currentItems[index]);
    });
  });
}

// 显示模态框
function showModal(item) {
  if (!item) return;
  
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modalContent');
  
  // 安装 CLI 命令（不带技能）
  const cliCmd1 = `curl -fsSL https://skillhub-1388575217.cos.ap-guangzhou.myqcloud.com/install/install.sh | bash -s -- --no-skills`;
  // 安装 CLI 命令
  const cliCmd2 = `curl -fsSL https://skillhub-1388575217.cos.ap-guangzhou.myqcloud.com/install/install.sh | bash`;
  // 安装技能命令
  const installCmd = `skillhub install ${item.slug}`;
  
  // 跳转到 homepage
  const homepageLink = item.homepage ? `<a class="modal-homepage" href="${esc(item.homepage)}" target="_blank" title="访问主页"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></a>` : '';
  
  modalContent.innerHTML = `
    <div class="modal-header">
      <div class="modal-icon-wrap">
        ${item.icon ? `<img src="${esc(item.icon)}" alt="" />` : `<span>${esc(item.title).charAt(0).toUpperCase()}</span>`}
      </div>
      <div class="modal-title-wrap">
        <h2 class="modal-title">${esc(item.title)}</h2>
        ${item.version ? `<span class="modal-version">v${esc(item.version)}</span>` : ''}
      </div>
      ${homepageLink}
      <button class="modal-close-btn" id="modalCloseBtn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
    <div class="modal-body">
      <p class="modal-desc">${esc(item.description)}</p>
      
      <div class="modal-stats">
        <div class="modal-stat-box">
          <svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
          <div class="modal-stat-value">${esc(item.installs) || '-'}</div>
          <div class="modal-stat-label">安装</div>
        </div>
        <div class="modal-stat-box">
          <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
          <div class="modal-stat-value">${esc(item.stars) || '-'}</div>
          <div class="modal-stat-label">Star</div>
        </div>
        <div class="modal-stat-box">
          <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          <div class="modal-stat-value">${esc(item.downloads) || '-'}</div>
          <div class="modal-stat-label">下载</div>
        </div>
      </div>
      
      <div class="modal-section-title">安装 SkillHub CLI（可选，已安装请跳过）</div>
      <div class="modal-cmd-box">
        <span class="modal-cmd-text">${cliCmd1}</span>
        <button class="modal-cmd-copy" data-cmd="${esc(cliCmd1)}">
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          复制
        </button>
      </div>
      
      <div class="modal-cmd-box" style="margin-top:8px">
        <span class="modal-cmd-text">${cliCmd2}</span>
        <button class="modal-cmd-copy" data-cmd="${esc(cliCmd2)}">
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          复制
        </button>
      </div>
      
      <div class="modal-section-title" style="margin-top:16px">安装技能</div>
      <div class="modal-cmd-box">
        <span class="modal-cmd-text">${installCmd}</span>
        <button class="modal-cmd-copy" data-cmd="${esc(installCmd)}">
          <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
          复制
        </button>
      </div>
    </div>
  `;
  
  // 绑定关闭按钮事件
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  
  // 绑定复制按钮事件
  document.querySelectorAll('.modal-cmd-copy').forEach(btn => {
    btn.addEventListener('click', function() {
      const cmd = this.dataset.cmd;
      copyCmd(cmd, this);
    });
  });
  
  modal.classList.add('show');
}

// 安装到 Helix
function installToHelix(item) {
  if (!item) return;
  
  // 发送消息给 background 进行下载和打开页面
  chrome.runtime.sendMessage({
    type: 'INSTALL_TO_HELIX',
    item: {
      name: item.title,
      slug: item.slug,
      description: item.description,
      downloadUrl: item.downloadUrl
    }
  });
  
  // 显示提示
  setStatus('loading', '正在下载并打开 Helix 页面...');
}

// 复制命令
window.copyCmd = function(cmd, btn) {
  if (!btn) btn = document.querySelector('.modal-cmd-copy');
  navigator.clipboard.writeText(cmd).then(() => {
    btn.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg> 已复制';
    setTimeout(() => {
      btn.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg> 复制';
    }, 2000);
  });
};

// 关闭模态框
window.closeModal = function() {
  const modal = document.getElementById('modal');
  modal.classList.remove('show');
};

function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// 渲染分页
function renderPagination() {
  const paginationContainer = document.getElementById('pagination');
  if (!paginationContainer) return;
  
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);
  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }
  
  let pagesHtml = '';
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
  
  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }
  
  // 上一页 (图标)
  pagesHtml += `<button class="page-btn page-nav" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} title="上一页">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
  </button>`;
  
  // 页码
  for (let i = startPage; i <= endPage; i++) {
    pagesHtml += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
  }
  
  // 下一页 (图标)
  pagesHtml += `<button class="page-btn page-nav" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} title="下一页">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
  </button>`;
  
  paginationContainer.innerHTML = pagesHtml;
  
  // 绑定点击事件
  paginationContainer.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      if (this.disabled) return;
      const page = parseInt(this.dataset.page);
      goToPage(page);
    });
  });
}

// 执行搜索
function startSearch(keyword, page = 1) {
  keyword = keyword.trim();
  if (!keyword) return;

  currentKeyword = keyword;
  currentPage = page;
  kwInput.value = keyword;
  goBtn.disabled = true;
  if (idleState) idleState.style.display = 'none';

  extLink.href = `https://skillhub.tencent.com/?keyword=${encodeURIComponent(keyword)}`;
  setStatus('loading', `正在搜索 "${keyword}"…`);
  showSkeleton();

  if (page === 1) {
    chrome.runtime.sendMessage({ type: 'MANUAL_SEARCH', keyword });
  } else {
    chrome.runtime.sendMessage({ type: 'PAGE_SEARCH', keyword, page });
  }
}

// 跳转到指定页
function goToPage(page) {
  if (page < 1 || page === currentPage) return;
  startSearch(currentKeyword, page);
}

// 监听 background 消息
console.log('[HelixSkill] 开始监听消息...');

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'SEARCH_START') {
    currentKeyword = msg.keyword;
    currentPage = msg.page || 1;
    kwInput.value = msg.keyword;
    goBtn.disabled = true;
    if (idleState) idleState.style.display = 'none';
    extLink.href = `https://skillhub.tencent.com/?keyword=${encodeURIComponent(msg.keyword)}`;
    setStatus('loading', `正在搜索 "${msg.keyword}"…`);
    showSkeleton();
  }

  if (msg.type === 'SEARCH_DONE') {
    goBtn.disabled = false;
    totalItems = msg.total || 0;
    currentPage = msg.page || 1;
    currentKeyword = msg.keyword || currentKeyword;
    // 保存到 sessionStorage
    sessionStorage.setItem('helix_skill_keyword', currentKeyword);
    sessionStorage.setItem('helix_skill_page', currentPage);
    sessionStorage.setItem('helix_skill_total', totalItems);
    const totalPages = Math.ceil(totalItems / PAGE_SIZE);
    setStatus('done', `找到 ${totalItems} 个结果，共 ${totalPages} 页`);
    renderResults(msg.items);
    renderPagination();
  }

  if (msg.type === 'SEARCH_EMPTY') {
    goBtn.disabled = false;
    totalItems = 0;
    setStatus('empty', '未找到结果');
    renderResults([]);
    renderPagination();
  }

  if (msg.type === 'SEARCH_ERROR') {
    goBtn.disabled = false;
    setStatus('error', `错误: ${msg.error || '未知'}`);
    results.innerHTML = `
      <div class="state-box">
        <svg viewBox="0 0 24 24" fill="var(--red)" width="36" height="36">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
        </svg>
        <div class="state-title" style="color:var(--red)">搜索失败</div>
        <div class="state-sub">${esc(msg.error || '请检查网络')}</div>
      </div>`;
  }
  return true;
});

// 绑定事件
goBtn.addEventListener('click', () => startSearch(kwInput.value));
kwInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') startSearch(kwInput.value);
});

// 模态框关闭事件 - 点击背景关闭
document.getElementById('modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') closeModal();
});

// 面板加载完成
console.log('[HelixSkill] 面板已加载，监听消息中...');
