<script type="application/json" def>
{
  "navigationBarTitleText": "场景与收音"
}
</script>

<script setup>
import wx from 'wx';
import { listScenes } from '../../lib/scenes.js';
import { MIC_MODES, getMicModeMeta } from '../../lib/mic-mode.js';
import {
  getActiveSceneId,
  setActiveSceneId,
  getMicMode,
  setMicMode,
  getIgnoreIrrelevant,
  setIgnoreIrrelevant,
} from '../../lib/profile-store.js';

function buildItems(activeSceneId, micMode, ignoreFlag, cursor) {
  const scenes = listScenes();
  const micMeta = getMicModeMeta(micMode);
  const rows = scenes.map((scene, index) => {
    const selected = scene.id === activeSceneId;
    const focused = index === cursor;
    return {
      key: `scene-${scene.id}`,
      kind: 'scene',
      value: scene.id,
      code: scene.code,
      title: scene.name,
      sub: selected ? `[当前] ${scene.tagline}` : scene.tagline,
      rowCls: focused ? 'item-row item-row-focus' : selected ? 'item-row item-row-selected' : 'item-row',
      titleCls: focused || selected ? 'item-title item-title-bright' : 'item-title',
    };
  });

  const micIndex = rows.length;
  rows.push({
    key: 'toggle-mic',
    kind: 'mic',
    value: micMode,
    code: 'MIC',
    title: `收音模式: ${micMeta.label}`,
    sub: micMeta.desc,
    rowCls: cursor === micIndex ? 'item-row item-row-focus' : 'item-row',
    titleCls: cursor === micIndex ? 'item-title item-title-bright' : 'item-title',
  });

  const filterIndex = rows.length;
  rows.push({
    key: 'toggle-ignore',
    kind: 'ignore',
    value: String(ignoreFlag),
    code: 'FLT',
    title: `无关闲聊自动过滤 (⎋): ${ignoreFlag ? '开启' : '关闭'}`,
    sub: '开启后自动跳过寒暄与背景杂音，避免干扰视线',
    rowCls: cursor === filterIndex ? 'item-row item-row-focus' : 'item-row',
    titleCls: cursor === filterIndex ? 'item-title item-title-bright' : 'item-title',
  });

  return rows;
}

export default {
  data: {
    cursor: 0,
    rows: [],
  },

  onLoad() {
    this.loadedAt = Date.now();
    this.activeSceneId = getActiveSceneId();
    this.micMode = getMicMode();
    this.ignoreFlag = getIgnoreIrrelevant();
    const initialIndex = Math.max(
      0,
      listScenes().findIndex((item) => item.id === this.activeSceneId)
    );
    this.setData({
      cursor: initialIndex,
      rows: buildItems(this.activeSceneId, this.micMode, this.ignoreFlag, initialIndex),
    });
  },

  refresh(cursor = this.data.cursor) {
    this.setData({
      cursor,
      rows: buildItems(this.activeSceneId, this.micMode, this.ignoreFlag, cursor),
    });
  },

  activateRow(index) {
    const row = this.data.rows[index];
    if (!row) return;
    if (row.kind === 'scene') {
      this.activeSceneId = setActiveSceneId(row.value);
      this.refresh(index);
      wx.navigateBack({});
      return;
    }
    if (row.kind === 'mic') {
      const idx = MIC_MODES.findIndex((m) => m.id === this.micMode);
      const next = MIC_MODES[(idx + 1) % MIC_MODES.length];
      this.micMode = setMicMode(next.id);
      this.refresh(index);
      return;
    }
    if (row.kind === 'ignore') {
      this.ignoreFlag = setIgnoreIrrelevant(!this.ignoreFlag);
      this.refresh(index);
    }
  },

  onTapRow(event) {
    const idx = Number(
      event && event.currentTarget && event.currentTarget.dataset
        ? event.currentTarget.dataset.index
        : -1
    );
    if (idx < 0) return;
    this.activateRow(idx);
  },

  onKeyUp(event) {
    const code = event && event.code;
    if (code !== 'ArrowUp' && code !== 'ArrowDown' && code !== 'Enter') return;
    if (typeof event.preventDefault === 'function') event.preventDefault();

    if (code === 'Enter') {
      if (Date.now() - (this.loadedAt || 0) < 1000) return;
      this.activateRow(this.data.cursor);
      return;
    }

    const total = this.data.rows.length;
    if (!total) return;
    const next = code === 'ArrowUp'
      ? (this.data.cursor - 1 + total) % total
      : (this.data.cursor + 1) % total;
    this.refresh(next);
  },
};
</script>

<page>
  <view class="shell">
    <view class="head">
      <text class="title">场景与收音配置</text>
      <text class="hint">点选场景自动返回 · 确认切换开关</text>
    </view>

    <scroll-view class="list-wrap" scroll-y="{{true}}">
      <view
        ink:for="{{rows}}"
        ink:key="key"
        class="{{item.rowCls}}"
        data-index="{{index}}"
        bindtap="onTapRow"
      >
        <view class="row-top">
          <text class="row-code">{{item.code}}</text>
          <text class="{{item.titleCls}}">{{item.title}}</text>
        </view>
        <text class="row-sub">{{item.sub}}</text>
      </view>
    </scroll-view>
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
  gap: 8px;
}

.head {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: baseline;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(64, 255, 94, 0.24);
}

.title {
  font-size: 16px;
  font-weight: 500;
  color: #40ff5e;
}

.hint {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.list-wrap {
  flex: 1 1 auto;
  overflow: hidden;
}

.item-row {
  padding: 7px 10px;
  margin-bottom: 6px;
  border: 1px solid rgba(64, 255, 94, 0.16);
  border-radius: 4px;
  background-color: #000000;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.item-row-selected {
  border-color: rgba(64, 255, 94, 0.48);
  background-color: rgba(64, 255, 94, 0.06);
}

.item-row-focus {
  border-color: rgba(64, 255, 94, 0.72);
  background-color: rgba(64, 255, 94, 0.12);
}

.row-top {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
}

.row-code {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.item-title {
  font-size: 14px;
  color: rgba(64, 255, 94, 0.72);
}

.item-title-bright {
  color: #40ff5e;
  font-weight: 500;
}

.row-sub {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
