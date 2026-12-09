<script type="application/json" def>
{
  "navigationBarTitleText": "隐蔽提词"
}
</script>

<script setup>
import wx from 'wx';
import { getSceneById } from '../../lib/scenes.js';
import { getMicModeMeta } from '../../lib/mic-mode.js';
import {
  getActiveSceneId,
  getMicMode,
  getIgnoreIrrelevant,
  getPersonalAnchor,
} from '../../lib/profile-store.js';
import { matchInstantCue } from '../../lib/instant-cue.js';
import { parseDualReplies, isSkipText } from '../../lib/mouth-guard.js';
import { createRecognizer, describeAsrError } from '../../lib/asr.js';
import { createCopilotChat, buildCopilotSystemPrompt, getErrorMessage } from '../../lib/llm.js';
import { saveHighlight } from '../../lib/history-store.js';

const MAX_HEARD_CHARS = 72;
const AUTO_DIM_MS = 12000;
const FOCUS_SLOTS = ['safe', 'witty', 'stealth'];

function computeFocusStyles(focusIndex, dimmed, hasReply) {
  const safeActive = focusIndex === 0 && !dimmed;
  const wittyActive = focusIndex === 1 && !dimmed;
  const stealthActive = focusIndex === 2;
  return {
    safeBoxCls: safeActive
      ? 'reply-block reply-block-focus'
      : dimmed
        ? 'reply-block reply-block-dim'
        : 'reply-block',
    safeTextCls: safeActive
      ? 'reply-text reply-text-focus'
      : hasReply
        ? 'reply-text'
        : 'reply-text reply-text-wait',
    wittyBoxCls: wittyActive
      ? 'reply-block reply-block-focus'
      : dimmed
        ? 'reply-block reply-block-dim'
        : 'reply-block',
    wittyTextCls: wittyActive
      ? 'reply-text reply-text-focus'
      : hasReply
        ? 'reply-text'
        : 'reply-text reply-text-wait',
    stealthBtnCls: stealthActive ? 'stealth-pill stealth-pill-focus' : 'stealth-pill',
  };
}

