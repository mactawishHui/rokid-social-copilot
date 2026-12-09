<script type="application/json" def>
{
  "navigationBarTitleText": "个人底牌"
}
</script>

<script setup>
import wx from 'wx';
import {
  PROFILE_PRESETS,
  getPersonalAnchor,
  setPersonalAnchor,
} from '../../lib/profile-store.js';
import { createRecognizer, collectTranscript, describeAsrError } from '../../lib/asr.js';

function buildActions(cursor, recording) {
  const list = [
    {
      id: 'dictate',
      label: recording ? '[停止录音并保存]' : '[按此口述底牌 · 佩戴者麦]',
    },
    ...PROFILE_PRESETS.map((p) => ({
      id: `preset:${p.id}`,
      label: `预设: ${p.label}`,
    })),
  ];
  return list.map((item, idx) => ({
    ...item,
    btnCls: idx === cursor ? 'act-row act-row-focus' : 'act-row',
    txtCls: idx === cursor ? 'act-txt act-txt-focus' : 'act-txt',
  }));
}

export default {
  data: {
    anchorText: '',
    recording: false,
    badgeText: 'LOCAL',
    statusMsg: '口述一句话底牌（如薪资底线/核心优势），AI将自动融入回答',
    cursor: 0,
    actions: buildActions(0, false),
  },

  onLoad() {
    this.loadedAt = Date.now();
    this.exiting = false;
    this.setData({
      anchorText: getPersonalAnchor(),
      actions: buildActions(0, false),
    });
  },

  onHide() {
    this.stopVoice(true);
  },

  onUnload() {
    this.exiting = true;
    this.stopVoice(true);
  },

  stopVoice(abortMode) {
    if (!this.voice) return;
    if (abortMode) this.voice.abort();
    else this.voice.stop();
    this.voice = null;
  },

  toggleDictate() {
    if (this.data.recording) {
      this.setData({ statusMsg: '正在收尾转写…' });
      this.stopVoice(false);
      return;
    }

    this.draftTranscript = '';
    this.voice = createRecognizer({
      SpeechRecognitionSession:
        typeof SpeechRecognitionSession === 'undefined' ? null : SpeechRecognitionSession,
      captureMode: 'wearer',
      vad: false,
      lang: 'zh-CN',
    });

    this.voice.onstart = () => {
      if (this.exiting) return;
      this.setData({
        recording: true,
        badgeText: 'REC',
        statusMsg: '正在听你口述，说完再次按确认保存…',
        actions: buildActions(this.data.cursor, true),
      });
    };

    this.voice.onresult = (event) => {
      if (this.exiting) return;
      const text = collectTranscript(event);
      if (text) {
        this.draftTranscript = text;
        this.setData({ anchorText: text });
      }
    };

    this.voice.onerror = (payload = {}) => {
      if (this.exiting) return;
      this.setData({
        recording: false,
        badgeText: 'LOCAL',
        statusMsg: describeAsrError(payload),
        actions: buildActions(this.data.cursor, false),
      });
    };

    this.voice.onend = () => {
      if (this.exiting) return;
      if (this.draftTranscript && this.draftTranscript.trim()) {
        const saved = setPersonalAnchor(this.draftTranscript);
        this.setData({
          anchorText: saved,
          recording: false,
          badgeText: 'LOCAL',
          statusMsg: '个人底牌已保存，下次进入提词自动生效',
          actions: buildActions(this.data.cursor, false),
        });
      } else {
        this.setData({
          recording: false,
          badgeText: 'LOCAL',
          actions: buildActions(this.data.cursor, false),
        });
      }
      this.voice = null;
    };

    this.voice.start();
  },

  applyPreset(presetId) {
    const found = PROFILE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const saved = setPersonalAnchor(found.text);
    this.setData({
      anchorText: saved,
      statusMsg: `已切换底牌模板: ${found.label}`,
    });
  },

  activateAction(id) {
    if (id === 'dictate') {
      this.toggleDictate();
      return;
    }
    if (id && id.startsWith('preset:')) {
      this.applyPreset(id.slice(7));
    }
  },

  onTapAction(event) {
    const id = event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.id
      : '';
    this.activateAction(id);
  },

  onKeyUp(event) {
    const code = event && event.code;
    if (code !== 'ArrowUp' && code !== 'ArrowDown' && code !== 'Enter') return;
    if (typeof event.preventDefault === 'function') event.preventDefault();

    if (code === 'Enter') {
      if (Date.now() - (this.loadedAt || 0) < 1000) return;
      const act = this.data.actions[this.data.cursor];
      if (act) this.activateAction(act.id);
      return;
    }

    const total = this.data.actions.length;
    const next = code === 'ArrowUp'
      ? (this.data.cursor - 1 + total) % total
      : (this.data.cursor + 1) % total;
    this.setData({
      cursor: next,
      actions: buildActions(next, this.data.recording),
    });
  },
};
</script>

<page>
  <view class="shell">
    <view class="head">
      <text class="title">个人底牌卡片</text>
      <text class="badge">{{badgeText}}</text>
    </view>

    <view class="card">
      <text class="card-lbl">CURRENT ANCHOR</text>
      <text class="card-body">{{anchorText}}</text>
    </view>

    <text class="status">{{statusMsg}}</text>

    <view class="act-list">
      <view
        ink:for="{{actions}}"
        ink:key="id"
        class="{{item.btnCls}}"
        data-id="{{item.id}}"
        bindtap="onTapAction"
      >
        <text class="{{item.txtCls}}">{{item.label}}</text>
      </view>
    </view>
  </view>
</page>

<style>
.shell {
  width: 100%;
  height: 100%;
  background-color: #000000;
  box-sizing: border-box;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.head {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(64, 255, 94, 0.24);
}

.title {
  font-size: 16px;
  font-weight: 500;
  color: #40ff5e;
}

.badge {
  font-size: 10px;
  color: #40ff5e;
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 4px;
  padding: 1px 6px;
}

.card {
  padding: 8px 10px;
  border: 1px solid rgba(64, 255, 94, 0.24);
  border-radius: 6px;
  background-color: rgba(64, 255, 94, 0.06);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.card-lbl {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.card-body {
  font-size: 13px;
  line-height: 19px;
  color: rgba(64, 255, 94, 0.72);
}

.status {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
}

.act-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.act-row {
  padding: 7px 10px;
  border: 1px solid rgba(64, 255, 94, 0.24);
  border-radius: 4px;
  background-color: #000000;
}

.act-row-focus {
  border-color: rgba(64, 255, 94, 0.72);
  background-color: rgba(64, 255, 94, 0.12);
}

.act-txt {
  font-size: 13px;
  color: rgba(64, 255, 94, 0.72);
}

.act-txt-focus {
  color: #40ff5e;
  font-weight: 500;
}
</style>
