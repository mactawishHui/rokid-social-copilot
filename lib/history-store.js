// Local top-20 highlight reply archive for post-session review.

import { readStore, writeStore } from './storage.js';

const KEY_HISTORY = 'sc_highlights_v1';
const MAX_ITEMS = 20;

function formatTime(ts) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function listHighlights() {
  const raw = readStore(KEY_HISTORY, []);
  return Array.isArray(raw) ? raw : [];
}

export function saveHighlight({ sceneCode, sceneName, styleTag, trigger, reply }) {
  const cleanReply = String(reply || '').trim();
  if (!cleanReply) return listHighlights();

  const items = listHighlights();
  const now = Date.now();
  const entry = {
    id: `hl-${now}-${Math.random().toString(16).slice(2, 6)}`,
    time: formatTime(now),
    sceneCode: sceneCode || 'INT',
    sceneName: sceneName || '通用',
    styleTag: styleTag === '巧' ? '巧' : '稳',
    trigger: String(trigger || '').trim().slice(0, 42),
    reply: cleanReply.slice(0, 64),
  };

  // Avoid duplicate back-to-back saves of the exact same reply
  const deduped = items.filter((item) => item.reply !== entry.reply);
  const next = [entry, ...deduped].slice(0, MAX_ITEMS);
  writeStore(KEY_HISTORY, next);
  return next;
}

export function clearHighlights() {
  writeStore(KEY_HISTORY, []);
  return [];
}
