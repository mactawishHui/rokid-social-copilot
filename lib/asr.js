// Streaming ASR pipeline for Rokid AIUI:
// getUserMedia (capture mode preserved) -> Ink MediaRecorder (16kHz mono Ogg/Opus)
// -> SpeechRecognitionSession (continuous VAD or single-turn dictation).

const OPUS_MIME = 'audio/ogg;codecs=opus';
const TIMEOUT_MS = 15000;
const FRAME_MS = 250;
const MAX_PENDING_BYTES = 128000;
const PREFERRED_VAD_SILENCE_MS = 750;
const MICROPHONE_MODES = Object.freeze(['wearer', 'far-field', 'omnidirectional']);

function recognizerError(key, detail) {
  return Object.assign(new Error(detail || key), { key });
}

function buildAudioConstraintChain(captureMode) {
  if (captureMode === 'system-audio') {
    return [
      { captureSource: 'system-audio' },
      { captureSource: 'microphone' },
      true,
    ];
  }
  const microphoneMode = MICROPHONE_MODES.includes(captureMode) ? captureMode : 'far-field';
  return [
    { captureSource: 'microphone', microphoneMode, echoCancellation: false },
    { captureSource: 'microphone', microphoneMode },
    { captureSource: 'microphone' },
    true,
  ];
}

async function openAudioStream(captureMode) {
  const devices = typeof navigator === 'undefined' ? null : navigator.mediaDevices;
  if (!devices?.getUserMedia) throw recognizerError('recorderUnsupported');
  let lastError = null;
  for (const audio of buildAudioConstraintChain(captureMode)) {
    try {
      return await devices.getUserMedia({
        audio: { ...(audio === true ? {} : audio), sampleRate: 16000, channelCount: 1 },
      });
    } catch (error) {
      lastError = error;
      if (!error || error.name !== 'OverconstrainedError') {
        throw recognizerError('micUnsupported', (error && (error.message || error.name)) || String(error));
      }
    }
  }
  throw recognizerError('micUnsupported', (lastError && (lastError.message || lastError.name)) || '');
}

function isOggOpusHeader(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 35) return false;
  const packetOffset = 27 + bytes[26];
  if (packetOffset + 8 > bytes.length) return false;
  const matches = (offset, text) => Array.from(text)
    .every((char, index) => bytes[offset + index] === char.charCodeAt(0));
  return matches(0, 'OggS') && matches(packetOffset, 'OpusHead');
}

function negotiateSegmentation(capabilities) {
  const modes = Array.isArray(capabilities && capabilities.segmentationModes)
    ? capabilities.segmentationModes
    : [];
  if (modes.includes('vad')) {
    const timing = capabilities && capabilities.vadSilenceDuration;
    if (timing && timing.supported && typeof timing.minMs === 'number' && typeof timing.maxMs === 'number') {
      return {
        mode: 'vad',
        silenceDurationMs: Math.min(timing.maxMs, Math.max(timing.minMs, PREFERRED_VAD_SILENCE_MS)),
      };
    }
    return 'vad';
  }
  throw recognizerError('vadUnsupported');
}

function readSegment(event) {
  const results = event && event.results;
  if (!results || typeof results.length !== 'number') return { index: -1, text: '', isFinal: false };
  const index = typeof event.resultIndex === 'number' ? event.resultIndex : results.length - 1;
  const result = results[index];
  const alternative = result && result[0];
  return {
    index,
    text: alternative && alternative.transcript ? alternative.transcript : '',
    isFinal: Boolean(result && result.isFinal),
  };
}

export function collectTranscript(event) {
  const results = event && event.results ? event.results : [];
  let transcript = '';
  for (let index = 0; index < results.length; index += 1) {
    const alternative = results[index] && results[index][0];
    if (alternative && alternative.transcript) transcript += alternative.transcript;
  }
  return transcript;
}

export function describeAsrError(payload = {}) {
  const map = {
    sessionUnsupported: '当前设备不支持实时语音识别',
    recorderUnsupported: '当前设备不支持麦克风录音',
    micUnsupported: '无法打开麦克风，请检查录音权限',
    formatUnsupported: '当前设备不支持 Ogg/Opus 语音流',
    opusHeader: '语音流封装异常，请重试',
    vadUnsupported: '当前环境不支持实时断句',
    uploadBackpressure: '网络拥塞，语音上传已重置',
    startTimeout: '启动麦克风超时',
    stopTimeout: '结束录音超时',
    resultTimeout: '等待识别结果超时',
    recognitionFailed: '语音识别中断，请重试',
  };
  return map[payload.key] || payload.message || '语音通道异常';
}

function releaseStream(stream) {
  for (const track of stream?.getTracks() || []) {
    try { track.stop(); } catch (_) {}
  }
}

