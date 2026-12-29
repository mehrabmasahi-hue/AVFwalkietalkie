/*
 * jibi-voice-engine — embed protocol (pure, testable).
 * GPL-3.0-or-later. See LICENSE and NOTICE.
 *
 * The module runs in an iframe on its own origin. The parent (Jibi)
 * sends init + audio bytes with postMessage; the module answers with
 * ready / progress / result / result-update / error. No initData and no token ever
 * reach this module, and nothing here talks to a server.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) root.JibiVoiceProtocol = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var MODULE_ORIGIN = 'https://jibi-voice-engine.mahdiasadyan.workers.dev';
  var PARENT_ORIGIN = 'https://mehrabmasahi-hue.github.io';

  // Safe defaults when the parent sends no caps: 5 minutes / 10 MiB.
  var DEFAULT_CAPS = { fileMaxDurationSec: 300, fileMaxBytes: 10 * 1048576 };
  // Hard ceilings so a buggy or hostile caps value cannot make the
  // module try to decode unbounded audio on a weak phone.
  var CAP_CEILINGS = { fileMaxDurationSec: 3600, fileMaxBytes: 200 * 1048576 };

  var ERROR_CODES = [
    'invalid_message', 'too_large', 'too_long', 'empty_audio',
    'decode_failed', 'transcribe_failed', 'model_failed', 'busy',
    'model_network', 'model_http', 'model_integrity', 'model_unpack',
    'model_wasm_load'
  ];

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function isNonce(v) {
    return typeof v === 'string' && v.length >= 1 && v.length <= 128;
  }
  function isJobId(v) {
    return typeof v === 'string' && v.length >= 1 && v.length <= 128;
  }
  function cleanTitle(v) {
    return typeof v === 'string' ? v.slice(0, 200) : '';
  }
  function positiveNumber(v) {
    return typeof v === 'number' && isFinite(v) && v > 0 ? v : null;
  }

  function sanitizeCaps(caps) {
    var out = {
      fileMaxDurationSec: DEFAULT_CAPS.fileMaxDurationSec,
      fileMaxBytes: DEFAULT_CAPS.fileMaxBytes
    };
    if (!isPlainObject(caps)) return out;
    var dur = positiveNumber(caps.fileMaxDurationSec);
    var bytes = positiveNumber(caps.fileMaxBytes);
    if (dur !== null) {
      out.fileMaxDurationSec = Math.min(Math.floor(dur), CAP_CEILINGS.fileMaxDurationSec);
    }
    if (bytes !== null) {
      out.fileMaxBytes = Math.min(Math.floor(bytes), CAP_CEILINGS.fileMaxBytes);
    }
    return out;
  }

  // Returns { ok:true, nonce, caps } or { ok:false, code }.
  // Origin is checked here; the caller additionally checks
  // event.source === window.parent.
  function validateInit(data, origin) {
    if (origin !== PARENT_ORIGIN) return { ok: false, code: 'invalid_message' };
    if (!isPlainObject(data) || data.type !== 'jibi-voice:init') {
      return { ok: false, code: 'invalid_message' };
    }
    if (!isNonce(data.nonce)) return { ok: false, code: 'invalid_message' };
    return { ok: true, nonce: data.nonce, caps: sanitizeCaps(data.caps) };
  }

  function byteLengthOf(bytes) {
    if (typeof ArrayBuffer !== 'undefined' && bytes instanceof ArrayBuffer) {
      return bytes.byteLength;
    }
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(bytes)) {
      return bytes.byteLength;
    }
    return -1;
  }

  // expectedNonce: nonce from a validated init, or null before init.
  // Returns { ok:true, jobId, title, source?, bytes, maxDurationSec,
  // maxBytes } or { ok:false, code, jobId? } — jobId is echoed only
  // when it is itself well-formed, so the parent can match the error
  // to a job. Optional source ('file' | 'voice') is kept only when it
  // is exactly one of those; anything else is ignored, never fatal.
  function validateTranscribe(data, origin, expectedNonce, caps) {
    var safeCaps = sanitizeCaps(caps);
    function fail(code, jobId) {
      var r = { ok: false, code: code };
      if (isJobId(jobId)) r.jobId = jobId;
      return r;
    }
    if (origin !== PARENT_ORIGIN) return fail('invalid_message');
    if (!isPlainObject(data) || data.type !== 'jibi-voice:transcribe-bytes') {
      return fail('invalid_message', data && data.jobId);
    }
    if (!expectedNonce || data.nonce !== expectedNonce) {
      return fail('invalid_message', data.jobId);
    }
    if (!isJobId(data.jobId)) return fail('invalid_message');
    var len = byteLengthOf(data.bytes);
    if (len < 0) return fail('invalid_message', data.jobId);
    if (len === 0) return fail('empty_audio', data.jobId);
    if (len > safeCaps.fileMaxBytes) return fail('too_large', data.jobId);
    var jobDur = positiveNumber(data.maxDurationSec);
    var maxDurationSec = jobDur === null
      ? safeCaps.fileMaxDurationSec
      : Math.min(Math.floor(jobDur), safeCaps.fileMaxDurationSec);
    var out = {
      ok: true,
      jobId: data.jobId,
      title: cleanTitle(data.title),
      bytes: data.bytes,
      maxDurationSec: maxDurationSec,
      maxBytes: safeCaps.fileMaxBytes
    };
    if (data.source === 'file' || data.source === 'voice') {
      out.source = data.source;
    }
    return out;
  }

  function clampRatio(ratio) {
    var n = typeof ratio === 'number' && isFinite(ratio) ? ratio : 0;
    return Math.min(1, Math.max(0, n));
  }

  function makeReady(nonce, modelState) {
    return { type: 'jibi-voice:ready', nonce: nonce, modelState: modelState };
  }
  function makeProgress(nonce, jobId, ratio, stage) {
    return {
      type: 'jibi-voice:progress', nonce: nonce, jobId: jobId,
      ratio: clampRatio(ratio), stage: String(stage || '')
    };
  }
  // Result payload (shared by result and result-update):
  //   { jobId, title, source?, rawText, cleanText, text: cleanText,
  //     segments: [{ start, end, text: raw, cleanText: editedClean }] }
  // `source` ('file' | 'voice') is present only when known. `text`
  // mirrors `cleanText` so older parents keep working. A payload
  // without raw/clean fields (plain { segments, text }) is treated
  // as raw = clean = text.
  function resultPayload(jobId, title, result) {
    var r = isPlainObject(result) ? result : {};
    var rawText = typeof r.rawText === 'string' ? r.rawText
      : (typeof r.text === 'string' ? r.text : '');
    var cleanText = typeof r.cleanText === 'string' ? r.cleanText : rawText;
    var segments = (Array.isArray(r.segments) ? r.segments : [])
      .filter(function (s) {
        return s && ((typeof s.text === 'string' && s.text.trim()) ||
                     (typeof s.cleanText === 'string' && s.cleanText.trim()));
      })
      .map(function (s) {
        var raw = typeof s.text === 'string' ? s.text : '';
        return {
          start: typeof s.start === 'number' && isFinite(s.start) ? s.start : 0,
          end: typeof s.end === 'number' && isFinite(s.end) ? s.end : 0,
          text: raw,
          cleanText: typeof s.cleanText === 'string' ? s.cleanText : raw
        };
      });
    var payload = {
      jobId: jobId,
      title: cleanTitle(title),
      rawText: rawText,
      cleanText: cleanText,
      text: cleanText,
      segments: segments
    };
    if (r.source === 'file' || r.source === 'voice') {
      payload.source = r.source;
    }
    return payload;
  }
  function makeResult(nonce, jobId, title, result) {
    return Object.assign(
      { type: 'jibi-voice:result', nonce: nonce },
      resultPayload(jobId, title, result));
  }
  // Sent after every segment edit or clean/raw view change inside
  // the module, with exactly the result payload above.
  function makeResultUpdate(nonce, jobId, title, result) {
    return Object.assign(
      { type: 'jibi-voice:result-update', nonce: nonce },
      resultPayload(jobId, title, result));
  }
  function makeError(nonce, jobId, code) {
    return {
      type: 'jibi-voice:error', nonce: nonce, jobId: jobId,
      code: ERROR_CODES.indexOf(code) >= 0 ? code : 'transcribe_failed'
    };
  }

  // File picks inside the module get a file- prefixed jobId so the
  // parent can tell them apart from jobs it sent itself.
  function makeFileJobId(counter, randomPart) {
    var suffix = typeof randomPart === 'string' && randomPart
      ? '-' + randomPart.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 36)
      : '';
    return 'file-' + counter + suffix;
  }

  // Engine words -> { segments:[{start,end,text}], text }.
  // Words carry { text, start, end, join }; "\n" / "\n\n" are breaks.
  function wordsToResult(words) {
    var segments = [];
    var text = '';
    var cue = null;
    function flush() {
      if (cue && cue.text.trim()) segments.push(cue);
      cue = null;
    }
    (Array.isArray(words) ? words : []).forEach(function (w) {
      if (!w || typeof w.text !== 'string') return;
      if (w.text === '\n' || w.text === '\n\n') {
        flush();
        text += w.text;
        return;
      }
      if (!w.text) return;
      text += (text && !/[\s\n]$/.test(text) && !w.join ? ' ' : '') + w.text;
      if (!cue) {
        cue = { start: Number(w.start) || 0, end: Number(w.end) || 0, text: '' };
      }
      cue.text += (cue.text && !w.join ? ' ' : '') + w.text;
      if (Number(w.end)) cue.end = Number(w.end);
      var longEnough = cue.end - cue.start >= 7;
      var sentenceEnd = /[.؟!…]$/.test(w.text);
      if ((longEnough || sentenceEnd) && cue.text.length >= 12) flush();
    });
    flush();
    return { segments: segments, text: text.trim() };
  }

  return {
    MODULE_ORIGIN: MODULE_ORIGIN,
    PARENT_ORIGIN: PARENT_ORIGIN,
    DEFAULT_CAPS: DEFAULT_CAPS,
    CAP_CEILINGS: CAP_CEILINGS,
    ERROR_CODES: ERROR_CODES,
    sanitizeCaps: sanitizeCaps,
    validateInit: validateInit,
    validateTranscribe: validateTranscribe,
    clampRatio: clampRatio,
    makeReady: makeReady,
    makeProgress: makeProgress,
    makeResult: makeResult,
    makeResultUpdate: makeResultUpdate,
    makeError: makeError,
    makeFileJobId: makeFileJobId,
    wordsToResult: wordsToResult
  };
});
