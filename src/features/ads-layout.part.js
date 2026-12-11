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
  const LAYOUT_STRUCTURE_SELECTOR = 'main, header[role="banner"], [data-testid="primaryColumn"], aside, nav:not(.BetterX-media-grid)';
  const LAYOUT_STRUCTURE_CLASSES = [
    'BetterX-layout-primary', 'BetterX-layout-row', 'BetterX-layout-main',
    'BetterX-layout-shell', 'BetterX-layout-left-width-target',
    'BetterX-layout-left-col', 'BetterX-layout-sidebar', 'BetterX-layout-outer-grid',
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
    const isVisible = (el) => {
      const rect = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && css.display !== 'none' && css.visibility !== 'hidden';
    };
    const primaryCandidates = [...document.querySelectorAll('main [data-testid="primaryColumn"]')];
    const legacyPrimary = primaryCandidates.find(isVisible) || primaryCandidates[0] || null;
    if (legacyPrimary) {
      const main = legacyPrimary.closest('main');
      const row = legacyPrimary.parentElement;
      // X 旧版结构中，真正随导航栏改变宽度的是 header 下第二层 div。
      const leftWidthTarget = document.querySelector('header[role="banner"] > div > div')
        || document.querySelector('header[role="banner"] > div:first-child');
      return {
        primary: legacyPrimary, main, row, leftWidthTarget,
        leftCol: null, sidebar: null, outerGrid: null, appFrame: null, isNewLayout: false,
      };
    }

    // X 新版 Tailwind/语义化 DOM：无 primaryColumn / header[role="banner"] / sidebarColumn，
    // 主列即 <main>，右侧栏为同级 <aside>，左侧栏位于外层 grid 的前一列。
    const mainCandidates = [...document.querySelectorAll('main')];
    const main = mainCandidates.find(isVisible) || mainCandidates[0] || null;
    const row = main ? main.parentElement : null;
    const sidebar = row ? [...row.children].find((el) => el !== main && el.tagName === 'ASIDE') || null : null;
    const outerGrid = row ? row.parentElement : null;
    const leftCol = outerGrid
      ? [...outerGrid.children].find((el) => el !== row && el.querySelector('nav')) || null
      : null;
    const leftWidthTarget = leftCol?.firstElementChild || null;
    const appFrame = outerGrid?.parentElement && outerGrid.parentElement !== document.body
      ? outerGrid.parentElement
      : null;
    return {
      primary: main, main, row, leftWidthTarget,
      leftCol, sidebar, outerGrid, appFrame, isNewLayout: Boolean(main),
    };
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
    const { primary, main, row, leftWidthTarget, leftCol, sidebar, outerGrid, appFrame, isNewLayout } = elements;
    if (primary) primary.classList.add('BetterX-layout-primary');
    if (row) row.classList.add('BetterX-layout-row');
    if (main) main.classList.add('BetterX-layout-main');
    if (isNewLayout) {
      if (leftCol) leftCol.classList.add('BetterX-layout-left-col');
      if (leftWidthTarget) leftWidthTarget.classList.add('BetterX-layout-left-width-target');
      if (sidebar) sidebar.classList.add('BetterX-layout-sidebar');
      if (outerGrid) outerGrid.classList.add('BetterX-layout-outer-grid');
      if (appFrame && (expandCenter || manualWidth)) appFrame.classList.add('BetterX-layout-shell');
      return;
    }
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
    const sidebarHidden = '.BetterX-whatsnew-hidden, .BetterX-who-to-follow-hidden, .BetterX-layout-clean-hidden, .BetterX-ad-hidden, .BetterX-nfl-hidden';
    const visibleSidebarWidget = `:is(section, nav, [role="region"], [data-testid="super-upsell-UpsellCardRenderProperties"]):not(${sidebarHidden}, :is(${sidebarHidden}) *)`;
    const collapseEmptySidebarCss = `
            .BetterX-layout-outer-grid > .BetterX-layout-row:has(> .BetterX-layout-sidebar):not(:has(> .BetterX-layout-sidebar ${visibleSidebarWidget})) {
              grid-template-columns: minmax(0, 1fr) 0px !important;
              & > .BetterX-layout-sidebar {
                width: 0 !important; min-width: 0 !important; max-width: 0 !important;
                overflow-x: clip !important;
                & > div:not(:has(> div > form[role="search"])),
                & > div > div:not(:has(> div > form[role="search"])) {
                  width: 0 !important; min-width: 0 !important; padding: 0 !important;
                }
              }
            }`;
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
        @media (min-width: 1024px) {
          main:has(~ aside form[role="search"]) {
            anchor-name: --BetterX-search-primary;
            padding-top: 60px !important;
            & header.sticky, & .x-page-header-surface { top: 60px !important; }
          }
          main ~ aside:has(form[role="search"]) { z-index: 2 !important; }
          main ~ aside div:has(> div > form[role="search"]) {
            position: fixed !important;
            position-anchor: --BetterX-search-primary;
            top: 0 !important; bottom: auto !important;
            left: calc(anchor(left) + 1px) !important; right: max(0px, calc(anchor(right) + 1px)) !important;
            width: auto !important; margin: 0 !important;
            height: 60px !important; min-width: 0 !important; max-width: none !important;
            box-sizing: border-box !important; padding: 10px 16px !important;
            display: flex !important; align-items: center !important; justify-content: flex-start !important;
            overflow: visible !important; z-index: 100 !important;
            &::before {
              left: 0 !important; right: 0 !important; top: 0 !important; bottom: 0 !important;
              mask: none !important; -webkit-mask: none !important;
            }
            & > div:has(form[role="search"]) {
              width: min(420px, 100%) !important;
              min-width: 0 !important; flex: 0 1 auto !important;
            }
          }
        }
      }
    `);
    if (state.settings.foldLongPosts) rules.push(`
      .BetterX-long-clipped { max-height: calc(100dvh - 40px) !important; overflow: clip !important; }
      .BetterX-long-clipped > article { flex-shrink: 0 !important; }
      .BetterX-long-toggle {
        position: relative; z-index: 2;
        display: block; box-sizing: border-box; width: 100%; height: 40px; margin: 0;
        padding: 0 16px; border: 0; background: transparent; color: inherit;
        font: inherit; font-size: 14px; font-weight: 600; text-align: start; cursor: pointer;
      }
      .BetterX-long-toggle::after { content: attr(aria-label); }
      .BetterX-long-toggle:is(:hover, :focus-visible) { text-decoration: underline; }
    `);
    if (state.settings.layoutMasonry) rules.push(`
      .BetterX-waterfall > [data-testid="cellInnerDiv"],
      .BetterX-waterfall > li {
        left: 0 !important;
        height: var(--bx-row-height, auto) !important;
        overflow: visible !important;
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"]:has(article[data-testid="tweet"]),
      .BetterX-waterfall > li.BetterX-waterfall-card {
        width: calc(50% - 6px) !important;
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"].BetterX-waterfall-right,
      .BetterX-waterfall > li.BetterX-waterfall-right {
        left: calc(50% + 6px) !important;
      }
      @supports (height: calc-size(max-content, round(up, size, 1px) * .5 + 6px)) {
        .BetterX-waterfall > [data-testid="cellInnerDiv"],
        .BetterX-waterfall > li {
          height: calc-size(max-content, size + var(--bx-clear, 0px)) !important;
        }
        .BetterX-waterfall > [data-testid="cellInnerDiv"]:has(article[data-testid="tweet"]),
        .BetterX-waterfall > li.BetterX-waterfall-card {
          height: calc-size(max-content, round(up, size, 1px) * .5 + 6px) !important;
        }
      }
      .BetterX-waterfall > [data-testid="cellInnerDiv"] > div,
      .BetterX-waterfall > li > div,
      .BetterX-waterfall > li > .BetterX-long-toggle {
        flex: none !important; translate: 0 var(--bx-lane-y, 0px);
      }
      .BetterX-waterfall > li.BetterX-waterfall-empty,
      .BetterX-waterfall > [data-testid="cellInnerDiv"].BetterX-waterfall-empty,
      html.BetterX-hide-reposts .BetterX-waterfall > li:has(> [role="article"].BetterX-repost-hidden),
      html.BetterX-hide-reposts .BetterX-waterfall > [data-testid="cellInnerDiv"]:has(article.BetterX-repost-hidden),
      .BetterX-waterfall > li:has(> [role="article"].BetterX-adult-spam-hidden),
      .BetterX-waterfall > li:has(.BetterX-ad-hidden, .BetterX-ad-collapsed) {
        height: 0 !important; min-height: 0 !important;
      }
      .BetterX-waterfall article[data-testid="tweet"],
      .BetterX-waterfall > li.BetterX-waterfall-card > [role="article"] {
        border-radius: 14px; outline: 1px solid color-mix(in srgb, currentColor 18%, transparent);
        outline-offset: -1px;
      }
      .BetterX-waterfall > li.BetterX-waterfall-card:has(> .BetterX-long-toggle) > [role="article"] {
        border-bottom-left-radius: 0; border-bottom-right-radius: 0;
      }
      .BetterX-waterfall > li.BetterX-waterfall-card > .BetterX-long-toggle {
        border-radius: 0 0 14px 14px;
        outline: 1px solid color-mix(in srgb, currentColor 18%, transparent);
        outline-offset: -1px;
        background: color-mix(in srgb, currentColor 4%, transparent);
      }
    `);

    if (hideLeftbar) rules.push(`
      header[role="banner"], .BetterX-layout-left-col { display: none !important; }
      .BetterX-layout-outer-grid { grid-template-columns: minmax(0, 1fr) !important; }
      .BetterX-layout-outer-grid > .BetterX-layout-row { grid-column: 1 / -1 !important; }
    `);
    if (hideSidebar) rules.push(`
      [data-testid="sidebarColumn"], .BetterX-layout-sidebar { display: none !important; }
      .BetterX-layout-outer-grid > .BetterX-layout-row { grid-template-columns: minmax(0, 1fr) !important; }
    `);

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
        .BetterX-layout-left-col {
          box-sizing: border-box !important;
          width: ${leftbarWidth}px !important;
          min-width: ${leftbarWidth}px !important;
          max-width: ${leftbarWidth}px !important;
        }
        .BetterX-layout-left-col > .BetterX-layout-left-width-target {
          ${leftbarWidth <= 120
            ? '--x-sidebar-expanded: 0 !important; --x-sidebar-open: 0 !important; --x-sidebar-wide: 0 !important;'
            : '--x-sidebar-wide: 1 !important; --x-sidebar-open: 1 !important;'}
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
      if (leftbarWidth > 120 && leftbarWidth <= 190) {
        rules.push(`
          @media (min-width: 500px) {
            .BetterX-layout-left-width-target nav a,
            .BetterX-layout-left-width-target nav button {
              padding-inline: 10px !important; gap: 10px !important;
            }
          }
        `);
      }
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
          --x-main-column-width: 100% !important;
          --x-timeline-max-width: none !important;
        }
        .BetterX-layout-outer-grid {
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          justify-content: stretch !important;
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
        main.BetterX-layout-primary {
          width: 100% !important; max-width: none !important; min-width: 0 !important;
          --x-main-column-width: 100% !important; --x-timeline-max-width: none !important;
        }
        main.BetterX-layout-primary [class*="max-w-[var(--x-timeline-max-width"] {
          max-width: none !important;
        }
      `);
      if (hideSidebar && !hideLeftbar) {
        rules.push(`
          /* 右栏消失后让“左栏 + 主列”从视口左边开始，避免外层居中布局留下大块空白。 */
          .BetterX-layout-shell {
            justify-content: flex-start !important;
            align-items: flex-start !important;
          }
          @media (min-width: 640px) {
            .BetterX-layout-outer-grid {
              grid-template-columns: auto minmax(0, 1fr) !important;
            }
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
      } else if (hideLeftbar && !hideSidebar) {
        rules.push(`
          .BetterX-layout-outer-grid > .BetterX-layout-row {
            grid-template-columns: minmax(0, 1fr) !important;
          }
          @media (min-width: 1024px) {
            .BetterX-layout-outer-grid > .BetterX-layout-row {
              grid-template-columns: minmax(0, 1fr) minmax(280px, 424px) !important;
            }${collapseEmptySidebarCss}
          }
        `);
      }
    } else if (!autoWidth) {
      rules.push(`
        .BetterX-layout-shell {
          width: 100% !important;
          max-width: min(100%, ${leftbarWidth + timelineWidth + 424}px) !important;
          min-width: 0 !important;
          --x-main-column-width: min(${timelineWidth}px, 100%) !important;
          --x-timeline-max-width: min(${timelineWidth}px, 100%) !important;
        }
        @media (min-width: 1024px) {
          .BetterX-layout-shell:has(.BetterX-layout-sidebar):not(:has(.BetterX-layout-sidebar ${visibleSidebarWidget})) {
            max-width: min(100%, ${leftbarWidth + timelineWidth}px) !important;
          }
        }
        .BetterX-layout-outer-grid {
          width: 100% !important; max-width: 100% !important; min-width: 0 !important;
          grid-template-columns: minmax(0, 1fr) !important;
        }
        @media (min-width: 640px) {
          .BetterX-layout-outer-grid {
            grid-template-columns: auto minmax(0, 1fr) !important;
          }
        }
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
        .BetterX-layout-outer-grid > .BetterX-layout-row {
          grid-template-columns: minmax(0, 1fr) !important;
        }
        @media (min-width: 1024px) {
          .BetterX-layout-outer-grid > .BetterX-layout-row {
            grid-template-columns: minmax(0, ${timelineWidth}px) minmax(0, 1fr) !important;
          }${collapseEmptySidebarCss}
        }
        .BetterX-layout-sidebar {
          box-sizing: border-box !important;
          width: 100% !important; min-width: 0 !important; max-width: 424px !important;
          overflow-x: clip !important;
        }
        .BetterX-layout-primary {
          width: auto !important; max-width: ${timelineWidth}px !important; min-width: 0 !important;
          flex: 1 1 ${timelineWidth}px !important; margin-inline: auto !important;
        }
        main.BetterX-layout-primary {
          width: 100% !important; max-width: min(${timelineWidth}px, 100%) !important; min-width: 0 !important;
          margin-inline: auto !important;
        }
        main.BetterX-layout-primary [class*="max-w-[var(--x-timeline-max-width"] {
          max-width: min(${timelineWidth}px, 100%) !important;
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
        [data-testid="chat-drawer-root"], [data-testid="GrokDrawer"], [data-slot="xds-dock-window"] {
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
    if (!root || root.closest?.('article, #BetterX-root')) return false;
    return !!(root.matches?.(LAYOUT_STRUCTURE_SELECTOR) || root.querySelector?.(LAYOUT_STRUCTURE_SELECTOR));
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
      getLayoutScopeElements(root, 'nav a[href]').forEach((link) => {
        if (link.closest('article, #BetterX-root')) return;
        const href = link.getAttribute('href') || '';
        const label = (link.textContent || link.getAttribute('aria-label') || '').trim();
        if (LAYOUT_NAV_LABELS.has(label)
            || /^\/i\/(?:premium|verified-orgs-signup|jf\/creators\/studio|monetization)(?:[/?#]|$)/i.test(href)) {
          link.classList.add('BetterX-layout-clean-hidden');
        }
      });
      getLayoutScopeElements(root, '[data-testid="super-upsell-UpsellCardRenderProperties"]')
        .forEach((el) => el.classList.add('BetterX-layout-clean-hidden'));
      getLayoutScopeElements(root, '[aria-label]').forEach((element) => {
        const label = (element.getAttribute('aria-label') || '').trim();
        if (LAYOUT_SUBSCRIBE_LABELS.has(label)
            || (element.matches('nav') && LAYOUT_FOOTER_LABELS.has(label))) {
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

  function applyLayoutEnhancements() {
    if (!document.documentElement) return;
    syncMediaLightboxRoot();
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
