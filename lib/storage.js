// Safe storage adapter over Rokid AIUI wx sync storage with graceful memory fallback.

import wx from 'wx';

const memoryFallback = new Map();

export function readStore(key, fallbackValue) {
  try {
    if (wx && typeof wx.getStorageSync === 'function') {
      const value = wx.getStorageSync(key);
      return value === undefined || value === null ? fallbackValue : value;
    }
  } catch (_) {}
  return memoryFallback.has(key) ? memoryFallback.get(key) : fallbackValue;
}

export function writeStore(key, value) {
  memoryFallback.set(key, value);
  try {
    if (wx && typeof wx.setStorageSync === 'function') {
      wx.setStorageSync(key, value);
    }
  } catch (_) {}
}
