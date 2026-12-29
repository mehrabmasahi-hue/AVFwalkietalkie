/*
 * jibi-voice-engine — conservative local transcript cleanup (pure,
 * testable). GPL-3.0-or-later. See LICENSE and NOTICE.
 *
 * Everything here runs on the device; nothing is sent anywhere.
 * The rules are deliberately conservative:
 *   - no word is guessed, added (except a final '.' on a clear
 *     sentence) or deleted — fillers and repeated words stay;
 *   - spacing, ZWNJ (نیم‌فاصله) and punctuation are normalized only
 *     where the correct form is unambiguous;
 *   - numbers/money/dates/times are normalized only when certain:
 *     word-times («ساعت نه و نیم») and ambiguous dates («12/5») are
 *     left exactly as recognized, and a word-amount becomes digits
 *     only in the simple «<number> <scale> تومان/ریال» shape.
 * The raw transcript is always kept untouched next to the clean one,
 * so the clean view is fully reversible.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) root.JibiVoiceClean = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var ZWNJ = '‌';
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  function toFaDigits(s) {
    return String(s).replace(/[0-9٠-٩۰-۹]/g, function (ch) {
      var code = ch.charCodeAt(0);
      var n = code >= 0x06F0 ? code - 0x06F0
        : code >= 0x0660 ? code - 0x0660
        : code - 0x30;
      return FA_DIGITS[n];
    });
  }
  function toLatinDigits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, function (ch) {
      var code = ch.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }
  function faNumber(n) {
    return toFaDigits(String(n));
  }
  // 5000000 -> ۵٬۰۰۰٬۰۰۰ (Persian thousands separator ٬).
  function faGrouped(digitsLatin) {
    var s = String(digitsLatin).replace(/^0+(?=\d)/, '');
    var out = '';
    while (s.length > 3) {
      out = '٬' + toFaDigits(s.slice(-3)) + out;
      s = s.slice(0, -3);
    }
    return toFaDigits(s) + out;
  }
  function pad2(n) {
    return (n < 10 ? '۰' : '') + faNumber(n);
  }

  /* ---------------- money: word amount -> digits ---------------- */
  // Only the simple, certain shape: one number word + one scale word
  // + تومان/تومن/ریال («پنج میلیون تومان» -> «۵ میلیون تومان»).
  // Compounds («بیست و پنج میلیون تومان», «دو هزار و پانصد تومان»)
  // and non-money amounts («پنج میلیون نفر») stay as words.
  var NUMBER_WORDS = {
    'یک': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6,
    'هفت': 7, 'هشت': 8, 'نه': 9, 'ده': 10, 'یازده': 11,
    'دوازده': 12, 'سیزده': 13, 'چهارده': 14, 'پانزده': 15,
    'شانزده': 16, 'هفده': 17, 'هجده': 18, 'نوزده': 19,
    'بیست': 20, 'سی': 30, 'چهل': 40, 'پنجاه': 50, 'شصت': 60,
    'هفتاد': 70, 'هشتاد': 80, 'نود': 90, 'صد': 100, 'دویست': 200,
    'سیصد': 300, 'چهارصد': 400, 'پانصد': 500, 'ششصد': 600,
    'هفتصد': 700, 'هشتصد': 800, 'نهصد': 900
  };
  var NUMBER_WORD_RE = Object.keys(NUMBER_WORDS).join('|');
  var MONEY_WORD_RE = new RegExp(
    '(^|[\\s«(\\[،؛:])(' + NUMBER_WORD_RE + ')\\s+' +
    '(هزار|میلیون|میلیارد)\\s+(تومان|تومن|ریال)' +
    '(?=$|[\\s،؛.؟!:…»)\\]])', 'g');
  // A compound amount before the match («… میلیون و پانصد هزار تومان»)
  // means the simple shape is only part of a bigger amount: skip it.
  var COMPOUND_BEFORE_RE = new RegExp(
    '(?:' + NUMBER_WORD_RE + '|هزار|میلیون|میلیارد)\\s+و\\s*$');

  function cleanMoneyWords(text) {
    return text.replace(MONEY_WORD_RE, function (m, before, word, scale, currency, offset, whole) {
      if (COMPOUND_BEFORE_RE.test(whole.slice(0, offset + before.length))) return m;
      return before + faNumber(NUMBER_WORDS[word]) + ' ' + scale + ' ' + currency;
    });
  }

  /* ---------------- numeric tokens ---------------- */
  var DIGIT_RUN_RE = /[0-9٠-٩۰-۹]+(?:[.,\/:\-][0-9٠-٩۰-۹]+)*/g;
  var MONEY_AFTER_RE = /^\s*(تومان|تومن|ریال|دلار|یورو|پوند)(?=$|[\s،؛.؟!:…»)\]])/;
  var DECIMAL_UNIT_AFTER_RE = /^\s*(تومان|تومن|ریال|دلار|یورو|پوند|میلیون|میلیارد|هزار|درصد|کیلو|گرم|لیتر|متر|سانتی‌متر)(?=$|[\s،؛.؟!:…»)\]])/;

  function wordBefore(text, offset) {
    var m = /([A-Za-z]+|[\u0600-\u06FF]+)\s*$/.exec(text.slice(0, offset));
    return m ? m[1] : '';
  }
  function wordAfter(text, offset) {
    var m = /^\s*([A-Za-z]+|[\u0600-\u06FF]+)/.exec(text.slice(offset));
    return m ? m[1] : '';
  }
  function isLatinWord(w) { return /^[A-Za-z]+$/.test(w); }

  // One numeric token -> normalized form, or the token unchanged when
  // its meaning is ambiguous (fraction vs date, invalid time/date,
  // version/IP-like dotted runs, identifiers next to Latin words).
  function cleanNumericToken(token, before, after) {
    var latin = toLatinDigits(token);
    var parts, a, b, c;

    // Full date, year first: 1403/5/12 -> ۱۴۰۳/۰۵/۱۲.
    parts = /^(\d{4})([\/\-])(\d{1,2})\2(\d{1,2})$/.exec(latin);
    if (parts) {
      a = +parts[1]; b = +parts[3]; c = +parts[4];
      var jalali = a >= 1200 && a <= 1500;
      var gregorian = a >= 1900 && a <= 2100;
      if ((jalali || gregorian) && b >= 1 && b <= 12 && c >= 1 && c <= 31) {
        return faNumber(a) + parts[2] + pad2(b) + parts[2] + pad2(c);
      }
      return token; // date-shaped but invalid: do not touch
    }
    // Full date, year last: digits + padding only, never reorder
    // (day/month order is not guessed).
    parts = /^(\d{1,2})([\/\-])(\d{1,2})\2(\d{4})$/.exec(latin);
    if (parts) {
      a = +parts[1]; b = +parts[3]; c = +parts[4];
      if (a >= 1 && a <= 31 && b >= 1 && b <= 31 && (a <= 12 || b <= 12) &&
          ((c >= 1200 && c <= 1500) || (c >= 1900 && c <= 2100))) {
        return pad2(a) + parts[2] + pad2(b) + parts[2] + faNumber(c);
      }
      return token;
    }
    // Time: 9:30 -> ۹:۳۰, 21:45:07 stays a time. Invalid -> untouched.
    parts = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(latin);
    if (parts) {
      a = +parts[1]; b = +parts[2]; c = parts[3] === undefined ? null : +parts[3];
      if (a <= 23 && b <= 59 && (c === null || c <= 59)) {
        return faNumber(a) + ':' + pad2(b) + (c === null ? '' : ':' + pad2(c));
      }
      return token;
    }
    // Thousands groups with Latin commas: 5,000 / 12,500,000.
    if (/^\d{1,3}(,\d{3})+$/.test(latin)) {
      return faGrouped(latin.replace(/,/g, ''));
    }
    // Decimal: 2.5 -> ۲٫۵. Comma decimal only with a unit after it
    // (otherwise it may be a list); dotted runs (IP/version) untouched.
    parts = /^(\d+)([.,])(\d+)$/.exec(latin);
    if (parts) {
      if (parts[2] === '.' || DECIMAL_UNIT_AFTER_RE.test(after)) {
        return toFaDigits(parts[1]) + '٫' + toFaDigits(parts[3]);
      }
      return token;
    }
    // Hyphen range / grouped id: 1400-1403 -> ۱۴۰۰-۱۴۰۳ (digits only).
    if (/^\d+(?:-\d+)+$/.test(latin)) {
      return toFaDigits(latin);
    }
    // Anything else with a separator (12/5, 3/4, 1.2.3, 9:5) is
    // ambiguous: leave it exactly as recognized.
    if (/[.,\/:\-]/.test(latin)) return token;

    // Plain integer.
    var digits = latin.replace(/^0+(?=\d)/, '');
    var money = MONEY_AFTER_RE.test(after);
    if (digits.length >= 10) return toFaDigits(latin); // phone/card/id
    if ((money && digits.length >= 4) || digits.length >= 5) {
      return faGrouped(digits);
    }
    return toFaDigits(latin);
  }

  function cleanNumbers(text) {
    // «ساعت 9 و 30 دقیقه» -> «ساعت ۹:۳۰» (certain). Word-times and
    // «ساعت ۹ و نیم» are not converted; only their digits normalize.
    text = text.replace(
      /ساعت\s+([0-9٠-٩۰-۹]{1,2})\s+و\s+([0-9٠-٩۰-۹]{1,2})\s+دقیقه(?=$|[\s،؛.؟!:…»)\]])/g,
      function (m, h, min) {
        var hh = +toLatinDigits(h);
        var mm = +toLatinDigits(min);
        if (hh > 23 || mm > 59) return m;
        return 'ساعت ' + faNumber(hh) + ':' + pad2(mm);
      });
    // «ساعت ۹ : ۳۰» -> «ساعت ۹:۳۰».
    text = text.replace(
      /ساعت\s+([0-9٠-٩۰-۹]{1,2})\s*:\s*([0-9٠-٩۰-۹]{2})(?![0-9٠-٩۰-۹])/g,
      function (m, h, min) {
        var hh = +toLatinDigits(h);
        var mm = +toLatinDigits(min);
        if (hh > 23 || mm > 59) return m;
        return 'ساعت ' + faNumber(hh) + ':' + pad2(mm);
      });

    return text.replace(DIGIT_RUN_RE, function (token, offset, whole) {
      var before = whole.slice(0, offset);
      var after = whole.slice(offset + token.length);
      // Identifier next to Latin letters (iPhone15, v2, 15Pro,
      // «iPhone 15», «15 Pro»): not a Persian number, leave it.
      if (/[A-Za-z_]$/.test(before) || /^[A-Za-z_]/.test(after)) return token;
      if (isLatinWord(wordBefore(whole, offset))) return token;
      if (isLatinWord(wordAfter(whole, offset + token.length))) return token;
      return cleanNumericToken(token, before, after);
    });
  }

  /* ---------------- segment / paragraph cleanup ---------------- */

  // Clean one subtitle segment. No final '.' is added here: a cue may
  // end mid-sentence, and inventing sentence ends per cue would lie.
  function cleanSegmentText(raw) {
    if (typeof raw !== 'string') return '';
    var text = raw
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
      .replace(/\t/g, ' ')
      .replace(/\r\n?/g, '\n')
      .replace(/\n/g, ' ')
      // Arabic letter forms the recognizer may emit -> Persian.
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/ى/g, 'ی')
      .replace(/ـ/g, '') // tatweel/kashida
      .replace(/[ ]+/g, ' ');

    text = cleanMoneyWords(text);
    text = cleanNumbers(text);

    // Latin punctuation in Persian context -> Persian punctuation.
    text = text
      .replace(/([\u0600-\u06FF])\s*,\s*/g, '$1، ')
      .replace(/([\u0600-\u06FF])\s*;\s*/g, '$1؛ ')
      .replace(/([\u0600-\u06FF])\s*\?\s*/g, '$1؟ ');

    // ZWNJ: no spaces around an existing one.
    text = text.replace(/\s*‌\s*/g, ZWNJ);
    // می / نمی prefix: «می روم» -> «می‌روم», «نمی دانم» -> «نمی‌دانم».
    text = text.replace(
      /(^|[\s«(\[،؛:])(نمی|می)\s+(?=[\u0600-\u06FF])/g,
      '$1$2' + ZWNJ);
    // Plural ها/های and superlative ترین suffixes. Comparative تر is
    // left alone: it is also a word of its own («لباس تر است»).
    text = text.replace(
      /([\u0600-\u06FF])\s+(ها|های|ترین)(?=$|[\s،؛.؟!:…»)\]])/g,
      '$1' + ZWNJ + '$2');
    // Ezafe ی after ه: «خانه ی من» -> «خانه‌ی من».
    text = text.replace(
      /ه\s+ی(?=$|[\s،؛.؟!:…»)\]])/g,
      'ه' + ZWNJ + 'ی');

    // Ellipsis and repeated punctuation.
    text = text
      .replace(/\.{3,}/g, '…')
      .replace(/([،؛؟!])\1+/g, '$1')
      .replace(/\.\./g, '.')
      .replace(/::+/g, ':');

    // Punctuation spacing: none before, one after (never inside a
    // time/ratio colon or a decimal/thousands separator).
    text = text
      .replace(/\s+([،؛.؟!:…»)\]])/g, '$1')
      .replace(/([،؛؟!…])(?=[\u0600-\u06FFa-zA-Z0-9۰-۹])/g, '$1 ')
      // '.' before a digit may be a decimal/IP/version dot: no space.
      .replace(/\.(?=[\u0621-\u064A\u0671-\u06D3a-zA-Z])/g, '. ')
      // ':' before a digit is a time/ratio; Persian digits live in
      // the same Unicode block as letters, so name letters only.
      .replace(/:(?=[\u0621-\u064A\u0671-\u06D3a-zA-Z])/g, ': ')
      .replace(/([«(\[])\s+/g, '$1')
      .replace(/([\u0600-\u06FF])(\()/g, '$1 $2')
      .replace(/([»)\]])(?=[\u0600-\u06FF])/g, '$1 ');

    return text.replace(/[ ]+/g, ' ').trim();
  }

  var CONNECTOR_END = {
    'و': 1, 'که': 1, 'به': 1, 'از': 1, 'در': 1, 'با': 1, 'برای': 1,
    'تا': 1, 'یا': 1, 'اما': 1, 'ولی': 1, 'چون': 1, 'اگر': 1,
    'این': 1, 'آن': 1, 'می': 1, 'نمی': 1
  };
  var QUESTION_START = {
    'آیا': 1, 'چرا': 1, 'چطور': 1, 'چگونه': 1, 'کی': 1, 'کجا': 1,
    'چند': 1, 'مگه': 1, 'مگر': 1, 'چه': 1, 'چی': 1
  };

  // Add a final '.' only to a clear, complete-looking sentence.
  // Questions without '؟', fragments ending in a connector, and
  // one-word paragraphs are left without invented punctuation.
  function addFinalPunctuation(paragraph) {
    var text = paragraph.trim();
    if (!text) return text;
    if (/[.!؟…:؛،»)\]٪%]$/.test(text)) return text;
    var words = text.split(/\s+/);
    if (words.length < 3) return text;
    var last = words[words.length - 1].replace(/[،؛:]+$/, '');
    if (CONNECTOR_END[last]) return text;
    var first = words[0].replace(/^[«(\[]+/, '');
    if (QUESTION_START[first]) return text;
    return text + '.';
  }

  // Clean a whole transcript: existing paragraph breaks are kept
  // (single line breaks become spaces), each paragraph gets the
  // segment cleanup plus a conservative final '.'.
  function cleanFullText(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/\r\n?/g, '\n')
      .split(/\n\s*\n+/)
      .map(function (p) { return addFinalPunctuation(cleanSegmentText(p)); })
      .filter(function (p) { return p; })
      .join('\n\n');
  }

  /* ---------------- result state ---------------- */
  // State keeps raw and clean side by side. User edits land only on
  // cleanSegments (verbatim, apart from trimming/newlines); rawText
  // and raw segment texts never change, so raw is one tap away and
  // fully reversible after any edit.

  function createResultState(input) {
    var opts = input || {};
    var rawSegments = (Array.isArray(opts.segments) ? opts.segments : [])
      .filter(function (s) { return s && typeof s.text === 'string' && s.text.trim(); })
      .map(function (s) {
        return {
          start: typeof s.start === 'number' && isFinite(s.start) ? s.start : 0,
          end: typeof s.end === 'number' && isFinite(s.end) ? s.end : 0,
          text: s.text
        };
      });
    return {
      jobId: typeof opts.jobId === 'string' ? opts.jobId : '',
      title: typeof opts.title === 'string' ? opts.title : '',
      source: opts.source === 'file' || opts.source === 'voice' ? opts.source : null,
      rawText: typeof opts.rawText === 'string' ? opts.rawText : '',
      rawSegments: rawSegments,
      cleanSegments: rawSegments.map(function (s) { return cleanSegmentText(s.text); }),
      view: 'clean' // 'clean' | 'raw'
    };
  }

  function setView(state, view) {
    if (!state || (view !== 'clean' && view !== 'raw') || state.view === view) {
      return state;
    }
    var next = Object.assign({}, state);
    next.view = view;
    return next;
  }

  // The user's edit is authoritative: it is stored as typed (trimmed,
  // newlines folded to spaces for a single cue), never re-cleaned,
  // so the user can also undo a normalization by hand.
  function applySegmentEdit(state, index, text) {
    if (!state || typeof index !== 'number' ||
        index < 0 || index >= state.cleanSegments.length) {
      return state;
    }
    var value = typeof text === 'string'
      ? text.replace(/\r\n?/g, '\n').replace(/\n+/g, ' ').trim()
      : '';
    if (state.cleanSegments[index] === value) return state;
    var next = Object.assign({}, state);
    next.cleanSegments = state.cleanSegments.slice();
    next.cleanSegments[index] = value;
    return next;
  }

  // Paragraph break before segment i: a blank line in the raw text
  // between the two raw segments, or a long pause (a shorter pause
  // counts only after a sentence end). Nothing else invents breaks.
  function segmentBreaks(state) {
    var breaks = state.rawSegments.map(function () { return false; });
    var cursor = 0;
    var prevEndPos = null;
    state.rawSegments.forEach(function (seg, i) {
      var idx = state.rawText.indexOf(seg.text, cursor);
      if (idx >= 0) {
        if (i > 0 && prevEndPos !== null &&
            /\n\s*\n/.test(state.rawText.slice(prevEndPos, idx))) {
          breaks[i] = true;
        }
        cursor = idx + seg.text.length;
        prevEndPos = cursor;
      }
      if (i > 0 && !breaks[i]) {
        var gap = seg.start - state.rawSegments[i - 1].end;
        var prevClean = (state.cleanSegments[i - 1] || '').trim();
        if (gap >= 2.5 || (gap >= 1.2 && /[.!؟…]$/.test(prevClean))) {
          breaks[i] = true;
        }
      }
    });
    return breaks;
  }

  function getCleanText(state) {
    if (!state) return '';
    if (!state.rawSegments.length) return cleanFullText(state.rawText);
    var breaks = segmentBreaks(state);
    var paragraphs = [];
    var current = [];
    state.cleanSegments.forEach(function (text, i) {
      var value = (text || '').trim();
      if (i > 0 && breaks[i] && current.length) {
        paragraphs.push(current.join(' '));
        current = [];
      }
      if (value) current.push(value);
    });
    if (current.length) paragraphs.push(current.join(' '));
    return paragraphs
      .map(function (p) { return addFinalPunctuation(p.replace(/[ ]+/g, ' ')); })
      .filter(function (p) { return p; })
      .join('\n\n');
  }

  function copyTextFor(state, kind) {
    if (!state) return '';
    return kind === 'raw' ? state.rawText : getCleanText(state);
  }

  // Exact payload for the parent contract. `source` is present only
  // when known; `text` always mirrors `cleanText` for older parents.
  function buildPayload(state) {
    var cleanText = getCleanText(state);
    var payload = {
      jobId: state.jobId,
      title: state.title,
      rawText: state.rawText,
      cleanText: cleanText,
      text: cleanText,
      segments: state.rawSegments.map(function (seg, i) {
        return {
          start: seg.start,
          end: seg.end,
          text: seg.text,
          cleanText: state.cleanSegments[i] || ''
        };
      })
    };
    if (state.source) payload.source = state.source;
    return payload;
  }

  return {
    cleanSegmentText: cleanSegmentText,
    cleanFullText: cleanFullText,
    createResultState: createResultState,
    setView: setView,
    applySegmentEdit: applySegmentEdit,
    getCleanText: getCleanText,
    copyTextFor: copyTextFor,
    buildPayload: buildPayload
  };
});
