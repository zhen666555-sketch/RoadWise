# RoadWise · 知行法鉴

<div align="center">

**基于微信小程序原生架构的 AI 交通事故法律咨询平台**

[![Platform](https://img.shields.io/badge/platform-WeChat%20MiniProgram-07C160?logo=wechat)](https://developers.weixin.qq.com/miniprogram/dev/framework/)
[![Runtime](https://img.shields.io/badge/Skyline-Render%20Engine-6366f1)](https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/intro.html)
[![CloudBase](https://img.shields.io/badge/CloudBase-TCB-0abf53?logo=tencentcloud)](https://cloud.tencent.com/product/tcb)
[![AI](https://img.shields.io/badge/AI-DeepSeek%20Chat-4f46e5)](https://platform.deepseek.com/)

</div>

---

## 架构概览

```
RoadWise
├── miniprogram/                  # 微信小程序前端
│   ├── pages/
│   │   ├── index/                # 品牌落地页 · 动画叙事
│   │   └── chatBot/              # AI 对话核心 · 法律分析引擎
│   └── components/
│       └── agent-ui/             # 通用 Agent UI 框架 (2155行)
│           ├── wd-markdown/      # 自研 Markdown → WXML 渲染管线
│           ├── chatFile/         # 文件上传生命周期管理
│           ├── collapse/         # 可折叠面板 · 工具调用可视化
│           ├── customCard/       # 结构化卡片渲染
│           └── feedback/         # 多维度用户反馈系统
└── cloudfunctions/
    └── api/                      # Node.js 云函数 · DeepSeek API 网关
        ├── index.js              # 路由分发 + 三级容错降级
        └── deepseek.js           # HTTPS 直连 DeepSeek，零中间层
```

---

## 技术亮点

### 1. 双模式 AI 架构

支持两种推理模式的无缝切换，通过**策略模式**抽象差异：

| 模式 | 引擎 | 能力 |
|------|------|------|
| `bot` | CloudBase AI Agent SDK | 工具调用 · 联网搜索 · 多会话持久化 · 流式事件 |
| `model` | CloudBase AI Model SDK | 轻量推理 · 快速响应 · 低资源占用 |

```javascript
// agent-ui/index.js — 双模式路由
if (chatMode === "bot") {
  const ai = cloudInstance.extend.AI;
  const res = await ai.bot.sendMessage({ botId, msg, files, searchEnable });
  for await (let event of res.eventStream) { /* SSE 流式解析 */ }
} else {
  const model = cloudInstance.extend.AI.createModel(modelProvider);
  const res = await model.streamText({ messages });
}
```

### 2. 三级容错降级机制

从云函数 → 离线降级 → 通用建议，构建了完整的**弹性响应链**：

```
DeepSeek API 成功 ───→ 结构化解析 → 打字机渲染
         ↓ 失败
云函数 Fallback ───→ 通用法律建议模板
         ↓ 超时/网络异常
客户端离线模式 ───→ 本地模拟回复
```

```javascript
// chatBot.js — 三级降级
success: (res) => {
  if (res.result?.success) {
    this.renderAiResponse(res.result.data);       // L1: 正常路径
  } else if (res.result?.fallback) {
    this.showFallbackResponse(res.result);         // L2: 云函数降级
  }
},
fail: (err) => {
  this.offlineMockReply();                         // L3: 客户端离线兜底
}
```

### 3. 打字机逐字渲染引擎

纯 `setTimeout` 递归实现，非阻塞 UI 线程的流式文本输出：

```javascript
// chatBot.js — 30ms/字符，不阻塞 scroll-view 滚动
startTypingEffect(idx, fullContent) {
  let cursor = 0;
  const typeNextChar = () => {
    if (cursor <= fullContent.length) {
      this.setData({
        [`messages[${idx}].displayContent`]: fullContent.substring(0, cursor)
      });
      cursor++;
      setTimeout(typeNextChar, 30);
    }
  };
  typeNextChar();
}
```

### 4. 自研 Markdown → WXML 渲染管线

放弃微信原生 `<rich-text>`，构建了完整的三阶段渲染管道：

```
Markdown 文本
    │
    ▼
┌─────────────────┐
│  markdown-it     │  解析 → Token 流
│  + plugin.js     │  注入 CSS class + 复制按钮
└────────┬────────┘
         ▼
┌─────────────────┐
│  highlight.js    │  代码块语法高亮
│  (js + css)      │
└────────┬────────┘
         ▼
┌─────────────────┐
│  mp-html v2.5.0  │  HTML → WXML 节点树
│  (Jin Yufeng)    │  递归渲染，支持 _pre/_table/_blockquote
└─────────────────┘
```

### 5. 环境自适应请求层

根据微信基础库版本自动选择请求通道，封装在**单例模式**的云实例工厂中：

```javascript
// tools.js — 版本感知的请求路由
export const commonRequest = async (options) => {
  const sdkVersion = wx.getAppBaseInfo().SDKVersion;
  if (compareVersions(sdkVersion, "3.8.1") < 0) {
    // 低版本：wx.request + 手动 Token 注入
    const { token } = await cloudInstance.extend.AI.bot.tokenManager.getToken();
    return wx.request({ /* Bearer + tcloudbasegateway */ });
  }
  // 高版本：内部 ai.request，零配置
  return cloudInstance.extend.AI.request(options);
};
```

还支持**跨账号环境共享**（`resourceAppid` + `resourceEnv`），让小程序使用其他腾讯云账号的资源。

### 6. CSS 动画系统与响应式设计

- **4 套断点级联**：`320px / 480px / 768px / 1024px`，覆盖超小屏到大屏全设备
- **6 个关键帧动画**：`float` · `pulse` · `imageFloat` · `loading` · `fadeInUp` · `buttonShimmer`
- **暗黑主题**：深色渐变背景 + `backdrop-filter: blur(10rpx)` 磨砂玻璃效果
- **按钮微交互**：`:active` 缩放 + 阴影扩散 + 光泽扫过（`::before` 伪元素）
- **Skyline 渲染引擎**：启用新一代渲染后端，支持更流畅的动画性能

### 7. AI 回复结构化解析

DeepSeek 返回的纯文本通过**正则语义解析**自动拆分为可视化法律卡片：

```
AI 原始输出                     解析后 → 结构化卡片
─────────────                   ────────────────
**案件分析：**追尾事故...       ┌ 🔍 案件分析 ────────┐
**责任划分：**后车主责...  →    │ ⚖️ 责任划分          │
**参考判罚：**罚款200元...       │ 📜 参考判罚          │
**建议：**保留证据...            │ 📚 法律条例          │
                                 │ 💡 专业建议          │
                                 │ ⚠️ 免责声明          │
                                 └──────────────────────┘
```

### 8. 语音全链路

从输入到输出，构建了完整的语音交互管道：

```
录音 → 云存储上传 → STT 转写 → 文本发送 → AI 回复 → TTS 合成 → 倍速播放
                                                    ↓
                                         5档倍速: 2x / 1.5x / 1.25x / 1x / 0.75x
                                                    ↓
                                         长按滑动取消发送（防误触）
```

### 9. 多会话管理系统

`agent-ui` 组件内置完整的会话生命周期管理：
- **分页加载**：`page` + `size` 游标分页，避免一次性拉取全量
- **时间分组**：按"今天 / 本月 / 更早"三级分组展示
- **抽屉式侧边栏**：`transform: translateX` 实现平滑滑入滑出
- **会话切换**：无刷新切换上下文，保留各会话独立消息栈

### 10. 工程化配置

```json
// project.config.json — 编译优化
{
  "es6": true,                  // ES6→ES5 转译
  "enhance": true,              // 增强编译
  "postcss": true,              // 自动 CSS 前缀
  "minified": true,             // 代码压缩
  "minifyWXSS": true,           // 样式压缩
  "minifyWXML": true,           // 模板压缩
  "lazyCodeLoading": "requiredComponents",  // 按需注入，降低首屏
  "useMultiFrameRuntime": true, // 多线程运行时
  "useIsolateContext": true     // 上下文隔离
}
```

```json
// app.json — 网络超时配置
{
  "networkTimeout": {
    "request": 300000,          // 5 分钟 — 支持长耗时 AI 推理
    "uploadFile": 60000
  }
}
```

---

## 设计模式应用

| 模式 | 应用场景 | 文件 |
|------|---------|------|
| **单例模式** | 云实例工厂 `getCloudInstance()` | `tools.js:49` |
| **策略模式** | `bot` / `model` 双模式路由 | `agent-ui/index.js` |
| **观察者模式** | Markdown 内容变化 → 自动重渲染 | `wd-markdown/index.js:83` |
| **降级模式** | 三级容错响应链 | `chatBot.js` + `api/index.js` |
| **适配器模式** | SDK 版本差异抹平 (`wx.request` vs `ai.request`) | `tools.js:95` |

---

## 组件树

```
<app>
  <page:index>                         # 品牌页 · 纯展示
    ├── decorative-elements            # 径向渐变装饰球
    ├── header-section                 # 标题逐字浮动动画
    └── ai-button                      # 光泽扫过 + :active 反馈

  <page:chatBot>                       # AI 对话页 · 核心交互
    ├── <scroll-view>                  # 虚拟滚动消息列表
    │   ├── message-item × N           # fadeInUp 入场动画
    │   ├── analysis-result-card       # 结构化法律卡片
    │   └── loading-dots               # 三点脉冲加载态
    ├── <agent-ui>                     # 通用 Agent 组件
    │   ├── <wd-markdown>              # Markdown 渲染
    │   ├── <chatFile>                 # 文件上传管理
    │   ├── <collapse>                 # 工具调用折叠面板
    │   ├── <customCard>               # 结构化数据卡片
    │   └── <feedback>                 # 5星评分 + 14标签
    └── input-area-fixed              # 固定底部输入区
        ├── textarea (maxlength=500)
        ├── upload-btn-inner           # 圆形上传按钮
        └── send-btn                   # 渐变发送按钮
```

---

## 快速开始

```bash
# 1. 克隆项目
git clone <repo-url> && cd RoadWise

# 2. 使用微信开发者工具打开项目根目录
#    填写 AppID: wx1ad31ff8ed13f4e3

# 3. 部署云函数
#    在微信开发者工具中右键 cloudfunctions/api → 上传并部署

# 4. 配置 DeepSeek API Key
#    编辑 cloudfunctions/api/deepseek.js 中的 apiKey

# 5. 编译运行
#    点击工具栏「编译」或在终端执行：
./deploy.bat
```

---

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **框架** | 微信小程序原生 | 无第三方封装，直接操作平台 API |
| **运行时** | Skyline Render Engine | 新一代渲染引擎，替代 WebView |
| **后端** | 腾讯云 CloudBase | Serverless 云函数 + 云存储 + AI SDK |
| **AI 模型** | DeepSeek Chat | 原生 HTTPS 直连，零 SDK 依赖 |
| **Markdown** | markdown-it + highlight.js + mp-html | 自研三阶段渲染管线 |
| **构建** | 微信开发者工具内置编译 | ES6→ES5 · PostCSS · 代码压缩 · 按需注入 |
| **认证** | 微信静默登录 | wx.login + 云开发自动鉴权 |

---

## 性能优化策略

- **按需注入** (`lazyCodeLoading: "requiredComponents"`)：页面级代码拆分，降低首屏包体积
- **游标分页**：会话列表使用 `page` + `size` 分页，避免全量加载
- **防抖输入**：textarea 500 字上限 + 实时剩余字符提示
- **条件渲染** (`wx:if` vs `hidden`)：非频繁切换用 `wx:if` 减少节点数
- **图片懒加载**：上传图片使用 `wx.cloud.uploadFile` 异步非阻塞
- **WXSS/WXML 压缩**：构建时自动移除空白和注释
- **上下文隔离**：`useIsolateContext: true` 避免全局变量污染

---

<p align="center">
  <sub>Built with WeChat MiniProgram Native Framework · CloudBase · DeepSeek</sub>
</p>
