/*
 * jibi-voice-engine — on-device Persian transcription engine glue.
 * GPL-3.0-or-later. See LICENSE and NOTICE.
 *
 * Loads the TinyASR WebAssembly engine and the Persian (fa) model —
 * both GPL-3.0-or-later, https://github.com/dkaraush/tinyasr, models
 * https://huggingface.co/TelegramMessenger/TinyASR — and runs them in
 * a single-threaded Web Worker on the user's phone. Audio never
 * leaves the device from here; the only network traffic is
 * downloading the four pinned files below, each verified by SHA-256
 * (size and hash) before use, including copies read back from cache.
 *
 * Worker protocol adapted from the upstream web demo (same license),
 * reduced to file transcription: no microphone, no language
 * identification, no service worker, no SharedArrayBuffer.
 */
(function () {
  'use strict';
  if (window.JibiVoiceEngine) return;

  var HF = 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/' +
    '7a22af6ecb5b28aab96afb92be6b528b079a4d7d/models/';
  var GH = 'https://raw.githubusercontent.com/dkaraush/tinyasr/' +
    '39021c5372df3d311c9968583c60331e03ab097b/web/';

  // Pinned assets. Any version bump must re-audit upstream and replace
  // url + size + sha256 together; never fetch a floating "latest".
  var ASSETS = [
    { key: 'wasm', url: GH + 'tinyasr.wasm', size: 885977, gz: false,
      sha256: 'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7' },
    { key: 'vad', url: HF + 'silero_vad.onnx.gz', size: 1936861, gz: true,
      sha256: '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13' },
    { key: 'para', url: HF + 'tinypar.tpar.gz', size: 714826, gz: true,
      sha256: 'cc84c450dd4e4fd84932e09f1e4154cced22ce2026a2e949d26ceeca072a4d50' },
    { key: 'model', url: HF + 'fa.tzf.gz', size: 35815690, gz: true,
      sha256: '88dce8f9af55e337f325834222808017fe5764a35e5a8ac52375b4779808e71f' }
  ];
  var TOTAL_BYTES = ASSETS.reduce(function (s, a) { return s + a.size; }, 0);
  var DB_NAME = 'jibi-voice-engine';
  var DB_VERSION = 1;
  var STORE = 'assets';

  function stageError(code) { return new Error(code); }

  /* ---------------- IndexedDB cache (best effort) ---------------- */
  // Third-party iframe storage can be denied or quota-limited in some
  // webviews. Cache failure must not kill transcription: the verified
  // bytes stay in memory for this session and only persistence is lost.
  function openDb() {
    return new Promise(function (resolve) {
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); }
      catch (e) { resolve(null); return; }
      req.onupgradeneeded = function () {
        req.result.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
      req.onblocked = function () { resolve(null); };
    });
  }
  function idbGet(db, key) {
    return new Promise(function (resolve, reject) {
      var req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = function () { resolve(req.result || null); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbPut(db, key, value) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  }
  function idbDelete(db, key) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  }
  function idbClear(db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
    });
  }

  /* ---------------- hashing / gzip ---------------- */
  function sha256Hex(buf) {
    if (!window.crypto || !crypto.subtle || !crypto.subtle.digest) {
      return Promise.reject(stageError('model_integrity_crypto'));
    }
    return crypto.subtle.digest('SHA-256', buf).then(function (digest) {
      return Array.from(new Uint8Array(digest)).map(function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    });
  }
  function gunzip(buf) {
    var head = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (head[0] !== 0x1f || head[1] !== 0x8b) return Promise.resolve(buf);
    if (typeof DecompressionStream === 'undefined') {
      return Promise.reject(new Error('gzip_unsupported'));
    }
    var stream = new Blob([buf]).stream()
      .pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }

  /* ---------------- download with progress ---------------- */
  function download(asset, onBytes) {
    return fetch(asset.url, { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (res) {
        if (!res.ok) throw stageError('model_http_' + asset.key + '_' + res.status);
        if (!res.body || !res.body.getReader) {
          return res.arrayBuffer().then(function (buf) {
            onBytes(buf.byteLength);
            return buf;
          });
        }
        var reader = res.body.getReader();
        var parts = [];
        var got = 0;
        function step() {
          return reader.read().then(function (r) {
            if (r.done) return new Blob(parts).arrayBuffer();
            parts.push(r.value);
            got += r.value.length;
            onBytes(got);
            return step();
          });
        }
        return step();
      }, function () {
        // CSP/CORS/offline/DNS all surface here; the asset key tells
        // which pinned source failed without exposing the signed URL.
        throw stageError('model_network_' + asset.key);
      })
      .then(function (buf) {
        if (buf.byteLength !== asset.size) {
          throw stageError('model_integrity_' + asset.key + '_size');
        }
        return sha256Hex(buf).then(function (hex) {
          if (hex !== asset.sha256) {
            throw stageError('model_integrity_' + asset.key + '_hash');
          }
          return buf;
        });
      }, function (err) {
        if (err && /^model_/.test(err.message || '')) throw err;
        throw stageError('model_network_' + asset.key);
      });
  }

  /* ---------------- recognition worker ---------------- */
  // Single-threaded. Adapted from the upstream demo's worker
  // (GPL-3.0-or-later); multithreading and streaming removed.
  var WORKER_SRC = [
    'let x=null,MEM=null,model=0,vad=null,para=null;',
    'const BEAM=1;',
    'function mem(){return new Uint8Array(MEM.buffer);}',
    'function str(p){if(!p)return null;const m=mem();let e=p;while(m[e])e++;' +
      'return new TextDecoder().decode(m.slice(p,e));}',
    'function put(b){const p=x.tinyasr_alloc(b.length);mem().set(b,p);return[p,b.length];}',
    'function free(a){x.tinyasr_dealloc(a[0],a[1]);}',
    'function withPcm(a,f){const p=x.tinyasr_alloc(a.length*4);' +
      'new Float32Array(MEM.buffer,p,a.length).set(a);' +
      'try{return f(p);}finally{x.tinyasr_dealloc(p,a.length*4);}}',
    'function load(buf){',
    '  const a=put(new Uint8Array(buf)),v=put(vad),err=x.tinyasr_alloc(256);',
    '  model=x.tinyasr_load(a[0],a[1],v[0],v[1],err,256);free(a);free(v);',
    '  const e=str(err);x.tinyasr_dealloc(err,256);',
    '  if(!model)throw new Error(e||"could not load model");',
    '  if(para){const pb=put(para),pe=x.tinyasr_alloc(256);' +
      'x.tinyasr_set_para(model,pb[0],pb[1],pe,256);free(pb);x.tinyasr_dealloc(pe,256);}',
    '}',
    'onmessage=async ev=>{const m=ev.data;try{',
    '  if(m.type==="init"){',
    '    vad=new Uint8Array(m.vad);para=m.para?new Uint8Array(m.para):null;',
    '    x=new WebAssembly.Instance(new WebAssembly.Module(m.wasm),' +
      '{env:{now:()=>performance.now()/1000}}).exports;',
    '    MEM=x.memory;load(m.model);postMessage({type:"ready"});',
    '  }else if(m.type==="file"){',
    '    const totalSec=m.x.length/16000;',
    '    const l=put(new TextEncoder().encode("fa\\0")),err=x.tinyasr_alloc(512);mem()[err]=0;',
    '    const f=x.tinyasr_file_new(model,l[0],BEAM,err,512);const e=str(err);free(l);x.tinyasr_dealloc(err,512);',
    '    if(!f)throw new Error(e||"could not start recognition");',
    '    const drain=()=>{for(let r;(r=x.tinyasr_file_next(f));){' +
      'postMessage({type:"words",words:JSON.parse(str(r))});' +
      'postMessage({type:"progress",done:totalSec>0?Math.min(1,x.tinyasr_file_position(f)/totalSec):1});}};',
    '    for(let off=0;off<m.x.length;off+=80000){',
    '      const ch=m.x.subarray(off,Math.min(off+80000,m.x.length));',
    '      withPcm(ch,p=>x.tinyasr_file_push(f,p,ch.length));drain();}',
    '    x.tinyasr_file_finish(f);drain();x.tinyasr_file_free(f);',
    '    postMessage({type:"filedone"});',
    '  }',
    '}catch(err){postMessage({type:"error",text:String(err&&err.message||err)});}};'
  ].join('\n');

  var worker = null;
  var workerReady = null;
  var pending = null; // { resolve, reject, onProgress, words }

  function startWorker(buffers) {
    if (workerReady) return workerReady;
    workerReady = new Promise(function (resolve, reject) {
      var src = URL.createObjectURL(
        new Blob([WORKER_SRC], { type: 'text/javascript' }));
      worker = new Worker(src);
      var settled = false;
      worker.onmessage = function (ev) {
        var m = ev.data || {};
        if (m.type === 'ready' && !settled) {
          settled = true;
          URL.revokeObjectURL(src);
          resolve();
        } else if (m.type === 'words' && pending) {
          pending.words.push.apply(pending.words, m.words || []);
        } else if (m.type === 'progress' && pending) {
          pending.onProgress(m.done);
        } else if (m.type === 'filedone' && pending) {
          var p = pending; pending = null;
          p.resolve(p.words);
        } else if (m.type === 'error') {
          if (!settled) { settled = true; reject(new Error(m.text)); }
          else if (pending) {
            var q = pending; pending = null;
            q.reject(new Error(m.text));
          }
        }
      };
      worker.onerror = function () {
        var err = new Error('worker_error');
        if (!settled) { settled = true; reject(err); }
        else if (pending) { var p = pending; pending = null; p.reject(err); }
      };
      var wasm = buffers.wasm, vad = buffers.vad;
      var para = buffers.para, model = buffers.model;
      worker.postMessage(
        { type: 'init', wasm: wasm, vad: vad, para: para, model: model },
        [wasm, vad, para, model].filter(Boolean));
    }).catch(function (err) {
      workerReady = null;
      if (worker) { worker.terminate(); worker = null; }
      throw err;
    });
    return workerReady;
  }

  /* ---------------- public API ---------------- */
  // Cached copies are only trusted after size + SHA-256 check; a
  // corrupt cache entry is evicted and re-downloaded once.
  function verifiedCache(db) {
    if (!db) {
      var empty = {};
      ASSETS.forEach(function (a) { empty[a.key] = null; });
      return Promise.resolve(empty);
    }
    return Promise.all(ASSETS.map(function (asset) {
      return idbGet(db, asset.key).catch(function () { return null; })
        .then(function (buf) {
          if (!buf || buf.byteLength !== asset.size) return null;
          return sha256Hex(buf).then(function (hex) {
            if (hex === asset.sha256) return buf;
            return idbDelete(db, asset.key).catch(function () {})
              .then(function () { return null; });
          });
        });
    })).then(function (bufs) {
      var out = {};
      ASSETS.forEach(function (a, i) { out[a.key] = bufs[i]; });
      return out;
    });
  }

  function modelState() {
    if (workerReady) return Promise.resolve('ready');
    return openDb().then(function (db) {
      if (!db) return [false];
      return Promise.all(ASSETS.map(function (a) {
        return idbGet(db, a.key).catch(function () { return null; })
          .then(function (buf) {
            return !!buf && buf.byteLength === a.size;
          });
      }));
    }).then(function (present) {
      return present.every(Boolean) ? 'ready' : 'none';
    }).catch(function () { return 'none'; });
  }

  var ensurePromise = null;
  function ensureModel(onProgress) {
    onProgress = onProgress || function () {};
    if (workerReady) { onProgress(1); return workerReady; }
    if (ensurePromise) return ensurePromise;
    ensurePromise = openDb().then(function (db) {
      return verifiedCache(db).then(function (cached) {
        var doneBytes = ASSETS.reduce(function (s, a) {
          return s + (cached[a.key] ? a.size : 0);
        }, 0);
        onProgress(doneBytes / TOTAL_BYTES);
        var chain = Promise.resolve();
        ASSETS.forEach(function (asset) {
          if (cached[asset.key]) return;
          chain = chain.then(function () {
            var base = doneBytes;
            return download(asset, function (got) {
              onProgress(Math.min(1, (base + got) / TOTAL_BYTES));
            }).then(function (buf) {
              cached[asset.key] = buf;
              doneBytes += asset.size;
              onProgress(doneBytes / TOTAL_BYTES);
              if (!db) return null;
              return idbPut(db, asset.key, buf).catch(function () {
                // Cache write can fail under storage pressure; the
                // model still works for this session from memory.
              });
            });
          });
        });
        return chain.then(function () { return cached; });
      });
    }).then(function (cached) {
      function unpack(key) {
        return gunzip(cached[key]).catch(function () {
          throw stageError('model_unpack_' + key);
        });
      }
      return Promise.all([
        Promise.resolve(cached.wasm),
        unpack('vad'),
        gunzip(cached.para).catch(function () { return null; }),
        unpack('model')
      ]);
    }).then(function (parts) {
      onProgress(1);
      return startWorker({
        wasm: parts[0], vad: parts[1], para: parts[2], model: parts[3]
      }).catch(function () { throw stageError('model_wasm_load'); });
    }).then(function () {
      ensurePromise = null;
    }, function (err) {
      ensurePromise = null;
      throw err;
    });
    return ensurePromise;
  }

  function deleteModel() {
    if (worker) { worker.terminate(); worker = null; }
    workerReady = null;
    ensurePromise = null;
    if (pending) {
      var p = pending; pending = null;
      p.reject(new Error('model_deleted'));
    }
    return openDb().then(function (db) {
      return db ? idbClear(db).catch(function () {}) : null;
    });
  }

  // pcm: Float32Array mono 16 kHz. Resolves { segments, text }.
  function transcribe(pcm, onProgress) {
    onProgress = onProgress || function () {};
    if (pending) return Promise.reject(new Error('busy'));
    return ensureModel().then(function () {
      return new Promise(function (resolve, reject) {
        pending = {
          words: [],
          onProgress: onProgress,
          resolve: function (words) {
            resolve(window.JibiVoiceProtocol.wordsToResult(words));
          },
          reject: reject
        };
        var copy = new Float32Array(pcm);
        worker.postMessage({ type: 'file', x: copy }, [copy.buffer]);
      });
    });
  }

  window.JibiVoiceEngine = {
    modelInfo: {
      sizeBytes: TOTAL_BYTES,
      assets: ASSETS.map(function (a) {
        return { key: a.key, url: a.url, size: a.size, sha256: a.sha256 };
      })
    },
    modelState: modelState,
    ensureModel: ensureModel,
    deleteModel: deleteModel,
    transcribe: transcribe
  };
})();
