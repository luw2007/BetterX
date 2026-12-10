  function sanitizeSettings(raw) {
    const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const stringList = (value, maxItems, maxLength) => uniqueStrings(
      (Array.isArray(value) ? value : []).map((item) => safeString(item, maxLength).trim()).filter(Boolean)
    ).slice(0, maxItems);
    const notificationList = () => {
      const result = [];
      const handles = new Set();
      for (const rawItem of Array.isArray(input.notificationSubscriptions) ? input.notificationSubscriptions : []) {
        const item = sanitizeNotificationSubscription(rawItem);
        const key = item?.username.toLowerCase();
        if (!item || handles.has(key)) continue;
        handles.add(key);
        result.push(item);
        if (result.length >= MAX_NOTIFICATION_SUBSCRIPTIONS) break;
      }
      return result;
    };
    const sanitizeValue = (key, definition) => {
      const [type, first, second] = definition.validate || [];
      const value = input[key];
      const fallback = definition.default;
      switch (type) {
        case 'revision': return fallback;
        case 'boolean': return typeof value === 'boolean' ? value : fallback;
        case 'int': return clampInt(value, first, second, fallback);
        case 'enum': return first.includes(value) ? value : fallback;
        case 'filter': return FILTERS.some((item) => item.key === value) ? value : fallback;
        case 'mediaFilter': return MEDIA_FILTERS.some((item) => item.key === value) ? value : fallback;
        case 'string': return safeString(value, first);
        case 'stringDefault': return safeString(value, first) || fallback;
        case 'sourceFilter': return normalizeSourceLabel(value) || fallback;
        case 'trimmedStringDefault': return safeString(value, first).trim() || fallback;
        case 'stringList': return stringList(value, first, second);
        case 'keywordRules': return stringList(value, first, second).filter(isSafeKeywordRule);
        case 'skipSources': return stringList(Array.isArray(value) ? value : fallback, SKIP_SOURCE_OPTIONS.length, 30)
          .filter((candidate) => SKIP_SOURCE_OPTIONS.some((item) => item.key === candidate));
        case 'handles': return uniqueStrings(stringList(value, first, 30)
          .map((item) => item.replace(/^@+/, '').toLowerCase())
          .filter((item) => /^[a-z0-9_]{1,15}$/.test(item)));
        case 'notifications': return notificationList();
        case 'notificationAccounts': return sanitizeNotificationAccounts(value);
        case 'timestamp': {
          const timestamp = Number(value);
          return Number.isFinite(timestamp)
            ? Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(timestamp))) : 0;
        }
        case 'badgePos': return value && Number.isFinite(value.left) && Number.isFinite(value.bottom)
          ? { left: value.left, bottom: value.bottom,
            ...(Number.isFinite(value.right) && value.right >= 0 ? { right: value.right } : {}) } : null;
        case 'safeRegex': {
          const source = safeString(value, MAX_REGEX_SOURCE_LENGTH);
          return isSafeRegexSource(source) ? source : fallback;
        }
        case 'downloadedIds': return uniqueStrings(stringList(value, MAX_DOWNLOADED_POST_IDS, 30)
          .filter((item) => /^\d{1,30}$/.test(item)));
        case 'hideAppBadge': return value === true || input.hideAppBadgeOnDesktop === true;
        case 'mobileBadgeHandle': return value === true
          && input.hideAppBadge !== true && input.hideAppBadgeOnDesktop !== true;
        case 'mobileBadgeTop': return Number.isFinite(value)
          ? Math.max(0, Math.min(100000, Math.round(value))) : fallback;
        default: throw new Error(`[BetterX] Missing settings validator: ${key}`);
      }
    };
    return Object.fromEntries(
      Object.entries(SETTINGS_SCHEMA).map(([key, definition]) => [key, sanitizeValue(key, definition)])
    );
  }

  const LOCAL_LAYOUT_KEYS = { layoutMasonry: 'betterx_layout_masonry', foldLongPosts: 'betterx_fold_long_posts' };
  function migrateSettingsDefaults(raw) {
    const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {};
    // 旧标签页重写 settings 时会丢弃未知字段；只在确实缺失时补回用户的选择。
    if (typeof GM_getValue === 'function') for (const [key, storage] of Object.entries(LOCAL_LAYOUT_KEYS)) {
      if (input[key] == null) input[key] = GM_getValue(storage, false) === true;
    }
    const revision = clampInt(input.settingsRevision, 0, 999, 0);
    if (revision < DEFAULT_SETTINGS.settingsRevision) {
      // 仅把旧版默认值迁移到新默认；其他自定义值原样保留。
      if (revision < 39) {
        if (input.flashMs == null || Number(input.flashMs) === 8000) input.flashMs = DEFAULT_SETTINGS.flashMs;
        // 空数组表示用户已关闭所有页面排除，不能视为“没有设置”。
        if (input.skipSources == null) {
          input.skipSources = [...DEFAULT_SETTINGS.skipSources];
        }
      }
      if (input.maxPosts == null || Number(input.maxPosts) === 500) input.maxPosts = DEFAULT_SETTINGS.maxPosts;
      if (input.downloadTimeout == null || Number(input.downloadTimeout) === 60000) {
        input.downloadTimeout = DEFAULT_SETTINGS.downloadTimeout;
      }
      if (input.downloadConcurrency == null) input.downloadConcurrency = DEFAULT_SETTINGS.downloadConcurrency;
      // v1.6.2 起内容净化默认使用“均衡”；把旧版默认档位迁移到新默认。
      if (revision < 4 && (input.adultSpamLevel == null || input.adultSpamLevel === 'conservative')) {
        input.adultSpamLevel = DEFAULT_SETTINGS.adultSpamLevel;
      }
      // 只补缺失项，保留旧版明确保存的开启和关闭选择。
      if (revision < 7) {
        if (input.hideAds == null) input.hideAds = DEFAULT_SETTINGS.hideAds;
        if (input.mediaDownload == null) input.mediaDownload = DEFAULT_SETTINGS.mediaDownload;
      }
      // v2.6 将旧“默认排序”明确为智能排序，避免旧设置落入无效值。
      if (revision < 15 && (!input.sortBy || input.sortBy === 'default')) input.sortBy = 'smart';
      // v2.6.0 新增 ZIP 开关；旧设置未填写时保持默认自动压缩。
      if (revision < 16 && input.downloadZip == null) input.downloadZip = DEFAULT_SETTINGS.downloadZip;
      // v2.7.0 新增用户主页默认页签；旧设置沿用 X 原本的“帖子”页。
      if (revision < 17 && input.profileDefaultView == null) input.profileDefaultView = DEFAULT_SETTINGS.profileDefaultView;
      // v2.7.0 新增自动展开长文；默认关闭，避免改变旧用户的阅读习惯。
      if (revision < 18 && input.autoExpandPostText == null) input.autoExpandPostText = DEFAULT_SETTINGS.autoExpandPostText;
      // v3.1.2 新增用户主页帖子排序；旧用户保持 X 原本的“最近”顺序。
      if (revision < 29 && input.profilePostSort == null) input.profilePostSort = DEFAULT_SETTINGS.profilePostSort;
      // 排序设置增加独立开关；已经使用该设置的用户保持启用。
      if (revision < 30 && input.profilePostSortEnabled == null) {
        input.profilePostSortEnabled = DEFAULT_SETTINGS.profilePostSortEnabled;
      }
      if (revision < 31 && input.postLimitWarningDisabled == null) {
        input.postLimitWarningDisabled = DEFAULT_SETTINGS.postLimitWarningDisabled;
      }
      // v3.6.0 新增 NFL 入口过滤；默认隐藏 X 右侧栏中的球队与赛程卡片。
      if (revision < 32 && input.hideNfl == null) input.hideNfl = DEFAULT_SETTINGS.hideNfl;
      if (revision < 33 && input.gifDownloadFormat == null) {
        input.gifDownloadFormat = DEFAULT_SETTINGS.gifDownloadFormat;
      }
      if (revision < 34 && input.gifDownloadFormatEnabled == null) {
        input.gifDownloadFormatEnabled = DEFAULT_SETTINGS.gifDownloadFormatEnabled;
      }
      if (revision < 35 && input.panelWidth == null) input.panelWidth = DEFAULT_SETTINGS.panelWidth;
      // v2.7.0 新增下载命名模板；沿用原“用户名_帖子 ID”的默认命名。
      if (revision < 19) {
        if (input.downloadFileNameTemplate == null) input.downloadFileNameTemplate = DEFAULT_SETTINGS.downloadFileNameTemplate;
        if (input.downloadZipNameTemplate == null) input.downloadZipNameTemplate = DEFAULT_SETTINGS.downloadZipNameTemplate;
        if (input.downloadNameRegex == null) input.downloadNameRegex = DEFAULT_SETTINGS.downloadNameRegex;
        if (input.downloadNameReplacement == null) input.downloadNameReplacement = DEFAULT_SETTINGS.downloadNameReplacement;
      }
      // v2.7.0 下载模板改用中文变量；旧英文变量继续兼容，自定义模板不改写。
      if (revision < 20) {
        if (input.downloadFileNameTemplate === '{user-id}_{status-id}') {
          input.downloadFileNameTemplate = DEFAULT_SETTINGS.downloadFileNameTemplate;
        }
        if (input.downloadZipNameTemplate === '{user-id}_{status-id}') {
          input.downloadZipNameTemplate = DEFAULT_SETTINGS.downloadZipNameTemplate;
        }
        if (input.trackDownloadedPosts == null) input.trackDownloadedPosts = DEFAULT_SETTINGS.trackDownloadedPosts;
        if (input.downloadedPostIds == null) input.downloadedPostIds = [];
      }
      // 2.8.0 收尾：移动端隐藏改为右侧唤醒半透明蓝色条，沿用旧开关的选择。
      if (revision < 21 && input.hideAppBadge == null && input.hideAppBadgeOnDesktop != null) {
        input.hideAppBadge = input.hideAppBadgeOnDesktop === true;
      }
      // 关键词/排除词改为标签内 /表达式/ 声明正则；旧“正则”模式的规则自动保留为新写法。
      if (revision < 24 && input.keywordMode === 'regex') {
        ['keywords', 'excludeKeywords'].forEach((key) => {
          if (!Array.isArray(input[key])) return;
          input[key] = input[key].map((item) => {
            const rule = safeString(item, 500).trim();
            return isSafeRegexSource(rule) ? `/${rule}/` : rule;
          });
        });
        input.keywordMode = DEFAULT_SETTINGS.keywordMode;
      }
      // v1.6 已手动改过宽度的用户继续使用手动值；旧默认值则切换为自动读取。
      if (input.layoutAutoWidth == null) {
        const customTimeline = input.timelineWidth != null && Number(input.timelineWidth) !== 600;
        const customLeftbar = input.leftbarWidth != null && Number(input.leftbarWidth) !== 275;
        input.layoutAutoWidth = !(customTimeline || customLeftbar);
      }
      input.settingsRevision = DEFAULT_SETTINGS.settingsRevision;
    }
    return input;
  }

  async function persistSettings(changedKeys, settingsSnapshot) {
    const sanitized = sanitizeSettings(settingsSnapshot || state.settings);
    // IndexedDB 暂时不可用时也先保留一份恢复镜像。
    writeSettingsMirror(sanitized);
    const replaceAll = changedKeys === null;
    if (typeof GM_setValue === 'function') for (const [key, storage] of Object.entries(LOCAL_LAYOUT_KEYS)) {
      if (replaceAll || changedKeys?.includes(key)) GM_setValue(storage, sanitized[key]);
    }
    const requestedKeys = changedKeys === undefined ? ['downloadedPostIds'] : changedKeys;
    const keys = Array.isArray(requestedKeys)
      ? uniqueStrings(requestedKeys.filter((key) => Object.prototype.hasOwnProperty.call(SETTINGS_SCHEMA, key)))
      : [];
    let persisted = sanitized;
    if (!replaceAll && keys.length) {
      const partial = Object.fromEntries(keys.map((key) => [key, sanitized[key]]));
      persisted = await dbMergeSettings(partial, sanitized);
    } else {
      await dbPutSetting('settings', sanitized);
    }
    // 部分字段写入会与数据库中的跨标签页最新值合并，镜像以合并结果为准。
    if (persisted !== sanitized) writeSettingsMirror(persisted);
  }

  function resetPaging() { state.renderLimit = state.settings.pageSize || 60; }

  const SETTINGS_EFFECT_ORDER = [
    'keywords', 'adultSpam', 'layout', 'theme', 'ads', 'nfl', 'reposts', 'dismissWidgets', 'mediaDownload', 'downloadUi',
    'ageBypass', 'mediaGrid', 'compactMedia', 'autoExpand', 'authorLinks', 'postLinks', 'firefoxCompatibility', 'badge', 'panelWidth',
  ];
  const SETTINGS_EFFECT_HANDLERS = {
    keywords() {
      bumpKeywordCache();
    },
    adultSpam() {
      adultSpamRulesVersion++;
      adultSpamCache = new WeakMap();
      applyAdultSpamFiltering();
    },
    layout() {
      applyLayoutEnhancements();
    },
    theme() {
      applyTheme();
    },
    ads() {
      applyAdHiding();
    },
    nfl() {
      applyNflHiding();
    },
    reposts() {
      applyRepostHiding();
    },
    dismissWidgets() {
      applyDismissWidgetHiding();
    },
    mediaDownload() {
      applyMediaDownload();
      injectCopyMarkdownButtons(document);
    },
    downloadUi() {
      scheduleDownloadUiRefresh();
    },
    ageBypass() {
      applyAgeBypass();
    },
    mediaGrid() {
      applyMediaGridLayout();
    },
    compactMedia() {
      applyCompactMediaLayout();
    },
    autoExpand(nextPartial) {
      if (nextPartial.autoExpandPostText) expandPostShowMore(document);
    },
    authorLinks: refreshAuthorLinks,
    postLinks() {
      applyPostShortLinks();
    },
    firefoxCompatibility(nextPartial) {
      if (!IS_FIREFOX) return;
      state.settings.firefoxCompatibilityPrompted = true;
      writeFirefoxCompatibilityMode(nextPartial.firefoxCompatibility ? 'compat' : 'normal');
    },
    badge() {
      repositionBadge();
    },
    panelWidth() {
      updatePanelPlacement();
    },
  };

  function runSettingsEffects(nextPartial) {
    const requestedEffects = new Set();
    for (const settingKey of Object.keys(nextPartial)) {
      for (const effect of SETTINGS_SCHEMA[settingKey]?.effects || []) requestedEffects.add(effect);
    }
    for (const effect of SETTINGS_EFFECT_ORDER) {
      if (requestedEffects.has(effect)) SETTINGS_EFFECT_HANDLERS[effect](nextPartial);
    }
    refreshMenuCommands(Object.keys(nextPartial));
  }

  function settingsValueChanged(left, right) {
    if (left === right) return false;
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return true;
    try { return JSON.stringify(left) !== JSON.stringify(right); }
    catch (err) { return true; }
  }

  function applySettingsSnapshot(rawSettings, options) {
    const opts = options || {};
    const previous = state.settings || { ...DEFAULT_SETTINGS };
    const next = sanitizeSettings(migrateSettingsDefaults(rawSettings));
    if (opts.preserveFirefoxCompatibility) {
      next.firefoxCompatibility = !!previous.firefoxCompatibility;
      next.firefoxCompatibilityPrompted = !!previous.firefoxCompatibilityPrompted;
    }
    const changed = {};
    for (const key of Object.keys(SETTINGS_SCHEMA)) {
      if (settingsValueChanged(previous[key], next[key])) changed[key] = next[key];
    }
    state.settings = next;
    if (!Object.keys(changed).length && opts.force !== true) return next;

    const followedChanged = settingsValueChanged(previous.knownFollowedHandles, next.knownFollowedHandles);
    followedHandles.clear();
    for (const handle of next.knownFollowedHandles || []) followedHandles.add(handle);
    trimFollowedHandlesToMax();

    restoreNotificationAccounts(opts.force === true);

    runSettingsEffects(changed);
    if (followedChanged) {
      adultSpamRulesVersion++;
      adultSpamCache = new WeakMap();
      if (document.body && state.settings.hideAdultSpam && state.settings.adultSpamSkipFollowing) {
        applyAdultSpamFiltering();
      }
    }
    resetPaging();
    refreshUI({ keepScroll: true });
    scheduleDownloadUiRefresh();
    return next;
  }

  function setSettingsPartial(nextPartial) {
    state.settings = { ...state.settings, ...nextPartial };
    runSettingsEffects(nextPartial);
    resetPaging();
    queueSettingsPersist(Object.keys(nextPartial));
    refreshUI();
  }

  function upsertPost(post, opts) {
    post = { ...post, sourceLabel: normalizeSourceLabel(post.sourceLabel) };
    const countCapture = !opts || opts.countCapture !== false;
    const index = getPostIndexById(post.id);
    const timestamp = now();
    matchCache.delete(post.id);

    if (index >= 0) {
      const existing = state.posts[index];
      const merged = {
        ...existing,
        ...post,
        sourceLabel: post.sourceType === 'page' ? '' : (post.sourceLabel || normalizeSourceLabel(existing.sourceLabel)),
        sourceType: post.sourceLabel || post.sourceType === 'page' ? post.sourceType : (existing.sourceType || post.sourceType),
        id: existing.id,
        favorite: !!existing.favorite,
        pinned: !!existing.pinned,
        clicked: !!existing.clicked,
        flashLost: existing.flashLost || false,
        note: existing.note || post.note || '',
        firstCapturedAt: existing.firstCapturedAt || post.firstCapturedAt || timestamp,
        lastCapturedAt: timestamp,
        capturedCount: countCapture ? ((existing.capturedCount || 1) + 1) : (existing.capturedCount || 1),
        sourceHistory: uniqueStrings([...(existing.sourceHistory || []), post.sourceLabel]).slice(-8),
        mediaThumbs: (post.mediaThumbs && post.mediaThumbs.length) ? post.mediaThumbs : (existing.mediaThumbs || []),
        avatarUrl: existing.avatarUrl || post.avatarUrl || '',
      };
      state.posts[index] = merged;
      queuePostPut(merged, { preserveUserState: true });
    } else {
      const created = {
        favorite: false,
        pinned: false,
        clicked: false,
        flashLost: false,
        note: '',
        sourceHistory: uniqueStrings([post.sourceLabel]).slice(-8),
        capturedCount: 1,
        firstCapturedAt: timestamp,
        lastCapturedAt: timestamp,
        mediaThumbs: [],
        avatarUrl: '',
        ...post,
      };
      appendPost(created);
      maybeShowPostLimitWarning();
      queueDbWrite(async () => {
        await dbPutPost(created, { preserveUserState: true });
        await enforceMaxPosts();
      });
    }

    if (state.posts.length > (state.settings.maxPosts || 500) + 50) {
      queueDbWrite(enforceMaxPosts);
    }
    debouncedRefreshUI();
  }

  function deletePost(id) {
    state.posts = state.posts.filter((p) => p.id !== id);
    rebuildPostIndex();
    prunePostRuntimeCaches([id]);
    queueDbWrite(() => dbDeletePost(id));
    refreshUI({ keepScroll: true });
  }

  function clearNonFavoritePosts() {
    const targets = state.posts.filter((p) => !protectedPost(p));
    if (!targets.length) return;
    if (!uiConfirm(`确定要清空 ${targets.length} 条未收藏/未置顶的帖子吗？此操作不可撤销。`)) return;
    const ids = targets.map((p) => p.id);
    state.posts = state.posts.filter(protectedPost);
    rebuildPostIndex();
    prunePostRuntimeCaches(ids);
    queueDbWrite(() => dbDeleteMany(ids, { preserveProtected: true }));
    refreshUI();
  }

  function updateStoredPost(id, updater, refresh = () => refreshUI({ keepScroll: true })) {
    const index = getPostIndexById(id);
    if (index < 0) return null;
    const post = state.posts[index];
    const changes = updater(post);
    if (!changes) return null;
    const updated = { ...post, ...changes };
    state.posts[index] = updated;
    queuePostPatch(id, changes);
    if (refresh) refresh();
    return updated;
  }

  function markClicked(id) {
    updateStoredPost(id, (post) => post.clicked ? null : { clicked: true, lastClickedAt: now() });
  }

  function toggleFavorite(id) {
    updateStoredPost(id, (post) => ({ favorite: !post.favorite }));
  }

  function togglePin(id) {
    updateStoredPost(id, (post) => ({ pinned: !post.pinned }));
  }

  function markFlashLost(id) {
    updateStoredPost(id, (post) => post.clicked || post.flashLost
      ? null : { flashLost: true, flashLostAt: now() }, debouncedRefreshUI);
  }

  function updatePostNote(id, note) {
    if (!updateStoredPost(id, () => ({ note }), null)) return;
    state.editingNoteId = null;
    state.noteDrafts.delete(id);
    matchCache.delete(id);
    refreshUI({ keepScroll: true });
  }
  // ── 媒体下载（图片 / 视频 / GIF）─────────────────────────────────────
  // 说明：X 的 <video> 用 blob: 地址，无法直接下载，故拦截页面网络响应
  // (GraphQL/timeline) 收集真实媒体 URL（含视频 mp4 变体 + 图片），并以 DOM 兜底
  // 提取图片、由海报推导 GIF 的 mp4，再用 GM_xmlhttpRequest 抓取字节、JSZip 打包。
