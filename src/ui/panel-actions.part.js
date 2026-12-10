  const SETTING_REMOVE_ACTIONS = Object.freeze({
    'remove-keyword': ['keywords', 'data-keyword'],
    'remove-exclude-keyword': ['excludeKeywords', 'data-keyword'],
    'remove-adultspam-keyword': ['adultSpamKeywords', 'data-keyword'],
    'remove-adultspam-whitelist': ['adultSpamWhitelist', 'data-username'],
  });
  function dispatchSettingRemoveAction(action, actionEl) {
    const [settingKey, dataAttribute] = SETTING_REMOVE_ACTIONS[action] || [];
    if (!settingKey) return false;
    const value = actionEl.getAttribute(dataAttribute) || '';
    setSettingsPartial({
      [settingKey]: (state.settings[settingKey] || []).filter((item) => item !== value),
    });
    return true;
  }

  const PANEL_ACTION_HANDLERS = Object.freeze({
    'set-panel-view': ({ el }) => setPanelView(el.getAttribute('data-view')),
    'sync-notification-users': () => syncNotificationSubscriptions(),
    'search-notification-users': () => applyNotificationSearch(),
    'toggle-notification-pin': ({ el }) => notificationActionMatchesAccount(el) && toggleNotificationSubscriptionPinned(el.getAttribute('data-username') || ''),
    'toggle-notification-user': ({ el }) => notificationActionMatchesAccount(el) && updateNotificationSubscription(
      el.getAttribute('data-username') || '', el.getAttribute('data-enabled') === 'true'
    ),
    'forget-notification-user': ({ el }) => notificationActionMatchesAccount(el) && removeRememberedNotificationSubscription(el.getAttribute('data-username') || ''),
    'menu-toggle': () => setPanelMenu(state.menuEl.hidden),
    close: () => togglePanel(false),
    refresh: () => { scanArticles(document); refreshUI(); },
    'switch-language': () => showLanguageDialog(),
    export: () => exportPosts(), backup: () => backupAll(),
    import: () => state.importInputEl.click(), 'clear-non-fav': () => clearNonFavoritePosts(),
    'set-filter': ({ el }) => setSettingsPartial({ filter: el.getAttribute('data-filter') }),
    'toggle-skip': ({ el }) => {
      const key = el.getAttribute('data-skip');
      const current = state.settings.skipSources || [];
      setSettingsPartial({ skipSources: current.includes(key)
        ? current.filter((item) => item !== key) : [...current, key] });
    },
    'save-keywords': () => { if (!commitKeywordInput().rejected) showToast('✅ 已保存关键词'); },
    'save-exclude': () => { if (!commitExcludeKeywordInput().rejected) showToast('✅ 已保存排除词'); },
    'save-adultspam-keywords': () => { commitAdultSpamKeywordInput(); showToast('✓ 已保存自定义屏蔽词'); },
    'save-adultspam-whitelist': () => { commitAdultSpamWhitelistInput(); showToast('✓ 已保存账号白名单'); },
    'load-more': () => {
      state.renderLimit = (state.renderLimit || state.settings.pageSize || 60) + (state.settings.pageSize || 60);
      refreshUI({ keepScroll: true });
    },
    'toggle-expand': ({ id }) => {
      if (state.expandedPosts.has(id)) state.expandedPosts.delete(id); else state.expandedPosts.add(id);
      refreshUI({ keepScroll: true });
    },
    'save-note': ({ id }) => {
      const input = state.listEl.querySelector(`.BetterX-note-input[data-id="${id}"]`);
      updatePostNote(id, input ? input.value.trim() : '');
    },
    'cancel-note': () => {
      state.noteDrafts.delete(state.editingNoteId);
      state.editingNoteId = null;
      refreshUI({ keepScroll: true });
    },
    open: ({ id }) => openRecordedPost(getPostById(id)),
    pin: ({ id }) => togglePin(id), fav: ({ id }) => toggleFavorite(id), delete: ({ id }) => deletePost(id),
    'mark-all-read': () => {
      const unreadPosts = filterPosts(state.posts).filter((post) => !post.clicked);
      if (!unreadPosts.length) { uiAlert('当前列表没有未读的帖子喂～'); return; }
      if (!uiConfirm('确定要把当前列表的 ' + unreadPosts.length + ' 条未读帖子全部标为已读吗？')) return;
      markPostsRead(unreadPosts.map((post) => post.id));
      showToast('✅ 已将当前列表全部标为已读');
    },
    'preview-image': ({ el }) => {
      const rawUrl = el.getAttribute('data-image-url') || '';
      const postId = el.getAttribute('data-post-id') || '';
      const post = postId ? getPostById(postId) : null;
      const imageUrls = post
        ? uniqueStrings((post.mediaThumbs || []).map(safeImportedAssetUrl).filter(Boolean)).slice(0, 4)
        : [rawUrl];
      const imageIndex = parseInt(el.getAttribute('data-image-index') || '0', 10);
      showImagePreview(rawUrl, imageUrls, imageIndex);
    },
    'save-layout': () => {
      const timelineWidth = readIntegerSetting(state.timelineWidthEl, 'timelineWidth');
      const leftbarWidth = readIntegerSetting(state.leftbarWidthEl, 'leftbarWidth');
      setSettingsPartial({ layoutAutoWidth: false, timelineWidth, leftbarWidth });
      showToast('✓ 已切换为手动宽度并应用');
    },
    'edit-note': ({ id }) => {
      state.editingNoteId = id;
      refreshUI({ keepScroll: true });
      setTimeout(() => {
        const input = state.listEl.querySelector(`.BetterX-note-input[data-id="${id}"]`);
        if (input) { input.focus(); input.selectionStart = input.value.length; }
      }, 20);
    },
    copy: ({ el, id }) => {
      const post = getPostById(id);
      if (!post || !post.url) return;
      const manualCopy = () => window.prompt(uiText('复制链接：'), post.url);
      try {
        (navigator.clipboard && navigator.clipboard.writeText)
          ? navigator.clipboard.writeText(post.url).then(() => {
            el.textContent = uiText('已复制');
            setTimeout(() => { el.textContent = uiText('复制链接'); }, 1200);
          }).catch(manualCopy)
          : manualCopy();
      } catch (err) { manualCopy(); }
    },
  });
  function dispatchPanelAction(action, actionEl, id) {
    if (dispatchSettingRemoveAction(action, actionEl)) return true;
    const handler = PANEL_ACTION_HANDLERS[action];
    if (!handler) return false;
    handler({ el: actionEl, id });
    return true;
  }

  const PANEL_ELEMENT_IDS = Object.freeze({
    listEl: 'list', summaryEl: 'summary', filterBarEl: 'filter-bar',
    quickFilterDetailsEl: 'quick-filter', quickFilterStateEl: 'quick-filter-state',
    keywordInputEl: 'keywords', keywordTagsEl: 'keyword-tags', excludeInputEl: 'exclude',
    excludeKeywordTagsEl: 'exclude-keyword-tags', searchEl: 'search', sortHintEl: 'sort-hint',
    autoCleanInputEl: 'autoclean', maxPostsInputEl: 'maxposts', flashMsInputEl: 'flashms',
    skipSourcesEl: 'skip-sources', adultSpamKeywordsEl: 'adultspam-keywords',
    adultSpamKeywordTagsEl: 'adultspam-keyword-tags', adultSpamWhitelistEl: 'adultspam-whitelist',
    adultSpamWhitelistTagsEl: 'adultspam-whitelist-tags', adultSpamCountEl: 'adultspam-count',
    notificationListEl: 'notification-list', notificationStatusEl: 'notification-status',
    notificationSearchEl: 'notification-search', timelineWidthEl: 'timeline-width',
    leftbarWidthEl: 'leftbar-width', firefoxCompatibilityEl: 'firefox-compat',
    hideAppBadgeEl: 'hide-app-badge', postLimitWarningEl: 'post-limit-warning',
    useMobileBadgeHandleEl: 'mobile-badge-handle', menuEl: 'menu',
    downloadAdvancedDetailsEl: 'download-advanced', downloadAdvancedStateEl: 'download-advanced-state',
  });
  function bindPanelElements(panel) {
    for (const [stateKey, id] of Object.entries(PANEL_ELEMENT_IDS)) {
      state[stateKey] = panel.querySelector(`#BetterX-${id}`);
    }
  }

  function installSettingsFinder(panel) {
    const view = panel.querySelector('.BetterX-settings-view');
    const input = view.querySelector('#BetterX-settings-finder');
    const results = view.querySelector('#BetterX-settings-finder-results');
    const status = view.querySelector('#BetterX-settings-finder-status');
    const options = view.querySelector('.BetterX-controls');
    const scroll = view.querySelector('.BetterX-settings-scroll');
    let index, targets = [], previousScrollTop = 0;
    const normalize = (value) => value.normalize('NFKC').toLocaleLowerCase(UI_LANGUAGE).replace(/\s+/g, ' ').trim();
    const compact = (value) => value.replace(/\s+/g, ' ').trim();
    function buildIndex() {
      const items = [];
      for (const card of options.querySelectorAll('.BetterX-settings-card')) {
        const summary = card.querySelector(':scope > summary');
        const name = compact(summary.textContent);
        items.push({ control: summary, label: name, section: '', terms: normalize(name) });
        for (const control of card.querySelectorAll('input[id], select[id], textarea[id], button[data-action]')) {
          if (control.closest('.BetterX-keyword-tags, .BetterX-download-name-tokens, #BetterX-skip-sources')) continue;
          const label = control.labels?.[0];
          const text = label ? [...label.childNodes].filter((node) => node !== control).map((node) => node.textContent).join(' ')
            : control.textContent || control.getAttribute('aria-label') || control.placeholder || '';
          const title = compact(text);
          if (title) items.push({ control, label: title, section: name, terms: normalize(`${name} ${title}`) });
        }
      }
      return items;
    }
    function available(control) {
      if (control.closest('.BetterX-firefox-only-setting') && !IS_FIREFOX) return false;
      const mobile = state.rootEl.classList.contains('BetterX-mobile');
      return !control.closest(mobile ? '.BetterX-desktop-only-setting' : '.BetterX-mobile-only-setting');
    }
    function clear() {
      if (!options.hidden) return;
      input.value = ''; options.hidden = false; results.hidden = true;
      results.replaceChildren(); status.textContent = ''; targets = [];
      scroll.scrollTop = previousScrollTop;
    }
    function reveal(control) {
      clear();
      for (let group = control.closest('details'); group; group = group.parentElement?.closest('details')) {
        if (!view.contains(group)) break;
        if (group === state.downloadAdvancedDetailsEl && !group.open) state.settingsFinder.previewDownload = true;
        group.open = true;
      }
      const destination = control.disabled ? control.closest('details')?.querySelector(':scope > summary') || control : control;
      destination.focus({ preventScroll: true });
      control.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    function search() {
      const query = normalize(input.value);
      if (!query) { clear(); return; }
      index ||= buildIndex();
      if (!options.hidden) previousScrollTop = scroll.scrollTop;
      options.hidden = true;
      const terms = query.split(' ');
      const fragment = document.createDocumentFragment();
      targets = [];
      for (const item of index) {
        if (!terms.every((term) => item.terms.includes(term)) || !available(item.control)) continue;
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'BetterX-settings-finder-result';
        button.dataset.finderTarget = String(targets.push(item.control) - 1);
        if (item.section) {
          const section = document.createElement('span'); section.className = 'BetterX-settings-finder-section';
          section.textContent = item.section; button.append(section);
        }
        const label = document.createElement('span'); label.textContent = item.label; button.append(label);
        fragment.append(button);
      }
      results.replaceChildren(fragment); results.hidden = !targets.length;
      status.textContent = targets.length ? uiText('找到 {count} 个匹配项').replace('{count}', targets.length) : uiText('没有匹配的设置');
      scroll.scrollTop = 0;
    }
    state.settingsFinder = { reveal, previewDownload: false };
    input.addEventListener('input', search);
    input.addEventListener('keydown', (event) => {
      if (event.isComposing || !options.hidden) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); clear(); }
      else if (event.key === 'ArrowDown' && results.firstElementChild) { event.preventDefault(); results.firstElementChild.focus(); }
    });
    results.addEventListener('click', (event) => {
      const target = event.target.closest('[data-finder-target]');
      if (target && results.contains(target)) reveal(targets[Number(target.dataset.finderTarget)]);
    });
  }

  function bindSettingsControls(panel) {
    state.settingsControlBindings = [];
    for (const [settingKey, definition] of Object.entries(SETTINGS_SCHEMA)) {
      const [stateKey, selector, property] = definition.control || [];
      if (!stateKey || !selector || !property) continue;
      const control = panel.querySelector(selector);
      state[stateKey] = control;
      if (!control) continue;
      const view = control.closest?.('[data-view-panel]')?.getAttribute('data-view-panel') || 'settings';
      state.settingsControlBindings.push({ settingKey, definition, property, control, view });
      control.addEventListener('change', () => {
        const value = property === 'checked' ? !!control.checked : control.value;
        const manuallyEnabledAgeBypass = settingKey === 'bypassAgeRestriction'
          && value === true && state.settings.bypassAgeRestriction !== true;
        setSettingsPartial({ [settingKey]: value });
        if (manuallyEnabledAgeBypass) navigateToSensitiveContentSettings();
      });
    }
  }

  function syncSettingsControls(view) {
    for (const { settingKey, definition, property, control, view: controlView } of state.settingsControlBindings || []) {
      if (view && controlView !== view) continue;
      const value = state.settings[settingKey] ?? definition.default;
      control[property] = property === 'checked' ? !!value : String(value);
    }
  }

  function syncInactiveInput(control, value) {
    if (control && document.activeElement !== control) control.value = String(value);
  }

  function syncControlProperties(entries) {
    for (const [control, property, value] of entries) {
      if (control) control[property] = value;
    }
  }

  function readIntegerSetting(control, settingKey, scale = 1, fallbackOverride) {
    const definition = SETTINGS_SCHEMA[settingKey];
    const [, minimum, maximum] = definition.validate;
    const fallback = fallbackOverride ?? state.settings[settingKey] ?? definition.default;
    return clampInt(
      control?.value,
      Math.ceil(minimum / scale),
      Math.floor(maximum / scale),
      Math.round(fallback / scale)
    ) * scale;
  }

  // ── 创建 UI ─────────────────────────────────────────────────────
