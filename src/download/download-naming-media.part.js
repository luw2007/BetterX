  const DOWNLOAD_NAME_TOKENS = [
    { token: '{用户名}', key: 'user-name' },
    { token: '{用户ID}', key: 'user-id' },
    { token: '{帖子ID}', key: 'status-id' },
    { token: '{发布时间}', key: 'date-time' },
    { token: '{帖子正文}', key: 'full-text' },
    { token: '{文件类型}', key: 'file-type' },
    { token: '{原文件名}', key: 'file-name' },
    { token: '{序号}', key: 'index' },
  ];
  // 各语言变量都映射到同一组字段，已保存的中文与旧英文模板继续可用。
  const DOWNLOAD_NAME_LEGACY_TOKENS = {
    'user-name': 'user-name', 'user-id': 'user-id', 'status-id': 'status-id', 'date-time': 'date-time',
    'full-text': 'full-text', 'file-type': 'file-type', 'file-name': 'file-name', index: 'index',
  };
  const DOWNLOAD_NAME_CHINESE_TOKENS = {
    用户名: 'user-name', 用户ID: 'user-id', 帖子ID: 'status-id', 发布时间: 'date-time',
    帖子正文: 'full-text', 文件类型: 'file-type', 原文件名: 'file-name', 序号: 'index',
  };
  const DOWNLOAD_NAME_LOCALIZED_TOKENS = {
    'zh-TW': {
      'user-name': '使用者名稱', 'user-id': '使用者ID', 'status-id': '貼文ID', 'date-time': '發布時間',
      'full-text': '貼文內文', 'file-type': '檔案類型', 'file-name': '原檔名', index: '序號',
    },
    ja: {
      'user-name': 'ユーザー名', 'user-id': 'ユーザーID', 'status-id': 'ポストID', 'date-time': '投稿日時',
      'full-text': 'ポスト本文', 'file-type': 'ファイル種別', 'file-name': '元ファイル名', index: '連番',
    },
    en: Object.fromEntries(Object.keys(DOWNLOAD_NAME_LEGACY_TOKENS).map((key) => [key, key])),
  };
  const DOWNLOAD_NAME_TOKEN_KEYS = new Map([
    ...Object.entries(DOWNLOAD_NAME_CHINESE_TOKENS), ...Object.entries(DOWNLOAD_NAME_LEGACY_TOKENS),
    ...Object.values(DOWNLOAD_NAME_LOCALIZED_TOKENS).flatMap((labels) => (
      Object.entries(labels).map(([key, label]) => [label, key])
    )),
  ]);
  const DOWNLOAD_NAME_CANONICAL_TOKENS = new Map(DOWNLOAD_NAME_TOKENS.map(({ token, key }) => [key, token]));

  function localizeDownloadNameToken(token, key) {
    const label = DOWNLOAD_NAME_LOCALIZED_TOKENS[UI_LANGUAGE]?.[key];
    return label ? `{${label}}` : token;
  }

  function rewriteDownloadNameTemplateTokens(template, localized) {
    return String(template || '').replace(/\{([^{}]+)\}/g, (all, rawKey) => {
      const key = DOWNLOAD_NAME_TOKEN_KEYS.get(rawKey);
      const token = key && DOWNLOAD_NAME_CANONICAL_TOKENS.get(key);
      return token ? (localized ? localizeDownloadNameToken(token, key) : token) : all;
    });
  }

  function localizeDownloadNameTemplate(template) { return rewriteDownloadNameTemplateTokens(template, true); }
  function normalizeDownloadNameTemplate(template) { return rewriteDownloadNameTemplateTokens(template, false); }

  function formatDownloadNameDate(value) {
    const date = new Date(value || Date.now());
    const safeDate = Number.isFinite(date.getTime()) ? date : new Date();
    const pad = (number) => String(number).padStart(2, '0');
    return `${safeDate.getFullYear()}-${pad(safeDate.getMonth() + 1)}-${pad(safeDate.getDate())}_${pad(safeDate.getHours())}-${pad(safeDate.getMinutes())}-${pad(safeDate.getSeconds())}`;
  }

  function sanitizeDownloadName(value, fallback) {
    let name = String(value == null ? '' : value);
    try { name = name.normalize('NFKC'); } catch (err) {}
    name = name
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
      .replace(/\s+/g, ' ')
      .replace(/[. ]+$/g, '')
      .trim();
    // Windows 单个文件名通常最多 255 字节；按字符保守截断，仍给扩展名留出空间。
    return (name || fallback || 'x_download').slice(0, 160);
  }

  function getDownloadSourceName(url, ext) {
    let raw = '';
    try { raw = new URL(url).pathname.split('/').pop() || ''; } catch (err) {}
    raw = raw.replace(new RegExp(`\\.${escapeRegExp(String(ext || ''))}$`, 'i'), '');
    return sanitizeDownloadName(raw, 'media');
  }

  function renderDownloadNameTemplate(template, values) {
    return String(template || '').replace(/\{([^{}]+)\}/g, (all, rawKey) => {
      const key = DOWNLOAD_NAME_TOKEN_KEYS.get(rawKey);
      return key && values[key] != null ? String(values[key]) : all;
    });
  }

  function downloadTemplateIncludesIndex(template) {
    return /\{序号\}/.test(normalizeDownloadNameTemplate(template));
  }

  function applyDownloadNameRegex(name, regexSource, replacement) {
    const source = String(regexSource || '').trim();
    const regex = source ? safeRegex(source, 'g') : null;
    if (!regex) return name;
    try { return name.replace(regex, String(replacement || '')); } catch (err) { return name; }
  }

  function buildDownloadNameBase(job, purpose, item) {
    const isZip = purpose === 'zip';
    const mediaType = isZip ? 'zip' : (item && item.mediaType) || 'media';
    const values = {
      'user-name': job.displayName || job.username || 'x',
      'user-id': job.username || 'x',
      'status-id': job.statusId || 'post',
      'date-time': formatDownloadNameDate(job.postDate || job.createdAt),
      'full-text': String(job.postText || '').replace(/\s+/g, ' ').trim().slice(0, 80) || '无正文',
      'file-type': mediaType,
      'file-name': isZip ? 'media' : getDownloadSourceName(item && item.url, item && item.ext),
      'index': isZip ? '' : String((item && item.index != null ? item.index : 0) + 1),
    };
    const template = isZip ? job.zipNameTemplate : job.fileNameTemplate;
    const rendered = renderDownloadNameTemplate(template, values);
    return sanitizeDownloadName(
      applyDownloadNameRegex(rendered, job.downloadNameRegex, job.downloadNameReplacement),
      `${values['user-id']}_${values['status-id']}`
    );
  }

  function appendDownloadExtension(baseName, ext) {
    const extension = String(ext || 'bin').replace(/^\.+/, '').toLowerCase() || 'bin';
    const duplicateExtension = new RegExp(`\\.${escapeRegExp(extension)}$`, 'i');
    return `${String(baseName || 'download').replace(duplicateExtension, '')}.${extension}`;
  }

  function getDownloadItemFilename(job, item) {
    let baseName = buildDownloadNameBase(job, 'file', item);
    // 兼容旧默认：多文件时自动补序号；手动写入 {index} 则完全由模板控制。
    if (job.items.length > 1 && !downloadTemplateIncludesIndex(job.fileNameTemplate)) {
      baseName = sanitizeDownloadName(`${baseName}_${(item.index || 0) + 1}`, baseName);
    }
    return appendDownloadExtension(baseName, item.ext);
  }

  function getDownloadZipFilename(job) {
    return appendDownloadExtension(buildDownloadNameBase(job, 'zip'), 'zip');
  }

  function updateDownloadNamingPreview() {
    if (!state.downloadNamePreviewEl) return;
    const fileTemplate = state.downloadFileNameTemplateEl
      ? state.downloadFileNameTemplateEl.value
      : state.settings.downloadFileNameTemplate;
    const zipTemplate = state.downloadZipNameTemplateEl
      ? state.downloadZipNameTemplateEl.value
      : state.settings.downloadZipNameTemplate;
    const regex = state.downloadNameRegexEl ? state.downloadNameRegexEl.value : state.settings.downloadNameRegex;
    const replacement = state.downloadNameReplacementEl ? state.downloadNameReplacementEl.value : state.settings.downloadNameReplacement;
    const demoJob = {
      username: 'BetterX', displayName: uiText('示例用户'), statusId: '1234567890',
      postText: uiText('这是用于预览下载文件名的帖子正文'), postDate: new Date(2026, 0, 2, 3, 4, 5), createdAt: Date.now(),
      fileNameTemplate: fileTemplate, zipNameTemplate: zipTemplate,
      downloadNameRegex: isSafeRegexSource(regex) ? regex : '', downloadNameReplacement: replacement,
      items: [{ url: 'https://pbs.twimg.com/media/example.jpg', ext: 'jpg', mediaType: 'image', index: 0 }],
    };
    const item = demoJob.items[0];
    state.downloadNamePreviewEl.textContent = `${uiText('命名效果预览：')}${getDownloadItemFilename(demoJob, item)} · ${getDownloadZipFilename(demoJob)}`;
  }

  function insertDownloadNameToken(token) {
    const inputs = [state.downloadFileNameTemplateEl, state.downloadZipNameTemplateEl].filter(Boolean);
    const remembered = state.downloadNameTemplateTargetEl;
    const target = inputs.includes(remembered) ? remembered : state.downloadFileNameTemplateEl;
    if (!target) return;
    const start = Number.isFinite(target.selectionStart) ? target.selectionStart : target.value.length;
    const end = Number.isFinite(target.selectionEnd) ? target.selectionEnd : start;
    target.value = `${target.value.slice(0, start)}${token}${target.value.slice(end)}`;
    target.focus();
    target.selectionStart = target.selectionEnd = start + token.length;
    updateDownloadNamingPreview();
  }

  function extOfUrl(u, def) {
    const base = String(u || '').split('?')[0];
    const m = base.match(/\.([a-zA-Z0-9]{2,4})$/);
    return m ? m[1].toLowerCase() : (def || 'bin');
  }
  // X 对年龄限制帖子渲染的通用占位图 ID（非真实媒体，需要排除）
  const AGE_PLACEHOLDER_RE = /\/media\/GxJIrSUagAAK-ZP\b/;
  function upgradePhoto(u) {
    const base = String(u).split('?')[0];
    const ext = extOfUrl(base, 'jpg');
    return base + '?format=' + ext + '&name=orig';
  }

  // 提取图片的唯一 ID（忽略后缀与查询串），用于去重：
  // 注册表为 .../media/GXXX.jpg，DOM 为 .../media/GXXX?format=jpg&name=...，两者共享同一 ID。
  function photoKey(u) {
    const m = String(u || '').match(/\/media\/([A-Za-z0-9_-]+)/);
    return m ? m[1] : String(u || '').split('?')[0];
  }

  function collectMedia(article, statusId) {
    const out = { photos: [], gifs: [], videos: [] };
    const seenPhoto = new Set();
    const seenGif = new Set();
    const seenVideo = new Set();
    const addPhoto = (u) => { if (!u) return; const k = photoKey(u); if (seenPhoto.has(k)) return; seenPhoto.add(k); out.photos.push(upgradePhoto(u)); };
    const addGif = (u) => { if (!u || seenGif.has(u)) return; seenGif.add(u); out.gifs.push(u); };
    const addVideo = (u) => { if (!u || seenVideo.has(u)) return; seenVideo.add(u); out.videos.push(u); };
    const reg = statusId ? getRegistryEntry(mediaRegistry, String(statusId)) : null;
    if (reg) {
      reg.photos.forEach(addPhoto);
      reg.gifs.forEach(addGif);
      reg.videos.forEach(addVideo);
    }
    // 某些移动端/Violentmonkey 环境会把真实 video.twimg.com 地址直接留在 video.src，
    // 无需等待 GraphQL；blob: 地址仍交给后面的按需单帖查询处理。
    getPostElements(article, 'video').forEach((video) => {
      const directUrl = safeHttpsUrl(video.currentSrc || video.src || video.getAttribute('src') || '', ['video.twimg.com']);
      if (!directUrl) return;
      if (/video\.twimg\.com\/tweet_video\//i.test(directUrl)) addGif(directUrl);
      else if (/video\.twimg\.com\/(?:ext_tw_video|amplify_tw_video|amplify_video)\//i.test(directUrl)) addVideo(directUrl);
    });
    // DOM 兜底：图片（仅正文媒体，排除头像/表情/卡片图标）
    getPostElements(article, '[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]').forEach((img) => {
      const src = img.currentSrc || img.src || '';
      if (AGE_PLACEHOLDER_RE.test(src)) return; // X 年龄限制通用占位图，不是真实媒体，跳过
      if (/pbs\.twimg\.com\/media\//.test(src)) addPhoto(src);
    });
    // DOM 兜底：GIF（由 tweet_video_thumb 海报推导 mp4）
    getPostElements(article, 'video[poster]').forEach((v) => {
      const poster = v.getAttribute('poster') || '';
      const g = poster.match(/tweet_video_thumb\/([A-Za-z0-9_-]+)\.(?:jpg|png|webp)/);
      if (g) addGif('https://video.twimg.com/tweet_video/' + g[1] + '.mp4');
    });
    // 同一 article 内的引用卡片也可能只有 blob: 播放地址，通过稳定的海报 ID 恢复 MP4。
    getPostElements(article,
      'video[poster], img[src*="/amplify_tw_video_thumb/"], img[src*="/amplify_video_thumb/"], '
      + 'img[src*="/ext_tw_video_thumb/"], img[src*="/tweet_video_thumb/"]'
    ).forEach((element) => {
      const poster = element.getAttribute('poster') || element.currentSrc || element.src || '';
      const posterKey = getVideoPosterKey(poster);
      const matched = posterKey ? getRegistryEntry(videoPosterRegistry, posterKey) : null;
      if (!matched || !matched.url) return;
      if (matched.type === 'gif') addGif(matched.url);
      else addVideo(matched.url);
    });
    return out;
  }

  // 用 arraybuffer 拉取后在本 realm 包成 Blob，避免 GM 跨 realm 的 Blob 导致 JSZip 读取卡死
  function makeDownloadTimeoutError() {
    const error = new Error('下载超时');
    error.code = 'DOWNLOAD_TIMEOUT';
    return error;
  }

  function makeDownloadCancelledError() {
    const error = new Error('下载已取消');
    error.code = 'DOWNLOAD_CANCELLED';
    return error;
  }

  function fetchBlob(url, options) {
    const opts = options || {};
    const timeoutMs = state.settings.downloadTimeout || DEFAULT_SETTINGS.downloadTimeout;
    if (opts.signal && opts.signal.aborted) return Promise.reject(makeDownloadCancelledError());

    if (typeof GM_xmlhttpRequest !== 'undefined') {
      return new Promise((resolve, reject) => {
        let settled = false;
        let request = null;
        const finish = (callback, value) => {
          if (settled) return;
          settled = true;
          if (opts.signal) opts.signal.removeEventListener('abort', abortRequest);
          if (typeof opts.onRequestHandle === 'function') opts.onRequestHandle(request, false);
          callback(value);
        };
        const abortRequest = () => {
          try { if (request && typeof request.abort === 'function') request.abort(); } catch (err) {}
          finish(reject, makeDownloadCancelledError());
        };
        try {
          request = GM_xmlhttpRequest({
            method: 'GET', url, responseType: 'arraybuffer', timeout: timeoutMs,
            onprogress: (event) => {
              if (settled || (opts.signal && opts.signal.aborted)) return;
              if (typeof opts.onProgress === 'function') {
                opts.onProgress(Number(event.loaded) || 0, Number(event.total) || 0, event.lengthComputable === true);
              }
            },
            onload: (response) => {
              if (opts.signal && opts.signal.aborted) {
                finish(reject, makeDownloadCancelledError());
                return;
              }
              if (response.status >= 200 && response.status < 300 && response.response) {
                const ct = ((response.responseHeaders || '').match(/content-type:\s*([^\r\n;]+)/i) || [])[1];
                finish(resolve, new Blob([response.response], ct ? { type: ct.trim() } : undefined));
              } else {
                finish(reject, new Error('HTTP ' + response.status));
              }
            },
            onerror: () => finish(reject, new Error('网络错误')),
            ontimeout: () => finish(reject, makeDownloadTimeoutError()),
            onabort: () => finish(reject, makeDownloadCancelledError()),
          });
          if (typeof opts.onRequestHandle === 'function') opts.onRequestHandle(request, true);
          if (opts.signal) {
            opts.signal.addEventListener('abort', abortRequest, { once: true });
            if (opts.signal.aborted) abortRequest();
          }
        } catch (error) {
          finish(reject, error);
        }
      });
    }

    return (async () => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      let didTimeout = false;
      const relayAbort = () => { if (controller) controller.abort(); };
      if (opts.signal && controller) opts.signal.addEventListener('abort', relayAbort, { once: true });
      const timer = controller ? setTimeout(() => { didTimeout = true; controller.abort(); }, timeoutMs) : null;
      try {
        const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const total = Number(response.headers && response.headers.get('content-length')) || 0;
        const contentType = (response.headers && response.headers.get('content-type')) || '';
        if (response.body && typeof response.body.getReader === 'function') {
          const reader = response.body.getReader();
          const chunks = [];
          let loaded = 0;
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            chunks.push(part.value);
            loaded += part.value.byteLength;
            if (typeof opts.onProgress === 'function') opts.onProgress(loaded, total, total > 0);
          }
          return new Blob(chunks, contentType ? { type: contentType } : undefined);
        }
        const blob = await response.blob();
        if (typeof opts.onProgress === 'function') opts.onProgress(blob.size, blob.size, true);
        return blob;
      } catch (error) {
        if (opts.signal && opts.signal.aborted) throw makeDownloadCancelledError();
        if (didTimeout || (error && error.name === 'AbortError')) throw makeDownloadTimeoutError();
        if (error && /^HTTP /.test(error.message || '')) throw error;
        throw new Error('跨域下载失败：请使用支持 GM_xmlhttpRequest 的脚本管理器');
      } finally {
        if (timer) clearTimeout(timer);
        if (opts.signal && controller) opts.signal.removeEventListener('abort', relayAbort);
      }
    })();
  }

  async function fetchBlobWithRetry(url, options) {
    let lastError = null;
    for (let attempt = 0; attempt <= DOWNLOAD_MAX_RETRIES; attempt++) {
      try {
        return await fetchBlob(url, options);
      } catch (error) {
        lastError = error;
        if (error && error.code === 'DOWNLOAD_CANCELLED') throw error;
        if (attempt >= DOWNLOAD_MAX_RETRIES || /^HTTP 4\d\d/.test((error && error.message) || '')) throw error;
        if (options && typeof options.onRetry === 'function') options.onRetry(attempt + 1, error);
      }
    }
    throw lastError || new Error('下载失败');
  }

  // 将 Blob 读为 ArrayBuffer（优先用原生方法，否则回退 FileReader）
  function blobToArrayBuffer(blob) {
    if (blob && typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error || new Error('读取失败'));
      fr.readAsArrayBuffer(blob);
    });
  }

