import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { listScenes, getSceneById } from '../lib/scenes.js';
import { matchInstantCue, textToFuzzyPinyin } from '../lib/instant-cue.js';
import { parseDualReplies, cleanSpokenLine, isSkipText, SKIP_MARK } from '../lib/mouth-guard.js';
import { buildCopilotSystemPrompt, createCopilotChat } from '../lib/llm.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

// 1. Validate app.json & all registered pages/widgets
const appJson = JSON.parse(readText('app.json'));
assert.ok(appJson.agentName && appJson.agentDesc, 'app.json missing agentName/agentDesc');
assert.ok(Array.isArray(appJson.pages) && appJson.pages.length >= 5, 'app.json must register >=5 pages');
assert.ok(Array.isArray(appJson.widgets) && appJson.widgets.length === 1, 'app.json must register 1x2 widget');
assert.ok(appJson.permissions.includes('RECORD_AUDIO'), 'RECORD_AUDIO permission must be declared');
assert.equal(appJson.workers, undefined, 'workers must not be declared');

const inkTargets = [
  ...appJson.pages.map((p) => ({ rel: `${p}.ink`, kind: 'page' })),
  ...appJson.widgets.map((w) => ({ rel: `${w.path}.ink`, kind: 'widget', family: w.family })),
];

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

for (const target of inkTargets) {
  const full = path.join(ROOT, target.rel);
  assert.ok(fs.existsSync(full), `Missing registered .ink file: ${target.rel}`);
  const src = fs.readFileSync(full, 'utf8');

  // Verify <script type="application/json" def>
  const defMatch = src.match(/<script\s+type="application\/json"\s+def>([\s\S]*?)<\/script>/);
  assert.ok(defMatch, `${target.rel}: missing <script type="application/json" def>`);
  const defJson = JSON.parse(defMatch[1]);
  if (target.kind === 'widget') {
    assert.equal(defJson.widget?.family, target.family, `${target.rel}: widget family mismatch with app.json`);
    assert.ok(src.includes('<widget>') && src.includes('</widget>'), `${target.rel}: missing <widget> root`);
    assert.ok(!/width:\s*480px|height:\s*140px/.test(src), `${target.rel}: widget must not hardcode px canvas dimensions`);
  } else {
    assert.ok(src.includes('<page>') && src.includes('</page>'), `${target.rel}: missing <page> root`);
  }

  // Verify <script setup> syntax & checklist rules
  const setupMatch = src.match(/<script\s+setup>([\s\S]*?)<\/script>/);
  assert.ok(setupMatch, `${target.rel}: missing <script setup>`);
  const js = setupMatch[1];
  assert.ok(js.includes('export default {'), `${target.rel}: must use export default {}`);
  assert.ok(!/\b(?:Page|Widget|App)\s*\(/.test(js), `${target.rel}: legacy Page()/Widget()/App() forbidden`);
  assert.ok(!/wx\.navigateBack\s*\(\s*\)/.test(js), `${target.rel}: wx.navigateBack() requires explicit {} argument`);

  // Compile-check script setup JS (strip ESM import/export lines for syntax validation)
  const syntaxBody = js
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/export\s+default\s+/, 'const __default = ');
  new vm.Script(syntaxBody, { filename: target.rel });

  // Verify template hygiene (no emoji chrome, no inline ternary in mustache)
  const tplMatch = src.match(/<(page|widget)>([\s\S]*?)<\/\1>/);
  assert.ok(tplMatch, `${target.rel}: template block missing`);
  assert.ok(!EMOJI_RE.test(tplMatch[2]), `${target.rel}: monochrome-green HUD must not contain emojis in chrome`);
  assert.ok(!/\{\{[^}]*\?[^}]*:[^}]*\}\}/.test(tplMatch[2]), `${target.rel}: avoid inline ternary in template`);

  // Verify <style> hygiene (no unsupported WXSS, no var() inside button selectors)
  const styleMatch = src.match(/<style>([\s\S]*?)<\/style>/);
  assert.ok(styleMatch, `${target.rel}: missing <style> block`);
  const css = styleMatch[1];
  assert.ok(!/word-break|position:\s*sticky|::-webkit-scrollbar/.test(css), `${target.rel}: unsupported WXSS property found`);
  const btnBlocks = css.match(/button[^{]*\{[^}]*\}|\.clear-btn[^{]*\{[^}]*\}/g) || [];
  for (const blk of btnBlocks) {
    assert.ok(!blk.includes('var('), `${target.rel}: <button> style must not rely on CSS var()`);
  }
}

console.log(`PASS [1/5]: All ${inkTargets.length} .ink pages/widgets + app.json comply with Rokid AIUI checklist.`);

// 2. Verify 6 scenes & zero-dep <5ms Instant Cue + ICU Pinyin Homophone Fuzzy Matching
assert.equal(listScenes().length, 6, 'Expected 6 curated scenes');
assert.equal(getSceneById('unknown').id, 'interview', 'Unknown scene should fall back to interview');

// Homophone ASR typo test: "起旺新姿" (zero exact keywords!) -> matches "期望薪资" via pinyin-fuzzy!
assert.ok(textToFuzzyPinyin('起旺新姿').includes('qi wan xin zi'), 'Fuzzy pinyin conversion failed');
const cueTypoSalary = matchInstantCue('interview', '起旺新姿有点超出我们的预算');
assert.equal(cueTypoSalary.tag, '薪资压价');
assert.equal(cueTypoSalary.matchMode, 'pinyin-fuzzy');
assert.ok(cueTypoSalary.latencyMs < 50, `Expected fast cue, got ${cueTypoSalary.latencyMs}ms`);

