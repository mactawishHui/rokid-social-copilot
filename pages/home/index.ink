<script type="application/json" def>
{
  "navigationBarTitleText": "秒回嘴替"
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
import { listHighlights } from '../../lib/history-store.js';
import { createActionFeedback } from '../../lib/action-feedback.js';

const MENU_SPECS = [
  { id: 'start', code: '01', label: '进入隐蔽提词 HUD', note: '5ms缓冲 + 双策略流式嘴替' },
  { id: 'scenes', code: '02', label: '切换社交场景与收音', note: '6大高压场景 / 远场降噪' },
  { id: 'profile', code: '03', label: '语音设定个人底牌', note: '薪资期望 / 优势 / 原则' },
  { id: 'history', code: '04', label: '高光金句复盘', note: '查看已收藏的稳/巧话术' },
];

function buildMenuRows(cursor, pendingAction, highlightCount) {
  return MENU_SPECS.map((spec, index) => {
    const active = index === cursor;
    const busy = pendingAction === spec.id;
    const note = spec.id === 'history' ? `已存 ${highlightCount} 条高光回应` : spec.note;
    return {
      id: spec.id,
      code: spec.code,
      label: busy ? `${spec.label} …` : spec.label,
      note,
      rowCls: active ? 'menu-row menu-row-active' : 'menu-row',
      codeCls: active ? 'menu-code menu-code-active' : 'menu-code',
      labelCls: active ? 'menu-label menu-label-active' : 'menu-label',
    };
  });
}

export default {
  data: {
    sceneCode: 'INT',
    sceneName: '求职面试反杀',
    statusMeta: '远场听对方 | 过滤闲聊:开',
    anchorPreview: '',
    cursor: 0,
    pendingAction: '',
    menuRows: buildMenuRows(0, '', 0),
  },

  onLoad() {
    this.actions = createActionFeedback({
      onPendingChange: (id) => {
        this.setData({
          pendingAction: id,
          menuRows: buildMenuRows(this.data.cursor, id, this.highlightCount || 0),
        });
      },
    });
  },

  onShow() {
    this.loadedAt = Date.now();
    this.reload();
    this.schedulePostShowRefresh();
  },

  onHide() {
    if (this.actions) this.actions.unlockAll();
    this.clearPostShowRefresh();
  },

  onUnload() {
    if (this.actions) this.actions.unlockAll();
    this.clearPostShowRefresh();
  },

  schedulePostShowRefresh() {
    this.clearPostShowRefresh();
    this.postShowTimers = [250, 800].map((delay) => setTimeout(() => {
      this.reload();
    }, delay));
  },

  clearPostShowRefresh() {
    if (this.postShowTimers) {
      this.postShowTimers.forEach((timer) => clearTimeout(timer));
      this.postShowTimers = null;
    }
  },

  reload() {
    const scene = getSceneById(getActiveSceneId());
    const mic = getMicModeMeta(getMicMode());
    const ignore = getIgnoreIrrelevant();
    const anchor = getPersonalAnchor();
    const highlights = listHighlights();
    this.highlightCount = highlights.length;

    const cursor = this.data.cursor >= 0 && this.data.cursor < MENU_SPECS.length ? this.data.cursor : 0;
    this.setData({
      sceneCode: scene.code,
      sceneName: scene.name,
      statusMeta: `${mic.label} | 过滤闲聊:${ignore ? '开' : '关'}`,
      anchorPreview: anchor.length > 34 ? `${anchor.slice(0, 33)}…` : anchor,
      cursor,
      menuRows: buildMenuRows(cursor, this.data.pendingAction, highlights.length),
    });
  },

  openAction(id) {
    if (!this.actions) return;
    const routes = {
      start: '/pages/copilot/index',
      scenes: '/pages/scenes/index',
      profile: '/pages/profile/index',
      history: '/pages/history/index',
    };
    const url = routes[id];
    if (!url) return;
    this.actions.run(id, () => {
      wx.navigateTo({
        url,
        fail: () => {
          if (this.actions) this.actions.unlockAll();
        },
      });
    });
  },

  onTapRow(event) {
    const id = event && event.currentTarget && event.currentTarget.dataset
      ? event.currentTarget.dataset.id
      : '';
    if (!id) return;
    const idx = MENU_SPECS.findIndex((item) => item.id === id);
    if (idx >= 0) {
      this.setData({
        cursor: idx,
        menuRows: buildMenuRows(idx, this.data.pendingAction, this.highlightCount || 0),
      });
    }
    this.openAction(id);
  },

  onKeyUp(event) {
    const code = event && event.code;
    if (code !== 'ArrowUp' && code !== 'ArrowDown' && code !== 'Enter') return;
    if (typeof event.preventDefault === 'function') event.preventDefault();

    if (code === 'Enter') {
      if (Date.now() - (this.loadedAt || 0) < 1000) return;
      const spec = MENU_SPECS[this.data.cursor] || MENU_SPECS[0];
      this.openAction(spec.id);
      return;
    }

    const total = MENU_SPECS.length;
    const next = code === 'ArrowUp'
      ? (this.data.cursor - 1 + total) % total
      : (this.data.cursor + 1) % total;
    this.setData({
      cursor: next,
      menuRows: buildMenuRows(next, this.data.pendingAction, this.highlightCount || 0),
    });
  },
};
</script>

<page>
  <view class="shell">
    <view class="header">
      <view class="brand-row">
        <text class="brand-title">秒回嘴替</text>
        <text class="brand-tag">HUD // {{sceneCode}}</text>
      </view>
      <text class="meta-line">{{sceneName}} · {{statusMeta}}</text>
      <text class="anchor-line">底牌: {{anchorPreview}}</text>
    </view>

    <view class="divider"></view>

    <view class="menu-list">
      <view
        ink:for="{{menuRows}}"
        ink:key="id"
        class="{{item.rowCls}}"
        data-id="{{item.id}}"
        bindtap="onTapRow"
      >
        <view class="menu-left">
          <text class="{{item.codeCls}}">{{item.code}}</text>
          <text class="{{item.labelCls}}">{{item.label}}</text>
        </view>
        <text class="menu-note">{{item.note}}</text>
      </view>
    </view>

    <view class="footer">
      <text class="footer-hint">上下切项 · 确认进入 · 返回退出</text>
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
}

.header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
}

.brand-title {
  font-size: 20px;
  font-weight: 500;
  color: #40ff5e;
}

.brand-tag {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.72);
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 4px;
  padding: 2px 6px;
}

.meta-line {
  font-size: 12px;
  color: rgba(64, 255, 94, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.anchor-line {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.divider {
  width: 100%;
  height: 1px;
  background-color: rgba(64, 255, 94, 0.24);
  margin-top: 6px;
  margin-bottom: 6px;
}

.menu-list {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
}

.menu-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border: 1px solid rgba(64, 255, 94, 0.16);
  border-radius: 4px;
  background-color: #000000;
}

.menu-row-active {
  border-color: rgba(64, 255, 94, 0.72);
  background-color: rgba(64, 255, 94, 0.12);
}

.menu-left {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
}

.menu-code {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
}

.menu-code-active {
  color: #40ff5e;
}

.menu-label {
  font-size: 14px;
  font-weight: 500;
  color: rgba(64, 255, 94, 0.72);
}

.menu-label-active {
  color: #40ff5e;
}

.menu-note {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.footer {
  padding-top: 6px;
  border-top: 1px solid rgba(64, 255, 94, 0.12);
}

.footer-hint {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}
</style>
