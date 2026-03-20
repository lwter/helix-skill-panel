# Helix → SkillHub 联动搜索

Chrome 扩展程序，在 Helix Bot 平台搜索 Skill 时，自动从 SkillHub 获取搜索结果并展示在侧边面板。

## 功能特性

- 🔍 **联动搜索**：在 Helix Skill 搜索页面输入关键词，自动从 SkillHub 获取结果
- 📋 **分页支持**：支持搜索结果分页浏览
- ⬇️ **一键安装**：支持将 Skill 一键安装到 Helix 平台
- 🎨 **简洁 UI**：侧边面板展示搜索结果，支持下载和安装操作

## 安装方法

### 开发模式安装

1. 克隆或下载本项目
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角的「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择本项目的 `helix-skill-panel` 目录

### 使用方法

1. 安装扩展后，访问 Helix Bot 平台技能页面
2. 在搜索框输入关键词
3. 扩展会自动在侧边面板显示 SkillHub 的搜索结果
4. 点击结果卡片上的下载按钮可下载技能包
5. 点击 Helix 按钮可一键安装到当前 Helix 账号

## 项目结构

```
helix-skill-panel/
├── icons/              # 扩展图标
├── background.js        # 后台 Service Worker
├── content.js          # 内容脚本
├── sidepanel.html      # 侧边面板 HTML
├── sidepanel.js        # 侧边面板逻辑
├── manifest.json        # 扩展配置
└── LICENSE             # MIT 许可证
```

## 技术栈

- Chrome Extension Manifest V3
- 原生 JavaScript
- Helix Bot API
- SkillHub API

## 开源协议

本项目基于 MIT 协议开源，详见 [LICENSE](LICENSE) 文件。

## 致谢

- [Helix](https://bot.helix.qq.com) - Bot 开发平台
- [SkillHub](https://skillhub.tencent.com) - Skill 资源中心