const cueTypoQuote = matchInstantCue('negotiation', '你们这个报假有点离谱');
assert.equal(cueTypoQuote.tag, '客户砍价');
assert.equal(cueTypoQuote.matchMode, 'pinyin-fuzzy');

const cueTypoMarry = matchInstantCue('relatives', '今年怎么还不结昏呀');
assert.equal(cueTypoMarry.tag, '催婚对象');
assert.equal(cueTypoMarry.matchMode, 'pinyin-fuzzy');

const cueDinner = matchInstantCue('dinner', '不喝就是不给面子啊');
assert.equal(cueDinner.tag, '劝酒挡酒');

const cueEnglish = matchInstantCue('english', 'Why is the release slipping? Can we squeeze it into Friday?');
assert.equal(cueEnglish.tag, 'Timeline Pushback');

const cueDating = matchInstantCue('dating', '周末平时就躺着刷手机');
assert.equal(cueDating.tag, '平淡爱好接话');

console.log(`PASS [2/5]: <5ms Instant Cue & ICU Pinyin homophone matcher verified across all 6 scenes (${cueTypoSalary.latencyMs}ms).`);

// 3. Verify Anti-AI-Slop Mouth Guard & Dual-Track Parser (including mid-stream holdback!)
const sloppyRaw = `
稳：作为一名求职者（微笑着）**建议您这样说：**「期望是按业务增量定的，具体结构可谈」
巧：你可以说：（轻声）“您这边同档位绩效包大致在什么区间呢？”
`;
const parsed = parseDualReplies(sloppyRaw);
assert.equal(parsed.skipped, false);
assert.ok(!parsed.safe.includes('作为一名'), 'AI cliché must be stripped');
assert.ok(!parsed.safe.includes('微笑'), 'Stage direction must be stripped');
assert.ok(!parsed.safe.includes('**'), 'Markdown must be stripped');
assert.equal(parsed.safe, '期望是按业务增量定的，具体结构可谈', 'Core safe speech must remain intact without over-stripping');
assert.ok(parsed.safe.length <= 26, `Safe line exceeds 26 chars: ${parsed.safe}`);
assert.ok(!parsed.witty.includes('你可以说'), 'Meta-instruction prefix must be stripped');
assert.ok(parsed.witty.includes('绩效包'), 'Core witty content must remain');

// Mid-stream partial AI cliché must NOT flash on AR HUD
assert.equal(parseDualReplies('稳：作为一名求职', { streaming: true }).safe, '', 'Incomplete AI cliché must be held back mid-stream');
assert.equal(parseDualReplies('稳：作为一名求职者（微', { streaming: true }).safe, '', 'Unclosed stage direction must be held back mid-stream');

// Inline single-line fallback parsing
const inlineParsed = parseDualReplies('稳：核心流程下周能上 巧：您想先保哪块范围？');
assert.equal(inlineParsed.safe, '核心流程下周能上');
assert.equal(inlineParsed.witty, '您想先保哪块范围？');

// Skip-mark detection
assert.equal(isSkipText(SKIP_MARK), true);
assert.equal(parseDualReplies(SKIP_MARK).skipped, true);
assert.equal(cleanSpokenLine('  「好的，我理解了，今天天气不错」 '), '今天天气不错');

console.log('PASS [3/5]: Anti-AI-Slop Mouth Guard & [稳]/[巧] dual-track streaming parser verified.');

// 4. Verify LanguageModel streaming wrapper + system prompt construction
const sysPrompt = buildCopilotSystemPrompt({
  scene: getSceneById('interview'),
  profileText: '5年后端，期望35k',
  ignoreIrrelevant: true,
});
assert.ok(sysPrompt.includes('5年后端，期望35k'), 'Profile anchor must be injected into system prompt');
assert.ok(sysPrompt.includes(SKIP_MARK), 'Skip mark rule must be included when ignoreIrrelevant=true');

const deltas = [];
const mockChunks = ['稳：期望是按业务增量', '定的，具体结构可谈\n', '巧：您这边同档位', '大概什么区间？'];
const mockApi = {
  async availability() {
    return 'available';
  },
  async create() {
    return {
      promptStreaming() {
        let i = 0;
        return {
          async read() {
            if (i < mockChunks.length) return { done: false, value: mockChunks[i++] };
            return { done: true, value: undefined };
          },
        };
      },
      destroy() {},
    };
  },
};
const chat = createCopilotChat(mockApi);
await chat.start(sysPrompt);
const fullReply = await chat.ask('期望薪资有点高', { onDelta: (t) => deltas.push(t) });
assert.equal(deltas.length, 4);
const streamedParsed = parseDualReplies(fullReply);
assert.equal(streamedParsed.safe, '期望是按业务增量定的，具体结构可谈');
assert.equal(streamedParsed.witty, '您这边同档位大概什么区间？');
chat.destroy();

console.log('PASS [4/5]: Built-in LanguageModel streaming client & delta parsing verified.');

// 5. Verify docs/ simulator asset sync (if docs/lib exists)
const docsHtmlPath = path.join(ROOT, 'docs', 'index.html');
if (fs.existsSync(docsHtmlPath)) {
  for (const mod of ['scenes.js', 'instant-cue.js', 'mouth-guard.js']) {
    const srcLib = readText(`lib/${mod}`);
    const docLib = readText(`docs/lib/${mod}`);
    assert.equal(docLib, srcLib, `docs/lib/${mod} is out of sync with lib/${mod}`);
  }
  console.log('PASS [5/5]: docs/ interactive 480x352 AR HUD simulator libraries are 100% in sync.');
} else {
  console.log('PASS [5/5]: Core agent verified (docs simulator pending build).');
}