export function createRecognizer({
  SpeechRecognitionSession,
  captureMode = 'far-field',
  vad = false,
  lang = 'zh-CN',
} = {}) {
  let current = null;
  const api = { start, stop, abort };
  const live = (run) => current === run;

  function dispose(run, abortAudio) {
    current = null;
    clearTimeout(run.timer);
    if (abortAudio && run.writer) {
      try { Promise.resolve(run.writer.abort()).catch(() => {}); } catch (_) {}
    }
    if (run.recorder && run.recorder.state !== 'inactive') {
      try { run.recorder.stop(); } catch (_) {}
    }
    releaseStream(run.stream);
  }

  function finish(run, key, message = '') {
    if (!live(run)) return;
    dispose(run, Boolean(key) || !run.closing);
    if (key) {
      api.onerror?.({ key, message });
    }
    api.onend?.();
  }

  function fail(run, error) {
    finish(run, error?.key || 'recognitionFailed', error?.message || String(error));
  }

  function enqueue(run, blob) {
    if (!live(run) || !blob?.size) return;
    run.pendingBytes += blob.size;
    if (run.pendingBytes > MAX_PENDING_BYTES) {
      finish(run, 'uploadBackpressure');
      return;
    }
    run.queue = run.queue.then(async () => {
      if (!live(run)) return;
      const buffer = await blob.arrayBuffer();
      if (!live(run)) return;
      if (!run.headerSent) {
        if (!isOggOpusHeader(buffer)) throw recognizerError('opusHeader');
        run.headerSent = true;
      }
      await run.writer.write(buffer);
      run.pendingBytes -= blob.size;
    });
    run.queue.catch((error) => fail(run, error));
  }

  async function start() {
    if (current) return;
    const run = { queue: Promise.resolve(), pendingBytes: 0, lastFinalIndex: -1 };
    current = run;
    run.timer = setTimeout(() => finish(run, 'startTimeout'), TIMEOUT_MS);
    try {
      if (typeof SpeechRecognitionSession?.getCapabilities !== 'function') {
        throw recognizerError('sessionUnsupported');
      }
      const Recorder = typeof MediaRecorder === 'undefined' ? null : MediaRecorder;
      if (!Recorder) throw recognizerError('recorderUnsupported');
      const capabilities = await SpeechRecognitionSession.getCapabilities();
      if (!live(run)) return;
      const formats = Array.isArray(capabilities?.audioFormats) ? capabilities.audioFormats : [];
      if (
        !formats.some((format) => String(format?.mimeType).toLowerCase().replace(/\s/g, '') === OPUS_MIME) ||
        (typeof Recorder.isTypeSupported === 'function' && !Recorder.isTypeSupported(OPUS_MIME))
      ) {
        throw recognizerError('formatUnsupported');
      }
      const segmentation = vad ? negotiateSegmentation(capabilities) : undefined;

      const stream = await openAudioStream(captureMode);
      if (!live(run)) {
        releaseStream(stream);
        return;
      }
      run.stream = stream;
      const recorder = new Recorder(stream, { mimeType: OPUS_MIME });
      run.recorder = recorder;
      const session = new SpeechRecognitionSession({
        lang,
        interimResults: Boolean(capabilities.interimResults),
        audio: { mimeType: OPUS_MIME },
        ...(vad ? { segmentation } : {}),
      });
      run.writer = session.audio.getWriter();

      session.onresult = (event) => {
        if (!live(run)) return;
        if (!vad) {
          api.onresult?.(event);
          return;
        }
        const { index, text, isFinal } = readSegment(event);
        if (isFinal) {
          if (index <= run.lastFinalIndex) return;
          run.lastFinalIndex = index;
          if (text) api.onsegment?.({ text });
          api.oninterim?.({ text: '' });
        } else {
          api.oninterim?.({ text });
        }
      };
      session.onerror = (event) => finish(run, event?.error || 'recognitionFailed', event?.message);
      session.onend = () => finish(run);

      recorder.onstart = () => {
        if (!live(run) || run.stopping) return;
        clearTimeout(run.timer);
        api.onstart?.();
      };
      recorder.ondataavailable = (event) => enqueue(run, event.data);
      recorder.onerror = (event) => finish(run, 'micUnsupported', event.error?.message || event.message);
      recorder.onstop = async () => {
        if (!live(run)) return;
        releaseStream(run.stream);
        run.stream = null;
        clearTimeout(run.timer);
        run.timer = setTimeout(() => finish(run, 'resultTimeout'), TIMEOUT_MS);
        try {
          await run.queue;
          if (!live(run)) return;
          if (!run.headerSent) {
            finish(run);
            return;
          }
          run.closing = true;
          await run.writer.close();
        } catch (error) {
          fail(run, error);
        }
      };
      recorder.start(FRAME_MS);
    } catch (error) {
      fail(run, error);
    }
  }

  function stop() {
    const run = current;
    if (!run || run.stopping) return;
    run.stopping = true;
    if (!run.recorder) {
      finish(run);
      return;
    }
    clearTimeout(run.timer);
    run.timer = setTimeout(() => finish(run, 'stopTimeout'), TIMEOUT_MS);
    try {
      run.recorder.stop();
    } catch (error) {
      fail(run, error);
    }
  }

  function abort() {
    if (current) dispose(current, true);
  }

  return api;
}
