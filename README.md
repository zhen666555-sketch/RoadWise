<div align="center">

![RoadWise 知行法鉴：道路、对话与法律主题示意](docs/assets/readme-banner.svg)

# RoadWise · 知行法鉴

**让一段事故描述，变成更容易读懂的问题分析。**

微信原生小程序 · 交通事故咨询原型 · DeepSeek 对话 · 结构化结果

![WeChat](https://img.shields.io/badge/WeChat-Mini_Program-07c160?logo=wechat&logoColor=white)
![Cloud](https://img.shields.io/badge/Backend-CloudBase-0f766e)
![AI](https://img.shields.io/badge/Model-DeepSeek_Chat-6366f1)
[![License](https://img.shields.io/badge/License-Apache_2.0-2563eb)](LICENSE)

[产品体验](#experience) · [核心链路](#architecture) · [快速开始](#quickstart) · [源码导航](#source) · [能力边界](#status)

</div>

## 先把问题说清楚，再把结果组织好

交通事故描述往往混杂时间、地点、车辆、现场经过与当事人的疑问。知行法鉴围绕这一输入场景，提供品牌首页与 AI 对话页：用户描述情况，云函数调用模型，再将返回内容按“案件分析、责任划分、参考判罚、法律条例、建议、免责”组织展示。

项目的价值在于探索 **原生小程序交互、云函数模型网关、结构化文本解析和异常降级** 如何组合成一个可理解的咨询界面。生成内容和内置示例用于软件演示与信息参考，不构成正式法律意见或事故认定；模型返回的法条与结论需另行核实。

<a id="experience"></a>
## 可以从哪些体验开始

- **品牌入口**：深色首页、逐字标题、装饰动效与“小知”形象，引导进入咨询页。
- **描述与发送**：输入事故经过，查看发送状态、加载提示与消息滚动。
- **结果阅读**：按栏目提取模型文本，并以逐字动画呈现完整回复。
- **图片上传入口**：选择图片并上传到云存储；当前只向文本模型附加图片 URL，尚无已验证的图像理解链路。
- **异常反馈**：云端区分余额、超时、网络等错误，并返回通用建议；客户端失败时提供标记为离线模式的模拟回复。
- **重新开始**：清空对话，回到欢迎消息，便于重复演示不同输入。

## 三个值得阅读的实现

### 01 · 小程序与模型调用分开

核心业务页通过 `wx.cloud.callFunction` 调用 `api` 云函数。模型 HTTPS 请求在云函数中完成，前端负责输入、消息状态与展示，便于分别维护界面和模型参数。

### 02 · 固定栏目，组织模型文本

云函数通过提示词约定输出栏目，再提取为 `caseAnalysis`、`responsibility`、`penalty`、`law`、`suggestion`、`disclaimer` 等字段。这是一种文本约定与解析方式，模型格式变化时仍需处理缺失字段或原文回退。

### 03 · 为模型失败保留可见出口

正常返回、云端通用建议和客户端离线模拟分别承担不同状态。阅读代码时应特别区分真实模型结果与降级内容；继续开发时可进一步增强来源标记，避免把模板回复误当实时推理。

<a id="architecture"></a>
## 核心链路

```mermaid
flowchart TB
    A[品牌首页] --> B[chatBot：用户输入 / 图片上传]
    B --> C[wx.cloud.callFunction：api]
    C --> D[action：analyzeTrafficCase]
    D --> E[提示词 + 最后一条用户消息]
    E --> F[HTTPS / deepseek-chat / 非流式响应]
    F --> G[原始文本 + 栏目解析]
    G --> H[对话展示 / 逐字动画]
    F -. 请求失败 .-> I[云函数通用建议]
    C -. 调用失败 .-> J[客户端离线模拟]
    I --> H
    J --> H
```

**逐字动画是前端展示效果。** 当前核心云函数设置 `stream: false`，等待模型完整返回后再逐字显示；不能等同于模型 SSE 流式传输。

## 技术栈与组件范围

| 层级 | 当前实现 |
| --- | --- |
| 小程序 | 原生 JavaScript / WXML / WXSS / JSON，注册首页与聊天页两个路由 |
| 平台能力 | 微信云开发初始化、云函数调用、云存储图片上传 |
| 云函数 | Node.js、`wx-server-sdk`、原生 `https` 请求 |
| 模型接入 | `deepseek-chat`，固定提示词与非流式文本返回 |
| 文本处理 | 固定栏目提取、原文展示、前端定时逐字动画 |
| 附带组件 | `agent-ui`、markdown-it、highlight.js、mp-html 等通用 UI/渲染文件 |

仓库附带的通用 Agent UI 含其他模型/Agent 适配逻辑，**不等于交通咨询主链路已使用所有能力**。多会话持久化、工具调用和流式事件需分别核对实际页面接线。第三方组件按原项目来源及许可使用，不将其整体称为自研。

<a id="quickstart"></a>
## 快速开始

### 1. 克隆并导入工程

```bash
git clone https://github.com/zhen666555-sketch/RoadWise.git
cd RoadWise
```

使用微信开发者工具导入**仓库根目录**，填写自己的 AppID。工程的 `miniprogramRoot` 为 `miniprogram/`，`cloudfunctionRoot` 为 `cloudfunctions/`，不是直接把云函数目录当作小程序打开。

### 2. 绑定自己的云开发环境

创建或选择可用云环境，在 [miniprogram/app.js](miniprogram/app.js) 及实际使用到的工程/云开发配置中核对环境 ID。仓库中的历史环境配置不能直接视为自己的可用服务。

### 3. 配置模型调用

查看 [cloudfunctions/api/deepseek.js](cloudfunctions/api/deepseek.js)。当前远端使用 `apiKey` 占位值；运行前需为云函数准备自己的模型凭证。

**当前适配器没有读取环境变量的实现。** 如果使用云函数环境变量保存密钥，需要先将对应字段改为读取 `process.env.DEEPSEEK_API_KEY`，再在云端配置变量；仅设置变量不会自动生效。不要将真实密钥写入公开提交。模型调用可能产生费用，先检查自己的账户和调用预算。

### 4. 安装云函数依赖并部署

```bash
cd cloudfunctions/api
npm install
```

在微信开发者工具中对 `api` 执行上传部署，并确认依赖安装、实际运行时与超时配置。仓库 [config.json](cloudfunctions/api/config.json) 记录历史运行时及 60 秒配置，实际可选运行时和生效限制以自己的云环境为准。

本 README 优化没有替用户部署云函数或调用模型。

### 5. 编译与逐步验证

1. 编译后查看品牌首页，确认可进入聊天页。
2. 先调用 `api` 的 `ping` action，期望返回 `{ success: true, data: 'pong' }`。
3. 再以虚构事故描述调用 `analyzeTrafficCase`，检查原文、解析字段和状态提示。
4. 对网络失败、云函数异常和模型不可用分别检查降级提示。
5. 图片上传与模型文本请求分别检查，不能用上传成功证明模型理解了图片。

可用于核对云函数契约的事件结构：

```json
{
  "action": "analyzeTrafficCase",
  "messages": [{ "role": "user", "content": "请根据我补充的事故经过说明还需要哪些信息。" }]
}
```

<a id="source"></a>
## 源码导航

```text
RoadWise/
├── miniprogram/
│   ├── app.js / app.json           # 云开发初始化、页面与窗口
│   ├── pages/index/               # 品牌首页
│   ├── pages/chatBot/             # 输入、消息、上传、调用、逐字展示
│   ├── components/agent-ui/       # 通用 Agent 与 Markdown 组件
│   └── imgs/                      # 品牌与助手素材
├── cloudfunctions/api/
│   ├── index.js                   # action 分发、提示词、解析、降级
│   ├── deepseek.js                # HTTPS 模型适配器
│   ├── config.json                # 云函数历史运行配置
│   └── package.json               # 云函数依赖
├── project.config.json            # 小程序与云函数目录配置
└── cloudbaserc.json               # 云开发相关配置
```

推荐阅读：[聊天页](miniprogram/pages/chatBot/chatBot.js) → [云函数入口](cloudfunctions/api/index.js) → [模型适配器](cloudfunctions/api/deepseek.js)。部署脚本及旧修复指南可辅助排查，但执行前应先核对当前工具路径和环境，不直接套用历史机器配置。

<a id="status"></a>
## 当前能力边界

- **上下文**：界面保留消息列表，但核心云函数只使用最后一条用户消息，尚不具备完整多轮上下文推理。
- **图片**：当前传递 URL 文本，没有已验证的多模态模型输入。
- **流式**：核心请求非流式；前端打字机效果不代表模型实时流式生成。
- **可靠性**：输出依赖模型与栏目解析，尚无系统性法律任务评测或事实核验链。
- **模型训练**：此仓库不包含已接入主链路的法律 LoRA 模型；其他本地实验不等同于本项目部署能力。
- **上线状态**：源码和配置不能证明当前云服务在线或已通过微信发布审核。

## 常见问题

**看到回复就说明模型调用成功了吗？** 不一定。先检查 `success`、`errorType`、`fallback` 和客户端离线模式标记，区分真实模型结果与模板。

**为什么模型忽略前面说过的话？** 当前服务端只取最后一条用户消息，需继续实现上下文裁剪和会话管理。

**为什么配置了环境变量仍提示模型失败？** 现有适配器没有读取该变量，需先调整读取逻辑并重新部署，同时核对云环境、凭证和账户状态。

**如何理解页面中的责任划分或法条？** 它们属于模型输出或内置示例，不能直接作为正式事故结论，需查验适用法律与事实。

## 后续方向

- [ ] 完善模型凭证环境变量读取与部署前检查。
- [ ] 增加多轮上下文、请求取消与更明确的结果来源标记。
- [ ] 接入可追溯法条检索、引用与版本信息。
- [ ] 为栏目解析、错误分类和回退分支补充自动化验证。
- [ ] 如需图像分析或真实流式输出，分别接入对应模型和协议后验收。

## 交流与许可

欢迎在 [Issues](https://github.com/zhen666555-sketch/RoadWise/issues) 中提供虚构输入、期望行为与脱敏日志。不要上传真实身份证明、事故当事人资料、云环境凭证或模型密钥。

根目录采用 [Apache License 2.0](LICENSE)。子目录依赖可能有独立许可声明，复用时请一并核对并保留。
