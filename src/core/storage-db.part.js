  // ── IndexedDB ─────────────────────────────────────────────────────
  function queueDbWrite(task) {
    state.dbWriteQueue = state.dbWriteQueue
      .then(() => task())
      .catch((err) => {
        state.dbWriteFailureVersion = (state.dbWriteFailureVersion || 0) + 1;
        state.lastDbWriteError = err || new Error('IndexedDB write failed');
        console.error('[BetterX] IndexedDB write failed:', err);
      });
    return state.dbWriteQueue;
  }

  function queueSettingsPersist(changedKeys) {
    // 无参数的队列调用表示“恢复整份设置”；旧下载模块直接调用 persistSettings() 时只更新下载记录。
    const selection = changedKeys === undefined ? null : changedKeys;
    const snapshot = sanitizeSettings(state.settings);
    const keys = selection === null ? Object.keys(SETTINGS_SCHEMA) : (Array.isArray(selection) ? selection : []);
    const generations = new Map(keys.map((key) => {
      const generation = (settingsWriteGenerations.get(key) || 0) + 1;
      settingsWriteGenerations.set(key, generation);
      return [key, generation];
    }));
    return queueDbWrite(async () => {
      await persistSettings(selection, snapshot);
      const restore = {};
      for (const [key, generation] of generations) {
        if (settingsWriteGenerations.get(key) === generation
            && settingsValueChanged(state.settings[key], snapshot[key])) restore[key] = snapshot[key];
      }
      if (Object.keys(restore).length) {
        state.settings = { ...state.settings, ...restore };
        runSettingsEffects(restore);
        resetPaging();
        refreshUI({ keepScroll: true });
      }
    });
  }
  function queuePostPut(post, options) { return queueDbWrite(() => dbPutPost(post, options)); }
  function queuePostPatch(id, changes) { return queueDbWrite(() => dbPatchPost(id, changes)); }

  function openDb() {
    if (state.dbPromise) return state.dbPromise;
    const openPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      let settled = false;
      let blockedTimer = null;
      const rejectOpen = (error) => {
        if (settled) return;
        settled = true;
        if (blockedTimer) clearTimeout(blockedTimer);
        reject(error);
      };
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(POSTS_STORE)) {
          const postsStore = db.createObjectStore(POSTS_STORE, { keyPath: 'id' });
          postsStore.createIndex('lastCapturedAt', 'lastCapturedAt', { unique: false });
          postsStore.createIndex('favorite', 'favorite', { unique: false });
          postsStore.createIndex('clicked', 'clicked', { unique: false });
        }
        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
        }
      };
      request.onblocked = () => {
        console.warn('[BetterX] IndexedDB upgrade is blocked by another X tab.');
        if (state.rootEl) showToast('⚠️ 数据库升级被其他 X 标签页阻塞；请关闭旧标签页后刷新', 7000);
        if (!blockedTimer) {
          blockedTimer = setTimeout(() => {
            const error = new Error('IndexedDB upgrade blocked by another tab');
            error.code = 'DB_OPEN_BLOCKED';
            rejectOpen(error);
          }, DB_OPEN_BLOCKED_TIMEOUT_MS);
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        if (settled) {
          try { db.close(); } catch (err) {}
          return;
        }
        settled = true;
        if (blockedTimer) clearTimeout(blockedTimer);
        db.onversionchange = () => {
          try { db.close(); } catch (err) {}
          if (state.dbPromise === openPromise) state.dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => rejectOpen(request.error || new Error('IndexedDB open failed'));
    });
    state.dbPromise = openPromise;
    openPromise.catch(() => {
      if (state.dbPromise === openPromise) state.dbPromise = null;
    });
    return openPromise;
  }

  async function dbRead(storeName, requestFactory) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const store = db.transaction(storeName, 'readonly').objectStore(storeName);
      const request = requestFactory(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function dbWrite(storeName, mutate) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      mutate(tx.objectStore(storeName));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function dbGetAllPosts() {
    return (await dbRead(POSTS_STORE, (store) => store.getAll())) || [];
  }

  async function dbGetPost(id) {
    return await dbRead(POSTS_STORE, (store) => store.get(id));
  }

  async function dbPutPost(post, options) {
    const opts = options || {};
    let storedPost = post;
    if (opts.preserveUserState === true) {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        const store = tx.objectStore(POSTS_STORE);
        const request = store.get(post.id);
        request.onsuccess = () => {
          const current = request.result;
          if (!current) { store.put(post); return; }
          storedPost = {
            ...current,
            ...post,
            favorite: !!current.favorite,
            pinned: !!current.pinned,
            clicked: !!current.clicked,
            flashLost: !!(current.flashLost || post.flashLost),
            note: typeof current.note === 'string' ? current.note : (post.note || ''),
            firstViewedAt: current.firstViewedAt || post.firstViewedAt || 0,
            lastViewedAt: Math.max(current.lastViewedAt || 0, post.lastViewedAt || 0),
            lastClickedAt: Math.max(current.lastClickedAt || 0, post.lastClickedAt || 0),
          };
          store.put(storedPost);
        };
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } else {
      await dbWrite(POSTS_STORE, (store) => store.put(post));
    }
    if (storedPost !== post) {
      const index = getPostIndexById(storedPost.id);
      if (index >= 0) {
        state.posts[index] = { ...state.posts[index], ...storedPost };
        debouncedRefreshUI();
      }
    }
    publishCrossTabChange('post-changed', { id: String(post && post.id || '') });
    return storedPost;
  }

  async function dbPatchPost(id, changes) {
    const db = await openDb();
    let storedPost = null;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(POSTS_STORE, 'readwrite');
      const store = tx.objectStore(POSTS_STORE);
      const request = store.get(id);
      request.onsuccess = () => {
        const current = request.result || getPostById(id);
        if (current) {
          storedPost = { ...current, ...(changes || {}), id: current.id };
          if ('sourceLabel' in storedPost || 'sourceHistory' in storedPost || storedPost.capturedPath) {
            Object.assign(storedPost, normalizePostSourceFields(storedPost));
          }
          store.put(storedPost);
        }
      };
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    if (storedPost) {
      const index = getPostIndexById(storedPost.id);
      if (index >= 0) state.posts[index] = storedPost;
      else {
        appendPost(storedPost);
      }
      debouncedRefreshUI();
    }
    publishCrossTabChange('post-changed', { id: String(id || '') });
  }

  async function dbPutPosts(posts, options) {
    if (!posts || !posts.length) return;
    const opts = options || {};
    if (opts.mergeUserState === true) {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        const store = tx.objectStore(POSTS_STORE);
        for (const post of posts) {
          const request = store.get(post.id);
          request.onsuccess = () => {
            const current = request.result;
            if (!current) { store.put(post); return; }
            store.put({
              ...current,
              ...post,
              favorite: !!(current.favorite || post.favorite),
              pinned: !!(current.pinned || post.pinned),
              clicked: !!(current.clicked || post.clicked),
              flashLost: !!(current.flashLost || post.flashLost),
              note: current.note || post.note || '',
              firstViewedAt: current.firstViewedAt && post.firstViewedAt
                ? Math.min(current.firstViewedAt, post.firstViewedAt)
                : Math.max(current.firstViewedAt || 0, post.firstViewedAt || 0),
              lastViewedAt: Math.max(current.lastViewedAt || 0, post.lastViewedAt || 0),
              lastClickedAt: Math.max(current.lastClickedAt || 0, post.lastClickedAt || 0),
            });
          };
          request.onerror = () => reject(request.error);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } else {
      await dbWrite(POSTS_STORE, (store) => posts.forEach((post) => store.put(post)));
    }
    publishCrossTabChange('posts-reload');
  }

  async function dbDeletePost(id) {
    await dbWrite(POSTS_STORE, (store) => store.delete(id));
    publishCrossTabChange('post-changed', { id: String(id || '') });
  }

  async function dbDeleteMany(ids, options) {
    if (!ids || !ids.length) return;
    const opts = options || {};
    const preservedPosts = [];
    if (opts.preserveProtected === true) {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        const store = tx.objectStore(POSTS_STORE);
        for (const id of ids) {
          const request = store.get(id);
          request.onsuccess = () => {
            const current = request.result;
            if (current && (current.favorite || current.pinned)) preservedPosts.push(current);
            else store.delete(id);
          };
          request.onerror = () => reject(request.error);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } else {
      await dbWrite(POSTS_STORE, (store) => ids.forEach((id) => store.delete(id)));
    }
    if (preservedPosts.length) {
      const byId = new Map(state.posts.map((post) => [String(post.id), post]));
      preservedPosts.map(sanitizeImportedPost).filter(Boolean)
        .forEach((post) => byId.set(String(post.id), post));
      state.posts = [...byId.values()];
      rebuildPostIndex();
      debouncedRefreshUI();
    }
    if (ids.length <= 5) {
      for (const id of ids) publishCrossTabChange('post-changed', { id: String(id || '') });
    } else {
      publishCrossTabChange('posts-reload');
    }
  }

  async function dbGetSetting(key) {
    return (await dbRead(SETTINGS_STORE, (store) => store.get(key)))?.value;
  }

  async function dbPutSetting(key, value) {
    await dbWrite(SETTINGS_STORE, (store) => store.put({ key, value }));
    if (key === 'settings') publishCrossTabChange('settings-reload');
  }

  async function dbMergeSettings(partial, fallback) {
    const db = await openDb();
    let merged = fallback;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(SETTINGS_STORE, 'readwrite');
      const store = tx.objectStore(SETTINGS_STORE);
      const request = store.get('settings');
      request.onsuccess = () => {
        const current = request.result && request.result.value;
        const base = current && typeof current === 'object' && !Array.isArray(current)
          ? sanitizeSettings(migrateSettingsDefaults(current))
          : fallback;
        merged = sanitizeSettings({ ...base, ...(partial || {}) });
        store.put({ key: 'settings', value: merged });
      };
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    publishCrossTabChange('settings-reload');
    return merged;
  }

  function publishCrossTabChange(type, payload) {
    if (!crossTabChannel) return;
    try { crossTabChannel.postMessage({ type, ...(payload || {}) }); }
    catch (err) { debugLog('cross-tab publish failed:', err); }
  }

  function scheduleCrossTabReload(type, id) {
    if (type === 'posts-reload') {
      crossTabReloadAllPosts = true;
      crossTabReloadPostIds.clear();
    } else if (type === 'post-changed' && id && !crossTabReloadAllPosts) {
      crossTabReloadPostIds.add(String(id));
    } else if (type === 'settings-reload') {
      crossTabReloadSettings = true;
    }
    if (crossTabReloadTimer) return;
    crossTabReloadTimer = setTimeout(flushCrossTabReload, 60);
  }

  async function flushCrossTabReload() {
    crossTabReloadTimer = null;
    const reloadAllPosts = crossTabReloadAllPosts;
    const reloadSettings = crossTabReloadSettings;
    const postIds = [...crossTabReloadPostIds];
    crossTabReloadAllPosts = false;
    crossTabReloadSettings = false;
    crossTabReloadPostIds.clear();
    let postsChanged = false;
    try {
      if (reloadAllPosts) {
        state.posts = (await dbGetAllPosts()).map(sanitizeImportedPost).filter(Boolean)
          .sort((a, b) => (b.lastCapturedAt || 0) - (a.lastCapturedAt || 0));
        rebuildPostIndex();
        postsChanged = true;
      } else if (postIds.length) {
        const records = await Promise.all(postIds.map(async (id) => [id, await dbGetPost(id)]));
        const byId = new Map(state.posts.map((post) => [String(post.id), post]));
        for (const [id, rawPost] of records) {
          const post = sanitizeImportedPost(rawPost);
          if (post) byId.set(String(id), post);
          else byId.delete(String(id));
        }
        state.posts = [...byId.values()];
        rebuildPostIndex();
        postsChanged = true;
      }
      if (reloadSettings) {
        const savedSettings = await dbGetSetting('settings');
        if (savedSettings && typeof savedSettings === 'object') applySettingsSnapshot(savedSettings);
      }
      if (postsChanged) {
        bumpKeywordCache();
        resetPaging();
        refreshUI({ keepScroll: true });
      }
    } catch (err) {
      console.error('[BetterX] cross-tab reload failed:', err);
    }
  }

  function installCrossTabSync() {
    if (crossTabChannel || typeof BroadcastChannel !== 'function') return;
    try {
      crossTabChannel = new BroadcastChannel(CROSS_TAB_CHANNEL_NAME);
      crossTabChannel.addEventListener('message', (event) => {
        const message = event && event.data;
        if (!message || typeof message !== 'object') return;
        if (message.type === 'post-changed') scheduleCrossTabReload(message.type, message.id);
        else if (message.type === 'posts-reload' || message.type === 'settings-reload') {
          scheduleCrossTabReload(message.type);
        }
      });
    } catch (err) {
      crossTabChannel = null;
      debugLog('cross-tab sync unavailable:', err);
    }
  }

  // ── 数据操作 ─────────────────────────────────────────────────────
  function rebuildPostIndex() {
    state.postIndexById = new Map(state.posts.map((post, index) => [String(post.id), index]));
    indexedPosts = state.posts;
    indexedPostLength = state.posts.length;
  }

  function ensurePostIndex() {
    if (indexedPosts !== state.posts || indexedPostLength !== state.posts.length) rebuildPostIndex();
  }

  function appendPost(post) {
    ensurePostIndex();
    state.posts.push(post);
    state.postIndexById.set(String(post.id), state.posts.length - 1);
    indexedPostLength = state.posts.length;
  }

  function getPostIndexById(id) {
    ensurePostIndex();
    const key = String(id);
    const cached = state.postIndexById.get(key);
    if (cached == null) return -1;
    if (state.posts[cached] && String(state.posts[cached].id) === key) return cached;
    // 仅在发现已有条目的位置失效时恢复索引，缺失 ID 不触发全表查询。
    rebuildPostIndex();
    return state.postIndexById.get(key) ?? -1;
  }
  function getPostById(id) {
    const index = getPostIndexById(id);
    return index >= 0 ? state.posts[index] : undefined;
  }
  function protectedPost(p) { return !!(p.favorite || p.pinned); }

  function prunePostRuntimeCaches(ids) {
    for (const rawId of ids || []) {
      const id = String(rawId);
      matchCache.delete(id);
      state.visibleMap.delete(id);
      state.expandedPosts.delete(id);
      state.noteDrafts.delete(id);
      mediaRegistry.delete(id);
      cardRegistry.delete(id);
    }
  }

  let postLimitWarningShownForMax = 0;
  let postLimitWarningTimer = null;
  let postLimitWarningReady = false;

  function getPostLimitWarningThreshold(maxPosts) {
    const maximum = clampInt(maxPosts, 50, 5000, DEFAULT_SETTINGS.maxPosts);
    return Math.max(1, Math.ceil(maximum * 0.9));
  }

  function formatPostLimitWarningCount(count, maximum) {
    if (UI_LANGUAGE === 'zh-TW') return `目前已記錄 ${count} 筆貼文；設定的「最大筆數」為 ${maximum} 筆。`;
    if (UI_LANGUAGE === 'ja') return `現在 ${count} 件を記録しています。設定された上限は ${maximum} 件です。`;
    if (UI_LANGUAGE === 'en') return `Currently recorded: ${count} posts; the configured maximum is ${maximum}.`;
    return `当前已记录 ${count} 条帖子，设置的“最大条数”为 ${maximum} 条。`;
  }

  function openAdvancedSettingsFromPostLimitWarning() {
    togglePanel(true);
    setPanelView('settings');
    setTimeout(() => {
      const advanced = state.panelEl && state.panelEl.querySelector('#BetterX-advanced-settings');
      if (!advanced) return;
      const target = state.maxPostsInputEl || advanced.querySelector('summary');
      state.settingsFinder?.reveal(target);
      state.maxPostsInputEl?.select();
    }, 0);
  }

  function maybeShowPostLimitWarning() {
    if (!postLimitWarningReady || !state.settingsLoaded || state.settings.postLimitWarningDisabled || !state.rootEl) return false;
    const maximum = clampInt(state.settings.maxPosts, 50, 5000, DEFAULT_SETTINGS.maxPosts);
    const threshold = getPostLimitWarningThreshold(maximum);
    const count = state.posts.length;
    if (count < threshold) {
      if (postLimitWarningShownForMax === maximum) postLimitWarningShownForMax = 0;
      return false;
    }
    if (postLimitWarningShownForMax === maximum) return false;
    // 不覆盖语言选择、Firefox 兼容询问等正在显示的对话框，稍后再提醒。
    if (document.getElementById('BetterX-choice-dialog')) {
      if (!postLimitWarningTimer) {
        postLimitWarningTimer = setTimeout(() => {
          postLimitWarningTimer = null;
          maybeShowPostLimitWarning();
        }, 1200);
      }
      return false;
    }
    postLimitWarningShownForMax = maximum;
    showBetterXDialog({
      title: '帖子记录即将达到上限',
      bodyHtml: `
        <p>${escapeHtml(formatPostLimitWarningCount(count, maximum))}</p>
        <p>${escapeHtml(uiText('达到上限后，新帖子仍会继续记录；最旧的未收藏、未置顶帖子会被删除。收藏和置顶帖子不会被上限删除，因此总数有时可能超过设置值。'))}</p>
        <p>${escapeHtml(uiText('你可以打开“高级设置”调大“最大条数”，或先导出备份。'))}</p>
      `,
      primaryText: '打开高级设置',
      secondaryText: '导出备份',
      tertiaryText: '不再提示',
      showCloseIcon: true,
      onPrimary: openAdvancedSettingsFromPostLimitWarning,
      onSecondary: backupAll,
      onTertiary: () => setSettingsPartial({ postLimitWarningDisabled: true }),
    });
    return true;
  }

  // 超出上限时修剪，但永不删除收藏 / 置顶的帖子。
  function trimPostsToMax() {
    const max = state.settings.maxPosts || 500;
    if (state.posts.length <= max) return [];
    const kept = [], others = [];
    for (const post of state.posts) {
      (protectedPost(post) ? kept : others).push(post);
    }
    const allowOthers = Math.max(0, max - kept.length);
    if (others.length <= allowOthers) return [];
    others.sort((a, b) => (b.lastCapturedAt || 0) - (a.lastCapturedAt || 0));
    const toDelete = others.slice(allowOthers);
    const keepOthers = others.slice(0, allowOthers);
    state.posts = [...kept, ...keepOthers];
    rebuildPostIndex();
    const ids = toDelete.map((p) => p.id);
    prunePostRuntimeCaches(ids);
    return ids;
  }

  async function enforceMaxPosts() {
    const ids = trimPostsToMax();
    if (!ids.length) return;
    await dbDeleteMany(ids, { preserveProtected: true });
  }

