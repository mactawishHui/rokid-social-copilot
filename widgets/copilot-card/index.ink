<script type="application/json" def>
{
  "widget": {
    "family": "1x2"
  }
}
</script>

<script setup>
import { getSceneById } from '../../lib/scenes.js';
import { getMicModeMeta } from '../../lib/mic-mode.js';
import { getActiveSceneId, getMicMode } from '../../lib/profile-store.js';
import { listHighlights } from '../../lib/history-store.js';

export default {
  data: {
    sceneCode: 'INT',
    sceneName: '求职面试反杀',
    micShort: '远场',
    savedCount: 0,
  },

  onCreate() {
    this.syncState();
  },

  onAttach() {
    this.syncState();
  },

  onDetach() {},

  onDestroy() {},

  syncState() {
    const scene = getSceneById(getActiveSceneId());
    const mic = getMicModeMeta(getMicMode());
    const saved = listHighlights();
    this.setData({
      sceneCode: scene.code,
      sceneName: scene.name,
      micShort: mic.shortLabel,
      savedCount: saved.length,
    });
  },
};
</script>

<widget>
  <view class="w-card">
    <view class="w-left">
      <text class="w-eyebrow">SOCIAL COPILOT // {{sceneCode}}</text>
      <text class="w-title">秒回嘴替</text>
      <text class="w-scene">{{sceneName}}</text>
    </view>
    <view class="w-right">
      <view class="w-kv">
        <text class="w-k">MIC</text>
        <text class="w-v">{{micShort}}</text>
      </view>
      <view class="w-kv">
        <text class="w-k">SAVED</text>
        <text class="w-v">{{savedCount}}</text>
      </view>
      <text class="w-ready">5MS CUE READY</text>
    </view>
  </view>
</widget>

<style>
.w-card {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background-color: #000000;
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 6px;
  padding: 10px 14px;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.w-left {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  overflow: hidden;
}

.w-eyebrow {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.w-title {
  font-size: 16px;
  font-weight: 500;
  color: #40ff5e;
}

.w-scene {
  font-size: 12px;
  color: rgba(64, 255, 94, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.w-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  padding-left: 10px;
  border-left: 1px solid rgba(64, 255, 94, 0.24);
}

.w-kv {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  gap: 8px;
}

.w-k {
  font-size: 10px;
  color: rgba(64, 255, 94, 0.48);
}

.w-v {
  font-size: 11px;
  color: #40ff5e;
}

.w-ready {
  margin-top: 2px;
  font-size: 10px;
  color: rgba(64, 255, 94, 0.72);
  border: 1px solid rgba(64, 255, 94, 0.48);
  border-radius: 4px;
  padding: 2px 5px;
  text-align: center;
}
</style>
