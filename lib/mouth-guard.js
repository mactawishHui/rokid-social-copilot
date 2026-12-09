// Real-time Anti-AI-Slop Streaming Cleaner & Dual-Track [稳]/[巧] Parser.
//
// Strips robotic LLM filler ("作为AI", "非常感谢您的提问", markdown, stage
// directions) on every streaming delta and enforces concise AR-HUD line lengths
// so the wearer can glance and speak in <0.5s.

export const SKIP_MARK = '\u238B';

const STAGE_DIR_RE = /[（(][^）)]{0,16}(?:微笑|点头|笑|停顿|轻声|语气|看对方|微笑着|举杯|认真|真诚|自信)[^）)]*[）)]/g;
const UNCLOSED_STAGE_RE = /[（(][^）)]{0,16}$/;
const AI_CLICHE_RE = /^(?:作为(?:一名|一个)?(?:AI助手|AI|人工智能助手|人工智能|大语言模型|助手|求职者|谈判专家|高情商助手|晚辈)[，。,.!?\s]*|(?:非常)?感谢(?:您|你)的(?:提问|问题|邀请|关心)[，。,.!?\s]*|好的[，,]?我(?:理解|明白|记下)了[，。,.!?\s]*|建议(?:您|你)(?:这样说|回复)[：:，,\s]*|你可以说[：:，,\s]*|as an? (?:ai assistant|ai|language model|assistant)[,.!?\s]*|sure[,.!]?\s*(?:you can say)?[:\s]*)/i;
const STREAM_HOLD_PREFIX_RE = /^(?:作为|非常感|感谢您|感谢你|好的|建议|你可以|as\s+a|sure[,:\s]*)$/i;
const MARKDOWN_NOISE_RE = /[*_`#>~]+/g;
const QUOTE_WRAP_RE = /^[「」『』“”"'《》\s]+|[「」『』“”"'《》\s]+$/g;

export function isSkipText(text) {
  return typeof text === 'string' && text.trim() === SKIP_MARK;
}

export function cleanSpokenLine(raw, { maxChars = 28, isEnglish = false, streaming = false } = {}) {
  let line = String(raw || '')
    .replace(STAGE_DIR_RE, '')
    .replace(MARKDOWN_NOISE_RE, '')
    .replace(/\s+/g, ' ')
    .replace(QUOTE_WRAP_RE, '')
    .trim();

  if (streaming) {
    // Strip unclosed partial stage direction "(微..." mid-stream
    line = line.replace(UNCLOSED_STAGE_RE, '').trim();
  }

  // Strip repeated leading AI clichés if stacked (even when originally quote-wrapped)
  for (let i = 0; i < 4; i += 1) {
    const next = line.replace(AI_CLICHE_RE, '').replace(QUOTE_WRAP_RE, '').trim();
    if (next === line) break;
    line = next;
  }

  if (!line) return '';

  // Hold back incomplete leading AI-cliché prefixes mid-stream so raw slop never flashes on HUD
  if (
    streaming &&
    (STREAM_HOLD_PREFIX_RE.test(line) ||
      /^(?:作为(?:一名|一个)?[^，。,.!?]{0,6}|(?:非常)?感谢(?:您|你)的?.{0,4}|好的[，,]?我?.{0,4}|建议(?:您|你)?.{0,4}|你可以.{0,3}|as\s+an?\s*(?:ai|assistant|language).{0,8})$/i.test(line))
  ) {
    return '';
  }

  if (isEnglish) {
    const words = line.split(/\s+/);
    if (words.length > 16) {
      return `${words.slice(0, 15).join(' ')}…`;
    }
    return line;
  }

  if (line.length > maxChars) {
    return `${line.slice(0, maxChars - 1)}…`;
  }
  return line;
}

// Parse dual-track model output formatted as:
// 稳：...
// 巧：...
// Tolerates partial streaming states and messy model prefixes ([稳], 1., 安全：, 机智：).
export function parseDualReplies(rawStream, { isEnglish = false, streaming = false } = {}) {
  const text = String(rawStream || '').trim();
  if (!text) return { safe: '', witty: '', skipped: false };
  if (isSkipText(text)) return { safe: '', witty: '', skipped: true };

  const lines = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  let safeRaw = '';
  let wittyRaw = '';

  const safePrefix = /^(?:\[?稳\]?|稳妥|安全|方案\s*1|1[\.、)）]|S(?:afe)?)\s*[：:|\-]?\s*/i;
  const wittyPrefix = /^(?:\[?巧\]?|巧妙|反问|高情商|机智|方案\s*2|2[\.、)）]|W(?:itty)?)\s*[：:|\-]?\s*/i;

  for (const line of lines) {
    if (!safeRaw && safePrefix.test(line)) {
      safeRaw = line.replace(safePrefix, '');
    } else if (!wittyRaw && wittyPrefix.test(line)) {
      wittyRaw = line.replace(wittyPrefix, '');
    } else if (!safeRaw) {
      safeRaw = line;
    } else if (!wittyRaw) {
      wittyRaw = line;
    }
  }

  // Handle single-line inline split like "稳：xxx 巧：yyy"
  if (safeRaw && !wittyRaw) {
    const inlineMatch = safeRaw.match(/^(.*?)\s*(?:\[?巧\]?|巧妙|高情商)\s*[：:]\s*(.+)$/);
    if (inlineMatch) {
      safeRaw = inlineMatch[1];
      wittyRaw = inlineMatch[2];
    }
  }

  const maxChars = isEnglish ? 84 : 26;
  return {
    safe: cleanSpokenLine(safeRaw, { maxChars, isEnglish, streaming }),
    witty: cleanSpokenLine(wittyRaw, { maxChars, isEnglish, streaming }),
    skipped: false,
  };
}
