  function bindPanelEvents(root, badge, downloadPill, downloadPopover) {
    if (state.quickFilterDetailsEl) {
      state.quickFilterDetailsEl.addEventListener('toggle', () => {
        if (!state.settingsLoaded) return;
        const nextOpen = !!state.quickFilterDetailsEl.open;
        if (nextOpen === !!state.settings.quickFilterOpen) return;
        setSettingsPartial({ quickFilterOpen: nextOpen });
      });
    }
    if (state.downloadAdvancedDetailsEl) {
      state.downloadAdvancedDetailsEl.addEventListener('toggle', () => {
        if (state.settingsFinder.previewDownload) {
          if (state.downloadAdvancedDetailsEl.open) return;
          state.settingsFinder.previewDownload = false;
        }
        if (!state.settingsLoaded) return;
        const nextOpen = !!state.downloadAdvancedDetailsEl.open;
        if (nextOpen === !!state.settings.downloadAdvancedOpen) return;
        state.settings.downloadAdvancedOpen = nextOpen;
        queueSettingsPersist(['downloadAdvancedOpen']);
      });
    }

    badge.addEventListener('click', () => {
      if (state.suppressNextBadgeClick) {
        state.suppressNextBadgeClick = false;
        return;
      }
      if (!revealMobileBadge()) togglePanel();
    });
    downloadPill.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleDownloadPopover();
    });
    // 长视频会高频刷新任务 DOM；PC 的 click 可能在按下与松开之间因按钮被替换而丢失。
    // pointerdown 立即执行鼠标/触摸操作，click 则保留给键盘辅助操作兜底。
    downloadPopover.addEventListener('pointerdown', (event) => handleDownloadPopoverAction(event, downloadPopover), true);
    downloadPopover.addEventListener('click', (event) => handleDownloadPopoverAction(event, downloadPopover), true);
    makeBadgeDraggable();
    makePanelResizable();
    installMobileBadgeRevealGesture();

    root.addEventListener('input', (event) => {
      if (!event.target.matches('.BetterX-note-input[data-id]')) return;
      state.noteDrafts.set(event.target.getAttribute('data-id'), event.target.value);
    });

    // 搜索
    state.searchEl.addEventListener('input', debounce((e) => {
      state.searchQuery = e.target.value || '';
      resetPaging();
      refreshUI({ keepScroll: false });
    }, 200));

    // 普通设置控件由 SETTINGS_SCHEMA 统一绑定。
    [
      [state.keywordInputEl, commitKeywordInput],
      [state.excludeInputEl, commitExcludeKeywordInput],
      [state.adultSpamKeywordsEl, commitAdultSpamKeywordInput],
      [state.adultSpamWhitelistEl, commitAdultSpamWhitelistInput],
    ].forEach(([input, commit]) => bindTagCommitInput(input, commit));
    if (state.notificationSearchEl) {
      state.notificationSearchEl.addEventListener('input', () => {
        state.notificationSearchQuery = safeString(state.notificationSearchEl.value, 120).trim();
        renderNotificationSubscriptions();
      });
      state.notificationSearchEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        applyNotificationSearch();
      });
    }
    state.firefoxCompatibilityEl.addEventListener('click', (e) => {
      e.preventDefault();
      showFirefoxCompatibilityToggleDialog(!state.settings.firefoxCompatibility);
    });
    state.mediaDownloadEl.addEventListener('change', (e) => setSettingsPartial({ mediaDownload: !!e.target.checked }));
    state.downloadZipEl.addEventListener('change', (e) => setSettingsPartial({ downloadZip: !!e.target.checked }));
    state.trackDownloadedPostsEl.addEventListener('change', (e) => {
      setSettingsPartial({ trackDownloadedPosts: !!e.target.checked });
      scheduleDownloadUiRefresh();
    });
    [state.downloadFileNameTemplateEl, state.downloadZipNameTemplateEl, state.downloadNameRegexEl, state.downloadNameReplacementEl]
      .forEach((input) => input.addEventListener('input', updateDownloadNamingPreview));
    [state.downloadFileNameTemplateEl, state.downloadZipNameTemplateEl].forEach((input) => {
      input.addEventListener('focus', () => { state.downloadNameTemplateTargetEl = input; });
    });
    state.hideAppBadgeEl.addEventListener('change', (e) => {
      setSettingsPartial({
        hideAppBadge: !!e.target.checked,
        ...(e.target.checked ? { useMobileBadgeHandle: false } : {}),
      });
      if (e.target.checked) {
        showToast(isMobileBadgeViewport()
          ? '点击屏幕右侧小蓝条可显示徽标'
          : '应用徽标已隐藏 · Alt+X 或油猴菜单可恢复');
      }
    });
    state.postLimitWarningEl.addEventListener('change', (e) => {
      const enabled = !!e.target.checked;
      postLimitWarningShownForMax = 0;
      if (postLimitWarningTimer) {
        clearTimeout(postLimitWarningTimer);
        postLimitWarningTimer = null;
      }
      setSettingsPartial({ postLimitWarningDisabled: !enabled });
      showToast(enabled ? '已恢复上限提示' : '已关闭上限提示');
      if (enabled) setTimeout(() => maybeShowPostLimitWarning(), 120);
    });
    state.useMobileBadgeHandleEl.addEventListener('change', (e) => {
      setSettingsPartial({
        useMobileBadgeHandle: !!e.target.checked,
        ...(e.target.checked ? { hideAppBadge: false } : {}),
      });
      if (e.target.checked) showToast('已切换为屏幕右侧小蓝条');
    });
    state.importInputEl.addEventListener('change', (e) => {
      const files = [...(e.target.files || [])];
      if (files.length) importPosts(files);
      e.target.value = '';
    });

    // 事件委派
    root.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      const clickedAction = actionEl ? actionEl.getAttribute('data-action') : null;
      if (state.menuEl && !state.menuEl.hidden && clickedAction !== 'menu-toggle') setPanelMenu(false, state.menuEl.contains(actionEl));
      if (!actionEl) return;
      const action = actionEl.getAttribute('data-action');
      const id = actionEl.getAttribute('data-id');
      if (dispatchPanelAction(action, actionEl, id)) return;

      switch (action) {
        case 'download-cancel':
          cancelDownloadJob(actionEl.getAttribute('data-job-id'));
          break;
        case 'download-retry':
          retryDownloadJob(actionEl.getAttribute('data-job-id'));
          break;
        case 'insert-download-name-token':
          insertDownloadNameToken(actionEl.getAttribute('data-token') || '');
          break;
        case 'save-download-naming': {
          const fileNameTemplate = normalizeDownloadNameTemplate(safeString(state.downloadFileNameTemplateEl.value, 180).trim()) || DEFAULT_SETTINGS.downloadFileNameTemplate;
          const zipNameTemplate = normalizeDownloadNameTemplate(safeString(state.downloadZipNameTemplateEl.value, 180).trim()) || DEFAULT_SETTINGS.downloadZipNameTemplate;
          const regex = safeString(state.downloadNameRegexEl.value, MAX_REGEX_SOURCE_LENGTH).trim();
          if (regex && !isSafeRegexSource(regex)) {
            showToast('⚠️ 正则无效或风险过高，未保存');
            break;
          }
          setSettingsPartial({
            downloadFileNameTemplate: fileNameTemplate,
            downloadZipNameTemplate: zipNameTemplate,
            downloadNameRegex: regex,
            downloadNameReplacement: safeString(state.downloadNameReplacementEl.value, 180),
          });
          showToast('✅ 已保存下载命名');
          break;
        }
        case 'save-advanced': {
          const maxPosts = readIntegerSetting(state.maxPostsInputEl, 'maxPosts');
          const flashMs = readIntegerSetting(state.flashMsInputEl, 'flashMs', 1000);
          const autoCleanDays = readIntegerSetting(state.autoCleanInputEl, 'autoCleanDays');
          const downloadTimeout = readIntegerSetting(state.dlTimeoutInputEl, 'downloadTimeout', 1000);
          const downloadConcurrency = readIntegerSetting(
            state.dlConcurrencyInputEl, 'downloadConcurrency', 1, DEFAULT_SETTINGS.downloadConcurrency
          );
          setSettingsPartial({ maxPosts, flashMs, autoCleanDays, downloadTimeout, downloadConcurrency });
          pumpDownloadTransferQueue();
          queueDbWrite(enforceMaxPosts);
          runAutoClean();
          showToast('✅ 已应用高级设置');
          break;
        }
        default: break;
      }
    });

  }
