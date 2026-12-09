# 秒回嘴替 · Social Copilot HUD (Rokid AIUI Agent)

An AR-glasses-native, monochrome-green real-time social copilot built for Rokid Glasses (`480 × 352`) on the official AIUI runtime.

## Architecture

- `app.json` — Registers 5 pages (`home`, `copilot`, `scenes`, `profile`, `history`), 1 Home Widget (`widgets/copilot-card/index`, `1x2`), and `RECORD_AUDIO` permission.
- `app.wxss` — Official monochrome-green 6-step luminance palette (`#40ff5e` at 100% / 72% / 48% / 24% / 12% / 6% over `#000000`).
- `lib/asr.js` — Streaming Ogg/Opus `MediaRecorder` → `SpeechRecognitionSession` pipeline supporting continuous VAD (`far-field` / `omnidirectional` / `system-audio`) and single-turn `wearer` dictation.
- `lib/llm.js` — Built-in `LanguageModel` streaming client (`availability()` → `create({ initialPrompts })` → `promptStreaming()`). Zero external API keys required.
- `lib/instant-cue.js` — Zero-dependency 411-syllable ICU Pinyin fuzzy matcher delivering `<5ms` spoken bridge openers even when ASR introduces homophone errors.
- `lib/mouth-guard.js` — Real-time anti-AI-slop streaming cleaner & `[稳]` / `[巧]` dual-track parser enforcing eye-glanceable spoken length (`≤26` chars).
- `lib/scenes.js` — 6 curated high-stakes scenarios (面试 / 谈判 / 亲戚 / 酒局 / 外企英语 / 相亲破冰).
- `lib/profile-store.js` & `lib/history-store.js` — Persistent local user anchor card & top-20 saved highlight replies via `wx.getStorageSync` / `wx.setStorageSync`.
- `lib/action-feedback.js` — Pending-action tap guard preventing accidental double navigation.

## Device Quirks Honored

- Default module export (`export default {}`) only; no legacy `App()` / `Page()` / `Widget()` globals.
- `wx.navigateBack({})` always passed an explicit object argument.
- `onShow()` schedules `250ms` and `800ms` post-transition refreshes (cleared in `onHide` / `onUnload`).
- `onKeyUp` `Enter` ignores events within `1000ms` of `onLoad` / `onShow` to suppress previous-page keyup tails.
- All `ink:for` list item class strings are precomputed in JS before `setData`.
- Native `<button>` controls use literal `#40ff5e` / `rgba(64,255,94,...)` colors and explicit `:hover` rules.
- `widgets/copilot-card/index.ink` uses relative Flexbox sizing (`width: 100%; height: 100%`) with zero hardcoded root dimensions.
