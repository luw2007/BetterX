  // X virtualizes rows using their measured heights. Each card contributes half its
  // height to the native scroll range; its content is shifted to the shorter lane.
  // Full-width timeline notices reunite the lanes without moving React-owned nodes.
  const WATERFALL_EXCLUDED_PATH_RE = /(?:\/status\/|^\/(?:compose|notifications|explore)(?:\/|$)|^\/i\/(?:connect_people|trends)(?:\/|$)|^\/i\/lists\/?$|^\/(?!i\/)[^/]+\/lists(?:\/|$)|\/(?:media|followers|following|verified_followers|followers_you_follow|subscribers|members)(?:\/|$))/i;
  const MEDIA_LIGHTBOX_PATH_RE = /\/status\/\d+\/(?:photo|video)\/\d+(?:\/|$)/i;
  function isMediaLightboxRoute() {
    return MEDIA_LIGHTBOX_PATH_RE.test(location.pathname || '');
  }
  function syncMediaLightboxRoot() {
    document.documentElement?.classList?.toggle('BetterX-media-lightbox-open', isMediaLightboxRoute());
  }
  function isWaterfallExcludedRoute() {
    if (WATERFALL_EXCLUDED_PATH_RE.test(location.pathname || '')) return true;
    if (/^\/search(?:\/|$)/i.test(location.pathname || '')) {
      try {
        if (new URLSearchParams(location.search || '').get('f') === 'user') return true;
      } catch {}
    }
    return false;
  }

  let waterfall = null;
  let waterfallDesktop = null;
  function syncWaterfall(primary) {
    const enabledLayout = state.settings.layoutMasonry && layoutEnhancementsActive();
    const excludedRoute = isWaterfallExcludedRoute();
    if (enabledLayout && waterfall?.list.isConnected && (!primary || primary.contains(waterfall.list))) {
      // 灯箱或 SPA 跳转过渡期 URL 会先于 React 卸载旧列表变更；保留退场中的旧列表直到其断开或被详情/用户列表替换，避免跳回单栏抖动。
      if (!excludedRoute || isMediaLightboxRoute() || !waterfall.hasReplacedContent()) return;
    }
    const active = enabledLayout && !excludedRoute;
    if (active && waterfall?.list.isConnected && (!primary || primary.contains(waterfall.list))) return;
    if (waterfall) { waterfall.dispose(); waterfall = null; }
    if (!active) return;
    primary ||= getLayoutElements().primary;
    const cell = primary?.querySelector('section[role="region"] [data-testid="cellInnerDiv"] article[data-testid="tweet"]')?.closest('[data-testid="cellInnerDiv"]')
      || primary?.querySelector('ul > li > [role="article"] > article')?.closest('li');
    if (!cell) return;
    waterfallDesktop ||= typeof matchMedia === 'function' ? matchMedia('(min-width: 760px)') : { matches: true, addEventListener() {}, removeEventListener() {} };
    const list = cell.parentElement;
    const isUlList = list.tagName === 'UL';
    const isRowNode = (node) => (isUlList ? node.tagName === 'LI' : node.dataset.testid === 'cellInnerDiv');
    const findRowArticle = (node) => (
      node.querySelector('article[data-testid="tweet"]')
      || [...node.querySelectorAll('article')].find((el) => !el.parentElement?.closest('article'))
      || null
    );
    const live = new Map();
    const checkpoints = new Map(); // Only numbers and post IDs; never retain recycled DOM.
    const intrinsic = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      && CSS.supports('height: calc-size(max-content, round(up, size, 1px) * .5 + 6px)');
    let frame = 0, enabledFrame = 0, enabled = false, listWidth = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    const scheduleEnabled = () => {
      if (enabledFrame) return;
      enabledFrame = requestAnimationFrame(() => {
        enabledFrame = 0;
        if (!list.isConnected) return;
        updateEnabled(false);
      });
    };
    const isHiddenRowBody = (body) => Boolean(
      body?.matches?.('.BetterX-repost-hidden, .BetterX-adult-spam-hidden, .BetterX-ad-hidden, .BetterX-ad-collapsed')
      || body?.querySelector?.('.BetterX-repost-hidden, .BetterX-adult-spam-hidden, .BetterX-ad-hidden, .BetterX-ad-collapsed')
    );
    const measureRowHeight = (node, bodyHeight) => {
      if (!bodyHeight) return 0;
      const toggle = isUlList && node?.lastElementChild?.classList?.contains('BetterX-long-toggle')
        ? node.lastElementChild
        : null;
      return bodyHeight + (toggle ? Math.ceil(toggle.getBoundingClientRect().height || toggle.offsetHeight || 40) : 0);
    };
    const sizes = new ResizeObserver((entries) => {
      if (isWaterfallExcludedRoute()) return;
      let changed = false;
      for (const entry of entries) {
        if (entry.target === list) {
          listWidth = entry.contentRect.width;
          scheduleEnabled();
          continue;
        }
        const node = entry.target.parentElement;
        const row = live.get(node);
        if (!row || row.body !== entry.target) continue;
        const bodyHeight = Math.ceil(entry.borderBoxSize[0].blockSize);
        const height = measureRowHeight(node, bodyHeight);
        if (!row.card && height && findRowArticle(row.body)) {
          row.card = true; row.span = undefined; changed = true;
          node?.classList.add('BetterX-waterfall-card');
        }
        if (row.card) node?.classList.toggle('BetterX-waterfall-empty', height === 0);
        if (height !== row.height) {
          row.height = height;
          if (height === 0 && row.span) {
            row.before = row.span = row.after = undefined;
            node?.style.removeProperty('--bx-lane-y');
            if (!intrinsic) node?.style.removeProperty('--bx-row-height');
          }
          changed = true;
        }
      }
      if (changed) schedule();
    });
    function remove(node, row) {
      sizes.unobserve(row.body);
      node.classList.remove('BetterX-waterfall-right', 'BetterX-waterfall-card', 'BetterX-waterfall-empty');
      node.style.removeProperty('--bx-clear');
      node.style.removeProperty('--bx-lane-y');
      if (!intrinsic) node.style.removeProperty('--bx-row-height');
      row.body.style.removeProperty('--bx-lane-y');
      live.delete(node);
    }
    function syncChildren(immediate = false) {
      if (isWaterfallExcludedRoute()) return;
      for (const [node, row] of live) {
        if (node.parentElement !== list || node.firstElementChild !== row.body) remove(node, row);
      }
      const added = [];
      for (const node of list.children) {
        if (live.has(node) || !isRowNode(node) || !node.firstElementChild) continue;
        const article = findRowArticle(node);
        const id = article && (state.viewedArticleIds?.get(article) || extractStatusIdFromUrl(getStatusLink(article)));
        const row = { body: node.firstElementChild, card: !!article, id, height: 0, before: undefined };
        if (row.card) node.classList.add('BetterX-waterfall-card');
        live.set(node, row);
        added.push([node, row]);
      }
      let measuredAny = false;
      if (added.length && (immediate || enabled)) {
        for (const [node, row] of added) {
          const bodyHeight = Math.ceil(row.body.getBoundingClientRect().height);
          row.height = measureRowHeight(node, bodyHeight);
          if (row.height) measuredAny = true;
          else if (row.card && isHiddenRowBody(row.body)) node.classList.add('BetterX-waterfall-empty');
        }
      }
      for (const [, row] of added) sizes.observe(row.body, { box: 'border-box' });
      if (immediate || measuredAny) place();
      else schedule();
    }
    function place() {
      frame = 0;
      if (!enabled) return;
      let delta;
      for (const node of list.children) {
        const row = live.get(node);
        if (!row || !row.height) continue;
        if (delta === undefined) delta = row.before ?? checkpoints.get(row.id) ?? 0;
        if (row.before === delta && row.span === row.height) { delta = row.after; continue; }
        row.before = delta; row.span = row.height;
        if (row.id) {
          checkpoints.set(row.id, delta);
          if (checkpoints.size > 512) checkpoints.delete(checkpoints.keys().next().value);
        }
        const right = row.card && delta > 0;
        const offset = (row.card ? -1 : 1) * Math.abs(delta) / 2;
        node.classList.toggle('BetterX-waterfall-right', right);
        node.style.setProperty('--bx-lane-y', `${offset}px`);
        if (!row.card) node.style.setProperty('--bx-clear', `${offset}px`);
        const span = row.height + (row.card ? 12 : 0);
        if (!intrinsic) node.style.setProperty('--bx-row-height', `${row.card ? span / 2 : span + offset}px`);
        row.after = delta = row.card ? delta + (right ? -span : span) : 0;
      }
    }
    const children = new MutationObserver(() => syncChildren(false));
    function updateEnabled(immediate = false) {
      const next = waterfallDesktop.matches && listWidth >= 560;
      list.classList.toggle('BetterX-waterfall-narrow', next && listWidth < 920);
      if (next === enabled) return;
      enabled = next;
      list.classList.toggle('BetterX-waterfall', enabled);
      if (enabled) { children.observe(list, { childList: true }); syncChildren(immediate); }
      else { children.disconnect(); for (const [node, row] of live) remove(node, row); checkpoints.clear(); }
    }
    const onDesktopChange = () => scheduleEnabled();
    listWidth = list.getBoundingClientRect().width;
    updateEnabled(true);
    sizes.observe(list);
    waterfallDesktop.addEventListener('change', onDesktopChange);
    waterfall = {
      list,
      remeasure(node) {
        const row = live.get(node);
        if (!row || !enabled) return;
        const height = measureRowHeight(node, Math.ceil(row.body.getBoundingClientRect().height));
        if (height !== row.height) {
          row.height = height;
          schedule();
        }
      },
      hasReplacedContent() {
        return Boolean(list.querySelector('[data-testid="UserCell"], article[tabindex="-1"]'));
      },
      dispose() {
        children.disconnect(); sizes.disconnect(); cancelAnimationFrame(frame); cancelAnimationFrame(enabledFrame);
        waterfallDesktop.removeEventListener('change', onDesktopChange);
        list.classList.remove('BetterX-waterfall', 'BetterX-waterfall-narrow');
        for (const [node, row] of live) remove(node, row);
      },
    };
  }
  let longPostFeed = null;
  let longPostSequence = 0;
  function syncLongPostFeed(primary) {
    if (state.settings.foldLongPosts && longPostFeed?.primary?.isConnected
        && (isMediaLightboxRoute() || (waterfall?.list.isConnected && isWaterfallExcludedRoute()))) return;
    if (!state.settings.foldLongPosts || /\/status\/|^\/compose(?:\/|$)/.test(location.pathname)) primary = null;
    if (primary === longPostFeed?.primary) return;
    if (longPostFeed) { longPostFeed.dispose(); longPostFeed = null; }
    if (!primary) return;
    const rows = new Map(), expanded = new Set();
    let limit = window.innerHeight;
    const clearControl = (row) => {
      if (!row.button) return;
      cancelAnimationFrame(row.scrollFrame);
      const hostLi = row.holder.parentElement;
      row.button.remove(); row.button = null;
      row.holder.classList.remove('BetterX-long-clipped');
      row.holder.removeEventListener('focusin', row.focus);
      if (row.ownedId === row.holder.id) row.holder.removeAttribute('id');
      if (hostLi?.tagName === 'LI') waterfall?.remeasure?.(hostLi);
    };
    const renderState = (row, open) => {
      row.holder.classList.toggle('BetterX-long-clipped', !open);
      row.button.setAttribute('aria-expanded', String(open));
      row.button.setAttribute('aria-label', uiText(open ? '收起' : '展开更多'));
    };
    const change = (row, open) => {
      cancelAnimationFrame(row.scrollFrame);
      if (open) {
        expanded.add(row.id);
        if (expanded.size > 512) expanded.delete(expanded.values().next().value);
      } else expanded.delete(row.id);
      renderState(row, open);
    };
    const update = (row) => {
      if (row.height <= limit) { clearControl(row); return; }
      if (row.button) return;
      const button = row.button = document.createElement('button');
      button.className = 'BetterX-long-toggle'; button.type = 'button';
      if (!row.holder.id) row.holder.id = row.ownedId = `BetterX-long-${++longPostSequence}`;
      button.setAttribute('aria-controls', row.holder.id);
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        const open = button.getAttribute('aria-expanded') !== 'true';
        change(row, open);
        if (!open && document.activeElement === button) {
          row.scrollFrame = requestAnimationFrame(() => button.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
        }
      });
      row.focus = (event) => {
        if (button.getAttribute('aria-expanded') === 'false'
            && event.target.getBoundingClientRect().bottom > row.holder.getBoundingClientRect().bottom) change(row, true);
      };
      row.holder.addEventListener('focusin', row.focus);
      renderState(row, expanded.has(row.id));
      row.holder.after(button);
      if (row.holder.parentElement?.tagName === 'LI') waterfall?.remeasure?.(row.holder.parentElement);
    };
    const pendingUpdates = new Set();
    let updateFrame = 0;
    const flushUpdates = () => {
      updateFrame = 0;
      if (!pendingUpdates.size) return;
      const batch = [...pendingUpdates];
      pendingUpdates.clear();
      for (const row of batch) {
        if (rows.get(row.article) !== row) continue;
        if (!row.article.isConnected) { forget(row.article, row); continue; }
        update(row);
      }
    };
    const scheduleUpdate = (row) => {
      pendingUpdates.add(row);
      if (!updateFrame) updateFrame = requestAnimationFrame(flushUpdates);
    };
    const sizes = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const row = rows.get(entry.target);
        if (!row) continue;
        if (!entry.target.isConnected) { forget(entry.target, row); continue; }
        row.height = entry.borderBoxSize[0].blockSize;
        scheduleUpdate(row);
      }
    });
    function forget(article, row) {
      pendingUpdates.delete(row);
      sizes.unobserve(article);
      clearControl(row);
      rows.delete(article);
    }
    function track(article, id) {
      const prev = rows.get(article), holder = article.parentElement;
      if (prev && prev.id === id && prev.holder === holder) return;
      if (prev) forget(article, prev);
      const isLegacyRow = Boolean(holder?.closest('[data-testid="cellInnerDiv"]') && holder.children.length === 1);
      const isNewRow = Boolean(
        holder?.matches?.('[role="article"]')
        && holder.parentElement?.tagName === 'LI'
        && !article.parentElement?.closest('article')
      );
      if (!id || !primary.contains(article) || (!isLegacyRow && !isNewRow)
          || article.closest('[role="dialog"]')) return;
      rows.set(article, { article, holder, id, height: 0, button: null });
      sizes.observe(article, { box: 'border-box' });
    }
    function resize() {
      if (limit === window.innerHeight) return;
      limit = window.innerHeight;
      for (const row of rows.values()) scheduleUpdate(row);
    }
    window.addEventListener('resize', resize);
    longPostFeed = { primary, track, untrack(article) {
      const row = rows.get(article);
      if (row) forget(article, row);
    }, dispose() {
      cancelAnimationFrame(updateFrame);
      updateFrame = 0;
      pendingUpdates.clear();
      sizes.disconnect(); window.removeEventListener('resize', resize);
      for (const row of rows.values()) clearControl(row);
      rows.clear(); expanded.clear();
    } };
    primary.querySelectorAll('article[data-testid="tweet"], [role="article"] > article').forEach((article) => {
      if (article.parentElement?.closest('article')) return;
      track(article, state.viewedArticleIds?.get(article) || extractStatusIdFromUrl(getStatusLink(article)));
    });
  }
