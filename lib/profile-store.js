// Persistent settings & personal anchor card store.

import { readStore, writeStore } from './storage.js';
import { DEFAULT_SCENE_ID, getSceneById } from './scenes.js';
import { DEFAULT_MIC_MODE, normalizeMicMode } from './mic-mode.js';

const KEY_SCENE = 'sc_active_scene_v1';
const KEY_MIC = 'sc_mic_mode_v1';
const KEY_IGNORE = 'sc_ignore_irrelevant_v1';
const KEY_PROFILE = 'sc_personal_anchor_v1';

export const PROFILE_PRESETS = Object.freeze([
  {
    id: 'tech',
    label: '研发/产品岗',
    text: '5年全栈与AI落地经验，强项是高并发架构与快速交付，期望薪资35k，重视结果导向，不接受无意义内耗。',
  },
  {
    id: 'sales',
    label: '独立商务/顾问',
    text: '提供定制化AI与软件交付，强调按里程碑付款与清晰需求边界，不打纯低价战，重长期口碑与复购。',
  },
  {
    id: 'chill',
    label: '松弛社交人设',
    text: '工作稳定但低调不透薪资，感情随缘不急婚，酒局坚持以茶代酒不硬喝，说话温和带点幽默。',
  },
]);

export function getActiveSceneId() {
  const stored = readStore(KEY_SCENE, DEFAULT_SCENE_ID);
  return getSceneById(stored).id;
}

export function setActiveSceneId(sceneId) {
  const scene = getSceneById(sceneId);
  writeStore(KEY_SCENE, scene.id);
  return scene.id;
}

export function getMicMode() {
  return normalizeMicMode(readStore(KEY_MIC, DEFAULT_MIC_MODE));
}

export function setMicMode(mode) {
  const normalized = normalizeMicMode(mode);
  writeStore(KEY_MIC, normalized);
  return normalized;
}

export function getIgnoreIrrelevant() {
  const val = readStore(KEY_IGNORE, true);
  return val !== false;
}

export function setIgnoreIrrelevant(flag) {
  const next = Boolean(flag);
  writeStore(KEY_IGNORE, next);
  return next;
}

export function getPersonalAnchor() {
  const raw = readStore(KEY_PROFILE, '');
  return typeof raw === 'string' && raw.trim() ? raw.trim() : PROFILE_PRESETS[0].text;
}

export function setPersonalAnchor(text) {
  const cleaned = String(text || '').trim().slice(0, 140);
  writeStore(KEY_PROFILE, cleaned);
  return cleaned;
}
