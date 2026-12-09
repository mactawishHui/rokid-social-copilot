# 秒回嘴替 · Social Copilot HUD (Rokid AIUI Agent)

> **Rokid SpatialJoy 2026 AIUI 智能体赛道参赛作品**  
> 佩戴在 Rokid AR 单绿眼镜（`480 × 352`）上的双阶段隐蔽社交提词 HUD：**&lt;5ms 本地空耳缓冲句 + 内置大模型流式去 AI 味双策略嘴替（`[稳]` / `[巧]`）**。  
> **零外部 API Key 依赖**，开箱即用，一键导入 Rokid AIUI Studio 即可编译打包 `.aix`！

🌐 **在线 480×352 单绿光学交互模拟器**：`https://mactawishhui.github.io/rokid-social-copilot/`

---

## 核心痛点与三大技术创新

在求职面试、商务报价谈判、亲戚灵魂拷问、酒局挡酒、外企英文 Standup 等真实高压面对面场景里，人**不可能低头掏手机问 AI**；而传统眼镜语音助手存在三大致命体验断层：
1. **2 秒首字等待冷场**：对方问完后屏幕上只有 `…`，盯着空气等 2 秒极其尴尬；
2. **输出浓重 AI 客服腔**：大模型直出 `"作为一名求职者（微笑着）非常感谢您的提问..."`，根本没法直接念出口；
3. **直视对方容易穿帮**：高亮度绿色卡片满屏闪烁，且没有融入用户自己的薪资/优势底牌。

**《秒回嘴替》用三层工程设计彻底解决：**
- **第一阶段 · `&lt;5ms` 零依赖 ICU 411 音节中文拼音空耳缓冲（`lib/instant-cue.js`）**：对方话音刚落，本地模糊拼音引擎自动容忍远场 ASR 同音错字（如 `"期望新姿"` → `"期望薪资"`、`"报假太贵"` → `"报价太高"`、`"结昏"` → `"结婚"`），**&lt;5ms** 立即亮出 1 秒自然缓冲句 `[缓冲]`，接住话头绝不冷场；
- **第二阶段 · 实时流式 Anti-AI-Slop 洗稿解析（`lib/mouth-guard.js` + `lib/llm.js`）**：基于 Rokid 原生 `LanguageModel.promptStreaming()` 与用户语音口述的**个人底牌（`pages/profile`）**，对每一帧流式输出执行硬正则净化（剔除客服腔/Markdown/括弧舞台动作），严格限长 ≤26 字，同步给出 `[稳]`（稳妥直接）与 `[巧]`（高情商反问/破局）；
- **单绿科学仪表盘与隐屏防穿帮（`pages/copilot/index.ink`）**：严格遵循 Rokid `monochrome-green` 6 阶亮度体系（`#40ff5e` 100% / 72% / 48% / 24% / 12% / 6% + 1px 细线 + 零 Emoji 噪音）；12 秒静默自动暗化；镜腿一键切入 6% 亮度微点隐屏（Stealth Mode），确认键一键收藏高光话术到复盘本。

---

## 工程目录与页面结构

- `app.json` / `app.js` / `app.wxss` — 注册 5 个完整页面 + 1 个 `1×2` 首页 Widget + `RECORD_AUDIO` 权限
- `pages/home/index.ink` — 极简单绿启动器（展示当前场景、收音模式、个人底牌与复盘计数）
- `pages/copilot/index.ink` — 双阶段实时提词 HUD（远场 VAD + 5ms 缓冲 + 流式 `[稳]`/`[巧]` + 自动暗化 + 隐屏防穿帮）
- `pages/scenes/index.ink` — 6 大高压场景切换（面试 / 商务谈判 / 亲戚拷问 / 酒局饭局 / 外企英语 / 相亲破冰）+ 3 档收音模式 + `⎋` 闲聊过滤开关
- `pages/profile/index.ink` — 佩戴者麦克风口述个人底牌 + 3 套一键预设人设
- `pages/history/index.ink` — 本地 Top-20 高光金句复盘归档
- `widgets/copilot-card/index.ink` — 严格相对 Flexbox 布局的 `1×2` 首页快捷状态卡片
- `tests/verify_agent.mjs` — 5 组全自动合规与核心引擎单测（校验 AIUI Checklist、空耳拼音匹配、防 AI 味洗稿、流式 `LanguageModel`、模拟器同步）

---

## 快速体验与导入 Rokid AIUI Studio

1. **浏览器在线实测**：直接访问 [480×352 单绿交互模拟器](https://mactawishhui.github.io/rokid-social-copilot/)，支持点击 ASR 错字用例、自由输入原话、键盘 `↑/↓/Enter` 模拟镜腿按键与 `1×2` Widget 预览；
2. **本地运行自动化测试**：
   ```bash
   node tests/verify_agent.mjs
   ```
3. **一键导入 Rokid AIUI Studio**：在 Rokid AIUI Studio 中选择「从 GitHub 导入」，填入本仓库地址 `https://github.com/mactawishHui/rokid-social-copilot` 即可直接预览、真机调试并导出 `.aix` 智能体包（无需配置任何第三方 API Key）。
