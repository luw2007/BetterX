  // ── 图文混排与图片紧凑限高 ───────────────────────────────────────────
  const COMPACT_MEDIA_SELECTOR = '[data-testid="tweetPhoto"], [data-testid="videoComponent"], [data-testid="videoPlayer"], nav.BetterX-media-grid';
  const COMPACT_MEDIA_CLASSES = [
    'BetterX-inline-media-host',
    'BetterX-inline-media-text',
    'BetterX-inline-media-box',
    'BetterX-compact-media-only',
  ];

  function clearCompactMediaClasses(scope) {
    const root = scope && scope.querySelectorAll ? scope : document;
    root.querySelectorAll('.BetterX-inline-media-host, .BetterX-inline-media-text, .BetterX-inline-media-box, .BetterX-compact-media-only')
      .forEach((el) => el.classList.remove(...COMPACT_MEDIA_CLASSES));
  }

  function isInsideQuotedPost(article, element) {
    if (!element || !element.closest) return false;
    const explicitQuote = element.closest('[data-testid="quoteTweet"], [data-testid="quoteTweetContainer"]');
    if (explicitQuote && article.contains(explicitQuote)) return true;
    let cur = element.parentElement;
    while (cur && cur !== article) {
      if (cur.matches && cur.matches('div[role="link"][tabindex="0"]') && cur.querySelector('[data-testid="User-Name"]')) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function findLowestCommonAncestor(nodeA, nodeB, boundary) {
    const ancestors = new Set();
    for (let cur = nodeA; cur && cur !== boundary; cur = cur.parentElement) ancestors.add(cur);
    for (let cur = nodeB; cur && cur !== boundary; cur = cur.parentElement) {
      if (ancestors.has(cur)) return cur;
    }
    return null;
  }

  function directChildOf(ancestor, descendant) {
    let cur = descendant;
    while (cur && cur.parentElement && cur.parentElement !== ancestor) cur = cur.parentElement;
    return cur && cur.parentElement === ancestor ? cur : null;
  }

  function findOuterCompactMediaWrapper(article, mediaEl) {
    let cur = mediaEl;
    while (cur && cur.parentElement && cur.parentElement !== article) {
      const parent = cur.parentElement;
      if (parent.querySelector('[data-testid="User-Name"], [data-testid="tweetText"], [role="group"]')) break;
      if (parent.matches && parent.matches('div[role="link"][tabindex="0"]')) break;
      cur = parent;
    }
    return cur;
  }

  function compactMediaInArticle(article) {
    if (!state.settings.compactMediaLayout || !article || !article.querySelectorAll) return;
    if (article.closest('#BetterX-root') || article.closest('[role="dialog"]') || isDownloadExcludedArticle(article)) return;
    if (/^\/compose(?:\/|$)/.test(location.pathname)) return;

    // 清理本帖原有标记，兼容虚拟列表复用 article 节点。
    getPostElements(article, '.BetterX-inline-media-host, .BetterX-inline-media-text, .BetterX-inline-media-box, .BetterX-compact-media-only')
      .forEach((el) => el.classList.remove(...COMPACT_MEDIA_CLASSES));

    const mediaEl = getPostElements(article, COMPACT_MEDIA_SELECTOR).find((el) => (
      !isInsideQuotedPost(article, el) && !el.closest('[data-testid="card.wrapper"]')
    ));
    if (!mediaEl) return;

    const textEl = getPostElements(article, '[data-testid="tweetText"]').find((el) => !isInsideQuotedPost(article, el));
    if (textEl) {
      const host = findLowestCommonAncestor(textEl, mediaEl, article);
      const textSlot = host && directChildOf(host, textEl);
      const mediaSlot = host && directChildOf(host, mediaEl);
      if (host && textSlot && mediaSlot && textSlot !== mediaSlot
          && !textSlot.contains(mediaEl) && !mediaSlot.contains(textEl)
          && !textSlot.querySelector('[data-testid="User-Name"]')
          && !mediaSlot.querySelector('[role="group"]')) {
        const siblings = [...host.children];
        const textIdx = siblings.indexOf(textSlot);
        const mediaIdx = siblings.indexOf(mediaSlot);
        if (textIdx >= 0 && mediaIdx > textIdx && mediaIdx - textIdx <= 2) {
          const between = siblings.slice(textIdx + 1, mediaIdx);
          const betweenOk = between.every((el) => !el.querySelector('[data-testid="User-Name"], [role="group"], ' + COMPACT_MEDIA_SELECTOR));
          if (betweenOk) {
            host.classList.add('BetterX-inline-media-host');
            textSlot.classList.add('BetterX-inline-media-text');
            between.forEach((el) => el.classList.add('BetterX-inline-media-text'));
            mediaSlot.classList.add('BetterX-inline-media-box');
            return;
          }
        }
      }
    }

    const mediaWrapper = findOuterCompactMediaWrapper(article, mediaEl);
    if (mediaWrapper && mediaWrapper !== article) {
      mediaWrapper.classList.add('BetterX-compact-media-only');
    }
  }

  function removeCompactMediaLayout(scope = document) {
    if (document.documentElement) document.documentElement.classList.remove('BetterX-compact-media-enabled');
    clearCompactMediaClasses(scope);
  }

  function applyCompactMediaLayout(scope = document) {
    if (!document.documentElement) return;
    const enabled = Boolean(state.settings.compactMediaLayout);
    document.documentElement.classList.toggle('BetterX-compact-media-enabled', enabled);
    if (!enabled) {
      clearCompactMediaClasses(scope);
      return;
    }
    getArticlesFromScope(scope).forEach(compactMediaInArticle);
  }
