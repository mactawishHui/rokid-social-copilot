<script type="application/json" def>
{
  "navigationBarTitleText": "高光复盘"
}
</script>

<script setup>
import { listHighlights, clearHighlights } from '../../lib/history-store.js';

export default {
  data: {
    items: [],
    hasItems: false,
    countLabel: '0 / 20',
  },

  onShow() {
    this.loadedAt = Date.now();
    this.reload();
    this.schedulePostShowRefresh();
  },

  onHide() {
    this.clearPostShowRefresh();
  },

  onUnload() {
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
    const items = listHighlights();
    this.setData({
      items,
      hasItems: items.length > 0,
      countLabel: `${items.length} / 20`,
    });
  },

  onClear() {
    clearHighlights();
    this.reload();
  },
};
</script>

<page>
  <view class="shell">
    <view class="head">
      <view class="head-left">
        <text class="title">高光金句复盘</text>
        <text class="count">{{countLabel}}</text>
      </view>
      <button class="clear-btn" ink:if="{{hasItems}}" bindtap="onClear">清空</button>
    </view>

    <scroll-view class="list-wrap" scroll-y="{{true}}" ink:if="{{hasItems}}">
      <view class="hl-row" ink:for="{{items}}" ink:key="id">
        <view class="hl-meta">
          <text class="hl-tag">[{{item.sceneCode}} · {{item.styleTag}}]</text>
          <text class="hl-time">{{item.time}}</text>
        </view>
        <text class="hl-reply">{{item.reply}}</text>
        <text class="hl-trigger">对方: {{item.trigger}}</text>
      </view>
    </scroll-view>

    <view class="empty-box" ink:if="{{!hasItems}}">
      <text class="empty-title">暂无复盘记录</text>
      <text class="empty-sub">在实时提词 HUD 中选中 [稳] 或 [巧] 并按确认键，即可一键存入高光话术。</text>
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

.head-left {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
}

.title {
  font-size: 16px;
  font-weight: 500;
  color: #40ff5e;
}

.count {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
}

.clear-btn {
  min-height: 26px;
  padding: 2px 10px;
  font-size: 11px;
  color: rgba(64, 255, 94, 0.72);
  background-color: #000000;
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 4px;
}

.clear-btn:hover {
  color: #40ff5e;
  border-color: #40ff5e;
  background-color: rgba(64, 255, 94, 0.12);
}

.list-wrap {
  flex: 1 1 auto;
  overflow: hidden;
}

.hl-row {
  padding: 8px 0;
  border-bottom: 1px solid rgba(64, 255, 94, 0.16);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.hl-meta {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}

.hl-tag {
  font-size: 10px;
  color: #40ff5e;
}

.hl-time {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.hl-reply {
  font-size: 14px;
  line-height: 20px;
  color: #40ff5e;
}

.hl-trigger {
  font-size: 11px;
  color: rgba(64, 255, 94, 0.48);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.empty-box {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 16px;
  border: 1px dashed rgba(64, 255, 94, 0.24);
  border-radius: 6px;
}

.empty-title {
  font-size: 14px;
  color: rgba(64, 255, 94, 0.72);
}

.empty-sub {
  font-size: 12px;
  color: rgba(64, 255, 94, 0.48);
  text-align: center;
}
</style>
