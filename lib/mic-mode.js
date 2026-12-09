// Supported capture modes for Rokid Glasses ASR pipeline.
// Default for live copilot is 'far-field' (listens to the person speaking to you).

export const MIC_MODES = Object.freeze([
  {
    id: 'far-field',
    label: '远场听对方',
    shortLabel: '远场',
    desc: '优先拾取对面说话人声音，适合面试、谈判与饭局',
  },
  {
    id: 'omnidirectional',
    label: '全向听双方',
    shortLabel: '全向',
    desc: '同时拾取双方对话，适合多人圆桌与小组讨论',
  },
  {
    id: 'system-audio',
    label: '系统音频',
    shortLabel: '系统音',
    desc: '拾取设备播放的线上会议或电话语音',
  },
]);

export const DEFAULT_MIC_MODE = 'far-field';

export function normalizeMicMode(mode) {
  return MIC_MODES.some((item) => item.id === mode) ? mode : DEFAULT_MIC_MODE;
}

export function getMicModeMeta(mode) {
  const normalized = normalizeMicMode(mode);
  return MIC_MODES.find((item) => item.id === normalized) || MIC_MODES[0];
}