export default {
  data: {
    sceneCode: 'INT',
    sceneShort: '面试反杀',
    micShort: '远场',
    statusTag: 'LISTENING',
    stealth: false,
    dimmed: false,
    streaming: false,
    hasError: false,
    focusIndex: 0,
    cueTag: '就绪',
    cueLatency: '--',
    bridgeText: '等待对方开口，命中痛点 5ms 先亮缓冲句…',
    safeText: '稳妥方案将实时流式呈现在此处',
    wittyText: '高情商反问/破局句将呈现在此处',
    heardText: '请面向说话人，远场麦已开始持续监听…',
    feedbackText: '上下选[稳/巧/隐] · 确认存复盘/切隐屏 · 返回退出',
    ...computeFocusStyles(0, false, false),
  },

  onLoad(query) {
    this.loadedAt = Date.now();
    this.exiting = false;
    this.askQueue = Promise.resolve();
    this.lastTrigger = '';
    this.turnId = 0;

    const sceneId = query && query.scene ? query.scene : getActiveSceneId();
    this.scene = getSceneById(sceneId);
    this.micMode = getMicMode();
    this.ignoreFilter = getIgnoreIrrelevant();
    this.profileText = getPersonalAnchor();
    this.isEnglish = this.scene.langHint === 'en';

    const micMeta = getMicModeMeta(this.micMode);
    this.setData({
      sceneCode: this.scene.code,
      sceneShort: this.scene.shortName,
      micShort: micMeta.shortLabel,
      heardText: this.isEnglish
        ? 'Listening (far-field)... speak or face speaker.'
        : `监听中(${micMeta.label})，面向说话人即可…`,
    });

    this.systemPrompt = buildCopilotSystemPrompt({
      scene: this.scene,
      profileText: this.profileText,
      ignoreIrrelevant: this.ignoreFilter,
    });

    this.chat = createCopilotChat();
    this.chat.start(this.systemPrompt).catch(() => {});

    this.voice = createRecognizer({
      SpeechRecognitionSession:
        typeof SpeechRecognitionSession === 'undefined' ? null : SpeechRecognitionSession,
      captureMode: this.micMode,
      vad: true,
      lang: this.isEnglish ? 'en-US' : 'zh-CN',
    });

    this.voice.onstart = () => {
      if (this.exiting) return;
      this.setData({ statusTag: 'LIVE', hasError: false });
      this.armAutoDim();
    };

    this.voice.oninterim = ({ text } = {}) => {
      if (this.exiting || !text) return;
      this.wakeFromDim();
      this.setData({ heardText: text.slice(-MAX_HEARD_CHARS) });
    };

    this.voice.onsegment = ({ text } = {}) => {
      if (this.exiting || !text) return;
      this.handleUtterance(text);
    };

    this.voice.onerror = (payload = {}) => {
      if (this.exiting) return;
      this.setData({
        statusTag: 'ERR',
        hasError: true,
        heardText: describeAsrError(payload),
      });
    };

    this.voice.onend = () => {
      if (this.exiting) return;
      this.setData({ statusTag: 'IDLE' });
    };

    this.voice.start();
  },

  onHide() {
    this.cleanup();
  },

  onUnload() {
    this.cleanup();
  },

  cleanup() {
    this.exiting = true;
    this.clearTimers();
    if (this.voice) this.voice.abort();
    if (this.chat) this.chat.destroy();
  },

  clearTimers() {
    if (this.dimTimer) {
      clearTimeout(this.dimTimer);
      this.dimTimer = null;
    }
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
  },

  armAutoDim() {
    if (this.dimTimer) clearTimeout(this.dimTimer);
    this.dimTimer = setTimeout(() => {
      if (this.exiting || this.data.stealth) return;
      this.setData({
        dimmed: true,
        ...computeFocusStyles(this.data.focusIndex, true, Boolean(this.lastTrigger)),
      });
    }, AUTO_DIM_MS);
  },

  wakeFromDim() {
    if (this.data.dimmed) {
      this.setData({
        dimmed: false,
        ...computeFocusStyles(this.data.focusIndex, false, Boolean(this.lastTrigger)),
      });
    }
    this.armAutoDim();
  },

  flashFeedback(msg) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.setData({ feedbackText: msg });
    this.toastTimer = setTimeout(() => {
      if (this.exiting) return;
      this.setData({ feedbackText: '上下选[稳/巧/隐] · 确认存复盘/切隐屏 · 返回退出' });
    }, 2200);
  },

  // Dual-stage pipeline:
  // Stage 1 (<5ms): Local Pinyin fuzzy engine immediately displays [缓冲] bridge opener.
  // Stage 2 (Streaming): Built-in LanguageModel streams personalized [稳] + [巧] through MouthGuard.
  handleUtterance(utterance) {
    const cleanUtterance = String(utterance || '').trim();
    if (!cleanUtterance) return;

    this.wakeFromDim();
    this.lastTrigger = cleanUtterance;
    const currentTurn = ++this.turnId;

    // Stage 1: <5ms instant local cue so the user NEVER freezes in silence.
    const cue = matchInstantCue(this.scene.id, cleanUtterance);
    const hasReply = true;
    this.setData({
      heardText: cleanUtterance.slice(-MAX_HEARD_CHARS),
      cueTag: cue.tag,
      cueLatency: `${cue.latencyMs}ms`,
      bridgeText: cue.bridge,
      safeText: cue.fallbackSafe,
      wittyText: cue.fallbackWitty,
      streaming: true,
      statusTag: 'SYNC',
      ...computeFocusStyles(this.data.focusIndex, false, hasReply),
    });

    // Stage 2: Streaming built-in LanguageModel personalized override.
    this.askQueue = this.askQueue.then(async () => {
      if (this.exiting || currentTurn !== this.turnId) return;
      try {
        await this.chat.start(this.systemPrompt);
        const finalRaw = await this.chat.ask(cleanUtterance, {
          onDelta: (partial) => {
            if (this.exiting || currentTurn !== this.turnId) return;
            if (this.ignoreFilter && isSkipText(partial)) return;
            const parsed = parseDualReplies(partial, { isEnglish: this.isEnglish, streaming: true });
            if (parsed.safe || parsed.witty) {
              this.setData({
                safeText: parsed.safe || cue.fallbackSafe,
                wittyText: parsed.witty || cue.fallbackWitty,
              });
            }
          },
        });
        if (this.exiting || currentTurn !== this.turnId) return;
        if (this.ignoreFilter && isSkipText(finalRaw)) {
          this.setData({
            streaming: false,
            statusTag: 'SKIP',
            cueTag: '已滤闲聊',
          });
          this.armAutoDim();
          return;
        }
        const finalParsed = parseDualReplies(finalRaw, { isEnglish: this.isEnglish });
        this.setData({
          safeText: finalParsed.safe || cue.fallbackSafe,
          wittyText: finalParsed.witty || cue.fallbackWitty,
          streaming: false,
          statusTag: 'LIVE',
        });
        this.armAutoDim();
      } catch (error) {
        if (this.exiting || currentTurn !== this.turnId) return;
        // Graceful degradation: local fallback [稳]/[巧] remain readable on screen!
        this.setData({
          streaming: false,
          statusTag: 'LOCAL',
          feedbackText: `本地兜底生效 (${getErrorMessage(error).slice(0, 18)})`,
        });
        this.armAutoDim();
      }
    });
  },

  bookmarkFocusedReply() {
    if (!this.lastTrigger) {
      this.flashFeedback('暂无可收藏的话术，待对方发言后再按确认');
      return;
    }
    const isWitty = this.data.focusIndex === 1;
    const reply = isWitty ? this.data.wittyText : this.data.safeText;
    saveHighlight({
      sceneCode: this.scene.code,
      sceneName: this.scene.shortName,
      styleTag: isWitty ? '巧' : '稳',
      trigger: this.lastTrigger,
      reply,
    });
    this.flashFeedback(`已存高光复盘 [${isWitty ? '巧' : '稳'}]`);
  },

  toggleStealth() {
    const next = !this.data.stealth;
    this.setData({
      stealth: next,
      dimmed: false,
      ...computeFocusStyles(this.data.focusIndex, false, Boolean(this.lastTrigger)),
    });
    if (!next) this.armAutoDim();
  },

  onTapSafe() {
    if (this.data.stealth) {
      this.toggleStealth();
      return;
    }
    this.setData({
      focusIndex: 0,
      ...computeFocusStyles(0, false, Boolean(this.lastTrigger)),
    });
    this.bookmarkFocusedReply();
  },

  onTapWitty() {
    if (this.data.stealth) {
      this.toggleStealth();
      return;
    }
    this.setData({
      focusIndex: 1,
      ...computeFocusStyles(1, false, Boolean(this.lastTrigger)),
    });
    this.bookmarkFocusedReply();
  },

  onTapStealth() {
    this.toggleStealth();
  },

  onKeyUp(event) {
    const code = event && event.code;
    if (this.data.stealth && (code === 'ArrowUp' || code === 'ArrowDown' || code === 'Enter')) {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      this.toggleStealth();
      return;
    }

    if (code === 'ArrowUp' || code === 'ArrowDown') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      this.wakeFromDim();
      const total = FOCUS_SLOTS.length;
      const next = code === 'ArrowUp'
        ? (this.data.focusIndex - 1 + total) % total
        : (this.data.focusIndex + 1) % total;
      this.setData({
        focusIndex: next,
        ...computeFocusStyles(next, false, Boolean(this.lastTrigger)),
      });
      return;
    }

    if (code === 'Enter') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (Date.now() - (this.loadedAt || 0) < 1000) return;
      if (this.data.focusIndex === 2) {
        this.toggleStealth();
      } else {
        this.bookmarkFocusedReply();
      }
    }
  },
};
</script>

