  const GIF_CONVERSION_MAX_DIMENSION = 480;
  const GIF_CONVERSION_TARGET_FPS = 10;
  const GIF_CONVERSION_MAX_FRAMES = 180;
  const GIF_CONVERSION_TIMEOUT_MS = 30000;
  const GIF_DITHER_MATRIX = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

  function buildGifPalette332() {
    const palette = new Uint8Array(256 * 3);
    for (let index = 0; index < 256; index++) {
      palette[index * 3] = Math.round(((index >> 5) & 7) * 255 / 7);
      palette[index * 3 + 1] = Math.round(((index >> 2) & 7) * 255 / 7);
      palette[index * 3 + 2] = Math.round((index & 3) * 255 / 3);
    }
    return palette;
  }

  const GIF_PALETTE_332 = buildGifPalette332();

  function quantizeRgbaToGif332(rgba, width) {
    const pixels = new Uint8Array(Math.floor(rgba.length / 4));
    let index = 0;
    for (let row = 0; index < pixels.length; row++) {
      const rowEnd = Math.min(index + width, pixels.length);
      const ditherRow = (row & 3) * 4;
      for (let x = 0; index < rowEnd; x++, index++) {
        const adjustment = (GIF_DITHER_MATRIX[ditherRow + (x & 3)] - 7.5) * 2;
        const offset = index * 4;
        const red = Math.max(0, Math.min(255, rgba[offset] + adjustment));
        const green = Math.max(0, Math.min(255, rgba[offset + 1] + adjustment));
        const blue = Math.max(0, Math.min(255, rgba[offset + 2] + adjustment));
        pixels[index] = ((red >> 5) << 5) | ((green >> 5) << 2) | (blue >> 6);
      }
    }
    return pixels;
  }

  function gifLzwEncode(indices) {
    const clearCode = 256;
    const endCode = 257;
    let codeSize = 9;
    let nextCode = 258;
    let dictionary = new Map();
    const bytes = [];
    let bitBuffer = 0;
    let bitCount = 0;
    const writeCode = (code) => {
      bitBuffer |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        bytes.push(bitBuffer & 0xFF);
        bitBuffer >>>= 8;
        bitCount -= 8;
      }
    };
    const resetDictionary = () => {
      dictionary = new Map();
      codeSize = 9;
      nextCode = 258;
    };

    writeCode(clearCode);
    if (indices.length) {
      let prefix = indices[0];
      for (let index = 1; index < indices.length; index++) {
        const suffix = indices[index];
        const key = prefix * 256 + suffix;
        const combined = dictionary.get(key);
        if (combined !== undefined) {
          prefix = combined;
          continue;
        }
        writeCode(prefix);
        if (nextCode < 4096) {
          dictionary.set(key, nextCode++);
          // GIF 解码器在读取下一个码时才补入同一词条，编码端需延后一格扩展位宽。
          if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
        } else {
          writeCode(clearCode);
          resetDictionary();
        }
        prefix = suffix;
      }
      writeCode(prefix);
    }
    writeCode(endCode);
    if (bitCount > 0) bytes.push(bitBuffer & 0xFF);
    return new Uint8Array(bytes);
  }

  function createAnimatedGifEncoder(width, height) {
    const chunks = [];
    const pushBytes = (...values) => chunks.push(Uint8Array.from(values));
    const pushWord = (value) => pushBytes(value & 0xFF, (value >>> 8) & 0xFF);
    chunks.push(new TextEncoder().encode('GIF89a'));
    pushWord(width); pushWord(height);
    pushBytes(0xF7, 0x00, 0x00);
    chunks.push(GIF_PALETTE_332);
    chunks.push(Uint8Array.from([
      0x21, 0xFF, 0x0B, 0x4E, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2E, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00,
    ]));
    return {
      addFrame(indices, delayCentiseconds) {
        const delay = Math.max(1, Math.min(65535, Math.round(delayCentiseconds) || 1));
        pushBytes(0x21, 0xF9, 0x04, 0x04, delay & 0xFF, (delay >>> 8) & 0xFF, 0x00, 0x00);
        pushBytes(0x2C, 0x00, 0x00, 0x00, 0x00);
        pushWord(width); pushWord(height); pushBytes(0x00, 0x08);
        const encoded = gifLzwEncode(indices);
        for (let offset = 0; offset < encoded.length; offset += 255) {
          const block = encoded.subarray(offset, Math.min(offset + 255, encoded.length));
          pushBytes(block.length);
          chunks.push(block);
        }
        pushBytes(0x00);
      },
      finish() {
        pushBytes(0x3B);
        return new Blob(chunks, { type: 'image/gif' });
      },
    };
  }

  function waitForVideoEvent(video, eventName, signal, timeoutMs = GIF_CONVERSION_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      let timer = null;
      const cleanup = () => {
        video.removeEventListener(eventName, onReady);
        video.removeEventListener('error', onError);
        if (signal) signal.removeEventListener('abort', onAbort);
        if (timer) clearTimeout(timer);
      };
      const finish = (callback, value) => { cleanup(); callback(value); };
      const onReady = () => finish(resolve);
      const onError = () => finish(reject, new Error('GIF 视频解码失败'));
      const onAbort = () => finish(reject, makeDownloadCancelledError());
      video.addEventListener(eventName, onReady, { once: true });
      video.addEventListener('error', onError, { once: true });
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
      timer = setTimeout(() => finish(reject, new Error('GIF 转换超时')), timeoutMs);
      if (signal && signal.aborted) onAbort();
    });
  }

  async function seekGifVideo(video, time, signal) {
    if (signal && signal.aborted) throw makeDownloadCancelledError();
    if (Math.abs(video.currentTime - time) < 0.002 && video.readyState >= 2) return;
    const ready = waitForVideoEvent(video, 'seeked', signal);
    video.currentTime = time;
    await ready;
  }

  async function convertMp4BlobToGif(blob, options) {
    const opts = options || {};
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(blob);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = objectUrl;
    try {
      if (video.readyState < 1) { const metadata = waitForVideoEvent(video, 'loadedmetadata', opts.signal); video.load(); await metadata; }
      if (video.readyState < 2) await waitForVideoEvent(video, 'loadeddata', opts.signal);
      const duration = Number(video.duration);
      const sourceWidth = Number(video.videoWidth);
      const sourceHeight = Number(video.videoHeight);
      if (!Number.isFinite(duration) || duration <= 0 || !sourceWidth || !sourceHeight) {
        throw new Error('无法读取 GIF 视频尺寸或时长');
      }
      const scale = Math.min(1, GIF_CONVERSION_MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
      const width = Math.max(1, Math.round(sourceWidth * scale));
      const height = Math.max(1, Math.round(sourceHeight * scale));
      const targetFrames = Math.max(1, Math.ceil(duration * GIF_CONVERSION_TARGET_FPS));
      const frameCount = Math.min(GIF_CONVERSION_MAX_FRAMES, targetFrames);
      const frameDuration = duration / frameCount;
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
      if (!context) throw new Error('浏览器不支持 GIF 画布转换');
      const encoder = createAnimatedGifEncoder(width, height);
      for (let frame = 0; frame < frameCount; frame++) {
        if (opts.signal && opts.signal.aborted) throw makeDownloadCancelledError();
        const time = Math.min(Math.max(0, duration - 0.001), (frame + 0.5) * frameDuration);
        await seekGifVideo(video, time, opts.signal);
        context.drawImage(video, 0, 0, width, height);
        const rgba = context.getImageData(0, 0, width, height).data;
        encoder.addFrame(quantizeRgbaToGif332(rgba, width), frameDuration * 100);
        if (typeof opts.onProgress === 'function') opts.onProgress(frame + 1, frameCount);
      }
      return encoder.finish();
    } finally {
      video.removeAttribute('src');
      try { video.load(); } catch (err) {}
      URL.revokeObjectURL(objectUrl);
    }
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  // 内置无压缩(STORE) ZIP 打包器：纯同步、无外部依赖、不依赖 Promise/调度器
  // （JSZip 3.x 的 generateAsync 依赖 setImmediate/MessageChannel 调度，在 Tampermonkey
  //   沙盒里通过 new Function 加载时该调度器不触发，导致永远卡死，故自写同步版）
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function toDosDateTime(value) {
    const input = value instanceof Date ? new Date(value.getTime()) : new Date(value || Date.now());
    const date = Number.isFinite(input.getTime()) ? input : new Date();
    const year = Math.max(1980, Math.min(2107, date.getFullYear()));
    const month = year === 1980 && date.getFullYear() < 1980 ? 1 : date.getMonth() + 1;
    const day = year === 1980 && date.getFullYear() < 1980 ? 1 : date.getDate();
    const dosTime = ((date.getHours() & 0x1F) << 11)
      | ((date.getMinutes() & 0x3F) << 5)
      | (Math.floor(date.getSeconds() / 2) & 0x1F);
    const dosDate = ((year - 1980) << 9) | ((month & 0x0F) << 5) | (day & 0x1F);
    return { dosTime, dosDate };
  }

  function makeClassicZipLimitError() {
    const error = new Error('媒体总量超出经典 ZIP 范围，请改为逐个下载');
    error.code = 'ZIP_CLASSIC_LIMIT';
    return error;
  }

  function prepareClassicZipEntries(files, modifiedAt) {
    if (!Array.isArray(files) || files.length > CLASSIC_ZIP_MAX_FILES) throw makeClassicZipLimitError();
    const enc = new TextEncoder();
    const fallbackTime = modifiedAt || new Date();
    let offset = 0;
    let centralSize = 0;
    const prepared = files.map((file) => {
      const nameBytes = enc.encode(file.name);
      const size = Number(file.data && file.data.length);
      if (!Number.isSafeInteger(size) || size < 0 || size > CLASSIC_ZIP_MAX_VALUE
          || nameBytes.length > CLASSIC_ZIP_MAX_FILES) throw makeClassicZipLimitError();
      const localSize = 30 + nameBytes.length + size;
      const centralEntrySize = 46 + nameBytes.length;
      if (offset + localSize > CLASSIC_ZIP_MAX_VALUE
          || centralSize + centralEntrySize > CLASSIC_ZIP_MAX_VALUE) throw makeClassicZipLimitError();
      const entry = {
        nameBytes,
        data: file.data,
        size,
        offset,
        ...toDosDateTime(file.modifiedAt || fallbackTime),
      };
      offset += localSize;
      centralSize += centralEntrySize;
      return entry;
    });
    if (offset + centralSize + 22 > CLASSIC_ZIP_MAX_VALUE) throw makeClassicZipLimitError();
    return { prepared, centralStart: offset, centralSize };
  }

  // files: [{ name: string, data: Uint8Array }] -> Blob(application/zip)
  function buildStoreZip(files, modifiedAt) {
    const layout = prepareClassicZipEntries(files, modifiedAt);
    const chunks = [];
    const central = [];
    for (const entry of layout.prepared) {
      const { nameBytes, data, size, offset, dosTime, dosDate } = entry;
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true);
      lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, nameBytes.length, true);
      lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), nameBytes, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true);
      ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true);
      ch.setUint32(24, size, true);
      ch.setUint16(28, nameBytes.length, true);
      ch.setUint16(30, 0, true);
      ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true);
      ch.setUint16(36, 0, true);
      ch.setUint32(38, 0, true);
      ch.setUint32(42, offset, true);
      central.push({ header: new Uint8Array(ch.buffer), name: nameBytes });
    }
    for (const c of central) chunks.push(c.header, c.name);
    const eo = new DataView(new ArrayBuffer(22));
    eo.setUint32(0, 0x06054b50, true);
    eo.setUint16(4, 0, true);
    eo.setUint16(6, 0, true);
    eo.setUint16(8, files.length, true);
    eo.setUint16(10, files.length, true);
    eo.setUint32(12, layout.centralSize, true);
    eo.setUint32(16, layout.centralStart, true);
    eo.setUint16(20, 0, true);
    chunks.push(new Uint8Array(eo.buffer));
    return new Blob(chunks, { type: 'application/zip' });
  }

  const downloadJobs = new Map();
  const pendingDownloadStarts = new Set();
  const pendingDownloadSelections = new Set();
  const downloadTransferQueue = [];
  let activeDownloadTransfers = 0;
  let downloadUiRaf = 0;

  function isDownloadedPostRecorded(statusId) {
    if (!state.settings.trackDownloadedPosts) return false;
    return (state.settings.downloadedPostIds || []).includes(String(statusId || ''));
  }

  function recordDownloadedPost(statusId) {
    const id = String(statusId || '');
    if (!state.settings.trackDownloadedPosts || !/^\d{1,30}$/.test(id)) return;
    const existing = state.settings.downloadedPostIds || [];
    const next = [...existing.filter((item) => item !== id), id].slice(-MAX_DOWNLOADED_POST_IDS);
    if (next.length === existing.length && next.every((item, index) => item === existing[index])) return;
    state.settings.downloadedPostIds = next;
    queueDbWrite(async () => { await persistSettings(); });
    scheduleDownloadUiRefresh();
  }

  function collectDownloadItems(article, statusId) {
    const media = collectMedia(article, statusId);
    const items = [];
    const convertGifs = state.settings.gifDownloadFormatEnabled !== false
      && state.settings.gifDownloadFormat === 'gif';
    const addGif = (url) => items.push({
      url,
      ext: convertGifs ? 'gif' : 'mp4',
      mediaType: 'gif',
      convertToGif: convertGifs,
    });
    media.photos.forEach((u) => items.push({ url: u, ext: extOfUrl(u, 'jpg'), mediaType: 'image' }));
    media.gifs.forEach(addGif);
    media.videos.forEach((u) => items.push({ url: u, ext: 'mp4', mediaType: 'video' }));
    if (!items.length) {
      // 第三方引用卡片（内嵌视频 / 缩略图）：标准媒体为空时回退到卡片注册表
      const card = statusId ? getRegistryEntry(cardRegistry, String(statusId)) : null;
      if (card) {
        card.photos.forEach((u) => items.push({ url: u, ext: extOfUrl(u, 'jpg'), mediaType: 'image' }));
        card.gifs.forEach(addGif);
        card.videos.forEach((u) => items.push({ url: u, ext: 'mp4', mediaType: 'video' }));
      }
    }
    return items;
  }

  function articleMayContainVideo(article) {
    if (!article?.querySelectorAll) return false;
    return Boolean(findTopLevelArticleElement(article,
      'video, [data-testid="videoComponent"], [data-testid="videoPlayer"], [data-testid="playButton"], '
      + 'img[src*="ext_tw_video_thumb"], img[src*="amplify_tw_video_thumb"], '
      + 'img[src*="amplify_video_thumb"], img[src*="tweet_video_thumb"]'
    ));
  }

  function needsOnDemandVideoLookup(article, statusId) {
    if (!articleMayContainVideo(article)) return false;
    const id = String(statusId || '');
    const registered = mediaRegistry.get(id) || cardRegistry.get(id);
    return !registered || !((registered.videos && registered.videos.length) || (registered.gifs && registered.gifs.length));
  }

  function getMissingMediaMessage(article) {
    if (IS_VIOLENTMONKEY && articleMayContainVideo(article)) {
      return '⚠️ 未能取得视频地址：检测到 Violentmonkey。安卓 Firefox 上可能无法正确携带 X 登录态，请改用 Tampermonkey 后重试';
    }
    return isFirefoxCompatibilityActive()
      ? '未能取得媒体地址，请确认已登录 X 后重试'
      : '未找到可下载的媒体，若为视频请先点开或播放一下再试';
  }

