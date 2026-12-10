  function harvestCard(id, card) {
    if (!id || !card || typeof card !== 'object') return;
    const legacy = card.legacy || card;
    const bvs = legacy.binding_values;
    const entries = [];
    if (Array.isArray(bvs)) { for (const e of bvs) if (e && e.key) entries.push(e); }
    else if (bvs && typeof bvs === 'object') { for (const k in bvs) entries.push({ key: k, value: bvs[k] }); }
    if (!entries.length) return;
    harvestShortUrlsFromCard(legacy, entries);
    const acc = { photos: [], gifs: [], videos: [] };
    const thumbs = [];
    let gotReal = false;
    for (const e of entries) {
      const key = e.key || '';
      const val = e.value || {};
      if (key === 'unified_card' && val.string_value) {
        try {
          const uc = JSON.parse(val.string_value);
          const me = uc && uc.media_entities;
          if (me && typeof me === 'object') { for (const mk in me) { if (pickEntityMedia(me[mk], acc)) gotReal = true; } }
        } catch (e2) {}
      }
      const sv = val.string_value;
      if (typeof sv === 'string' && sv.indexOf('.mp4') !== -1 && /^https?:/i.test(sv)) { acc.videos.push(sv); gotReal = true; }
      if (val.image_value && val.image_value.url) { thumbs.push({ key: key, url: val.image_value.url, w: val.image_value.width || 0 }); }
    }
    if (!gotReal && thumbs.length) {
      thumbs.sort((a, b) => {
        const score = (t) => (/large|orig|full/i.test(t.key) ? 100000 : 0) + (t.w || 0);
        return score(b) - score(a);
      });
      acc.photos.push(thumbs[0].url);
    }
    pushCardEntry(id, acc);
  }

  function harvestFollowingRelationship(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    const legacy = obj.legacy && typeof obj.legacy === 'object' ? obj.legacy : null;
    const handle = safeString(
      (legacy && legacy.screen_name) || obj.screen_name || obj.screenName || '',
      30
    ).replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9_]{1,15}$/.test(handle)) return;

    const perspectives = obj.relationship_perspectives && typeof obj.relationship_perspectives === 'object'
      ? obj.relationship_perspectives
      : null;
    const candidates = [
      legacy && legacy.following,
      obj.following,
      perspectives && perspectives.following,
    ];
    const following = candidates.find((value) => typeof value === 'boolean');
    if (typeof following !== 'boolean') return;
    rememberFollowingRelation(handle, following);
  }

  function harvestNotificationRelationship(obj, accountToken = ensureNotificationAccount(), readRevision = accountToken.session?.stateRevision || 0, batch) {
    if (!isCurrentNotificationAccount(accountToken, false)) return;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    const relationship = obj.relationship && typeof obj.relationship === 'object' ? obj.relationship : null;
    const relationshipSource = relationship && relationship.source && typeof relationship.source === 'object'
      ? relationship.source
      : null;
    const relationshipTarget = relationship && relationship.target && typeof relationship.target === 'object'
      ? relationship.target
      : null;
    if (relationshipSource && relationshipTarget && typeof relationshipSource.notifications_enabled === 'boolean') {
      const targetUser = notificationUserFromRest(relationshipTarget, relationshipSource.notifications_enabled);
      if (targetUser) {
        rememberNotificationSubscription(targetUser, relationshipSource.notifications_enabled, { trackDisabled: true, accountToken, readRevision, batch });
      }
    }
    // 普通关注列表中的 notifications=false 可能来自裁剪响应；只把 true 当作新增证据。
    // 明确关闭仅接受用户资料字段或铃铛修改响应，避免同步时误删本地订阅。
    const enabled = getNotificationEnabledState(obj);
    if (typeof enabled !== 'boolean') return;
    const user = notificationUserFromRest(obj, enabled);
    if (user) rememberNotificationSubscription(user, enabled, { accountToken, readRevision, batch });
  }

  function getHandleFromFollowControl(control) {
    if (!control || !control.getAttribute) return '';
    const labelText = `${control.getAttribute('aria-label') || ''} ${control.innerText || ''}`;
    const labelMatch = labelText.match(/@([a-z0-9_]{1,15})/i);
    if (labelMatch) return labelMatch[1].toLowerCase();
    const href = control.closest('a[href]')?.getAttribute('href') || control.getAttribute('href') || '';
    const hrefMatch = href.match(/^\/([a-z0-9_]{1,15})(?:[/?#]|$)/i);
    if (hrefMatch && !RESERVED_TOP_PATHS.has(hrefMatch[1].toLowerCase())) return hrefMatch[1].toLowerCase();
    const testId = control.getAttribute('data-testid') || '';
    const testIdMatch = testId.match(/^([a-z0-9_]{1,15})-(?:un)?follow$/i);
    return testIdMatch ? testIdMatch[1].toLowerCase() : '';
  }

  function harvestFollowingControlsFromRoot(root) {
    if (!root || !root.querySelectorAll) return false;
    const selector = '[data-testid$="-follow"], [data-testid$="-unfollow"]';
    const controls = [];
    if (root.matches && root.matches(selector)) controls.push(root);
    root.querySelectorAll(selector).forEach((control) => controls.push(control));
    let changed = false;
    for (const control of controls) {
      const testId = control.getAttribute('data-testid') || '';
      const following = testId.endsWith('-unfollow') ? true : (testId.endsWith('-follow') ? false : null);
      const handle = getHandleFromFollowControl(control);
      if (handle && typeof following === 'boolean') {
        changed = rememberFollowingRelation(handle, following) || changed;
      }
    }
    return changed;
  }

  const networkHarvestQueue = [];
  let networkHarvestQueuedChars = 0;
  let networkHarvestScheduled = false;
  let networkHarvestDroppedJobs = 0;

  function textMayContainHarvestData(txt, harvestProfileLinks = false) {
    return txt.indexOf('extended_entities') !== -1 || txt.indexOf('binding_values') !== -1
      || txt.indexOf('"following"') !== -1 || txt.indexOf('relationship_perspectives') !== -1
      || txt.indexOf('notifications_settings') !== -1 || txt.indexOf('notifications_enabled') !== -1
      || txt.indexOf('"notifications"') !== -1
      || (txt.indexOf('t.co/') !== -1 && (txt.indexOf('expanded_url') !== -1 || txt.indexOf('unwound_url') !== -1))
      || (harvestProfileLinks && (txt.includes('profile_bio') || txt.includes('expanded_url') || txt.includes('unwound_url')));
  }

  function scheduleNetworkHarvestDrain() {
    if (networkHarvestScheduled || !networkHarvestQueue.length) return;
    networkHarvestScheduled = true;
    const run = (deadline) => {
      networkHarvestScheduled = false;
      drainNetworkHarvestQueue(deadline);
      if (networkHarvestQueue.length) scheduleNetworkHarvestDrain();
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 750 });
    } else {
      setTimeout(() => run({ didTimeout: false, timeRemaining: () => 8 }), 16);
    }
  }

  function enqueueNetworkHarvestObject(root, accountToken = ensureNotificationAccount(), readRevision = accountToken.session?.stateRevision || 0, options = null) {
    if (!root || typeof root !== 'object') return;
    if (networkHarvestQueue.length >= MAX_NETWORK_HARVEST_JOBS) {
      networkHarvestDroppedJobs++;
      return;
    }
    const harvestProfileLinks = Boolean(options?.harvestProfileLinks)
      && !(Array.isArray(root.errors) && root.errors.length && !root.data);
    networkHarvestQueue.push({
      type: 'object', stack: [{ value: root, depth: 0 }], processedNodes: 0,
      accountToken, readRevision,
      harvestProfileLinks,
      harvestedAuthors: new Map(),
    });
    scheduleNetworkHarvestDrain();
  }

  function tryHarvest(txt, accountToken = ensureNotificationAccount(), readRevision = accountToken.session?.stateRevision || 0, options = null) {
    const harvestProfileLinks = Boolean(options?.harvestProfileLinks) && isAuthorLinksHarvestActive();
    if (!txt || txt.length > MAX_NETWORK_RESPONSE_BYTES || !textMayContainHarvestData(txt, harvestProfileLinks)) return;
    if (networkHarvestQueue.length >= MAX_NETWORK_HARVEST_JOBS
        || networkHarvestQueuedChars + txt.length > MAX_NETWORK_HARVEST_QUEUE_CHARS) {
      networkHarvestDroppedJobs++;
      return;
    }
    networkHarvestQueuedChars += txt.length;
    networkHarvestQueue.push({
      type: 'text', text: txt, charLength: txt.length,
      accountToken, readRevision,
      harvestProfileLinks,
      harvestedAuthors: new Map(),
    });
    scheduleNetworkHarvestDrain();
  }

  function processHarvestObjectNode(value, depth, stack, accountToken, readRevision, batch, harvestProfileLinks = false, harvestedAuthors = null) {
    if (!value || typeof value !== 'object' || depth > 40) return;
    if (!Array.isArray(value)) {
      harvestFollowingRelationship(value);
      harvestNotificationRelationship(value, accountToken, readRevision, batch);
      harvestShortUrlsFromObject(value);
      if (harvestProfileLinks) harvestTimelineUserProfileLinks(value, harvestedAuthors);
      const idStr = value.id_str;
      const ext = value.extended_entities;
      if (idStr && ext && Array.isArray(ext.media)) registerMedia(idStr, ext.media);
      // 卡片媒体：card 与 legacy 同级，id 取 rest_id / id_str / legacy.id_str
      if (value.card && typeof value.card === 'object') {
        const cid = value.rest_id || idStr || (value.legacy && value.legacy.id_str);
        if (cid) { try { harvestCard(String(cid), value.card); } catch (err) {} }
      }
    }
    const children = Array.isArray(value) ? value : Object.values(value);
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (child && typeof child === 'object') stack.push({ value: child, depth: depth + 1 });
      if (stack.length >= MAX_NETWORK_HARVEST_NODES_PER_JOB) break;
    }
  }

  function drainNetworkHarvestQueue(deadline) {
    const accountToken = ensureNotificationAccount();
    const authorLinksActive = isAuthorLinksHarvestActive();
    const batch = { changed: false };
    let nodeBudget = NETWORK_HARVEST_SLICE_NODES;
    while (networkHarvestQueue.length && nodeBudget > 0) {
      if (typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() <= 2 && nodeBudget < NETWORK_HARVEST_SLICE_NODES) break;
      let job = networkHarvestQueue[0];
      if (job.type === 'text') {
        networkHarvestQueuedChars = Math.max(0, networkHarvestQueuedChars - (job.charLength || 0));
        let parsed;
        try { parsed = JSON.parse(job.text); } catch (err) { networkHarvestQueue.shift(); continue; }
        const harvestProfileLinks = Boolean(job.harvestProfileLinks)
          && !(Array.isArray(parsed?.errors) && parsed.errors.length && !parsed?.data);
        job = {
          type: 'object', stack: [{ value: parsed, depth: 0 }], processedNodes: 0,
          accountToken: job.accountToken, readRevision: job.readRevision,
          harvestProfileLinks, harvestedAuthors: job.harvestedAuthors || new Map(),
        };
        networkHarvestQueue[0] = job;
        nodeBudget = Math.max(1, nodeBudget - 50);
      }
      const harvestProfileLinks = Boolean(job.harvestProfileLinks && authorLinksActive);
      while (job.stack.length && nodeBudget > 0 && job.processedNodes < MAX_NETWORK_HARVEST_NODES_PER_JOB) {
        const node = job.stack.pop();
        job.processedNodes++;
        nodeBudget--;
        try {
          processHarvestObjectNode(node.value, node.depth, job.stack, job.accountToken, job.readRevision, batch, harvestProfileLinks, job.harvestedAuthors);
        } catch (err) {}
        if (typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() <= 2) break;
      }
      if (!job.stack.length || job.processedNodes >= MAX_NETWORK_HARVEST_NODES_PER_JOB) {
        if (job.processedNodes >= MAX_NETWORK_HARVEST_NODES_PER_JOB) networkHarvestDroppedJobs++;
        networkHarvestQueue.shift();
      } else {
        break;
      }
    }
    if (batch.changed && isCurrentNotificationAccount(accountToken)) scheduleNotificationSubscriptionsPersist();
  }

  function declaredResponseTooLarge(getHeader) {
    try {
      const raw = getHeader('content-length');
      const size = Number(raw);
      return Number.isFinite(size) && size > MAX_NETWORK_RESPONSE_BYTES;
    } catch (err) { return false; }
  }

  function harvestXhrResponse(xhr) {
    const accountToken = xhr?.__xvNotificationAccountToken;
    const readRevision = xhr?.__xvNotificationReadRevision;
    const url = xhr && xhr.__xvUrl ? String(xhr.__xvUrl) : '';
    const isApi = /(graphql|\/2\/timeline|\/i\/api\/)/i.test(url);
    const httpOk = xhr?.status === undefined || (Number(xhr.status) >= 200 && Number(xhr.status) < 300);
    const profileUrl = xhr?.responseURL || url;
    const profileHarvestActive = httpOk && isAuthorLinksHarvestActive();
    const isUserDetail = profileHarvestActive && isXApiResponse(profileUrl, USER_DETAIL_API_RE);
    const harvestOptions = {
      harvestProfileLinks: profileHarvestActive && !isUserDetail
        && isXApiResponse(profileUrl, TIMELINE_PROFILE_HARVEST_API_RE),
    };
    if (!isApi && !isUserDetail) return;
    try {
      if (typeof xhr.getResponseHeader === 'function'
          && declaredResponseTooLarge((name) => xhr.getResponseHeader(name))) return;
      if (xhr.responseType === '' || xhr.responseType === 'text') {
        if (isUserDetail) harvestUserDetailResponseText(xhr.responseText, profileUrl);
        if (isApi) tryHarvest(xhr.responseText, accountToken, readRevision, harvestOptions);
      } else if (xhr.responseType === 'json' && xhr.response && typeof xhr.response === 'object') {
        if (isUserDetail) harvestUserDetailPayload(xhr.response, profileUrl);
        if (isApi) enqueueNetworkHarvestObject(xhr.response, accountToken, readRevision, harvestOptions);
      } else if (xhr.responseType === 'arraybuffer' && xhr.response && typeof xhr.response.byteLength === 'number' && xhr.response.byteLength <= MAX_NETWORK_RESPONSE_BYTES) {
        const text = new TextDecoder('utf-8').decode(new Uint8Array(xhr.response));
        if (isUserDetail) harvestUserDetailResponseText(text, profileUrl);
        if (isApi) tryHarvest(text, accountToken, readRevision, harvestOptions);
      } else if (xhr.responseType === 'blob' && xhr.response && typeof xhr.response.size === 'number' && typeof xhr.response.text === 'function' && xhr.response.size <= MAX_NETWORK_RESPONSE_BYTES) {
        xhr.response.text().then((text) => {
          if (isUserDetail) harvestUserDetailResponseText(text, profileUrl);
          if (isApi) tryHarvest(text, accountToken, readRevision, harvestOptions);
        }).catch(() => {});
      }
    } catch (e) {}
  }

  function warnNetworkHooksDisabled(reason) {
    if (networkHookWarningShown) return;
    networkHookWarningShown = true;
    console.warn('[BetterX] 为避免阻断 X 页面启动，已停用网络媒体采集：', reason);
  }

  function warnNetworkRehookLimit(apiName) {
    if (networkRehookWarningShown) return;
    networkRehookWarningShown = true;
    console.warn(`[BetterX] ${apiName} 被其他脚本反复替换，已停止继续套娃 Hook；可导出 Firefox 兼容诊断。`);
  }

  // Content-Length 可能缺失，或只反映压缩体积；按实际读取的字节数限制过滤开销。
  async function readAdTimelineText(response) {
    const reader = response.clone().body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = '';
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) return text + decoder.decode();
        bytes += value.byteLength;
        if (bytes > MAX_NETWORK_RESPONSE_BYTES) {
          // clone 与原响应共享数据源；等待 cancel 可能阻塞尚未交还给页面的另一端。
          reader.cancel().catch(() => {});
          return '';
        }
        text += decoder.decode(value, { stream: true });
      }
    } finally {
      reader.releaseLock();
    }
  }

  // 从 GraphQL 响应中删除推广入口，交给 X 的虚拟列表重新排版；失败时一律返回原响应。
  async function maybeStripPromotedAdsFromFetchResponse(response, url, pageWin) {
    try {
      if (!state.settings.hideAds || !response?.ok || !response.body) return response;
      if (!isXApiResponse(response.url || url, AD_TIMELINE_API_RE)) return response;
      if (declaredResponseTooLarge((name) => response.headers.get(name))) return response;
      const contentType = response.headers.get('content-type');
      if (contentType && !/json/i.test(contentType)) return response;

      const text = await readAdTimelineText(response);
      if (!state.settings.hideAds || !/"(?:promoted_metadata|promotedMetadata)"\s*:/.test(text)) return response;
      const payload = JSON.parse(text);
      if (!stripPromotedFromTimelinePayload(payload)) return response;

      const HeadersCtor = pageWin?.Headers || Headers;
      const ResponseCtor = pageWin?.Response || Response;
      const headers = new HeadersCtor(response.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      const filtered = new ResponseCtor(JSON.stringify(payload), {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
      try { Object.defineProperty(filtered, 'url', { value: response.url || url }); } catch (e) {}
      return filtered;
    } catch (e) {
      return response;
    }
  }

  function installNetworkHooks() {
    // Firefox/Tampermonkey 可能把脚本放进 JavaScript 沙箱；跨 Xray 返回 Promise/Response，
    // 或与其他下载/过滤脚本叠加包装 fetch/XHR 时，可能令 X 永远停在启动徽标。
    // 首次选择前先安全暂缓；用户明确开启兼容模式后沿用 v1.6.4 的熔断策略。
    if (IS_FIREFOX && firefoxCompatibilityMode !== 'normal') {
      warnNetworkHooksDisabled(firefoxCompatibilityMode === 'compat'
        ? 'Firefox 兼容模式不改写 fetch/XMLHttpRequest'
        : 'Firefox 首次兼容性选择前暂缓改写 fetch/XMLHttpRequest');
      return;
    }

    const pageWin = getPageWindow();
    try {
      const origFetch = pageWin.fetch;
      if (origFetch && !origFetch.__xvHooked) {
        if (networkHookInstallCounts.fetch >= MAX_NETWORK_REHOOKS_PER_API) {
          warnNetworkRehookLimit('fetch');
        } else {
          const hooked = function (...args) {
            const accountToken = ensureNotificationAccount();
            const readRevision = accountToken.session?.stateRevision || 0;
            const reqUrl = typeof args[0] === 'string'
              ? args[0]
              : (args[0] && typeof args[0].url === 'string' ? args[0].url : (args[0] instanceof URL ? args[0].href : ''));
            const p = origFetch.apply(this, args);
            try {
              p.then((res) => {
                try {
                  const url = (res && res.url) || reqUrl;
                  const isApi = /(graphql|\/2\/timeline|\/i\/api\/)/i.test(url);
                  const httpOk = Boolean(res) && res.ok !== false && (!Number.isFinite(res.status) || (res.status >= 200 && res.status < 300));
                  const profileHarvestActive = httpOk && !args[1]?.__xvSkipUserDetailHarvest && isAuthorLinksHarvestActive();
                  const isUserDetail = profileHarvestActive && isXApiResponse(url, USER_DETAIL_API_RE);
                  const harvestOptions = {
                    harvestProfileLinks: profileHarvestActive && !isUserDetail
                      && isXApiResponse(url, TIMELINE_PROFILE_HARVEST_API_RE),
                  };
                  if (res && res.clone && (isApi || isUserDetail)) {
                    if (res.headers && declaredResponseTooLarge((name) => res.headers.get(name))) return;
                    const contentType = res.headers && res.headers.get ? (res.headers.get('content-type') || '') : '';
                    if (contentType && !/(?:json|javascript|text)/i.test(contentType)) return;
                    res.clone().text().then((text) => {
                      if (isUserDetail) harvestUserDetailResponseText(text, url);
                      if (isApi) tryHarvest(text, accountToken, readRevision, harvestOptions);
                    }).catch(() => {});
                  }
                } catch (e) {}
              }).catch(() => {});
            } catch (e) {}
            try {
              // 广告过滤走网络层时，X 的虚拟列表不会为推广入口预留高度。
              if (state && state.settings && state.settings.hideAds) {
                return p.then((res) => maybeStripPromotedAdsFromFetchResponse(res, reqUrl, pageWin));
              }
            } catch (e) {}
            return p;
          };
          hooked.__xvHooked = true;
          pageWin.fetch = hooked;
          if (pageWin.fetch === hooked) networkHookInstallCounts.fetch++;
        }
      }
    } catch (e) {}
    try {
      const XHR = pageWin.XMLHttpRequest;
      if (XHR && XHR.prototype && XHR.prototype.open && !XHR.prototype.open.__xvHooked) {
        if (networkHookInstallCounts.xhrOpen >= MAX_NETWORK_REHOOKS_PER_API) {
          warnNetworkRehookLimit('XMLHttpRequest.open');
        } else {
          const origOpen = XHR.prototype.open;
          const hookedOpen = function (method, url) {
            this.__xvUrl = typeof url === 'string' ? url : (url && typeof url.href === 'string' ? url.href : String(url || ''));
            return origOpen.apply(this, arguments);
          };
          hookedOpen.__xvHooked = true;
          XHR.prototype.open = hookedOpen;
          if (XHR.prototype.open === hookedOpen) networkHookInstallCounts.xhrOpen++;
        }
      }
      if (XHR && XHR.prototype && XHR.prototype.send && !XHR.prototype.send.__xvHooked) {
        if (networkHookInstallCounts.xhrSend >= MAX_NETWORK_REHOOKS_PER_API) {
          warnNetworkRehookLimit('XMLHttpRequest.send');
        } else {
          const origSend = XHR.prototype.send;
          const hookedSend = function () {
            this.__xvNotificationAccountToken = ensureNotificationAccount();
            this.__xvNotificationReadRevision = this.__xvNotificationAccountToken.session?.stateRevision || 0;
            try {
              this.addEventListener('load', () => harvestXhrResponse(this), { once: true });
            } catch (e) {}
            return origSend.apply(this, arguments);
          };
          hookedSend.__xvHooked = true;
          XHR.prototype.send = hookedSend;
          if (XHR.prototype.send === hookedSend) networkHookInstallCounts.xhrSend++;
        }
      }
    } catch (e) {}
  }

  // ── 下载命名 ──────────────────────────────────────────────────────
  // 模板变量与参考格式保持直观：账号显示名 / ID、帖子 ID、正文、时间和媒体类型都可组合。
  // 扩展名统一由下载器追加，避免模板误填后出现 .jpg.jpg。
