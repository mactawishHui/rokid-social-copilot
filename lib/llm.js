// Built-in Rokid AIUI LanguageModel streaming wrapper + system prompt builder.
// Requires ZERO external API keys — runs directly on the host LanguageModel capability.

import { SKIP_MARK } from './mouth-guard.js';

const STREAM_POLL_MS = 16;

export function getErrorMessage(error) {
  if (!error) return '未知错误';
  if (typeof error === 'string') return error;
  if (error.message) return error.message;
  if (error.errMsg) return error.errMsg;
  return String(error);
}

function keyedError(key, message) {
  return Object.assign(new Error(message || key), { key });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildCopilotSystemPrompt({ scene, profileText = '', ignoreIrrelevant = true }) {
  const isEn = scene && scene.langHint === 'en';
  const lengthRule = isEn
    ? '每条严格控制在 14 个英文单词以内，地道自然口语，直接可念。'
    : '每条严格控制在 24 个汉字以内，极致口语化，让人扫一眼就能直接张嘴说出来。';

  const parts = [
    '你是佩戴在 Rokid AR 眼镜上的隐蔽社交实时嘴替助手。',
    '你听到的是对面说话人的原话。请替佩戴者立刻拟出两条可以直接脱口而出的回复。',
    '',
    '【铁律】',
    '1. 严禁任何AI客服腔、开场白、Markdown符号、括弧动作或解释说明。',
    `2. ${lengthRule}`,
    '3. 严格只输出两行，格式必须是：',
    '稳：<稳妥得体、不卑不亢的直接回应>',
    '巧：<高情商破局、幽默转折或把球踢回对方的反问>',
    '',
    `【当前场景】${scene ? scene.name : '通用对话'}`,
    scene ? scene.promptRule : '',
  ];

  if (profileText && profileText.trim()) {
    parts.push('', `【佩戴者个人底牌（请自然融入回答，绝不生硬背诵）】`, profileText.trim());
  }

  if (ignoreIrrelevant) {
    parts.push(
      '',
      '【噪音与无关闲聊过滤】',
      `如果对方说的话只是无意义语气词（嗯/哦/好的）、背景噪音或完全不需要回复的闲聊，只输出单个符号「${SKIP_MARK}」，不要输出其他任何字符。`
    );
  }

  return parts.join('\n');
}

export function createCopilotChat(modelApi) {
  let session = null;
  let askQueue = Promise.resolve();

  function resolveApi() {
    if (modelApi) return modelApi;
    return typeof LanguageModel === 'undefined' ? null : LanguageModel;
  }

  async function start(systemPrompt) {
    if (session) return session;
    const api = resolveApi();
    if (!api || typeof api.availability !== 'function') {
      throw keyedError('llmUnavailable', '当前设备未提供 LanguageModel 能力');
    }
    const availability = await api.availability();
    if (availability !== 'available') {
      throw keyedError('llmUnavailable', 'LanguageModel 当前不可用');
    }
    session = await api.create({
      initialPrompts: [{ role: 'system', content: systemPrompt }],
    });
    return session;
  }

  async function readAllText(stream, onDelta) {
    const chunks = [];
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      if (typeof value === 'string' && value.length > 0) {
        chunks.push(value);
        if (onDelta) onDelta(chunks.join(''));
      } else {
        await sleep(STREAM_POLL_MS);
      }
    }
    return chunks.join('');
  }

  function ask(text, { onDelta } = {}) {
    const run = async () => {
      if (!session) throw keyedError('llmNotStarted', '模型会话尚未启动');
      const stream = session.promptStreaming(text);
      return readAllText(stream, onDelta);
    };
    const result = askQueue.then(run, run);
    askQueue = result.catch(() => {});
    return result;
  }

  function destroy() {
    if (session) {
      try { session.destroy(); } catch (_) {}
      session = null;
    }
    askQueue = Promise.resolve();
  }

  return { start, ask, destroy };
}
