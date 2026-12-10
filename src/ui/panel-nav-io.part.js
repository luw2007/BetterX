  function updateSettingsDependencyUI() {
    if (!state.panelEl) return;
    const setGroupDisabled = (selector, disabled) => {
      const group = state.panelEl.querySelector(selector);
      if (!group) return;
      group.classList.toggle('is-disabled', disabled);
      group.querySelectorAll('input, select, button').forEach((control) => {
        control.disabled = disabled;
      });
    };

    const adultSpamDisabled = !state.settings.hideAdultSpam;
    const layoutDisabled = !state.settings.layoutEnabled;
    const adultSpamCustomDisabled = state.settings.adultSpamCustomRulesEnabled === false;
    setGroupDisabled('#BetterX-adultspam-auto-options', adultSpamDisabled);
    setGroupDisabled('#BetterX-adultspam-custom-options', adultSpamCustomDisabled);
    setGroupDisabled('#BetterX-layout-options', layoutDisabled);
    if (state.adultSpamLevelEl) state.adultSpamLevelEl.disabled = adultSpamDisabled;
    if (state.adultSpamSkipFollowingRepostsEl) {
      const repostOptionDisabled = adultSpamDisabled || state.settings.adultSpamSkipFollowing === false;
      state.adultSpamSkipFollowingRepostsEl.disabled = repostOptionDisabled;
      const repostLabel = state.adultSpamSkipFollowingRepostsEl.closest('.BetterX-field');
      if (repostLabel) {
        repostLabel.classList.toggle('is-disabled', !adultSpamDisabled && state.settings.adultSpamSkipFollowing === false);
      }
    }

    const manualWidthDisabled = layoutDisabled || state.settings.layoutAutoWidth !== false;
    [state.timelineWidthEl, state.leftbarWidthEl].forEach((control) => {
      if (control) control.disabled = manualWidthDisabled;
    });
    const saveLayoutButton = state.panelEl.querySelector('[data-action="save-layout"]');
    if (saveLayoutButton) saveLayoutButton.disabled = manualWidthDisabled;
    if (state.firefoxCompatibilityEl) {
      state.panelEl.querySelectorAll('.BetterX-firefox-only-setting').forEach((element) => {
        element.hidden = !IS_FIREFOX;
      });
    }
    const downloadControlsDisabled = !state.settings.mediaDownload;
    [
      state.gifDownloadFormatEnabledEl, state.downloadZipEl, state.downloadFileNameTemplateEl, state.downloadZipNameTemplateEl,
      state.downloadNameRegexEl, state.downloadNameReplacementEl, state.trackDownloadedPostsEl,
    ].forEach((control) => {
      if (control) control.disabled = downloadControlsDisabled;
    });
    if (state.gifDownloadFormatEl) {
      state.gifDownloadFormatEl.disabled = downloadControlsDisabled || state.settings.gifDownloadFormatEnabled === false;
    }
    if (state.gifDownloadFormatEnabledEl) {
      const label = state.gifDownloadFormatEnabledEl.closest('label');
      if (label) label.classList.toggle('is-disabled', downloadControlsDisabled);
    }
    if (state.downloadZipEl) {
      const label = state.downloadZipEl.closest('label');
      if (label) label.classList.toggle('is-disabled', downloadControlsDisabled);
    }
    if (state.trackDownloadedPostsEl) {
      const label = state.trackDownloadedPostsEl.closest('label');
      if (label) label.classList.toggle('is-disabled', downloadControlsDisabled);
    }
    const saveDownloadNamingButton = state.panelEl.querySelector('[data-action="save-download-naming"]');
    if (saveDownloadNamingButton) saveDownloadNamingButton.disabled = downloadControlsDisabled;
    state.panelEl.querySelectorAll('.BetterX-download-name-tokens button').forEach((button) => {
      button.disabled = downloadControlsDisabled;
    });
  }

  function formatNotificationSyncTime(timestamp) {
    if (!timestamp) return '尚未完整同步';
    try { return `上次同步：${new Date(timestamp).toLocaleString()}`; } catch (err) { return '已同步'; }
  }

  function renderNotificationSubscriptions(force = false) {
    if (!state.notificationListEl || state.panelView !== 'notifications' || (!state.panelOpen && !force)) return;
    const accountToken = ensureNotificationAccount();
    const syncButton = state.panelEl && state.panelEl.querySelector('[data-action="sync-notification-users"]');
    if (syncButton) {
      syncButton.disabled = !accountToken.viewerId || state.notificationSyncInProgress || state.notificationCleanupInProgress;
      syncButton.textContent = uiText(state.notificationSyncInProgress ? '正在同步…' : '同步订阅用户');
    }
    if (!accountToken.viewerId) {
      if (state.notificationStatusEl) state.notificationStatusEl.textContent = uiText('登录 X 后可查看当前账号的通知订阅。');
      state.notificationListEl.textContent = uiText('登录 X 后可查看当前账号的通知订阅。');
      return;
    }
    const allItems = [...notificationSubscriptions.values()]
      .sort((a, b) => Number(b.pinned === true) - Number(a.pinned === true)
        || Number(b.enabled) - Number(a.enabled)
        || String(a.username).localeCompare(String(b.username), undefined, { sensitivity: 'base' }));
    const query = safeString(state.notificationSearchQuery, 120).trim();
    const items = query ? allItems.filter((item) => notificationMatchesSearch(item, query)) : allItems;
    const enabledCount = allItems.filter((item) => item.enabled).length;
    const pinnedCount = allItems.filter((item) => item.pinned === true).length;
    if (state.notificationStatusEl) {
      const filterSummary = query ? ` · 筛选到 ${items.length}/${allItems.length}` : '';
      state.notificationStatusEl.textContent = uiText(state.notificationSyncInProgress
        ? `正在读取关注列表… 已发现 ${enabledCount} 个订阅${filterSummary}`
        : `当前 X 账号 · 已订阅 ${enabledCount} · 已置顶 ${pinnedCount} · 本地保留 ${allItems.length}（已关闭记录 ${allItems.length - enabledCount}）${filterSummary} · ${formatNotificationSyncTime(state.notificationSyncedAt)}`);
    }
    if (!allItems.length) {
      const legacy = state.settings.notificationSubscriptions?.length && !state.settings.notificationAccounts?.[accountToken.viewerId];
      state.notificationListEl.innerHTML = `<div class="BetterX-empty">${escapeHtml(uiText(legacy
        ? '旧版通知记录未记录所属账号，已保留。请同步当前账号重新建立名单。'
        : '还没有读取到帖子通知订阅。点击“同步订阅用户”，或浏览已开启铃铛的用户主页后再查看。'))}</div>`;
      return;
    }
    if (!items.length) {
      state.notificationListEl.innerHTML = uiHtml`<div class="BetterX-empty">没有找到与“<span class="BetterX-i18n-user-text">${escapeHtml(query)}</span>”匹配的用户名或 @用户名。</div>`;
      return;
    }
    state.notificationListEl.innerHTML = items.map((item) => {
      const avatar = safeImportedAssetUrl(item.avatarUrl);
      const profileUrl = `https://x.com/${encodeURIComponent(item.username)}`;
      const pending = state.notificationMutationUsers.has(item.id) || state.notificationCleanupInProgress;
      const pinned = item.pinned === true;
      const pinMark = pinned
        ? uiHtml`<span class="BetterX-notification-pin-mark" title="已置顶" aria-label="已置顶"> 📌</span>` : '';
      const forgetButton = item.enabled ? ''
        : uiHtml`<button class="BetterX-btn" data-action="forget-notification-user" data-notification-viewer="${accountToken.viewerId}" data-notification-id="${item.id}" data-username="${escapeHtml(item.username)}">移除记录</button>`;
      return uiHtml`
        <div class="BetterX-notification-user ${item.enabled ? '' : 'is-disabled'} ${pinned ? 'is-pinned' : ''}">
          <a class="BetterX-notification-user-main" href="${escapeHtml(profileUrl)}" target="_blank" rel="noopener noreferrer">
            ${avatar ? `<img src="${escapeHtml(avatar)}" alt="" referrerpolicy="no-referrer" />` : '<span class="BetterX-notification-avatar-fallback">@</span>'}
            <span><b>${escapeHtml(item.displayName || item.username)}${pinMark}</b><small>@${escapeHtml(item.username)}</small></span>
          </a>
          <div class="BetterX-notification-user-actions">
            <button class="BetterX-btn ${item.enabled ? 'danger' : 'primary'}" data-action="toggle-notification-user" data-notification-viewer="${accountToken.viewerId}" data-notification-id="${item.id}" data-username="${escapeHtml(item.username)}" data-enabled="${item.enabled ? 'false' : 'true'}" ${pending ? 'disabled' : ''}>${uiText(pending ? '处理中…' : (item.enabled ? '关闭通知' : '重新开启'))}</button>
            <button class="BetterX-btn ${pinned ? 'notification-pinned' : ''}" data-action="toggle-notification-pin" data-notification-viewer="${accountToken.viewerId}" data-notification-id="${item.id}" data-username="${escapeHtml(item.username)}">${uiText(pinned ? '取消置顶' : '置顶')}</button>
            ${forgetButton}
          </div>
        </div>`;
    }).join('');
  }
  function setPanelView(view) {
    if (!state.panelEl) return;
    const nextView = view === 'settings' || view === 'notifications' ? view : 'vault';
    state.panelView = nextView;
    state.panelEl.classList.toggle('is-settings-view', nextView !== 'vault');
    state.panelEl.querySelectorAll('[data-view-panel]').forEach((viewEl) => {
      viewEl.hidden = viewEl.getAttribute('data-view-panel') !== nextView;
    });
    state.panelEl.querySelectorAll('[data-action="set-panel-view"]').forEach((tabEl) => {
      const active = tabEl.getAttribute('data-view') === nextView;
      tabEl.classList.toggle('active', active);
      tabEl.setAttribute('aria-selected', active ? 'true' : 'false');
      tabEl.tabIndex = active ? 0 : -1;
    });
    if (state.panelOpen) refreshUI({ keepScroll: true });
  }

  let panelReturnFocus = null;
  function setPanelMenu(open, focusTrigger = false) {
    const menu = state.menuEl;
    if (!menu) return;
    menu.hidden = !open;
    const trigger = menu.previousElementSibling;
    trigger.setAttribute('aria-expanded', String(open));
    if (focusTrigger) trigger.focus({ preventScroll: true });
  }
  function bindPanelNavigation(panel) {
    const tabs = [...panel.querySelectorAll('.BetterX-tab')];
    const tablist = tabs[0].parentElement;
    const menus = panel.querySelector('.BetterX-menu-wrap');
    const orient = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) tablist.setAttribute('aria-orientation', entry.contentRect.width >= 760 ? 'vertical' : 'horizontal');
    });
    orient.observe(panel);
    menus.addEventListener('focusout', (event) => {
      if (!state.menuEl.hidden && event.relatedTarget && !menus.contains(event.relatedTarget)) setPanelMenu(false);
    });
    panel.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key, target = event.target;
      const index = tabs.indexOf(target);
      if (index >= 0 && ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
        const vertical = tablist.getAttribute('aria-orientation') === 'vertical';
        if (key.startsWith('Arrow') && vertical !== (key === 'ArrowUp' || key === 'ArrowDown')) return;
        const n = key === 'Home' ? 0 : key === 'End' ? tabs.length - 1
          : (index + (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1) + tabs.length) % tabs.length;
        setPanelView(tabs[n].dataset.view);
        tabs[n].focus({ preventScroll: true });
      } else if (key === 'Escape') {
        if (!state.menuEl.hidden) setPanelMenu(false, true);
        else if (target.matches('input[type="search"]') && target.value) return;
        else togglePanel(false);
      } else if (menus.contains(target) && (key === 'ArrowDown' || key === 'ArrowUp' || (!state.menuEl.hidden && (key === 'Home' || key === 'End')))) {
        setPanelMenu(true);
        const items = [...state.menuEl.querySelectorAll('button')].filter((el) => !el.disabled && el.getClientRects().length);
        const i = items.indexOf(target);
        const n = key === 'Home' ? 0 : key === 'End' || (key === 'ArrowUp' && i < 0) ? items.length - 1
          : (i + (key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
        items[n]?.focus({ preventScroll: true });
      } else return;
      event.preventDefault(); event.stopPropagation();
    });
  }
  function togglePanel(force, restoreFocus = true) {
    const next = typeof force === 'boolean' ? force : !state.panelOpen;
    const changed = next !== state.panelOpen;
    if (changed && next) panelReturnFocus = document.activeElement;
    if (!next) setPanelMenu(false);
    state.panelOpen = next;
    if (next) updatePanelPlacement();
    if (state.panelEl) state.panelEl.style.display = next ? 'flex' : 'none';
    if (state.rootEl) state.rootEl.classList.toggle('is-open', next);
    updateBadgeToggleLabel();
    if (next) { resetPaging(); refreshUI(); }
    if (!changed) return;
    if (next) state.panelEl?.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    else {
      if (restoreFocus) {
        const origin = panelReturnFocus?.isConnected && panelReturnFocus !== document.body ? panelReturnFocus : state.badgeEl;
        origin?.focus({ preventScroll: true });
      }
      panelReturnFocus = null;
    }
  }

  function updateBadgeToggleLabel() {
    if (!state.badgeEl || !state.rootEl) return;
    const revealOnly = state.rootEl.classList.contains('BetterX-mobile-badge-collapsed')
      && !!state.settings.hideAppBadge;
    const label = revealOnly ? '显示 BetterX 应用徽标'
      : state.panelOpen ? '关闭 BetterX 面板' : '打开 BetterX 面板';
    state.badgeEl.setAttribute('aria-label', uiText(label));
    state.badgeEl.setAttribute('aria-expanded', String(!!state.panelOpen));
    state.badgeEl.title = uiText(revealOnly ? '点按显示 BetterX 徽标' : label);
  }

  // ── 附加功能 ─────────────────────────────────────────────────────
  function markPostsRead(ids) {
    const targetIds = new Set((ids || []).map(String));
    if (!targetIds.size) return;
    let changed = false;
    state.posts = state.posts.map((p) => {
      if (!p.clicked && targetIds.has(String(p.id))) {
        changed = true;
        const updated = { ...p, clicked: true, lastClickedAt: now() };
        queuePostPatch(updated.id, { clicked: true, lastClickedAt: updated.lastClickedAt });
        return updated;
      }
      return p;
    });
    if (changed) refreshUI({ keepScroll: true });
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function exportPosts() {
    const data = filterPosts(state.posts);
    if (!data.length) { uiAlert('当前筛选结果为空，没有可导出的内容。'); return; }
    savePostExport(data, null, `BetterX-filtered-${new Date().toISOString().slice(0, 10)}`);
  }

  function buildPostExportBlob(posts, metadata, backupPart) {
    const header = metadata ? { ...metadata, ...(backupPart ? { backupPart } : {}) } : null;
    const chunks = [header ? JSON.stringify({ ...header, posts: [] }).slice(0, -2) : '['];
    posts.forEach((post, index) => {
      if (index) chunks.push(',');
      chunks.push(JSON.stringify(post));
    });
    chunks.push(header ? ']}' : ']');
    return new Blob(chunks, { type: 'application/json' });
  }

  function partitionPostExport(posts, metadata, maxBytes = MAX_IMPORT_FILE_BYTES, maxPosts = MAX_IMPORT_POSTS) {
    // 为实际分卷编号预留最大位数；每卷都能由现有 JSON 导入器独立读取。
    const placeholder = { index: Number.MAX_SAFE_INTEGER, total: Number.MAX_SAFE_INTEGER };
    const overhead = buildPostExportBlob([], metadata, placeholder).size;
    if (overhead > maxBytes) throw new Error('EXPORT_RECORD_TOO_LARGE');
    const encoder = new TextEncoder();
    const groups = [];
    let group = [];
    let bytes = overhead;
    for (const post of posts) {
      const recordBytes = encoder.encode(JSON.stringify(post)).byteLength;
      if (overhead + recordBytes > maxBytes) throw new Error('EXPORT_RECORD_TOO_LARGE');
      if (group.length && (bytes + 1 + recordBytes > maxBytes || group.length >= maxPosts)) {
        groups.push(group);
        group = [];
        bytes = overhead;
      }
      bytes += (group.length ? 1 : 0) + recordBytes;
      group.push(post);
    }
    if (group.length || !groups.length) groups.push(group);
    return groups;
  }

  function savePostExport(posts, metadata, baseName) {
    let groups;
    try { groups = partitionPostExport(posts, metadata); }
    catch (err) { uiAlert('无法导出：单条记录或设置超过备份容量限制。'); return; }
    const savePart = (index) => {
      const suffix = groups.length > 1 ? `-part-${index + 1}-of-${groups.length}` : '';
      const part = groups.length > 1 ? { index: index + 1, total: groups.length } : null;
      download(`${baseName}${suffix}.json`, buildPostExportBlob(groups[index], metadata, part));
    };
    if (groups.length === 1) { savePart(0); return; }
    // 各卷按点击生成，避免同时持有所有序列化文件，也避免浏览器拦截连续自动下载。
    showBetterXDialog({
      title: '备份已分卷',
      bodyHtml: uiHtml`<p>数据较大，请保存全部分卷；恢复时可同时选择这些 JSON 文件。</p>
        ${groups.map((group, index) => uiHtml`<p><button type="button" class="BetterX-btn" data-backup-part="${index}">下载分卷 ${index + 1} / ${groups.length}</button></p>`).join('')}`,
      primaryText: '完成', secondaryText: '关闭',
    });
    const dialog = document.getElementById('BetterX-choice-dialog');
    dialog.addEventListener('click', (event) => {
      const button = event.target.closest('[data-backup-part]');
      if (!button) return;
      const index = Number(button.getAttribute('data-backup-part'));
      if (Number.isInteger(index) && index >= 0 && index < groups.length) savePart(index);
    });
  }

  function backupAll() {
    flushAllNotificationAccounts();
    const portableSettings = { ...state.settings };
    // Firefox 启动模式属于当前浏览器的故障恢复状态，不随备份迁移。
    delete portableSettings.firefoxCompatibility;
    delete portableSettings.firefoxCompatibilityPrompted;
    const payload = {
      type: 'x-post-vault-backup',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      settings: portableSettings,
    };
    savePostExport([...state.posts], payload, `BetterX-backup-${new Date().toISOString().slice(0, 10)}`);
  }

  function sanitizeImportedPost(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const id = typeof raw.id === 'string' && /^\d{1,30}$/.test(raw.id) ? raw.id : '';
    if (!id) return null;
    const timestamp = now();
    const finiteInt = (value, min, max, fallback) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
    };
    const username = safeString(raw.username, 100);
    const usernamePart = username.replace(/^@/, '');
    const fallbackUrl = /^[A-Za-z0-9_]{1,15}$/.test(usernamePart)
      ? `https://x.com/${usernamePart}/status/${id}`
      : `https://x.com/i/web/status/${id}`;
    const mediaThumbs = uniqueStrings(
      (Array.isArray(raw.mediaThumbs) ? raw.mediaThumbs : []).map(safeImportedAssetUrl).filter(Boolean)
    ).slice(0, 4);
    const firstCapturedAt = finiteInt(raw.firstCapturedAt, 0, Number.MAX_SAFE_INTEGER, timestamp);
    const lastCapturedAt = finiteInt(raw.lastCapturedAt, 0, Number.MAX_SAFE_INTEGER, firstCapturedAt);
    const firstViewedAt = finiteInt(raw.firstViewedAt, 0, Number.MAX_SAFE_INTEGER, 0);
    const lastViewedAt = finiteInt(raw.lastViewedAt, 0, Number.MAX_SAFE_INTEGER, firstViewedAt);
    const authorInfo = cleanAuthorInfo(raw.displayName, raw.username, raw.timeLabel);
    return {
      id,
      url: safeImportedStatusUrl(raw.url, id) || fallbackUrl,
      displayName: safeString(authorInfo.displayName || raw.displayName, 200),
      username: safeString(authorInfo.username || username, 100),
      timeLabel: safeString(authorInfo.timeLabel || raw.timeLabel, 80),
      text: safeString(raw.text, 100000),
      hasImage: (() => {
        const hasVideo = raw.hasVideo === true;
        if (raw.hasImage === undefined || raw.hasImage === null) {
          return !hasVideo && mediaThumbs.length > 0;
        }
        if (hasVideo && raw.hasImage === true) {
          const onlyVideoThumbs = mediaThumbs.length > 0 && mediaThumbs.every((u) => /(?:ext_tw_video_thumb|amplify_tw_video_thumb|amplify_video_thumb|tweet_video_thumb)/i.test(u));
          if (onlyVideoThumbs) return false;
        }
        return raw.hasImage === true;
      })(),
      hasVideo: raw.hasVideo === true,
      mediaThumbs,
      avatarUrl: safeImportedAssetUrl(raw.avatarUrl),
      ...normalizePostSourceFields(raw),
      capturedPath: typeof raw.capturedPath === 'string' && raw.capturedPath.startsWith('/')
        ? raw.capturedPath.slice(0, 2000)
        : '',
      favorite: raw.favorite === true,
      pinned: raw.pinned === true,
      clicked: raw.clicked === true,
      flashLost: raw.flashLost === true,
      note: safeString(raw.note, 20000),
      capturedCount: finiteInt(raw.capturedCount, 1, 1000000, 1),
      firstCapturedAt,
      lastCapturedAt: Math.max(firstCapturedAt, lastCapturedAt),
      firstViewedAt,
      lastViewedAt: Math.max(firstViewedAt, lastViewedAt),
      firstSeenInDomAt: finiteInt(raw.firstSeenInDomAt, 0, Number.MAX_SAFE_INTEGER, firstCapturedAt),
      lastSeenInDomAt: finiteInt(raw.lastSeenInDomAt, 0, Number.MAX_SAFE_INTEGER, lastCapturedAt),
      lastClickedAt: finiteInt(raw.lastClickedAt, 0, Number.MAX_SAFE_INTEGER, 0),
    };
  }

  async function importPosts(fileOrFiles) {
    if (state.importInProgress) return;
    const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
    if (!files.length) return;
    if (files.some((file) => !file || file.size > MAX_IMPORT_FILE_BYTES)) {
      uiAlert('导入失败：备份文件不能超过 25 MB。');
      return;
    }
    state.importInProgress = true;
    const initialDbWriteFailureVersion = state.dbWriteFailureVersion || 0;
    const session = { settingsHandled: false, added: 0, merged: 0, skipped: 0, trimmed: 0, completed: 0 };
    try {
      // 每次只解析和写入一卷，避免把全部文件同时展开到内存。
      for (const file of files) {
        const result = await importPostFile(file, session);
        if ((state.dbWriteFailureVersion || 0) !== initialDbWriteFailureVersion) {
          throw state.lastDbWriteError || new Error('IndexedDB write failed');
        }
        for (const key of ['added', 'merged', 'skipped', 'trimmed']) session[key] += result[key];
        session.completed++;
      }
      state.posts = (await dbGetAllPosts()).map(sanitizeImportedPost).filter(Boolean)
        .sort((a, b) => (b.lastCapturedAt || 0) - (a.lastCapturedAt || 0));
      rebuildPostIndex();
      bumpKeywordCache();
      resetPaging();
      refreshUI();
      const trimmedMessage = session.trimmed ? `，按最大条数清理 ${session.trimmed} 条` : '';
      uiAlert(`导入完成：新增 ${session.added} 条，合并 ${session.merged} 条，跳过 ${session.skipped} 条无效记录${trimmedMessage}。`);
      return true;
    } catch (err) {
      console.error('[BetterX] import failed:', err);
      const message = (state.dbWriteFailureVersion || 0) !== initialDbWriteFailureVersion
        ? '导入失败：数据未能写入浏览器存储，请检查可用空间后重试。'
        : err.message === 'IMPORT_POST_LIMIT'
          ? `导入失败：单次最多允许 ${MAX_IMPORT_POSTS} 条帖子。`
          : '导入失败：文件解析出错。';
      uiAlert(session.completed ? `${uiText(message)}\n${uiText('此前已导入的分卷会保留，可重新选择文件继续恢复。')}` : message);
      return false;
    } finally {
      state.importInProgress = false;
    }
  }

  async function importPostFile(file, session) {
    const parsed = JSON.parse(await file.text());
    let posts = [];
    let importedSettings = null;
    if (Array.isArray(parsed)) posts = parsed;
    else if (parsed && Array.isArray(parsed.posts)) { posts = parsed.posts; importedSettings = parsed.settings || null; }
    else throw new Error('IMPORT_FORMAT');
    if (posts.length > MAX_IMPORT_POSTS) throw new Error('IMPORT_POST_LIMIT');

    let added = 0, merged = 0, skipped = 0;
    const postIndexById = new Map(state.posts.map((post, index) => [post.id, index]));
    const postsToPersist = new Map();
    for (const raw of posts) {
      const imported = sanitizeImportedPost(raw);
      if (!imported) { skipped++; continue; }
      const existingIndex = postIndexById.get(imported.id);
      const existing = existingIndex == null ? null : state.posts[existingIndex];
      if (existing) {
        const combined = {
          ...existing,
          ...imported,
          id: existing.id,
          favorite: existing.favorite || imported.favorite,
          pinned: existing.pinned || imported.pinned,
          clicked: existing.clicked || imported.clicked,
          flashLost: existing.flashLost || imported.flashLost,
          note: existing.note || imported.note,
          sourceHistory: uniqueStrings([...(existing.sourceHistory || []), ...imported.sourceHistory]).slice(-8),
          mediaThumbs: imported.mediaThumbs.length ? imported.mediaThumbs : (existing.mediaThumbs || []),
          avatarUrl: existing.avatarUrl || imported.avatarUrl,
          capturedCount: Math.max(existing.capturedCount || 1, imported.capturedCount),
          firstCapturedAt: Math.min(existing.firstCapturedAt || now(), imported.firstCapturedAt),
          lastCapturedAt: Math.max(existing.lastCapturedAt || 0, imported.lastCapturedAt),
          firstViewedAt: existing.firstViewedAt && imported.firstViewedAt
            ? Math.min(existing.firstViewedAt, imported.firstViewedAt)
            : Math.max(existing.firstViewedAt || 0, imported.firstViewedAt || 0),
          lastViewedAt: Math.max(existing.lastViewedAt || 0, imported.lastViewedAt || 0),
          lastClickedAt: Math.max(existing.lastClickedAt || 0, imported.lastClickedAt || 0),
        };
        state.posts[existingIndex] = combined;
        postsToPersist.set(combined.id, combined);
        merged++;
      } else {
        state.posts.push(imported);
        postIndexById.set(imported.id, state.posts.length - 1);
        postsToPersist.set(imported.id, imported);
        added++;
      }
    }
    rebuildPostIndex();

    if (importedSettings && !session.settingsHandled) {
      session.settingsHandled = true;
      if (uiConfirm('是否同时恢复备份中的设置？')) {
        // 多卷只恢复一次设置；Firefox 兼容模式仍与当前浏览器绑定。
        applySettingsSnapshot(importedSettings, { preserveFirefoxCompatibility: true, force: true });
        queueSettingsPersist();
      }
    }
    const trimmedIds = trimPostsToMax();
    const liveIds = new Set(state.posts.map((post) => post.id));
    const survivingPosts = [...postsToPersist.values()].filter((post) => liveIds.has(post.id));
    queueDbWrite(async () => {
      await dbPutPosts(survivingPosts, { mergeUserState: true });
      await dbDeleteMany(trimmedIds, { preserveProtected: true });
    });
    await state.dbWriteQueue;
    return { added, merged, skipped, trimmed: trimmedIds.length };
  }

  async function runAutoClean() {
    const days = state.settings.autoCleanDays || 0;
    if (days <= 0) return;
    const cutoff = now() - days * 86400000;
    const toDelete = state.posts.filter((p) => !protectedPost(p) && (p.lastCapturedAt || 0) < cutoff);
    if (!toDelete.length) return;
    state.posts = state.posts.filter((p) => protectedPost(p) || (p.lastCapturedAt || 0) >= cutoff);
    rebuildPostIndex();
    prunePostRuntimeCaches(toDelete.map((p) => p.id));
    await dbDeleteMany(toDelete.map((p) => p.id), { preserveProtected: true });
    debugLog(`自动清理 ${toDelete.length} 条超过 ${days} 天的帖子`);
    refreshUI();
  }

