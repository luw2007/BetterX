  const DISMISS_WIDGET_RULES = [
    { key: 'hideWhatsHappening', className: 'BetterX-whatsnew-hidden', rootClass: 'BetterX-hide-whatsnew',
      selector: 'section[role="region"], aside section, aside[role="complementary"]', resolve: getWhatsHappeningContainer, bindings: new WeakMap() },
    { key: 'hideWhoToFollow', className: 'BetterX-who-to-follow-hidden', rootClass: 'BetterX-hide-who-to-follow',
      selector: 'aside[role="complementary"], aside section', resolve: getWhoToFollowContainer, bindings: new WeakMap() },
    { key: 'hideMoney', className: 'BetterX-money-hidden', rootClass: 'BetterX-hide-money',
      selector: 'a[href*="/i/money"]', resolve: getMoneyEntry, bindings: new WeakMap() },
  ];
  const DISMISS_WIDGET_MUTATION_SCOPE = DISMISS_WIDGET_RULES
    .flatMap(rule => [rule.selector, `.${rule.className}`]).join(', ');
  const DISMISS_WIDGET_MARKED_SELECTOR = DISMISS_WIDGET_RULES.map(rule => `.${rule.className}`).join(', ');

  function dismissWidgetsActive() {
    return DISMISS_WIDGET_RULES.some(rule => state.settings[rule.key]);
  }

  function isOutsidePostContent(element) {
    return !element.closest('article, [data-testid="tweet"], #BetterX-root, [data-testid="primaryColumn"], main');
  }

  function getExclusiveWidgetContainer(marker) {
    let container = marker;
    for (let depth = 0; depth < 2; depth++) {
      const parent = container.parentElement;
      if (!parent?.matches('div') || parent.children.length !== 1
          || parent.matches('[role], [data-testid="sidebarColumn"], [data-testid="primaryColumn"], [data-testid="cellInnerDiv"]')
          || [...parent.childNodes].some(node => node.nodeType === 3 && node.textContent.trim())) break;
      container = parent;
    }
    return container;
  }

  const LIVE_ON_X_SELECTOR = '[data-fleetline-rows], a[href^="/i/spaces/"], a[href^="/i/broadcasts/"]';

  function getWhatsHappeningContainer(region) {
    if (!isOutsidePostContent(region) || region.querySelector('article, [data-testid="tweet"]')) return null;
    if (region.matches('section[role="region"]')) {
      // “有什么新鲜事”的可访问标题与随机 ID 会随语言和渲染变化；组合稳定的趋势标记与探索入口。
      if (!region.querySelector('[data-testid="trend"]')
          || !region.querySelector('a[href="/explore/tabs/for-you"], a[href^="/explore/tabs/for-you?"]')) return null;
      return getExclusiveWidgetContainer(region);
    }
    if (region.matches('aside[role="complementary"]')) {
      if (region.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR) || !region.querySelector(LIVE_ON_X_SELECTOR)) return null;
      return getExclusiveWidgetContainer(region);
    }
    if (region.matches('aside section') && !region.parentElement?.closest('section')) {
      if (region.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR)) return null;
      const isExploreCard = Boolean(region.querySelector('a[href="/explore"], a[href^="/explore?"], a[href^="/explore/"]'));
      const isLiveOnXCard = Boolean(region.querySelector(LIVE_ON_X_SELECTOR));
      if (!isExploreCard && !isLiveOnXCard) return null;
      return region;
    }
    return null;
  }

  function getWhoToFollowContainer(aside) {
    if (!isOutsidePostContent(aside) || aside.querySelector('article, [data-testid="tweet"]')) return null;
    if (aside.matches('aside[role="complementary"]')) {
      // 仅处理独立的推荐卡片，关注者页、搜索结果和正文中的 UserCell 不属于此结构。
      if (!aside.querySelector('[data-testid="UserCell"]')
          || !aside.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR)) return null;
      return getExclusiveWidgetContainer(aside);
    }
    if (aside.matches('aside section') && !aside.parentElement?.closest('section')) {
      if (!aside.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR)) return null;
      return aside;
    }
    return null;
  }

  function getMoneyEntry(link) {
    if (!link.matches('a[href]') || !isOutsidePostContent(link)) return null;
    try {
      const url = new URL(link.getAttribute('href'), location.origin);
      const sameSite = url.origin === location.origin
        || (url.protocol === 'https:' && ['x.com', 'm.x.com', 'twitter.com', 'www.x.com', 'www.twitter.com'].includes(url.hostname));
      return sameSite && url.pathname.replace(/\/+$/, '') === '/i/money' ? link : null;
    } catch { return null; }
  }

  function collectDismissMatches(scope, selector) {
    const matches = new Set(scope.querySelectorAll(selector));
    if (scope.matches?.(selector)) matches.add(scope);
    const ancestor = scope.closest?.(selector);
    if (ancestor) matches.add(ancestor);
    return matches;
  }

  const WHO_TO_FOLLOW_LINK_SELECTOR = 'a[href="/i/connect_people"], a[href^="/i/connect_people?"]';
  const WHO_TO_FOLLOW_EXCLUDED_PATH_RE = /\/(?:followers|following|verified_followers|followers_you_follow|subscribers|members|connect_people)(?:\/|$)/i;
  const INLINE_WHO_TO_FOLLOW_HEADING_RE = /^(?:推荐关注|推薦關注|跟隨推薦|你可能喜欢|你可能喜歡|Who to follow|You might like|Creators for you|おすすめユーザー|おすすめアカウント|팔로우 추천)$/i;

  function isInlineWhoToFollowExcludedRoute() {
    if (WHO_TO_FOLLOW_EXCLUDED_PATH_RE.test(location.pathname || '')) return true;
    if (/^\/search(?:\/|$)/i.test(location.pathname || '')) {
      try {
        if (new URLSearchParams(location.search || '').get('f') === 'user') return true;
      } catch {}
    }
    return false;
  }

  function isPlainInlineCell(cell) {
    return Boolean(
      cell?.matches?.('[data-testid="cellInnerDiv"]')
      && !cell.querySelector('article, [data-testid="tweet"]')
    );
  }

  function isInlineWhoToFollowUserCell(cell) {
    return isPlainInlineCell(cell) && Boolean(cell.querySelector('[data-testid="UserCell"]'));
  }

  function isInlineWhoToFollowConnectCell(cell) {
    return isPlainInlineCell(cell) && Boolean(cell.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR));
  }

  function isInlineWhoToFollowDividerCell(cell) {
    return isPlainInlineCell(cell)
      && !cell.querySelector('[data-testid="UserCell"], a[href], button, h2, [role="heading"]')
      && !(cell.textContent || '').trim();
  }

  function isInlineWhoToFollowHeadingCell(cell, requireKnownText = false) {
    if (!isPlainInlineCell(cell) || cell.querySelector('[data-testid="UserCell"]')) return false;
    const heading = cell.querySelector('h2, [role="heading"]');
    if (!heading) return false;
    if (!requireKnownText) return true;
    return INLINE_WHO_TO_FOLLOW_HEADING_RE.test((heading.textContent || '').trim());
  }

  function sweepInlineWhoToFollow(root = document) {
    const scope = root?.querySelectorAll ? root : document;
    const primary = scope.closest?.('[data-testid="primaryColumn"]')
      || (scope.matches?.('[data-testid="primaryColumn"]') ? scope : scope.querySelector?.('[data-testid="primaryColumn"]'))
      || document.querySelector('[data-testid="primaryColumn"]')
      || scope.closest?.('main')
      || (scope.matches?.('main') ? scope : scope.querySelector?.('main'))
      || document.querySelector('main');
    if (!primary) return;

    const desired = new Set();
    if (state.settings.hideWhoToFollow && !isInlineWhoToFollowExcludedRoute()) {
      const cells = [...primary.querySelectorAll('[data-testid="cellInnerDiv"]')];
      const markCell = (cell) => {
        if (!cell || cell.closest('#BetterX-root, [role="dialog"]')) return;
        const target = cell.firstElementChild || cell;
        desired.add(target);
      };

      // 模式 1：以 /i/connect_people “显示更多”页脚为稳定跨语言锚点，向前回溯连续 UserCell 与紧邻标题。
      for (const cell of cells) {
        if (!isInlineWhoToFollowConnectCell(cell)) continue;
        const userCells = [];
        let cursor = cell.previousElementSibling;
        while (cursor && userCells.length < 8 && isInlineWhoToFollowUserCell(cursor)) {
          userCells.push(cursor);
          cursor = cursor.previousElementSibling;
        }
        if (!userCells.length) continue;
        markCell(cell);
        userCells.forEach(markCell);
        if (cursor && isInlineWhoToFollowHeadingCell(cursor, false)) markCell(cursor);
        const after = cell.nextElementSibling;
        if (after && isInlineWhoToFollowDividerCell(after)) markCell(after);
      }

      // 模式 2：当虚拟列表尚未滚出底部 connect_people 链接时，以“推荐关注”标题 + 紧邻 UserCell 锚定。
      for (const cell of cells) {
        if (!isInlineWhoToFollowHeadingCell(cell, true)) continue;
        const userCells = [];
        let cursor = cell.nextElementSibling;
        while (cursor && userCells.length < 8 && isInlineWhoToFollowUserCell(cursor)) {
          userCells.push(cursor);
          cursor = cursor.nextElementSibling;
        }
        if (!userCells.length) continue;
        markCell(cell);
        userCells.forEach(markCell);
        if (cursor && isInlineWhoToFollowConnectCell(cursor)) {
          markCell(cursor);
          const after = cursor.nextElementSibling;
          if (after && isInlineWhoToFollowDividerCell(after)) markCell(after);
        }
      }

      // 模式 3（X 新版 DOM）：主列 ul > li 中不含 article 但包含 /i/connect_people 或“推荐关注”标题的独立推荐行。
      if (!cells.length) {
        primary.querySelectorAll('ul > li').forEach((li) => {
          if (li.closest('#BetterX-root, [role="dialog"]') || li.querySelector('article')) return;
          const hasConnect = Boolean(li.querySelector(WHO_TO_FOLLOW_LINK_SELECTOR));
          const heading = li.querySelector('h2, h3, [role="heading"]');
          const hasHeading = Boolean(heading && INLINE_WHO_TO_FOLLOW_HEADING_RE.test((heading.textContent || '').trim()));
          if (hasConnect || hasHeading) markCell(li);
        });
      }
    }

    primary.querySelectorAll('.BetterX-who-to-follow-hidden').forEach((el) => {
      if (!desired.has(el)) el.classList.remove('BetterX-who-to-follow-hidden');
    });
    for (const el of desired) {
      if (!el.classList.contains('BetterX-who-to-follow-hidden')) el.classList.add('BetterX-who-to-follow-hidden');
    }
  }

  function sweepDismissWidgets(root = document) {
    const scope = root?.querySelectorAll ? root : document;
    if (scope.closest?.('article, [data-testid="tweet"], #BetterX-root')) {
      // 正文和面板不参与卡片识别；若 X 把曾标记过的节点移进正文，撤销旧标记。
      for (const element of collectDismissMatches(scope, DISMISS_WIDGET_MARKED_SELECTOR)) {
        for (const rule of DISMISS_WIDGET_RULES) {
          if (element.classList.contains(rule.className)) {
            element.classList.remove(rule.className);
            rule.bindings.delete(element);
          }
        }
      }
      return;
    }
    if (scope.closest?.('[data-testid="primaryColumn"], main')) {
      if (state.settings.hideWhoToFollow) sweepInlineWhoToFollow(scope);
      return;
    }
    for (const rule of DISMISS_WIDGET_RULES) {
      if (!state.settings[rule.key]) continue;
      // X 可复用导航链接或卡片外壳；先撤销已不再对应原目标的标记。
      for (const container of collectDismissMatches(scope, `.${rule.className}`)) {
        if (rule.key === 'hideWhoToFollow' && container.closest('[data-testid="primaryColumn"], main')) continue;
        const marker = rule.bindings.get(container);
        if (marker?.isConnected && container.contains(marker) && rule.resolve(marker) === container) continue;
        container.classList.remove(rule.className);
        rule.bindings.delete(container);
      }
      for (const marker of collectDismissMatches(scope, rule.selector)) {
        const container = rule.resolve(marker);
        if (!container) continue;
        rule.bindings.set(container, marker);
        if (!container.classList.contains(rule.className)) container.classList.add(rule.className);
      }
    }
    if (state.settings.hideWhoToFollow) sweepInlineWhoToFollow(scope);
  }

  function syncQuickComposeHidingRoot() {
    if (state.settings.hideQuickCompose && isMediaLightboxRoute()) return;
    const active = Boolean(state.settings.hideQuickCompose && /^\/(?:home)?\/?$/i.test(location.pathname || ''));
    document.documentElement?.classList?.toggle('BetterX-hide-quick-compose', active);
  }

  function applyDismissWidgetHiding() {
    for (const rule of DISMISS_WIDGET_RULES) {
      document.documentElement.classList.toggle(rule.rootClass, !!state.settings[rule.key]);
      if (!state.settings[rule.key]) {
        document.querySelectorAll(`.${rule.className}`).forEach(element => element.classList.remove(rule.className));
        rule.bindings = new WeakMap();
      }
    }
    syncQuickComposeHidingRoot();
    document.documentElement?.classList?.toggle('BetterX-hide-nav-compose', !!state.settings.hideNavCompose);
    if (dismissWidgetsActive()) sweepDismissWidgets();
  }

  const REPOST_SOCIAL_LABEL_RE = /(?:已(?:转[帖贴发]|轉[帖貼發])|(?:^|\s)(?:reposted|retweeted)|リポスト(?:しました)?|リツイート(?:しました)?)$/i;
  const REPOST_EMBEDDED_CONTEXT_SELECTOR = [
    '[data-testid="tweetText"]', '[data-testid^="card."]', '[data-testid="quoteTweet"]',
    '[data-testid="quoteTweetContainer"]', 'blockquote', 'div[role="link"]',
  ].join(', ');

  function updateRepostHiding(article) {
    const isLegacyTweet = article.matches('article[data-testid="tweet"]');
    const newHost = !isLegacyTweet && article.matches('article') && !article.parentElement?.closest('article')
      ? article.parentElement?.closest('[role="article"]')
      : null;
    if (!isLegacyTweet && !newHost) return;
    const isTimelinePost = article.closest('main, [data-testid="primaryColumn"]')
      && !article.parentElement?.closest('article')
      && !article.closest('#BetterX-root, #layers, [role="dialog"], [data-testid="sidebarColumn"], aside');
    let hasRepostContext = false;
    if (isTimelinePost && isLegacyTweet) {
      hasRepostContext = [...article.querySelectorAll('[data-testid="socialContext"]')].some((context) => {
        const embed = context.closest(REPOST_EMBEDDED_CONTEXT_SELECTOR);
        if (context.closest('article') !== article || (embed && article.contains(embed))) return false;
        const label = (context.textContent || '').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
        return REPOST_SOCIAL_LABEL_RE.test(label);
      });
    } else if (isTimelinePost && newHost) {
      // 新版 X 的转帖提示位于 <article> 首个子节点（主内容 flex 行之前）或 [role="article"] 顶部。
      const headerCandidates = [article.firstElementChild];
      for (const candidate of headerCandidates) {
        if (!candidate || candidate.querySelector('[id$="-text"], [id$="-counts"], [role="group"]')) continue;
        const label = (candidate.textContent || '').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
        if (label && label.length <= 80 && REPOST_SOCIAL_LABEL_RE.test(label)) {
          hasRepostContext = true;
          break;
        }
      }
    }
    (newHost || article).classList.toggle('BetterX-repost-hidden', Boolean(hasRepostContext));
  }

  function syncRepostHidingRoot() {
    if (state.settings.hideReposts && isMediaLightboxRoute()) return;
    const hideTimelineReposts = state.settings.hideReposts && !extractStatusIdFromUrl(location.pathname);
    document.documentElement?.classList?.toggle('BetterX-hide-reposts', Boolean(hideTimelineReposts));
  }

  function applyRepostHiding() {
    syncRepostHidingRoot();
    if (state.settings.hideReposts) getArticlesFromScope().forEach(updateRepostHiding);
  }