<page>
  <view class="hud-root" ink:if="{{!stealth}}">
    <view class="top-bar">
      <view class="top-left">
        <text class="chip-strong">{{sceneCode}}</text>
        <text class="top-scene">{{sceneShort}} · {{micShort}}</text>
      </view>
      <view class="top-right">
        <view class="hud-pulse" ink:if="{{streaming}}">
          <view class="hud-dot"></view>
          <view class="hud-dot hud-dot-2"></view>
          <view class="hud-dot hud-dot-3"></view>
        </view>
        <text class="status-code">{{statusTag}}</text>
        <text class="{{stealthBtnCls}}" bindtap="onTapStealth">[隐屏]</text>
      </view>
    </view>

    <view class="cue-strip">
      <text class="cue-tag">[缓冲 · {{cueTag}} · {{cueLatency}}]</text>
      <text class="cue-text">{{bridgeText}}</text>
    </view>

    <view class="reply-stack">
      <view class="{{safeBoxCls}}" bindtap="onTapSafe">
        <text class="reply-badge">[稳]</text>
        <text class="{{safeTextCls}}">{{safeText}}</text>
      </view>
      <view class="{{wittyBoxCls}}" bindtap="onTapWitty">
        <text class="reply-badge">[巧]</text>
        <text class="{{wittyTextCls}}">{{wittyText}}</text>
      </view>
    </view>

    <view class="bottom-bar">
      <view class="heard-line">
        <text class="heard-prefix">对方:</text>
        <text class="heard-text">{{heardText}}</text>
      </view>
      <text class="feedback-line">{{feedbackText}}</text>
    </view>
  </view>

  <view class="stealth-screen" ink:if="{{stealth}}" bindtap="onTapStealth">
    <text class="stealth-dot">· {{sceneCode}} STEALTH · 按任意键唤醒</text>
  </view>
