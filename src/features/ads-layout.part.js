  // ── 界面简化与宽屏 ─────────────────────────────────────────────────
  // 参考 X/Twitter Clean-up & Wide Layout Display；改用可逆 CSS 和现有批处理观察器，
  // 不复制其无防抖的全页 MutationObserver，也不写入不可恢复的内联宽度。
  const LAYOUT_EXCLUDED_PATHS = ['/messages', '/settings'];
  const LAYOUT_NAV_LABELS = new Set([
    '书签', '書籤', 'Bookmarks', 'ブックマーク', '북마크',
    '工作机会', '工作機會', 'Careers', '求人', '채용 정보',
    '创作者工作室', '創作者工作室', 'Creator Studio', 'クリエイタースタジオ', '크리에이터 스튜디오',
    '社区', '社群', 'Communities', 'コミュニティ', '커뮤니티',
    '商业', '商業', 'Business', 'ビジネス', '비즈니스',
    'Premium', 'プレミアム', '认证组织', '認證組織', 'Verified Orgs', '認証済み組織', '인증된 조직',
    '营利', '營利', 'Monetization', '収益化', '수익 창출', '广告', '廣告', 'Ads', '広告', '광고',
  ]);
  const LAYOUT_SUBSCRIBE_LABELS = new Set([
    '订阅 Premium', '訂閱 Premium', 'Subscribe to Premium', 'プレミアムにサブスクライブ', 'Premium 구독하기',
  ]);
  const LAYOUT_FOOTER_LABELS = new Set(['页脚', '頁尾', 'Footer', 'フッター', '바닥글']);
  const LAYOUT_SHOW_MORE_LABELS = new Set(['显示更多', '顯示更多', 'Show more', 'さらに表示', '더 보기']);
  const LAYOUT_STRUCTURE_SELECTOR = 'main, header[role="banner"], [data-testid="primaryColumn"]';
  const LAYOUT_STRUCTURE_CLASSES = [
    'BetterX-layout-primary', 'BetterX-layout-row', 'BetterX-layout-main',
    'BetterX-layout-shell', 'BetterX-layout-left-width-target',
  ];
  const LAYOUT_DOM_CLASSES = [
    'BetterX-layout-clean-hidden', 'BetterX-layout-showmore-hidden', ...LAYOUT_STRUCTURE_CLASSES,
  ];

  function layoutEnhancementsActive() {
    return !!state.settings.layoutEnabled
      && !LAYOUT_EXCLUDED_PATHS.some((path) => location.pathname.startsWith(path));
  }

  function ensureLayoutStyle() {
    let style = state.layoutStyleEl;
    if (!style || !style.isConnected) {
      style = document.getElementById('BetterX-layout-style') || document.createElement('style');
      style.id = 'BetterX-layout-style';
      if (!style.isConnected) (document.head || document.documentElement).appendChild(style);
      state.layoutStyleEl = style;
    }
    return style;
  }

  function clearLayoutClasses(classes) {
    const selector = classes.map((className) => `.${className}`).join(', ');
    document.querySelectorAll(selector).forEach((el) => el.classList.remove(...classes));
  }

  function clearLayoutDomClasses() { clearLayoutClasses(LAYOUT_DOM_CLASSES); }
  function clearLayoutStructureClasses() { clearLayoutClasses(LAYOUT_STRUCTURE_CLASSES); }

  function getLayoutElements() {
    const primaryCandidates = [...document.querySelectorAll('main [data-testid="primaryColumn"]')];
    const primary = primaryCandidates.find((el) => {
      const rect = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && css.display !== 'none' && css.visibility !== 'hidden';
    }) || primaryCandidates[0] || null;
    const main = primary ? primary.closest('main') : [...document.querySelectorAll('main[role="main"]')].find((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).display !== 'none';
    }) || null;
    const row = primary ? primary.parentElement : null;
    // X 当前结构中，真正随导航栏改变宽度的是 header 下第二层 div。
    const leftWidthTarget = document.querySelector('header[role="banner"] > div > div')
      || document.querySelector('header[role="banner"] > div:first-child');
    return { primary, main, row, leftWidthTarget };
  }

  function updateDetectedLayoutWidthInputs() {
    if (state.settings.layoutAutoWidth === false) return;
    if (state.timelineWidthEl && document.activeElement !== state.timelineWidthEl && state.detectedTimelineWidth) {
      state.timelineWidthEl.value = String(state.detectedTimelineWidth);
    }
    if (state.leftbarWidthEl && document.activeElement !== state.leftbarWidthEl && state.detectedLeftbarWidth) {
      state.leftbarWidthEl.value = String(state.detectedLeftbarWidth);
    }
  }

  function detectNativeLayoutWidths(elements) {
    const { primary, leftWidthTarget } = elements;
    // 结构类已经生效时保留首次读到的原生值，避免把“填满后”的宽度误认为原生宽度。
    if (primary && !primary.classList.contains('BetterX-layout-primary')) {
      const width = Math.round(primary.getBoundingClientRect().width);
      if (width >= 300 && width <= 3000) state.detectedTimelineWidth = width;
    }
    if (leftWidthTarget && !leftWidthTarget.classList.contains('BetterX-layout-left-width-target')) {
      const width = Math.round(leftWidthTarget.getBoundingClientRect().width);
      if (width >= 120 && width <= 600) state.detectedLeftbarWidth = width;
    }
    updateDetectedLayoutWidthInputs();
  }

  function bindLayoutStructureClasses(elements, needsStructure, expandCenter, manualWidth) {
    clearLayoutStructureClasses();
    if (!needsStructure) return;
    const { primary, main, row, leftWidthTarget } = elements;
    if (primary) primary.classList.add('BetterX-layout-primary');
    if (row) row.classList.add('BetterX-layout-row');
    if (main) main.classList.add('BetterX-layout-main');
    if (manualWidth && leftWidthTarget) leftWidthTarget.classList.add('BetterX-layout-left-width-target');
    if (expandCenter && main) {
      // 隐藏任意侧栏后，从主列同级行一直贯通到 #react-root，释放剩余空间的宽度限制。
      let ancestor = row ? row.parentElement : main.parentElement;
      while (ancestor && ancestor !== document.body) {
        if (ancestor !== main) ancestor.classList.add('BetterX-layout-shell');
        if (ancestor.id === 'react-root') break;
        ancestor = ancestor.parentElement;
      }
    }
  }

  function buildLayoutCss(options) {
    const {
      autoWidth, timelineWidth, leftbarWidth, effectiveLeftbarWidth,
      hideLeftbar, hideSidebar, expandCenter,
    } = options;
    const rules = [
      '.BetterX-layout-clean-hidden, .BetterX-layout-showmore-hidden { display: none !important; }',
    ];
    if (!hideSidebar) rules.push(`
      @supports (left: anchor(left)) {
        [data-testid="primaryColumn"]:has(~ [data-testid="sidebarColumn"] .r-1xcajam.r-ipm5af form[role="search"]) {
          anchor-name: --BetterX-search-primary;
          padding-top: 60px !important;
          & > div.r-gtdqiz, & > div > div.r-gtdqiz { top: 60px !important; }
        }
        [data-testid="primaryColumn"] ~ [data-testid="sidebarColumn"]:has(form[role="search"]) { z-index: 2 !important; }
        [data-testid="primaryColumn"] ~ [data-testid="sidebarColumn"] .r-1xcajam.r-ipm5af:has(form[role="search"]) {
          position: fixed !important;
          position-anchor: --BetterX-search-primary;
          top: 0 !important; bottom: auto !important;
          left: anchor(left) !important; right: max(0px, anchor(right)) !important;
          width: auto !important; margin-inline: 0 !important;
          height: 60px !important; min-width: 0 !important; max-width: none !important;
          box-sizing: border-box !important; padding: 8px 16px !important;
          justify-content: flex-start !important; z-index: 100 !important;
          & > div {
            width: min(420px, 100%) !important;
            min-width: 0 !important; flex: 0 1 auto !important;
          }
        }
      }
    `);
    if (state.settings.foldLongPosts) rules.push(`
      .BetterX-long-clipped { max-height: calc(100dvh - 40px) !important; overflow: clip !important; }
      .BetterX-long-clipped > article { flex-shrink: 0 !important; }
      .BetterX-long-toggle {
        display: block; box-sizing: border-box; width: 100%; height: 40px; margin: 0;
        padding: 0 16px; border: 0; background: transparent; color: inherit;
        font: inherit; font-size: 14px; font-weight: 600; text-align: start; cursor: pointer;
      }
      .BetterX-long-toggle::after { content: attr(aria-label); }
      .BetterX-long-toggle:is(:hover, :focus-visible) { text-decoration: underline; }
    `);
    if (state.settings.layoutMasonry) rules.push(`
      .BetterX-waterfall > [data-testid="cellInnerDiv"] {
        left: 0 !important;
        height: var(--bx-row-height, auto) !important;
        overflow: visible !important;
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"]:has(article[data-testid="tweet"]) {
        width: calc(50% - 6px) !important;
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"].BetterX-waterfall-right {
        left: calc(50% + 6px) !important;
      }
      @supports (height: calc-size(max-content, round(up, size, 1px) * .5 + 6px)) {
        .BetterX-waterfall > [data-testid="cellInnerDiv"] {
          height: calc-size(max-content, size + var(--bx-clear, 0px)) !important;
        }
        .BetterX-waterfall > [data-testid="cellInnerDiv"]:has(article[data-testid="tweet"]) {
          height: calc-size(max-content, round(up, size, 1px) * .5 + 6px) !important;
        }
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"] > div {
        flex: none !important; translate: 0 var(--bx-lane-y, 0px);
      }
      .BetterX-waterfall article[data-testid="tweet"] {
        border-radius: 14px; outline: 1px solid color-mix(in srgb, currentColor 18%, transparent);
        outline-offset: -1px;
      }
    `);

    if (hideLeftbar) rules.push('header[role="banner"] { display: none !important; }');
    if (hideSidebar) rules.push('[data-testid="sidebarColumn"] { display: none !important; }');

    // X 新版布局中只改 header 内层 div 不一定会释放左栏占位；手动模式同时约束外层 header。
    // 仅在 >=500px 桌面/平板视口生效，避免手机窄屏被桌面左栏宽度侵占空间。
    if (!autoWidth && !hideLeftbar) {
      rules.push(`
        @media (min-width: 500px) {
        header[role="banner"] {
          box-sizing: border-box !important;
          width: ${leftbarWidth}px !important;
          min-width: ${leftbarWidth}px !important;
          max-width: ${leftbarWidth}px !important;
          flex: 0 0 ${leftbarWidth}px !important;
        }
        header[role="banner"] > div,
        header[role="banner"] > div > div,
        .BetterX-layout-left-width-target {
          box-sizing: border-box !important;
          width: ${leftbarWidth}px !important;
          min-width: 0 !important;
          max-width: ${leftbarWidth}px !important;
        }
        .BetterX-layout-left-width-target > div,
        .BetterX-layout-left-width-target > div > div {
          box-sizing: border-box !important;
          width: 100% !important; min-width: 0 !important; max-width: 100% !important;
        }
        header[role="banner"] nav[role="navigation"],
        header[role="banner"] nav[role="navigation"] a[role="link"],
        header[role="banner"] nav[role="navigation"] [data-testid="AppTabBar_More_Menu"],
        header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"],
        header[role="banner"] [data-testid="SideNav_NewTweet_Button"] {
          box-sizing: border-box !important;
          min-width: 0 !important; max-width: 100% !important;
        }
        header[role="banner"] nav[role="navigation"] div[dir="ltr"] {
          min-width: 0 !important; flex-shrink: 1 !important;
          overflow: hidden !important; text-overflow: ellipsis !important;
        }
        header[role="banner"] [data-testid="SideNav_NewTweet_Button"] {
          width: 100% !important;
          padding-inline: min(32px, 10%) !important;
        }
        /* 手动宽度不沿用 X 按原生布局计算的标签高度动画。 */
        header[role="banner"] [data-testid="SideNav_NewTweet_Button"] > div[dir="ltr"] > div > span > div {
          height: auto !important; opacity: 1 !important;
        }
        }
      `);
      if (leftbarWidth <= 120) {
        rules.push(`
          @media (min-width: 500px) {
          /* 窄左栏使用图标模式；发帖按钮的图标不依赖 X 的视口断点。 */
          .BetterX-layout-left-width-target > div {
            padding-inline: 0 !important;
          }
          .BetterX-layout-left-width-target > div > div,
          header[role="banner"] nav[role="navigation"],
          header[role="banner"] div:has(> [data-testid="SideNav_NewTweet_Button"]) {
            align-items: center !important;
          }
          header[role="banner"] div:has(> [data-testid="SideNav_NewTweet_Button"]) {
            width: 100% !important;
          }
          header[role="banner"] nav[role="navigation"] a[role="link"] div[dir="ltr"],
          header[role="banner"] nav[role="navigation"] [data-testid="AppTabBar_More_Menu"] div[dir="ltr"],
          header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"] > div:not(:first-child),
          header[role="banner"] [data-testid="SideNav_NewTweet_Button"] span,
          header[role="banner"] [data-testid="SideNav_NewTweet_Button"] svg {
            display: none !important;
          }
          header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"],
          header[role="banner"] [data-testid="SideNav_NewTweet_Button"] {
            width: min(52px, 100%) !important;
            padding-inline: 0 !important; align-self: center !important;
            align-items: center !important; justify-content: center !important;
          }
          header[role="banner"] [data-testid="SideNav_NewTweet_Button"] > div[dir="ltr"]::before {
            content: "";
            width: 24px; height: 24px; flex: 0 0 24px;
            background-color: currentColor;
            mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z'/%3E%3C/svg%3E") center / contain no-repeat;
          }
          }
        `);
      }
    }

    if (expandCenter) {
      rules.push(`
        .BetterX-layout-shell {
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          margin-inline: 0 !important;
        }
        .BetterX-layout-main {
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          flex: 1 1 0% !important; margin-inline: auto !important;
        }
        .BetterX-layout-row {
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          margin-inline: auto !important;
        }
        .BetterX-layout-primary {
          width: auto !important; max-width: none !important; min-width: 0 !important;
          flex: 1 1 0% !important; margin-inline: 0 !important;
        }
      `);
      if (hideSidebar && !hideLeftbar) {
        rules.push(`
          /* 右栏消失后让“左栏 + 主列”从视口左边开始，避免外层居中布局留下大块空白。 */
          .BetterX-layout-shell {
            justify-content: flex-start !important;
            align-items: flex-start !important;
          }
          @media (min-width: 500px) {
            header[role="banner"] {
              box-sizing: border-box !important;
              width: ${effectiveLeftbarWidth}px !important;
              min-width: ${effectiveLeftbarWidth}px !important;
              max-width: ${effectiveLeftbarWidth}px !important;
              flex: 0 0 ${effectiveLeftbarWidth}px !important;
            }
          }
        `);
      }
    } else if (!autoWidth) {
      rules.push(`
        .BetterX-layout-main {
          width: 100% !important; max-width: 100% !important; min-width: 0 !important;
          flex: 1 1 0% !important;
        }
        .BetterX-layout-main > div {
          width: 100% !important; max-width: 100% !important; min-width: 0 !important;
        }
        .BetterX-layout-row {
          width: 100% !important; max-width: 100% !important; min-width: 0 !important;
          justify-content: center !important; margin-inline: auto !important;
        }
        .BetterX-layout-primary {
          width: auto !important; max-width: ${timelineWidth}px !important; min-width: 0 !important;
          flex: 1 1 ${timelineWidth}px !important; margin-inline: auto !important;
        }
        @media (min-width: 500px) {
          .BetterX-layout-left-width-target { width: ${leftbarWidth}px !important; }
        }
      `);
    }
    if (expandCenter || !autoWidth) {
      rules.push(`
        .BetterX-layout-primary > div,
        .BetterX-layout-primary > div > div,
        .BetterX-layout-primary .r-1ye8kvj,
        .BetterX-layout-primary [data-testid="cellInnerDiv"],
        .BetterX-layout-primary [data-testid="cellInnerDiv"] > div,
        .BetterX-layout-primary [data-testid="cellInnerDiv"] article,
        .BetterX-layout-primary [data-testid="cellInnerDiv"] article > div {
          box-sizing: border-box !important;
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          margin-inline: 0 !important;
        }
      `);
    }

    if (state.settings.layoutHideMessageGrok !== false) {
      rules.push(`
        [data-testid="chat-drawer-root"], [data-testid="GrokDrawer"] {
          opacity: 0 !important; pointer-events: none !important;
          visibility: hidden !important; position: fixed !important;
          left: 0 !important; top: 0 !important;
          width: 0 !important; height: 0 !important;
          max-width: 0 !important; max-height: 0 !important;
          overflow: hidden !important;
        }
      `);
    }
    return rules.join('\n');
  }

  function getLayoutScopeElements(root, selector) {
    const scope = root && root.querySelectorAll ? root : document;
    const elements = new Set(scope.querySelectorAll(selector));
    if (scope.matches && scope.matches(selector)) elements.add(scope);
    const ancestor = scope.closest && scope.closest(selector);
    if (ancestor) elements.add(ancestor);
    return elements;
  }

  function layoutRootAffectsStructure(root) {
    return !!(root && (root.matches?.(LAYOUT_STRUCTURE_SELECTOR) || root.querySelector?.(LAYOUT_STRUCTURE_SELECTOR)));
  }

  function applyLayoutDomCleanup(root = document) {
    getLayoutScopeElements(root, '.BetterX-layout-clean-hidden, .BetterX-layout-showmore-hidden')
      .forEach((el) => el.classList.remove('BetterX-layout-clean-hidden', 'BetterX-layout-showmore-hidden'));
    if (state.settings.layoutCleanNavigation !== false) {
      getLayoutScopeElements(root, 'nav[role="navigation"] div[dir="ltr"]').forEach((item) => {
        const label = (item.textContent || '').trim();
        if (!LAYOUT_NAV_LABELS.has(label)) return;
        const target = item.closest('a, div[role="link"]');
        if (target) target.classList.add('BetterX-layout-clean-hidden');
      });
      getLayoutScopeElements(root, '[data-testid="super-upsell-UpsellCardRenderProperties"]')
        .forEach((el) => el.classList.add('BetterX-layout-clean-hidden'));
      getLayoutScopeElements(root, '[aria-label]').forEach((element) => {
        const label = (element.getAttribute('aria-label') || '').trim();
        if (LAYOUT_SUBSCRIBE_LABELS.has(label)
            || (element.matches('nav[role="navigation"]') && LAYOUT_FOOTER_LABELS.has(label))) {
          element.classList.add('BetterX-layout-clean-hidden');
        }
      });
    }
    if (state.settings.layoutHideShowMore && !state.settings.autoExpandPostText) {
      getLayoutScopeElements(root, 'article a[role="link"]').forEach((link) => {
        if (LAYOUT_SHOW_MORE_LABELS.has((link.textContent || '').trim())) link.classList.add('BetterX-layout-showmore-hidden');
      });
    }
  }

  // X virtualizes rows using their measured heights. Each card contributes half its
  // height to the native scroll range; its content is shifted to the shorter lane.
  // Full-width timeline notices reunite the lanes without moving React-owned nodes.
  const WATERFALL_EXCLUDED_PATH_RE = /(?:\/status\/|^\/(?:compose|notifications|explore)(?:\/|$)|^\/i\/(?:connect_people|trends)(?:\/|$)|^\/i\/lists\/?$|^\/(?!i\/)[^/]+\/lists(?:\/|$)|\/(?:media|followers|following|verified_followers|followers_you_follow|subscribers|members)(?:\/|$))/i;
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
    const active = state.settings.layoutMasonry && layoutEnhancementsActive()
      && !isWaterfallExcludedRoute();
    if (active && waterfall?.list.isConnected && (!primary || primary.contains(waterfall.list))) return;
    if (waterfall) { waterfall.dispose(); waterfall = null; }
    if (!active) return;
    primary ||= document.querySelector('main [data-testid="primaryColumn"]');
    const cell = primary?.querySelector('section[role="region"] [data-testid="cellInnerDiv"] article[data-testid="tweet"]')?.closest('[data-testid="cellInnerDiv"]');
    if (!cell) return;
    waterfallDesktop ||= typeof matchMedia === 'function' ? matchMedia('(min-width: 760px)') : { matches: true, addEventListener() {}, removeEventListener() {} };
    const list = cell.parentElement;
    const live = new Map();
    const checkpoints = new Map(); // Only numbers and post IDs; never retain recycled DOM.
    const intrinsic = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      && CSS.supports('height: calc-size(max-content, round(up, size, 1px) * .5 + 6px)');
    let frame = 0, enabled = false, listWidth = 0;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    const sizes = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        if (entry.target === list) {
          listWidth = entry.contentRect.width;
          updateEnabled();
          continue;
        }
        const row = live.get(entry.target.parentElement);
        if (!row || row.body !== entry.target) continue;
        const height = Math.ceil(entry.borderBoxSize[0].blockSize);
        if (!row.card && height && row.body.querySelector('article[data-testid="tweet"]')) {
          row.card = true; row.span = undefined; changed = true;
        }
        if (height !== row.height) { row.height = height; changed = true; }
      }
      if (changed) schedule();
    });
    function remove(node, row) {
      sizes.unobserve(row.body);
      node.classList.remove('BetterX-waterfall-right');
      node.style.removeProperty('--bx-clear');
      if (!intrinsic) node.style.removeProperty('--bx-row-height');
      row.body.style.removeProperty('--bx-lane-y');
      live.delete(node);
    }
    function syncChildren() {
      for (const [node, row] of live) {
        if (node.parentElement !== list || node.firstElementChild !== row.body) remove(node, row);
      }
      for (const node of list.children) {
        if (live.has(node) || node.dataset.testid !== 'cellInnerDiv' || !node.firstElementChild) continue;
        const article = node.querySelector('article[data-testid="tweet"]');
        const id = article && (state.viewedArticleIds?.get(article) || extractStatusIdFromUrl(getStatusLink(article)));
        const row = { body: node.firstElementChild, card: !!article, id, height: 0, before: undefined };
        live.set(node, row);
        sizes.observe(row.body, { box: 'border-box' });
      }
      schedule();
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
        row.body.style.setProperty('--bx-lane-y', `${offset}px`);
        if (!row.card) node.style.setProperty('--bx-clear', `${offset}px`);
        const span = row.height + (row.card ? 12 : 0);
        if (!intrinsic) node.style.setProperty('--bx-row-height', `${row.card ? span / 2 : span + offset}px`);
        row.after = delta = row.card ? delta + (right ? -span : span) : 0;
      }
    }
    const children = new MutationObserver(syncChildren);
    function updateEnabled() {
      const next = waterfallDesktop.matches && listWidth >= 560;
      if (next === enabled) return;
      enabled = next;
      list.classList.toggle('BetterX-waterfall', enabled);
      if (enabled) { children.observe(list, { childList: true }); syncChildren(); }
      else { children.disconnect(); for (const [node, row] of live) remove(node, row); checkpoints.clear(); }
    }
    sizes.observe(list);
    waterfallDesktop.addEventListener('change', updateEnabled);
    waterfall = { list, dispose() {
      children.disconnect(); sizes.disconnect(); cancelAnimationFrame(frame);
      waterfallDesktop.removeEventListener('change', updateEnabled);
      list.classList.remove('BetterX-waterfall');
      for (const [node, row] of live) remove(node, row);
    } };
  }
  let longPostFeed = null;
  let longPostSequence = 0;
  function syncLongPostFeed(primary) {
    if (!state.settings.foldLongPosts || /\/status\/|^\/compose(?:\/|$)/.test(location.pathname)) primary = null;
    if (primary === longPostFeed?.primary) return;
    if (longPostFeed) { longPostFeed.dispose(); longPostFeed = null; }
    if (!primary) return;
    const rows = new Map(), expanded = new Set();
    let limit = window.innerHeight;
    const clearControl = (row) => {
      if (!row.button) return;
      cancelAnimationFrame(row.scrollFrame);
      row.button.remove(); row.button = null;
      row.holder.classList.remove('BetterX-long-clipped');
      row.holder.removeEventListener('focusin', row.focus);
      if (row.ownedId === row.holder.id) row.holder.removeAttribute('id');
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
      if (!id || !primary.contains(article) || !holder?.closest('[data-testid="cellInnerDiv"]')
          || holder.children.length !== 1 || article.closest('[role="dialog"]')) return;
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
    primary.querySelectorAll('article[data-testid="tweet"]').forEach((article) => {
      track(article, state.viewedArticleIds?.get(article) || extractStatusIdFromUrl(getStatusLink(article)));
    });
  }

  function applyLayoutEnhancements() {
    if (!document.documentElement) return;
    const style = ensureLayoutStyle();
    if (!layoutEnhancementsActive()) {
      style.textContent = '';
      syncWaterfall();
      syncLongPostFeed(null);
      clearLayoutDomClasses();
      return;
    }

    const autoWidth = state.settings.layoutAutoWidth !== false;
    const timelineWidth = clampInt(state.settings.timelineWidth, 100, 3000, DEFAULT_SETTINGS.timelineWidth);
    const leftbarWidth = clampInt(state.settings.leftbarWidth, 50, 500, DEFAULT_SETTINGS.leftbarWidth);
    const fillCenter = !!state.settings.layoutFillCenter;
    const hideLeftbar = fillCenter || !!state.settings.layoutHideLeftbar;
    const hideSidebar = fillCenter || !!state.settings.layoutHideSidebar;
    const expandCenter = hideLeftbar || hideSidebar;
    const needsStructure = expandCenter || !autoWidth;
    let elements = getLayoutElements();
    // 从手动宽度切回纯自动模式时，先同步撤销旧结构规则，再读取真正的原生尺寸。
    if (autoWidth && !needsStructure && elements.primary && elements.primary.classList.contains('BetterX-layout-primary')) {
      style.textContent = '';
      clearLayoutStructureClasses();
      elements = getLayoutElements();
    }
    if (autoWidth) detectNativeLayoutWidths(elements);
    const effectiveLeftbarWidth = autoWidth
      ? clampInt(state.detectedLeftbarWidth, 120, 600, leftbarWidth)
      : leftbarWidth;
    bindLayoutStructureClasses(elements, needsStructure, expandCenter, !autoWidth);
    const css = buildLayoutCss({
      autoWidth, timelineWidth, leftbarWidth, effectiveLeftbarWidth,
      hideLeftbar, hideSidebar, expandCenter,
    });
    if (style.textContent !== css) style.textContent = css;
    syncWaterfall(elements.primary);
    syncLongPostFeed(elements.primary);
    applyLayoutDomCleanup();
  }

  // ── 内容净化：黄推 / 成人引流机器人 ─────────────────────────────────
  // 只处理已经渲染的 DOM，不改写 XHR / Fetch 返回值，也不自动拉黑或举报账号。
