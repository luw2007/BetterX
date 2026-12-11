  // ── 图文混排与图片紧凑限高 ───────────────────────────────────────────
  const COMPACT_MEDIA_SELECTOR = [
    '[data-testid="tweetPhoto"]',
    '[data-testid="videoComponent"]',
    '[data-testid="videoPlayer"]',
    'nav.BetterX-media-grid',
    '[data-testid="article-cover-image"]',
    '[data-testid="card.layoutLarge.media"]',
    '[data-testid="card.wrapper"]',
  ].join(', ');
  const COMPACT_MEDIA_CLASSES = [
    'BetterX-inline-media-host',
    'BetterX-inline-media-text',
    'BetterX-inline-media-box',
    'BetterX-compact-media-only',
    'BetterX-inline-media-card',
    'BetterX-inline-media-quote',
    'BetterX-compact-media-skip',
  ];

  const COMPACT_MEDIA_CLASS_SELECTOR = '.BetterX-inline-media-host, .BetterX-inline-media-text, .BetterX-inline-media-box, .BetterX-compact-media-only, .BetterX-inline-media-card, .BetterX-inline-media-quote, .BetterX-compact-media-skip';

  function clearCompactMediaClasses(scope) {
    const root = scope && scope.querySelectorAll ? scope : document;
    root.querySelectorAll(COMPACT_MEDIA_CLASS_SELECTOR)
      .forEach((el) => el.classList.remove(...COMPACT_MEDIA_CLASSES));
  }

  function isCompactableMediaElement(el) {
    if (!el || !el.matches) return false;
    if (!el.matches('[data-testid="card.wrapper"]')) return true;
    if (el.querySelector('[data-testid="cardPoll"]')) return false;
    if (el.querySelector('[data-testid="card.layoutLarge.media"], [data-testid="article-cover-image"]')) return true;
    if (el.querySelector('[data-testid="card.layoutSmall.media"]')) return false;
    return Boolean(el.querySelector('img, video, [data-testid="tweetPhoto"], [data-testid="videoComponent"], [data-testid="videoPlayer"]'));
  }

  function findQuotedPostContainers(article) {
    const quotes = [];
    const seen = new Set();
    const addQuote = (el) => {
      if (!el || el === article || seen.has(el)) return;
      if (quotes.some((parent) => parent.contains(el))) return;
      seen.add(el);
      quotes.push(el);
    };
    getPostElements(article, '[data-testid="quoteTweet"], [data-testid="quoteTweetContainer"]').forEach(addQuote);
    getPostElements(article, 'div[role="link"][tabindex="0"]').forEach((el) => {
      if (el.querySelector('[data-testid="User-Name"]')) addQuote(el);
    });
    return quotes;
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

  function findOuterCompactMediaWrapper(boundary, mediaEl) {
    let cur = mediaEl;
    while (cur && cur.parentElement && cur.parentElement !== boundary) {
      const parent = cur.parentElement;
      if (parent.querySelector('[data-testid="User-Name"], [data-testid="tweetText"], [role="group"]')) break;
      if (parent.matches && parent.matches('div[role="link"][tabindex="0"]')) break;
      cur = parent;
    }
    return cur;
  }

  function addPlannedCompactClass(plan, el, className) {
    if (!el) return;
    let set = plan.get(el);
    if (!set) {
      set = new Set();
      plan.set(el, set);
    }
    set.add(className);
  }

  function isNewXMediaAttachmentChild(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches('article') || el.querySelector('article')) return false;
    if (el.querySelector('[data-testid="cardPoll"], [role="radiogroup"]')) return false;
    if (el.style?.aspectRatio || el.querySelector('[style*="aspect-ratio"], video')) return true;
    const imgs = el.querySelectorAll('img');
    for (const img of imgs) {
      const src = img.currentSrc || img.getAttribute('src') || '';
      if (!/profile_images|emoji|hashflags/i.test(src)) return true;
    }
    return false;
  }

  function isNewXCardAttachmentChild(el) {
    if (!el) return false;
    return Boolean(el.querySelector('img[src*="card_img"], a[href^="http"] img'));
  }

  function planNewXCompactMedia(article, plan) {
    const attachments = getPostElements(article, '[id$="-attachments"]')[0];
    if (!attachments || !attachments.children.length) return false;
    const children = [...attachments.children];
    const quoteChildren = children.filter((child) => child.matches('article') || child.querySelector('article'));
    const mediaChildren = children.filter(isNewXMediaAttachmentChild);
    if (!mediaChildren.length) return true;

    if (quoteChildren.length) {
      // 同时包含媒体与引用帖时，保持引用帖全宽，只对非引用媒体子节点限宽限高。
      for (const mediaChild of mediaChildren) {
        addPlannedCompactClass(plan, mediaChild, 'BetterX-compact-media-only');
        if (isNewXCardAttachmentChild(mediaChild)) addPlannedCompactClass(plan, mediaChild, 'BetterX-inline-media-card');
      }
      return true;
    }

    const isCardMedia = mediaChildren.every(isNewXCardAttachmentChild);
    const textEl = getPostElements(article, '[id$="-text"]')[0];
    const hasText = Boolean(textEl && (textEl.textContent || '').trim());
    if (hasText) {
      const host = findLowestCommonAncestor(textEl, attachments, article);
      const textSlot = host && directChildOf(host, textEl);
      const mediaSlot = host && directChildOf(host, attachments);
      if (host && textSlot && mediaSlot && textSlot !== mediaSlot
          && !textSlot.contains(attachments) && !mediaSlot.contains(textEl)
          && !mediaSlot.querySelector('[role="group"]')) {
        const siblings = [...host.children];
        const textIdx = siblings.indexOf(textSlot);
        const mediaIdx = siblings.indexOf(mediaSlot);
        if (textIdx >= 0 && mediaIdx > textIdx && mediaIdx - textIdx <= 2) {
          addPlannedCompactClass(plan, host, 'BetterX-inline-media-host');
          addPlannedCompactClass(plan, textSlot, 'BetterX-inline-media-text');
          siblings.slice(textIdx + 1, mediaIdx).forEach((el) => addPlannedCompactClass(plan, el, 'BetterX-inline-media-text'));
          addPlannedCompactClass(plan, mediaSlot, 'BetterX-inline-media-box');
          if (isCardMedia) addPlannedCompactClass(plan, mediaSlot, 'BetterX-inline-media-card');
          return true;
        }
      }
    }

    addPlannedCompactClass(plan, attachments, 'BetterX-compact-media-only');
    if (isCardMedia) addPlannedCompactClass(plan, attachments, 'BetterX-inline-media-card');
    return true;
  }

  function planCompactMediaInContainer(article, container, isQuote, plan) {
    if (!isQuote && planNewXCompactMedia(article, plan)) return;
    const withinScope = (el) => (isQuote ? true : !isInsideQuotedPost(article, el));
    const mediaEl = getPostElements(article, COMPACT_MEDIA_SELECTOR, container).find((el) => (
      withinScope(el) && isCompactableMediaElement(el)
    ));
    if (!mediaEl) {
      if (isQuote || article.parentElement?.closest('article')) {
        const aspectMedia = getPostElements(article, 'div[style*="aspect-ratio"]', container).find((el) => (
          !el.closest('[role="group"]') && el.querySelector('img, video')
        ));
        if (aspectMedia) addPlannedCompactClass(plan, aspectMedia, 'BetterX-compact-media-only');
      }
      return;
    }

    const isCardMedia = Boolean(
      mediaEl.matches('[data-testid="card.wrapper"], [data-testid="card.layoutLarge.media"], [data-testid="article-cover-image"]')
      || mediaEl.closest('[data-testid="card.wrapper"]')
    );
    const textEl = getPostElements(article, '[data-testid="tweetText"]', container).find(withinScope);
    if (textEl) {
      const host = findLowestCommonAncestor(textEl, mediaEl, container);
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
            addPlannedCompactClass(plan, host, 'BetterX-inline-media-host');
            if (isQuote) addPlannedCompactClass(plan, host, 'BetterX-inline-media-quote');
            addPlannedCompactClass(plan, textSlot, 'BetterX-inline-media-text');
            between.forEach((el) => addPlannedCompactClass(plan, el, 'BetterX-inline-media-text'));
            addPlannedCompactClass(plan, mediaSlot, 'BetterX-inline-media-box');
            if (isCardMedia) addPlannedCompactClass(plan, mediaSlot, 'BetterX-inline-media-card');
            return;
          }
        }
      }
    }

    const mediaWrapper = findOuterCompactMediaWrapper(container, mediaEl);
    if (mediaWrapper && mediaWrapper !== container) {
      addPlannedCompactClass(plan, mediaWrapper, 'BetterX-compact-media-only');
      if (isCardMedia) addPlannedCompactClass(plan, mediaWrapper, 'BetterX-inline-media-card');
    }
  }

  function isFocalDetailTweet(article) {
    if (article.closest('.BetterX-waterfall')) return false;
    const pathname = location.pathname || '';
    if (/\/status\/\d+\/(?:photo|video)\/\d+(?:\/|$)/i.test(pathname)) {
      return article.getAttribute('tabindex') === '-1' || article.classList.contains('BetterX-compact-media-skip');
    }
    const detailStatusId = extractStatusIdFromUrl(pathname);
    if (!detailStatusId) return false;
    if (article.getAttribute('tabindex') === '-1') return true;
    const statusId = extractStatusIdFromUrl(getStatusLink(article));
    return Boolean(statusId && statusId === detailStatusId);
  }

  function compactMediaInArticle(article) {
    if (!state.settings.compactMediaLayout || !article || !article.querySelectorAll) return;
    if (article.closest('#BetterX-root') || article.closest('[role="dialog"]') || isDownloadExcludedArticle(article)
        || article.matches?.('[data-testid="twitterArticleReadView"]') || article.closest?.('[data-testid="twitterArticleReadView"]')) return;
    if (/^\/compose(?:\/|$)/.test(location.pathname)) return;
    if (isFocalDetailTweet(article)) {
      clearCompactMediaClasses(article);
      article.classList.add('BetterX-compact-media-skip');
      return;
    }
    article.classList.remove('BetterX-compact-media-skip');

    // 先计算目标 class 集合，再做差量同步：
    // 1. 兼容虚拟列表复用 article 节点，自动移除失效节点上的旧类；
    // 2. 避免对已正确混排的帖子先删后加 class 导致滚动期重复重排与跳动。
    const plan = new Map();
    planCompactMediaInContainer(article, article, false, plan);
    findQuotedPostContainers(article).forEach((quoteEl) => {
      planCompactMediaInContainer(article, quoteEl, true, plan);
    });

    const existing = getPostElements(article, COMPACT_MEDIA_CLASS_SELECTOR);
    for (const el of existing) {
      const desired = plan.get(el);
      for (const cls of COMPACT_MEDIA_CLASSES) {
        if (el.classList.contains(cls) && (!desired || !desired.has(cls))) {
          el.classList.remove(cls);
        }
      }
    }
    for (const [el, desired] of plan) {
      for (const cls of desired) {
        if (!el.classList.contains(cls)) el.classList.add(cls);
      }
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