</page>

<style>
.hud-root {
  width: 100%;
  height: 100%;
  background-color: #000000;
  box-sizing: border-box;
  padding: 10px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.top-bar {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(64, 255, 94, 0.24);
}

.top-left,
.top-right {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.chip-strong {
  font-size: 10px;
  font-weight: 500;
  color: #40ff5e;
  border: 1px solid rgba(64, 255, 94, 0.72);
  border-radius: 4px;
  padding: 1px 5px;
}

.top-scene {
  font-size: 12px;
  color: rgba(64, 255, 94, 0.72);
}

.status-code {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.stealth-pill {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
  border: 1px solid rgba(64, 255, 94, 0.24);
  border-radius: 4px;
  padding: 1px 6px;
}

.stealth-pill-focus {
  color: #40ff5e;
  border-color: rgba(64, 255, 94, 0.72);
  background-color: rgba(64, 255, 94, 0.12);
}

.cue-strip {
  padding: 6px 8px;
  margin-top: 6px;
  border-left: 2px solid rgba(64, 255, 94, 0.48);
  background-color: rgba(64, 255, 94, 0.06);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cue-tag {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.cue-text {
  font-size: 13px;
  line-height: 18px;
  color: rgba(64, 255, 94, 0.72);
}

.reply-stack {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
  margin-bottom: 8px;
}

.reply-block {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(64, 255, 94, 0.24);
  border-radius: 6px;
  background-color: #000000;
}

.reply-block-focus {
  border-color: rgba(64, 255, 94, 0.72);
  background-color: rgba(64, 255, 94, 0.12);
}

.reply-block-dim {
  opacity: 0.36;
}

.reply-badge {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 500;
  color: #40ff5e;
  padding-top: 2px;
}

.reply-text {
  flex: 1 1 auto;
  font-size: 16px;
  line-height: 22px;
  color: rgba(64, 255, 94, 0.72);
}

.reply-text-focus {
  color: #40ff5e;
}

.reply-text-wait {
  font-size: 13px;
  color: rgba(64, 255, 94, 0.48);
}

.bottom-bar {
  padding-top: 6px;
  border-top: 1px solid rgba(64, 255, 94, 0.24);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.heard-line {
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  overflow: hidden;
}

.heard-prefix {
  flex-shrink: 0;
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
}

.heard-text {
  flex: 1 1 auto;
  font-size: 12px;
  color: rgba(64, 255, 94, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.feedback-line {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.stealth-screen {
  width: 100%;
  height: 100%;
  background-color: #000000;
  box-sizing: border-box;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-end;
}

.stealth-dot {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.24);
}
</style>
