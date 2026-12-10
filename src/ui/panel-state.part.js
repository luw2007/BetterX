  // ── 主题 / 徽标位置 ─────────────────────────────────────────────────
  function applyTheme() {
    if (!state.rootEl) return;
    let theme = state.settings.theme || 'auto';
    if (theme === 'auto') {
      theme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    }
    state.rootEl.classList.toggle('BetterX-light', theme === 'light');
  }

  function applyBadgePos() {
    const pos = state.settings.badgePos;
    if (!state.rootEl || !pos || typeof pos.left !== 'number' || typeof pos.bottom !== 'number') return;
    const badgeWidth = state.badgeEl ? Math.max(1, state.badgeEl.offsetWidth) : 60;
    const badgeHeight = state.badgeEl ? Math.max(1, state.badgeEl.offsetHeight) : 60;
    // 靠右停放时记住右侧间距，避免更换屏幕、缩放或调整窗口后留在屏幕中间。
    const anchorRight = Number.isFinite(pos.right) && pos.right < pos.left;
    state.rootEl.style.left = anchorRight ? 'auto'
      : Math.max(4, Math.min(window.innerWidth - badgeWidth - 4, pos.left)) + 'px';
    state.rootEl.style.right = anchorRight
      ? Math.max(4, Math.min(window.innerWidth - badgeWidth - 4, pos.right)) + 'px' : 'auto';
    state.rootEl.style.bottom = Math.max(4, Math.min(window.innerHeight - badgeHeight - 4, pos.bottom)) + 'px';
  }

  function isMobileBadgeViewport() {
    return window.innerWidth <= 640 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  function stopMobileComposeTracking() {
    if (state.mobileComposeObserver) state.mobileComposeObserver.disconnect();
    if (state.mobileComposeResizeObserver) state.mobileComposeResizeObserver.disconnect();
    state.mobileComposeObserver = null;
    state.mobileComposeResizeObserver = null;
    state.mobileComposeEl = null;
    state.mobileComposeOpacityEl = null;
    if (state.mobileBadgeRaf) cancelAnimationFrame(state.mobileBadgeRaf);
    state.mobileBadgeRaf = 0;
  }

  function findMobileComposeButton() {
    const isVisibleCandidate = (el) => {
      if (!(el instanceof HTMLElement) || !el.isConnected) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const primary = [...document.querySelectorAll('[data-testid="FloatingActionButtons_Tweet_Button"]')]
      .find(isVisibleCandidate);
    if (primary) return primary;
    return [...document.querySelectorAll('a[href="/compose/post"][role="link"]')]
      .find(isVisibleCandidate) || null;
  }

  function ensureMobileComposeTracking(composeEl, opacityEl) {
    if (state.mobileComposeEl === composeEl && state.mobileComposeOpacityEl === opacityEl) return;
    if (state.mobileComposeObserver) state.mobileComposeObserver.disconnect();
    if (state.mobileComposeResizeObserver) state.mobileComposeResizeObserver.disconnect();
    state.mobileComposeEl = composeEl;
    state.mobileComposeOpacityEl = opacityEl;

    state.mobileComposeObserver = new MutationObserver(() => scheduleMobileBadgeSync());
    state.mobileComposeObserver.observe(opacityEl, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });

    if (typeof ResizeObserver === 'function') {
      state.mobileComposeResizeObserver = new ResizeObserver(() => scheduleMobileBadgeSync());
      state.mobileComposeResizeObserver.observe(composeEl);
      if (opacityEl !== composeEl) state.mobileComposeResizeObserver.observe(opacityEl);
    }
  }

  function syncMobileBadgeToComposeButton() {
    if (!state.rootEl || !state.badgeEl || !state.rootEl.classList.contains('BetterX-mobile')) return;
    if (state.rootEl.classList.contains('BetterX-mobile-badge-collapsed')) return;
    const composeEl = findMobileComposeButton();
    if (!composeEl) {
      if (state.mobileComposeEl) stopMobileComposeTracking();
      state.rootEl.style.left = 'auto';
      state.rootEl.style.right = '16px';
      state.rootEl.style.bottom = '84px';
      state.rootEl.style.setProperty('--xv-mobile-badge-opacity', '1');
      state.rootEl.classList.remove('BetterX-mobile-badge-inactive');
      return;
    }

    const opacityEl = composeEl.closest('[data-testid="FloatingActionButtonBase"]') || composeEl;
    ensureMobileComposeTracking(composeEl, opacityEl);
    const rect = composeEl.getBoundingClientRect();
    const badgeWidth = Math.max(1, state.badgeEl.offsetWidth || 52);
    const badgeHeight = Math.max(1, state.badgeEl.offsetHeight || 52);
    const safeDistance = 8;
    const gap = 10;
    const desiredLeft = rect.left + (rect.width - badgeWidth) / 2;
    const clampedLeft = Math.max(safeDistance, Math.min(window.innerWidth - badgeWidth - safeDistance, desiredLeft));
    const desiredBottom = window.innerHeight - rect.top + gap;
    const clampedBottom = Math.max(safeDistance, Math.min(window.innerHeight - badgeHeight - safeDistance, desiredBottom));

    state.rootEl.style.left = 'auto';
    state.rootEl.style.right = Math.max(safeDistance, window.innerWidth - clampedLeft - badgeWidth) + 'px';
    state.rootEl.style.bottom = clampedBottom + 'px';

    const inlineOpacity = parseFloat(opacityEl.style.opacity);
    const computedOpacity = parseFloat(getComputedStyle(opacityEl).opacity);
    const opacity = Math.max(0, Math.min(1,
      Number.isFinite(inlineOpacity) ? inlineOpacity : (Number.isFinite(computedOpacity) ? computedOpacity : 1)
    ));
    state.rootEl.style.setProperty('--xv-mobile-badge-opacity', String(opacity));
    state.rootEl.classList.toggle('BetterX-mobile-badge-inactive', opacity <= 0.05);
  }

  function scheduleMobileBadgeSync() {
    if (state.mobileBadgeRaf || !state.rootEl || !state.rootEl.classList.contains('BetterX-mobile')) return;
    state.mobileBadgeRaf = requestAnimationFrame(() => {
      state.mobileBadgeRaf = 0;
      syncMobileBadgeToComposeButton();
    });
  }

  function updatePanelPlacement() {
    if (!state.rootEl || !state.badgeEl || !state.panelEl) return;
    if (state.rootEl.classList.contains('BetterX-mobile')) {
      state.rootEl.classList.remove('BetterX-panel-right');
      state.panelEl.style.width = '';
      state.panelEl.style.left = '';
      state.panelEl.style.right = '';
      state.panelEl.style.top = '';
      state.panelEl.style.bottom = '';
      return;
    }
    const rect = state.badgeEl.getBoundingClientRect();
    const panelWidth = Math.min(window.innerWidth - 24,
      clampInt(state.settings.panelWidth, 420, 1200, DEFAULT_SETTINGS.panelWidth));
    const safeDistance = 12;
    const maxLeft = Math.max(safeDistance, window.innerWidth - panelWidth - safeDistance);
    const preferredLeft = rect.left + panelWidth > window.innerWidth - safeDistance
      ? rect.right - panelWidth
      : rect.left;
    const panelLeft = Math.max(safeDistance, Math.min(maxLeft, preferredLeft));
    const alignRight = preferredLeft < rect.left;
    state.rootEl.classList.toggle('BetterX-panel-right', alignRight);
    state.panelEl.style.width = panelWidth + 'px';
    state.panelEl.style.left = panelLeft + 'px';
    state.panelEl.style.right = 'auto';
    state.panelEl.style.top = safeDistance + 'px';
    state.panelEl.style.bottom = safeDistance + 'px';
  }

  function makePanelResizable() {
    const panel = state.panelEl;
    if (!panel) return;
    panel.querySelectorAll('[data-resize-edge]').forEach((handle) => {
      const edge = handle.getAttribute('data-resize-edge');
      let pointerId = null;
      let startX = 0, startLeft = 0, startWidth = 0, currentWidth = 0, maxWidth = 0;
      handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || isMobileBadgeViewport() || !state.panelOpen) return;
        event.preventDefault();
        event.stopPropagation();
        const rect = panel.getBoundingClientRect();
        pointerId = event.pointerId;
        startX = event.clientX;
        startLeft = rect.left;
        startWidth = rect.width;
        currentWidth = startWidth;
        maxWidth = Math.max(420, Math.min(1200, edge === 'left'
          ? rect.right - 12 : window.innerWidth - rect.left - 12));
        try { handle.setPointerCapture(pointerId); } catch (err) {}
      });
      handle.addEventListener('pointermove', (event) => {
        if (pointerId !== event.pointerId) return;
        event.preventDefault();
        const delta = edge === 'left' ? startX - event.clientX : event.clientX - startX;
        currentWidth = Math.round(Math.max(420, Math.min(maxWidth, startWidth + delta)));
        panel.style.width = currentWidth + 'px';
        if (edge === 'left') panel.style.left = Math.round(startLeft + startWidth - currentWidth) + 'px';
      });
      const endResize = (event) => {
        if (pointerId !== event.pointerId) return;
        if (event.type === 'pointercancel') {
          panel.style.width = Math.round(startWidth) + 'px';
          panel.style.left = Math.round(startLeft) + 'px';
        } else if (currentWidth !== startWidth) {
          state.settings.panelWidth = currentWidth;
          queueSettingsPersist(['panelWidth']);
        }
        try { handle.releasePointerCapture(pointerId); } catch (err) {}
        pointerId = null;
      };
      handle.addEventListener('pointerup', endResize);
      handle.addEventListener('pointercancel', endResize);
    });
  }

  function getMobileBadgeHandleTop(preferredTop) {
    const badgeHeight = Math.max(1, state.badgeEl ? state.badgeEl.offsetHeight : 74);
    const minTop = 12;
    const maxTop = Math.max(minTop, window.innerHeight - badgeHeight - 12);
    // 没有保存过拖动位置时，默认紧贴屏幕右侧的垂直中点。
    const fallbackTop = Math.round(window.innerHeight / 2 - badgeHeight / 2);
    const storedTop = state.settings.mobileBadgeHandleTop;
    // Number(null) 会得到 0；先判断原值，避免未拖动过的用户被错误放到屏幕顶部。
    const savedTop = Number.isFinite(preferredTop)
      ? Number(preferredTop)
      : (Number.isFinite(storedTop) ? Number(storedTop) : NaN);
    const desiredTop = Number.isFinite(savedTop) ? savedTop : fallbackTop;
    return Math.round(Math.max(minTop, Math.min(maxTop, desiredTop)));
  }

  function repositionBadge() {
    if (!state.badgeEl || !state.rootEl) return;
    const isMobile = isMobileBadgeViewport();
    const collapseMobileBadge = isMobile && (!!state.settings.hideAppBadge || !!state.settings.useMobileBadgeHandle);
    const hideDesktopBadge = !isMobile && !!state.settings.hideAppBadge;
    state.rootEl.classList.toggle('BetterX-desktop-badge-hidden', hideDesktopBadge);
    state.rootEl.classList.toggle('BetterX-mobile-badge-collapsed', collapseMobileBadge);
    const useIconBadge = isMobile || !!state.settings.useMobileBadgeOnDesktop;
    state.badgeEl.classList.toggle('mobile-mode', useIconBadge);
    state.badgeEl.classList.toggle('desktop-icon-mode', !isMobile && useIconBadge);
    // 先切换内容，再测量；从圆形图标切回文字徽标时宽度也应正确。
    refreshBadge();
    if (isMobile) {
      state.rootEl.classList.add('BetterX-mobile');
      if (collapseMobileBadge) {
        stopMobileComposeTracking();
        state.rootEl.style.left = 'auto';
        state.rootEl.style.right = '0';
        state.rootEl.style.top = getMobileBadgeHandleTop() + 'px';
        state.rootEl.style.bottom = 'auto';
        state.rootEl.style.setProperty('--xv-mobile-badge-opacity', '1');
        state.rootEl.classList.remove('BetterX-mobile-badge-inactive');
      } else {
        state.rootEl.style.top = '';
        syncMobileBadgeToComposeButton();
      }
    } else {
      stopMobileComposeTracking();
      state.rootEl.classList.remove('BetterX-mobile');
      state.rootEl.classList.remove('BetterX-mobile-badge-collapsed');
      state.rootEl.classList.remove('BetterX-mobile-badge-inactive');
      state.rootEl.style.removeProperty('--xv-mobile-badge-opacity');
      state.rootEl.style.left = '';
      state.rootEl.style.right = '';
      state.rootEl.style.top = '';
      state.rootEl.style.bottom = '';
      applyBadgePos();
    }
    updateBadgeToggleLabel();
    updatePanelPlacement();
    scheduleDownloadUiRefresh();
  }

  function makeBadgeDraggable() {
    const badge = state.badgeEl;
    if (!badge) return;
    let startX = 0, startY = 0, origLeft = 0, origBottom = 0, dragging = false, moved = false;
    let desktopPointerId = null;
    let mobilePointerId = null, mobileStartX = 0, mobileStartY = 0, mobileLongPressTimer = null;
    let mobileDragging = false, mobileCaptured = false;

    const clearMobileLongPress = () => {
      if (mobileLongPressTimer) clearTimeout(mobileLongPressTimer);
      mobileLongPressTimer = null;
    };

    badge.addEventListener('dragstart', (e) => e.preventDefault());
    badge.addEventListener('contextmenu', (e) => {
      if (state.rootEl && state.rootEl.classList.contains('BetterX-mobile-badge-collapsed')) e.preventDefault();
    });

    badge.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false || dragging || mobilePointerId !== null) return;
      if (state.rootEl && state.rootEl.classList.contains('BetterX-mobile')) {
        if (!state.rootEl.classList.contains('BetterX-mobile-badge-collapsed')) return;
        mobilePointerId = e.pointerId;
        mobileStartX = e.clientX;
        mobileStartY = e.clientY;
        mobileDragging = false;
        mobileCaptured = false;
        clearMobileLongPress();
        mobileLongPressTimer = setTimeout(() => {
          if (mobilePointerId !== e.pointerId) return;
          mobileLongPressTimer = null;
          mobileDragging = true;
          try {
            badge.setPointerCapture(e.pointerId);
            mobileCaptured = true;
          } catch (err) {}
          state.suppressNextBadgeClick = true;
          badge.classList.add('is-mobile-dragging');
        }, 450);
        return;
      }
      dragging = true; moved = false;
      desktopPointerId = e.pointerId;
      badge.classList.add('is-dragging');
      startX = e.clientX; startY = e.clientY;
      const rect = badge.getBoundingClientRect();
      origLeft = rect.left;
      origBottom = window.innerHeight - rect.bottom;
      try { badge.setPointerCapture(e.pointerId); } catch (err) {}
    });
    badge.addEventListener('pointermove', (e) => {
      if (mobilePointerId === e.pointerId) {
        if (!mobileDragging) {
          if (Math.abs(e.clientX - mobileStartX) > 10 || Math.abs(e.clientY - mobileStartY) > 10) {
            clearMobileLongPress();
            mobilePointerId = null;
          }
          return;
        }
        const badgeHeight = Math.max(1, badge.offsetHeight);
        const top = Math.max(12, Math.min(window.innerHeight - badgeHeight - 12, e.clientY - badgeHeight / 2));
        state.rootEl.style.top = Math.round(top) + 'px';
        return;
      }
      if (!dragging || desktopPointerId !== e.pointerId) return;
      if (state.rootEl.classList.contains('BetterX-mobile')) { end(e); return; }
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (!moved) return;
      const badgeWidth = Math.max(1, badge.offsetWidth);
      const badgeHeight = Math.max(1, badge.offsetHeight);
      const left = Math.max(4, Math.min(window.innerWidth - badgeWidth - 4, origLeft + dx));
      const bottom = Math.max(4, Math.min(window.innerHeight - badgeHeight - 4, origBottom - dy));
      state.rootEl.style.left = left + 'px';
      state.rootEl.style.right = 'auto';
      state.rootEl.style.bottom = bottom + 'px';
      updatePanelPlacement();
    });
    const end = (e) => {
      if (e && mobilePointerId === e.pointerId) {
        clearMobileLongPress();
        if (mobileDragging && e.type === 'pointerup') {
          state.settings.mobileBadgeHandleTop = getMobileBadgeHandleTop(parseFloat(state.rootEl.style.top));
          queueSettingsPersist(['mobileBadgeHandleTop']);
        } else if (mobileDragging) {
          repositionBadge();
        }
        if (mobileCaptured) {
          try { badge.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        mobilePointerId = null;
        mobileDragging = false;
        mobileCaptured = false;
        badge.classList.remove('is-mobile-dragging');
        return;
      }
      if (!dragging || desktopPointerId !== e.pointerId) return;
      dragging = false;
      desktopPointerId = null;
      badge.classList.remove('is-dragging');
      if (e.type !== 'pointerup' || state.rootEl.classList.contains('BetterX-mobile')) {
        repositionBadge();
      } else if (moved) {
        const rect = badge.getBoundingClientRect();
        state.settings.badgePos = { left: rect.left, bottom: window.innerHeight - rect.bottom,
          right: Math.max(0, window.innerWidth - rect.right) };
        queueSettingsPersist(['badgePos']);
        badge.addEventListener('click', (ev) => { ev.stopImmediatePropagation(); ev.preventDefault(); }, { once: true, capture: true });
      }
      try { badge.releasePointerCapture(e.pointerId); } catch (err) {}
    };
    badge.addEventListener('pointerup', end);
    badge.addEventListener('pointercancel', end);
    badge.addEventListener('lostpointercapture', end);
  }

  function revealMobileBadge() {
    if (!isMobileBadgeViewport() || !state.settings.hideAppBadge) return false;
    setSettingsPartial({ hideAppBadge: false });
    showToast('已恢复应用徽标');
    return true;
  }

  function installMobileBadgeRevealGesture() {
    let edgeStart = null;
    document.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.pointerType === 'mouse' || !isMobileBadgeViewport() || !state.settings.hideAppBadge) return;
      if (event.clientX < window.innerWidth - 24) return;
      edgeStart = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startsOnBadge: !!(state.badgeEl && state.badgeEl.contains(event.target)),
      };
    }, true);
    document.addEventListener('pointerup', (event) => {
      if (!edgeStart || event.pointerId !== edgeStart.pointerId) return;
      const deltaX = edgeStart.x - event.clientX;
      const deltaY = Math.abs(edgeStart.y - event.clientY);
      const startsOnBadge = edgeStart.startsOnBadge;
      edgeStart = null;
      if (deltaX >= 32 && deltaY <= 80) {
        // 手势终点若落在半透明蓝色条上，浏览器随后仍会派发 click；拦住它以免恢复后又打开面板。
        state.suppressNextBadgeClick = startsOnBadge;
        revealMobileBadge();
      }
    }, true);
    document.addEventListener('pointercancel', () => { edgeStart = null; }, true);
  }

