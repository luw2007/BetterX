  // ── 统计 / 筛选栏 ───────────────────────────────────────────────
  function refreshBadge() {
    if (!state.badgeEl) return;
    const totalCount = state.posts.length;
    let flashCount = 0, unreadCount = 0;
    for (const p of state.posts) {
      if (!p.clicked) unreadCount++;
      if (p.flashLost && !p.clicked) flashCount++;
    }
    if (state.badgeEl.classList.contains('mobile-mode')) {
      const iconHtml = APP_ICON_URL
        ? `<img class="BetterX-mobile-icon" src="${escapeHtml(APP_ICON_URL)}" alt="" draggable="false" />`
        : '<span class="BetterX-mobile-icon-fallback">🧰</span>';
      state.badgeEl.innerHTML = `${iconHtml}<span class="BetterX-mobile-dot" style="display:${unreadCount > 0 ? 'block' : 'none'}">${unreadCount}</span>`;
    } else {
      state.badgeEl.textContent = uiText(`总数 ${totalCount} · 未读${unreadCount}${flashCount ? ` · ⚡${flashCount}` : ''}`);
    }
  }

  function buildSummaryHtml() {
    return uiHtml`<div class="BetterX-stat">总数 <b>${state.posts.length}</b></div>`;
  }

  function buildFilterHtml() {
    const counts = { all: state.posts.length, unread: 0, opened: 0, favorite: 0, flash: 0, keyword: 0, pinned: 0 };
    for (const p of state.posts) {
      if (!p.clicked) counts.unread++; else counts.opened++;
      if (p.favorite) counts.favorite++;
      if (p.pinned) counts.pinned++;
      if (p.flashLost && !p.clicked) counts.flash++;
      if (computeMatchedKeywords(p).length > 0) counts.keyword++;
    }
    return FILTERS.map((f) => {
      const selected = state.settings.filter === f.key;
      const label = escapeHtml(uiText(f.label));
      return `<button type="button" class="BetterX-chip ${selected ? 'active' : ''}" data-action="set-filter" data-filter="${escapeHtml(f.key)}" aria-pressed="${selected}"><span class="BetterX-vault-filter-label">${label}</span> <span class="BetterX-vault-filter-count">${counts[f.key]}</span></button>`;
    }).join('');
  }

  function getAvailableSources() {
    return uniqueStrings(state.posts.map((p) => normalizeSourceLabel(p.sourceLabel)).filter(Boolean))
      .sort((a, b) => {
        const rank = (source) => SOURCE_SORT_RANK.get(source)
          ?? (/^Profile\s+@/i.test(source) ? 100 : 10);
        const rankDiff = rank(a) - rank(b);
        return rankDiff || localizeSourceLabel(a).localeCompare(localizeSourceLabel(b), UI_LANGUAGE);
      });
  }

  function localizeSourceLabel(source) {
    const raw = String(source || '').trim();
    if (SOURCE_EXACT_LABELS[raw]) return SOURCE_EXACT_LABELS[raw];
    if (/^Thread\s+@/i.test(raw)) return raw.replace(/^Thread\s+/i, '帖子详情 ');
    if (/^Profile\s+@/i.test(raw)) return raw.replace(/^Profile\s+/i, '个人主页 ');
    return raw;
  }

  function buildSourceOptionsHtml() {
    const selected = state.settings.sourceFilter || 'all';
    const options = ['all', ...getAvailableSources()];
    return options.map((source) => {
      const label = source === 'all' ? '全部来源' : localizeSourceLabel(source);
      const isSelected = selected === source ? 'selected' : '';
      return `<option value="${escapeHtml(source)}" ${isSelected}>${escapeHtml(uiText(label))}</option>`;
    }).join('');
  }

  function buildMediaOptionsHtml() {
    const selected = state.settings.mediaFilter || 'all';
    return MEDIA_FILTERS.map((f) => {
      const isSelected = selected === f.key ? 'selected' : '';
      return `<option value="${escapeHtml(f.key)}" ${isSelected}>${escapeHtml(uiText(f.label))}</option>`;
    }).join('');
  }

  function buildQuickFilterStateText() {
    const filterKey = state.settings.filter || DEFAULT_SETTINGS.filter;
    const filterLabel = FILTERS.find((item) => item.key === filterKey)?.label || '全部';
    const source = state.settings.sourceFilter || 'all';
    const sourceLabel = source === 'all' ? '全部来源' : (localizeSourceLabel(source) || '全部来源');
    const mediaKey = state.settings.mediaFilter || DEFAULT_SETTINGS.mediaFilter;
    const mediaLabel = MEDIA_FILTERS.find((item) => item.key === mediaKey)?.label || '全部媒体';
    const sortKey = state.settings.sortBy || DEFAULT_SETTINGS.sortBy;
    const sortLabel = SORT_LABELS[sortKey] || SORT_LABELS.smart;
    return `(当前选择：${filterLabel} · ${sourceLabel} · ${mediaLabel} · ${sortLabel})`;
  }

  function updateQuickFilterHeader() {
    if (state.quickFilterDetailsEl) {
      const shouldOpen = !!state.settings.quickFilterOpen;
      if (state.quickFilterDetailsEl.open !== shouldOpen) state.quickFilterDetailsEl.open = shouldOpen;
    }
    if (state.quickFilterStateEl) {
      const text = buildQuickFilterStateText();
      state.quickFilterStateEl.textContent = uiText(text);
      state.quickFilterStateEl.title = uiText(text);
    }
  }

  function updateDownloadAdvancedHeader() {
    if (state.downloadAdvancedDetailsEl) {
      const shouldOpen = !!state.settings.downloadAdvancedOpen || !!state.settingsFinder?.previewDownload;
      if (state.downloadAdvancedDetailsEl.open !== shouldOpen) state.downloadAdvancedDetailsEl.open = shouldOpen;
    }
    if (!state.downloadAdvancedStateEl) return;
    const customized = normalizeDownloadNameTemplate(state.settings.downloadFileNameTemplate || DEFAULT_SETTINGS.downloadFileNameTemplate) !== DEFAULT_SETTINGS.downloadFileNameTemplate
      || normalizeDownloadNameTemplate(state.settings.downloadZipNameTemplate || DEFAULT_SETTINGS.downloadZipNameTemplate) !== DEFAULT_SETTINGS.downloadZipNameTemplate
      || !!state.settings.downloadNameRegex
      || !!state.settings.downloadNameReplacement;
    state.downloadAdvancedStateEl.hidden = !customized;
    state.downloadAdvancedStateEl.textContent = customized ? uiText('已自定义') : '';
  }

  function buildSkipSourcesHtml() {
    const skip = state.settings.skipSources || [];
    return SKIP_SOURCE_OPTIONS.map((o) => {
      const active = skip.includes(o.key) ? 'active' : '';
      return `<button class="BetterX-chip ${active}" data-action="toggle-skip" data-skip="${escapeHtml(o.key)}">${escapeHtml(uiText(o.label))}</button>`;
    }).join('');
  }

  function updateSortHint() {
    if (!state.sortHintEl) return;
    const sortBy = state.settings.sortBy || DEFAULT_SETTINGS.sortBy;
    state.sortHintEl.textContent = uiText(SORT_HINTS[sortBy] || SORT_HINTS.smart);
  }

  function passesMediaFilter(p) {
    switch (state.settings.mediaFilter) {
      case 'image': return !!p.hasImage;
      case 'video': return !!p.hasVideo;
      case 'text':  return !p.hasImage && !p.hasVideo;
      default: return true;
    }
  }

  function filterPosts(posts) {
    let result = [...posts];
    switch (state.settings.filter) {
      case 'unread':   result = result.filter((p) => !p.clicked); break;
      case 'flash':    result = result.filter((p) => p.flashLost && !p.clicked); break;
      case 'favorite': result = result.filter((p) => p.favorite); break;
      case 'pinned':   result = result.filter((p) => p.pinned); break;
      case 'opened':   result = result.filter((p) => p.clicked); break;
      case 'keyword':  result = result.filter((p) => computeMatchedKeywords(p).length > 0); break;
      default: break;
    }
    if (state.settings.sourceFilter && state.settings.sourceFilter !== 'all') {
      result = result.filter((p) => p.sourceLabel === state.settings.sourceFilter);
    }
    result = result.filter(passesMediaFilter);
    if ((state.settings.excludeKeywords || []).length) {
      result = result.filter((p) => !matchesExclude(p));
    }
    const q = (state.searchQuery || '').trim().toLowerCase();
    if (q) {
      result = result.filter((p) =>
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.username    || '').toLowerCase().includes(q) ||
        (p.text        || '').toLowerCase().includes(q) ||
        (p.note        || '').toLowerCase().includes(q)
      );
    }
    const sortBy = state.settings.sortBy || 'smart';
    result.sort((a, b) => {
      // 以下三种时间排序刻意不让置顶、收藏或闪现记录插队，便于按顺序找回刚浏览的帖子。
      if (sortBy === 'recent_viewed') {
        return (b.lastViewedAt || b.lastCapturedAt || 0) - (a.lastViewedAt || a.lastCapturedAt || 0);
      }
      if (sortBy === 'recent_captured') return (b.lastCapturedAt || 0) - (a.lastCapturedAt || 0);
      if (sortBy === 'first_captured') return (b.firstCapturedAt || b.lastCapturedAt || 0) - (a.firstCapturedAt || a.lastCapturedAt || 0);
      if (sortBy === 'time_asc') return (a.firstCapturedAt || a.lastCapturedAt || 0) - (b.firstCapturedAt || b.lastCapturedAt || 0);
      const pinDiff = Number(!!b.pinned) - Number(!!a.pinned);
      if (pinDiff !== 0) return pinDiff;
      if (sortBy === 'captures')  return (b.capturedCount || 1) - (a.capturedCount || 1);
      if (sortBy === 'author')    return (a.displayName || '').localeCompare(b.displayName || '');
      if (sortBy === 'source')    return (a.sourceLabel || '').localeCompare(b.sourceLabel || '');
      const favDiff = Number(!!b.favorite) - Number(!!a.favorite);
      if (favDiff !== 0) return favDiff;
      const flashDiff = Number(!!b.flashLost) - Number(!!a.flashLost);
      if (flashDiff !== 0) return flashDiff;
      return (b.lastCapturedAt || 0) - (a.lastCapturedAt || 0);
    });
    return result;
  }

  // ── 渲染 ─────────────────────────────────────────────────────────
  function renderKeywordTags(matchedKeywords) {
    if (!matchedKeywords.length) return '';
    return matchedKeywords.map((kw) => `<span class="BetterX-tag keyword">${escapeHtml(kw)}</span>`).join('');
  }

  function renderMetaTags(post) {
    const tags = [];
    if (post.pinned) tags.push(uiHtml`<span class="BetterX-tag pin">置顶</span>`);
    if (post.favorite) tags.push(uiHtml`<span class="BetterX-tag fav">已收藏</span>`);
    if (post.flashLost && !post.clicked) tags.push(uiHtml`<span class="BetterX-tag flash">快速消失</span>`);
    if (post.clicked) tags.push(uiHtml`<span class="BetterX-tag opened">已打开</span>`);
    if (post.hasImage) tags.push(uiHtml`<span class="BetterX-tag">图片</span>`);
    if (post.hasVideo) tags.push(uiHtml`<span class="BetterX-tag">视频</span>`);
    return tags.join('');
  }

  function renderThumbs(post) {
    const thumbs = uniqueStrings((post.mediaThumbs || []).map(safeImportedAssetUrl).filter(Boolean)).slice(0, 4);
    if (!thumbs.length) return '';
    return `<div class="BetterX-thumbs">${thumbs.map((src, index) =>
      uiHtml`<button type="button" class="BetterX-thumb-button" data-action="preview-image" data-post-id="${escapeHtml(post.id)}" data-image-index="${index}" data-image-url="${escapeHtml(src)}" aria-label="放大查看第 ${index + 1} 张图片">
        <img class="BetterX-thumb" src="${escapeHtml(src)}" loading="lazy" referrerpolicy="no-referrer" alt="" />
      </button>`
    ).join('')}</div>`;
  }

  function renderPostItem(post) {
    const matchedKeywords = computeMatchedKeywords(post);
    const authorInfo = cleanAuthorInfo(post.displayName, post.username, post.timeLabel);
    const displayName = authorInfo.displayName;
    const username = authorInfo.username;
    const timeLabel = authorInfo.timeLabel || post.timeLabel || '';
    const handle = username.replace(/^@/, '');
    const profileUrl = /^[A-Za-z0-9_]{1,15}$/.test(handle) ? `https://x.com/${handle}` : '';

    const displayNameHtml = highlightText(displayName, matchedKeywords);
    const showHandle = username &&
      username.toLowerCase() !== displayName.toLowerCase() &&
      handle.toLowerCase() !== displayName.toLowerCase();
    const handleHtml = showHandle
      ? `<span class="BetterX-author-handle">${highlightText(username, matchedKeywords)}</span>`
      : '';

    const authorLabelHtml = `${displayNameHtml}${handleHtml ? ' ' + handleHtml : ''}`;
    const authorHtml = profileUrl
      ? uiHtml`<a class="BetterX-author-profile" href="${escapeHtml(profileUrl)}" title="打开 @${escapeHtml(handle)} 的个人主页">${authorLabelHtml}</a>`
      : authorLabelHtml;
    const timeHtml = timeLabel ? `<span class="BetterX-author-time"> · ${escapeHtml(timeLabel)}</span>` : '';
    const textHtml = post.text
      ? highlightText(post.text, matchedKeywords) : escapeHtml(uiText('(无正文)'));
    const isExpanded = state.expandedPosts.has(post.id);
    const isEditingNote = state.editingNoteId === post.id;
    const textIsLong = (post.text || '').length > 120;
    const historyText = (post.sourceHistory || []).length > 1
      ? uiHtml` · 历史来源: ${(post.sourceHistory || []).map((source) => uiText(localizeSourceLabel(source))).join(' / ')}`
      : '';
    const avatarUrl = safeImportedAssetUrl(post.avatarUrl);
    const avatarHtml = avatarUrl
      ? `<img class="BetterX-avatar" src="${escapeHtml(avatarUrl)}" referrerpolicy="no-referrer" alt="" />`
      : '';
    const noteHtml = isEditingNote
      ? uiHtml`<div class="BetterX-note-edit">
           <textarea class="BetterX-note-input" data-id="${escapeHtml(post.id)}" placeholder="在这里写备注…" aria-label="备注">${escapeHtml(state.noteDrafts.get(post.id) ?? post.note ?? '')}</textarea>
           <div class="BetterX-note-actions">
             <button type="button" class="BetterX-btn primary" data-action="save-note" data-id="${escapeHtml(post.id)}">保存备注</button>
             <button type="button" class="BetterX-btn" data-action="cancel-note">取消</button>
           </div>
         </div>`
      : (post.note ? `<div class="BetterX-note-text">${escapeHtml(post.note)}</div>` : '');

    return uiHtml`
      <div role="article" class="BetterX-item ${post.flashLost ? 'is-flash-lost' : ''} ${post.pinned ? 'is-pinned' : ''} ${!post.clicked ? 'is-unread' : ''}" data-id="${escapeHtml(post.id)}">
        <div class="BetterX-item-top">
          <div class="BetterX-author">
            <div class="BetterX-author-head">
              ${avatarHtml}
              <div class="BetterX-author-line">${authorHtml}${timeHtml}</div>
            </div>
          <div class="BetterX-submeta">
            <span>抓取: ${escapeHtml(formatTime(post.lastCapturedAt))}</span>
            ${post.lastViewedAt ? uiHtml`<span>浏览: ${escapeHtml(formatTime(post.lastViewedAt))}</span>` : ''}
            <span>出现: ${escapeHtml(String(post.capturedCount || 1))} 次</span>
            </div>
          </div>
        </div>

        <div class="BetterX-text ${textIsLong && !isExpanded ? 'collapsed' : ''}">${textHtml}</div>
        ${textIsLong ? uiHtml`<button type="button" class="BetterX-expand-btn" aria-expanded="${isExpanded}" data-action="toggle-expand" data-id="${escapeHtml(post.id)}">${uiText(isExpanded ? '▲ 收起' : '▼ 展开全文')}</button>` : ''}

        ${renderThumbs(post)}

        <div class="BetterX-tags">${renderMetaTags(post)}${renderKeywordTags(matchedKeywords)}</div>

        <div class="BetterX-note-area">${noteHtml}</div>

        <div class="BetterX-bottom-meta">
          <span>当前来源: ${escapeHtml(uiText(localizeSourceLabel(post.sourceLabel) || '全部来源'))}</span>
          <span>${escapeHtml(historyText)}</span>
        </div>

        <footer class="BetterX-vault-action-footer">
          <div class="BetterX-actions BetterX-vault-primary-actions" role="group" aria-label="${escapeHtml(uiText('帖子操作'))}">
            <button type="button" class="BetterX-btn primary" data-action="open" data-id="${escapeHtml(post.id)}">打开</button>
            <button type="button" class="BetterX-btn" data-action="pin" data-id="${escapeHtml(post.id)}" aria-pressed="${!!post.pinned}">${uiText(post.pinned ? '取消置顶' : '置顶')}</button>
            <button type="button" class="BetterX-btn" data-action="fav" data-id="${escapeHtml(post.id)}" aria-pressed="${!!post.favorite}">${uiText(post.favorite ? '取消收藏' : '收藏')}</button>
          </div>
          <div class="BetterX-actions BetterX-vault-secondary-actions" role="group" aria-label="${escapeHtml(uiText('其他操作'))}">
            ${!isEditingNote ? uiHtml`<button type="button" class="BetterX-btn BetterX-note-btn" data-action="edit-note" data-id="${escapeHtml(post.id)}">${uiText(post.note ? '✏️ 备注' : '+ 备注')}</button>` : ''}
            <button type="button" class="BetterX-btn" data-action="copy" data-id="${escapeHtml(post.id)}">复制链接</button>
            <button type="button" class="BetterX-btn danger" data-action="delete" data-id="${escapeHtml(post.id)}">${escapeHtml(uiText('删除记录'))}</button>
          </div>
        </footer>
      </div>
    `;
  }

  function snapshotNoteEditor() {
    const input = state.listEl?.querySelector('.BetterX-note-input');
    const id = input?.getAttribute('data-id');
    if (!id || id !== state.editingNoteId) return null;
    state.noteDrafts.set(id, input.value);
    return {
      id, element: input.closest('.BetterX-note-edit'), focused: document.activeElement === input,
      scrollTop: input.scrollTop,
    };
  }

  function renderPostList(html, snapshot) {
    const editingCard = snapshot?.element.closest('.BetterX-item');
    if (!editingCard || snapshot.id !== state.editingNoteId) {
      state.listEl.innerHTML = html;
      return;
    }
    const template = document.createElement('template');
    template.innerHTML = html;
    const nextCard = template.content.querySelector('.BetterX-note-edit')?.closest('.BetterX-item');
    if (!nextCard) { state.listEl.innerHTML = html; return; }

    // 编辑区域始终保持连接；仅复用一个已移除的 textarea 仍会清空浏览器撤销栈。
    const noteArea = snapshot.element.closest('.BetterX-note-area');
    editingCard.className = nextCard.className;
    for (const child of [...editingCard.children]) {
      if (child !== noteArea) child.remove();
    }
    let afterNote = false;
    for (const child of [...nextCard.children]) {
      if (child.classList.contains('BetterX-note-area')) { afterNote = true; continue; }
      if (afterNote) editingCard.appendChild(child);
      else editingCard.insertBefore(child, noteArea);
    }
    for (const child of [...state.listEl.childNodes]) {
      if (child !== editingCard) child.remove();
    }
    let afterCard = false;
    for (const child of [...template.content.childNodes]) {
      if (child === nextCard) { afterCard = true; continue; }
      if (afterCard) state.listEl.appendChild(child);
      else state.listEl.insertBefore(child, editingCard);
    }
    const input = snapshot.element.querySelector('.BetterX-note-input');
    if (snapshot.focused && document.activeElement !== input) input.focus({ preventScroll: true });
    input.scrollTop = snapshot.scrollTop;
  }

  function refreshSettingsUI() {
    if (state.skipSourcesEl) state.skipSourcesEl.innerHTML = buildSkipSourcesHtml();
    renderSavedKeywordTags();
    renderSavedExcludeKeywordTags();
    syncSettingsControls('settings');
    updateDownloadAdvancedHeader();
    syncInactiveInput(state.autoCleanInputEl, state.settings.autoCleanDays || 0);
    syncInactiveInput(state.maxPostsInputEl, state.settings.maxPosts || DEFAULT_SETTINGS.maxPosts);
    syncInactiveInput(state.flashMsInputEl, Math.round((state.settings.flashMs || DEFAULT_SETTINGS.flashMs) / 1000));
    if (state.dlTimeoutInputEl && document.activeElement !== state.dlTimeoutInputEl) {
      state.dlTimeoutInputEl.value = String(Math.round((state.settings.downloadTimeout || DEFAULT_SETTINGS.downloadTimeout) / 1000));
    }
    if (state.dlConcurrencyInputEl && document.activeElement !== state.dlConcurrencyInputEl) {
      state.dlConcurrencyInputEl.value = String(state.settings.downloadConcurrency || DEFAULT_SETTINGS.downloadConcurrency);
    }
    renderAdultSpamKeywordTags();
    renderAdultSpamWhitelistTags();
    syncInactiveInput(state.timelineWidthEl,
      state.settings.layoutAutoWidth !== false && state.detectedTimelineWidth
        ? state.detectedTimelineWidth : (state.settings.timelineWidth || DEFAULT_SETTINGS.timelineWidth));
    syncInactiveInput(state.leftbarWidthEl,
      state.settings.layoutAutoWidth !== false && state.detectedLeftbarWidth
        ? state.detectedLeftbarWidth : (state.settings.leftbarWidth || DEFAULT_SETTINGS.leftbarWidth));
    updateAdultSpamCount();
    if (state.mediaDownloadEl) state.mediaDownloadEl.checked = !!state.settings.mediaDownload;
    if (state.downloadZipEl) state.downloadZipEl.checked = state.settings.downloadZip !== false;
    if (state.downloadFileNameTemplateEl && document.activeElement !== state.downloadFileNameTemplateEl) {
      state.downloadFileNameTemplateEl.value = localizeDownloadNameTemplate(state.settings.downloadFileNameTemplate || DEFAULT_SETTINGS.downloadFileNameTemplate);
    }
    if (state.downloadZipNameTemplateEl && document.activeElement !== state.downloadZipNameTemplateEl) {
      state.downloadZipNameTemplateEl.value = localizeDownloadNameTemplate(state.settings.downloadZipNameTemplate || DEFAULT_SETTINGS.downloadZipNameTemplate);
    }
    if (state.downloadNameRegexEl && document.activeElement !== state.downloadNameRegexEl) {
      state.downloadNameRegexEl.value = state.settings.downloadNameRegex || '';
    }
    if (state.downloadNameReplacementEl && document.activeElement !== state.downloadNameReplacementEl) {
      state.downloadNameReplacementEl.value = state.settings.downloadNameReplacement || '';
    }
    if (state.trackDownloadedPostsEl) state.trackDownloadedPostsEl.checked = !!state.settings.trackDownloadedPosts;
    updateDownloadNamingPreview();
    syncControlProperties([
      [state.firefoxCompatibilityEl, 'checked', !!state.settings.firefoxCompatibility],
      [state.hideAppBadgeEl, 'checked', !!state.settings.hideAppBadge],
      [state.postLimitWarningEl, 'checked', !state.settings.postLimitWarningDisabled],
      [state.useMobileBadgeHandleEl, 'checked', !!state.settings.useMobileBadgeHandle],
      [state.profileDefaultViewEl, 'disabled', state.settings.profileDefaultViewEnabled === false],
      [state.profilePostSortEl, 'disabled', state.settings.profilePostSortEnabled === false],
    ]);
    updateSettingsDependencyUI();
  }

  function refreshVaultUI(opts) {
    const noteEditor = snapshotNoteEditor();
    const keepListScroll = !!opts.keepScroll;
    if (state.summaryEl) state.summaryEl.innerHTML = buildSummaryHtml();
    if (state.filterBarEl) state.filterBarEl.innerHTML = buildFilterHtml();
    if (state.sourceSelectEl) state.sourceSelectEl.innerHTML = buildSourceOptionsHtml();
    syncSettingsControls('vault');
    updateSortHint();
    updateQuickFilterHeader();

    if (!state.listEl) return;
    const scrollTop = keepListScroll ? state.listEl.scrollTop : 0;

    const filtered = filterPosts(state.posts);
    state.lastFilteredCount = filtered.length;

    if (!filtered.length) {
      state.listEl.innerHTML = uiHtml`<div class="BetterX-empty">当前筛选条件下没有帖子。可以刷新页面、切换 X 标签页，或把筛选改回“全部”。</div>`;
      return;
    }

    const limit = state.renderLimit || state.settings.pageSize || 60;
    const shown = filtered.slice(0, limit);
    let html = shown.map(renderPostItem).join('');
    if (filtered.length > shown.length) {
      html += uiHtml`<button class="BetterX-loadmore" data-action="load-more">加载更多（还有 ${filtered.length - shown.length} 条）</button>`;
    }
    renderPostList(html, noteEditor);
    if (keepListScroll) state.listEl.scrollTop = scrollTop;
  }

  function refreshUI(opts) {
    opts = opts || {};
    if (!state.panelEl) return;
    refreshBadge();
    // 隐藏页签延迟到进入时刷新，避免后台抓帖反复生成不可见的卡片和设置控件。
    if (!state.panelOpen && opts.force !== true) return;
    if (state.panelView === 'settings') refreshSettingsUI();
    else if (state.panelView === 'notifications') renderNotificationSubscriptions(opts.force === true);
    else refreshVaultUI(opts);
  }

