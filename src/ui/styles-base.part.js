  function addStyle(css) {
    if (typeof GM_addStyle !== 'undefined') { GM_addStyle(css); return; }
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  const BETTERX_STYLE_BASE = `
      #BetterX-root {
        position: fixed; display: flex; left: 16px; bottom: 16px; z-index: 2147483000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color-scheme: dark;
        --xv-panel-bg: #181c21;
        --xv-text: #f0f3f5;
        --xv-border: #39424b;
        --xv-chip-bg: #2a3139;
        --xv-input-bg: #22282f;
        --xv-muted: #adb9c3;
        --xv-item-bg: #1d2329;
        --xv-accent: #82c5ff;
        --bx-on-accent: #0e2439;
        --bx-soft: #1d2329;
        --bx-selected: #243d51;
        --bx-danger: #ff9da4;
      }
      #BetterX-root.BetterX-light {
        color-scheme: light;
        --xv-panel-bg: #fff;
        --xv-text: #17232c;
        --xv-border: #d6dfe5;
        --xv-chip-bg: #eef2f5;
        --xv-input-bg: #fff;
        --xv-muted: #52636f;
        --xv-item-bg: #fff;
        --xv-accent: #095f9d;
        --bx-on-accent: #fff;
        --bx-soft: #f6f8fa;
        --bx-selected: #e5f1fb;
        --bx-danger: #a52b3e;
      }
      #BetterX-badge {
        background: var(--xv-accent); color: var(--bx-on-accent, #fff); border: none; border-radius: 999px;
        padding: 10px 16px; font-size: 13px; font-weight: 700; cursor: pointer;
        box-shadow: 0 4px 16px rgba(0,0,0,0.35); touch-action: none; user-select: none;
      }
      #BetterX-badge:hover { filter: brightness(1.08); }
      #BetterX-root.BetterX-desktop-badge-hidden:not(.BetterX-mobile) #BetterX-badge {
        visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;
      }
      #BetterX-badge.mobile-mode {
        width: 52px; height: 52px; padding: 0; border-radius: 50%; font-size: 22px;
        display: flex; align-items: center; justify-content: center; position: relative;
      }
      .BetterX-mobile-icon {
        width: 42px; height: 42px; border-radius: 50%; object-fit: cover;
        border: 2px solid rgba(255,255,255,.72); box-shadow: 0 2px 8px rgba(0,0,0,.22);
        pointer-events: none; user-select: none; -webkit-user-drag: none;
      }
      #BetterX-badge.mobile-mode.desktop-icon-mode { width: 64px; height: 64px; }
      #BetterX-badge.mobile-mode.desktop-icon-mode .BetterX-mobile-icon { width: 54px; height: 54px; }
      #BetterX-badge.desktop-icon-mode { cursor: grab; }
      #BetterX-badge.desktop-icon-mode.is-dragging { cursor: grabbing; }
      #BetterX-badge.desktop-icon-mode .BetterX-mobile-icon-fallback { font-size: 30px; }
      .BetterX-mobile-icon-fallback { line-height: 1; }
      #BetterX-root.BetterX-mobile .BetterX-desktop-only-setting { display: none !important; }
      .BetterX-firefox-only-setting[hidden] { display: none !important; }
      .BetterX-mobile-only-setting { display: none !important; }
      #BetterX-root.BetterX-mobile label.BetterX-mobile-only-setting { display: flex !important; }
      #BetterX-root.BetterX-mobile div.BetterX-mobile-only-setting { display: block !important; }
      .BetterX-mobile-dot {
        position: absolute; top: -2px; right: -2px; background: #f4212e; color: #fff;
        min-width: 18px; height: 18px; border-radius: 999px; font-size: 11px; font-weight: 700;
        line-height: 18px; text-align: center; padding: 0 4px;
      }
      #BetterX-root.BetterX-mobile { left: auto; right: 16px; bottom: 84px; }
      #BetterX-root.BetterX-mobile #BetterX-badge {
        opacity: var(--xv-mobile-badge-opacity, 1);
        transition: opacity 170ms ease-out, filter .15s;
      }
      #BetterX-root.BetterX-mobile:not(.BetterX-mobile-badge-collapsed) #BetterX-badge {
        touch-action: manipulation;
      }
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed #BetterX-badge {
        width: 15px; height: 76px; min-height: 76px; padding: 0; border-radius: 999px 0 0 999px;
        background: #1d9bf0; box-shadow: -1px 2px 8px rgba(0,0,0,.2); opacity: .56 !important;
        position: relative; z-index: 2;
      }
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed #BetterX-badge::after {
        content: '‹'; display: block; color: rgba(255,255,255,.92); font-size: 16px; font-weight: 400; line-height: 1;
        transform: translateX(-1px);
      }
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed #BetterX-badge.is-mobile-dragging {
        opacity: .88 !important; transition: none; cursor: ns-resize;
      }
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed .BetterX-mobile-icon,
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed .BetterX-mobile-icon-fallback,
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed .BetterX-mobile-dot,
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-collapsed #BetterX-download-pill { display: none !important; }
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-inactive #BetterX-badge,
      #BetterX-root.BetterX-mobile.BetterX-mobile-badge-inactive #BetterX-download-pill { pointer-events: none; }

      /* X 2026 的多媒体正文轮播恢复为传统网格；类名仅由脚本加到含 2+ 项媒体的轮播。 */
      article .BetterX-media-grid-box {
        padding-bottom: 0 !important; height: auto !important; min-height: 0 !important;
      }
      article nav.BetterX-media-grid {
        position: relative !important; inset: auto !important; width: 100% !important;
        height: auto !important; overflow: visible !important;
      }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-prevButtonWrapper"],
      article nav.BetterX-media-grid [data-testid="ScrollSnap-nextButtonWrapper"] { display: none !important; }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-SwipeableList"] {
        width: 100% !important; height: auto !important; overflow: visible !important;
      }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] {
        display: grid !important; width: 100% !important; height: auto !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px;
        margin: 0 !important; padding: 0 !important; overflow: hidden !important;
        border-radius: 16px; scroll-snap-type: none !important;
      }
      article nav.BetterX-media-grid-count-2 [data-testid="ScrollSnap-List"] {
        grid-template-rows: minmax(0, 1fr); aspect-ratio: 16 / 9;
      }
      article nav.BetterX-media-grid-count-3 [data-testid="ScrollSnap-List"],
      article nav.BetterX-media-grid-count-4 [data-testid="ScrollSnap-List"] {
        grid-template-rows: repeat(2, minmax(0, 1fr)); aspect-ratio: 16 / 9;
      }
      article nav.BetterX-media-grid-count-3 [data-testid="ScrollSnap-List"] > [role="presentation"]:first-child {
        grid-row: span 2;
      }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [role="presentation"] {
        display: block !important; width: auto !important; min-width: 0 !important;
        height: 100% !important; margin: 0 !important; overflow: hidden !important;
        scroll-snap-align: none !important;
      }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [role="presentation"] > div,
      article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [role="presentation"] > div > div {
        width: 100% !important; height: 100% !important; min-height: 0 !important;
      }
      article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [role="presentation"] > div {
        aspect-ratio: auto !important;
      }
      html.BetterX-media-grid-enabled article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [data-betterx-media-grid-overflow] {
        position: relative !important;
      }
      html.BetterX-media-grid-enabled article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [data-betterx-media-grid-overflow] ~ [role="presentation"] {
        display: none !important;
      }
      html.BetterX-media-grid-enabled article nav.BetterX-media-grid [data-testid="ScrollSnap-List"] > [data-betterx-media-grid-overflow]::after {
        content: attr(data-betterx-media-grid-overflow);
        position: absolute; right: 8px; bottom: 8px; z-index: 2;
        padding: 3px 8px; border: 1px solid rgba(255, 255, 255, .24); border-radius: 999px;
        color: #fff; background: rgba(15, 20, 25, .72);
        font-size: 13px; line-height: 1.2; font-weight: 700; font-variant-numeric: tabular-nums;
        pointer-events: none; user-select: none;
      }

      #BetterX-download-pill {
        position: absolute; left: calc(100% + 8px); bottom: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        min-width: 42px; height: 36px;
        padding: 0 12px; border: 1px solid rgba(255,255,255,.16); border-radius: 999px;
        background: var(--xv-panel-bg); color: var(--xv-text); box-shadow: 0 4px 16px rgba(0,0,0,.28);
        font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer; backdrop-filter: blur(10px);
      }
      .BetterX-download-icon { display: block; width: 1em; height: 1em; flex: none; pointer-events: none; }
      .BetterX-download-pill-icon { font-size: 17px; line-height: 1; }
      .BetterX-download-pill-label { line-height: 1; }
      .BetterX-download-pill-count { display: none; }
      #BetterX-download-pill:hover { border-color: var(--xv-accent); }
      #BetterX-download-pill.is-progress {
        border-color: transparent;
        background: linear-gradient(var(--xv-panel-bg), var(--xv-panel-bg)) padding-box,
          conic-gradient(var(--xv-accent) var(--xv-download-progress, 0deg), var(--xv-border) 0) border-box;
      }
      #BetterX-root.BetterX-panel-right #BetterX-download-pill { left: auto; right: calc(100% + 8px); }
      #BetterX-download-popover {
        position: absolute; left: calc(100% + 8px); bottom: 44px; width: min(360px, calc(100vw - 32px));
        box-sizing: border-box; max-width: calc(100vw - 16px);
        max-height: min(420px, calc(100vh - 120px)); overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; padding: 10px;
        border: 1px solid var(--xv-border); border-radius: 14px; background: var(--xv-panel-bg); color: var(--xv-text);
        box-shadow: 0 12px 42px rgba(0,0,0,.42); backdrop-filter: blur(12px);
      }
      #BetterX-root.BetterX-panel-right #BetterX-download-popover { left: auto; right: calc(100% + 8px); }
      #BetterX-download-pill[hidden], #BetterX-download-popover[hidden],
      .BetterX-dl-cancel[hidden] { display: none !important; }
      .BetterX-download-popover-title { padding: 2px 4px 8px; font-size: 13px; font-weight: 800; }
      .BetterX-download-empty { padding: 14px 8px; color: var(--xv-muted); text-align: center; font-size: 12px; }
      .BetterX-download-task {
        display: flex; align-items: center; gap: 8px; min-width: 0; padding: 9px 8px; margin-top: 5px;
        border: 1px solid var(--xv-border); border-radius: 10px;
        background: linear-gradient(90deg, rgba(29,155,240,.14) var(--xv-task-progress, 0%), transparent 0), var(--xv-item-bg);
      }
      .BetterX-download-task-main { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 3px; }
      .BetterX-download-task-main strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
      .BetterX-download-task-main span { min-width: 0; overflow-wrap: anywhere; color: var(--xv-muted); font-size: 11px; }
      .BetterX-download-task-actions { display: flex; flex: 0 0 auto; gap: 4px; }
      .BetterX-download-task-actions button {
        padding: 4px 7px; border: 1px solid var(--xv-border); border-radius: 7px;
        background: var(--xv-chip-bg); color: var(--xv-text); font-size: 11px; cursor: pointer;
      }
      .BetterX-download-task-actions button:hover { border-color: var(--xv-accent); }

      #BetterX-root.BetterX-panel-right #BetterX-panel { left: auto; right: 0; }
      #BetterX-root.BetterX-mobile #BetterX-panel { position: fixed; right: 12px; left: auto; bottom: 84px; max-height: calc(100vh - 120px); }
      .BetterX-ad-hidden, .BetterX-ad-trend-hidden, .BetterX-nfl-hidden { display: none !important; }
      html.BetterX-hide-ads aside[role="complementary"]:has(> button[data-testid="grokBotOfferDismiss"]):has(> a[href*="/i/premium_sign_up"]) {
        display: none !important;
      }
      /* 新版时间线是绝对定位虚拟列表；折叠比 display:none 更稳妥，至少移除广告内容。 */
      .BetterX-ad-collapsed, .BetterX-ad-trend-collapsed {
        height: 0 !important; min-height: 0 !important; max-height: 0 !important;
        overflow: hidden !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
      }
      html.BetterX-hide-whatsnew .BetterX-whatsnew-hidden,
      html.BetterX-hide-who-to-follow .BetterX-who-to-follow-hidden,
      html.BetterX-hide-reposts article[data-testid="tweet"].BetterX-repost-hidden,
      html.BetterX-hide-reposts [role="article"].BetterX-repost-hidden,
      html.BetterX-hide-reposts article.BetterX-repost-hidden,
      html.BetterX-hide-money .BetterX-money-hidden,
      html.BetterX-hide-quick-compose main > div > div:has(> form textarea):not(:has(article)),
      html.BetterX-hide-quick-compose [data-testid="primaryColumn"] > div > div:has([data-testid="tweetTextarea_0"]):has([data-testid="tweetButtonInline"]):not(:has(article)) { display: none !important; }
      .BetterX-adult-spam-hidden { display: none !important; }
      div:has(> .BetterX-author-links) { overflow: visible !important; }
      .BetterX-author-links { display: inline-flex; align-self: center; flex: none; color-scheme: light; }
      body:has(#BetterX-root:not(.BetterX-light)) .BetterX-author-links { color-scheme: dark; }
      .BetterX-author-links > button {
        position: relative; display: grid; place-items: center; width: 18.75px; height: 20px;
        padding: 0; overflow: visible;
        border: 0; border-radius: 50%; background: transparent; cursor: pointer;
        color: var(--xv-author-links-color, light-dark(#536471, #71767b));
      }
      .BetterX-author-links > button::before {
        content: ''; position: absolute; top: 50%; left: 50%; translate: -50% -50%;
        width: calc(var(--xv-author-links-icon-size, 18.75px) + 16px); aspect-ratio: 1;
        border-radius: 50%; pointer-events: none;
      }
      .BetterX-author-links > button:is(:hover, :focus-visible) { color: rgb(29, 155, 240); }
      .BetterX-author-links > button:is(:hover, :focus-visible)::before {
        background: rgba(29, 155, 240, .1);
      }
      .BetterX-author-links > button svg { position: relative; width: var(--xv-author-links-icon-size, 18.75px); height: auto; }
      .BetterX-author-links-menu {
        position: fixed;
        position-area: block-end span-inline-start; justify-self: end;
        position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
        inset: auto; margin: 4px 0; padding: 4px; width: max-content;
        max-width: min(320px, calc(100vw - 16px)); max-height: min(50vh, 300px);
        box-sizing: border-box; overflow: auto; border: 0; border-radius: 12px;
        background: light-dark(#fff, #15181c); color: light-dark(#0f1419, #e7e9ea);
        box-shadow: 0 0 0 1px light-dark(rgba(0,0,0,.1), rgba(255,255,255,.18)), 0 6px 20px rgba(0,0,0,.24);
      }
      .BetterX-author-links-menu a {
        display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 8px; color: inherit;
        font-size: 14px; line-height: 1.4; text-decoration: none;
      }
      .BetterX-author-links-menu a > span:last-child {
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .BetterX-author-link-icon { display: inline-flex; width: 16px; height: 16px; flex: none; }
      .BetterX-author-link-icon > svg, .BetterX-author-link-icon > img { width: 100%; height: 100%; }
      .BetterX-author-links-menu a:hover, .BetterX-author-links-menu a:focus-visible {
        background: rgba(29,155,240,.12);
      }
      .BetterX-download-controls {
        display: inline-flex; align-items: center; justify-content: center; gap: 1px; flex: 0 0 auto;
      }
      .BetterX-download-controls.floating {
        position: absolute; top: 8px; right: 8px; z-index: 5; padding: 2px;
        border-radius: 999px; background: rgba(0,0,0,.62);
      }
      .BetterX-dl-btn, .BetterX-dl-cancel {
        display: inline-flex; align-items: center; justify-content: center;
        min-width: 34px; height: 34px; margin: 0; padding: 0 8px;
        border: none; background: transparent; color: rgb(83,100,113);
        font-size: 19px; font-weight: 700; line-height: 1; cursor: pointer; border-radius: 999px;
        transition: background .15s, color .15s, min-width .15s;
      }
      .BetterX-download-controls:not([data-download-state="idle"]) .BetterX-dl-btn { font-size: 12px; }
      .BetterX-dl-btn:hover { background: rgba(29,155,240,0.12); color: rgb(29,155,240); }
      .BetterX-dl-btn.is-progress {
        color: rgb(29,155,240);
        background: conic-gradient(rgba(29,155,240,.24) var(--xv-download-progress, 0deg), transparent 0);
      }
      .BetterX-dl-btn.is-downloaded { color: rgb(29,155,240); }
      .BetterX-dl-btn.is-downloaded:hover { color: rgb(29,155,240); background: rgba(29,155,240,.14); }
      .BetterX-dl-btn .BetterX-download-icon { width: 19px; height: 19px; }
      .BetterX-dl-cancel { min-width: 24px; width: 24px; padding: 0; color: rgb(244,33,46); font-size: 17px; }
      .BetterX-dl-cancel:hover { background: rgba(244,33,46,.12); }
      .BetterX-download-controls.in-group { align-self: center; height: 20px; overflow: visible; }
      .BetterX-download-controls.in-group .BetterX-dl-btn,
      .BetterX-download-controls.in-group .BetterX-dl-cancel { margin: -7px 0; }
      .BetterX-download-controls.guest-actions { min-width: 0; flex: 1 1 0%; align-self: center; }
      .BetterX-download-controls.guest-actions .BetterX-dl-btn,
      .BetterX-download-controls.guest-actions .BetterX-dl-cancel { transform: none !important; animation: none !important; }
      .BetterX-download-controls.floating .BetterX-dl-btn,
      .BetterX-download-controls.floating .BetterX-dl-cancel { color: #fff; }
      .BetterX-download-controls.floating .BetterX-dl-btn.is-downloaded { color: rgb(29,155,240); }
      .BetterX-download-controls.floating .BetterX-dl-btn:hover { background: rgba(29,155,240,.88); }
      .BetterX-download-controls.floating .BetterX-dl-cancel:hover { background: rgba(244,33,46,.88); }
      article[data-testid="notification"] .BetterX-download-controls,
      article[data-testid="notification"] .BetterX-copy-md-controls { display: none !important; }
      .BetterX-copy-md-controls {
        display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
      }
      .BetterX-copy-md-controls.in-group { align-self: center; height: 20px; overflow: visible; }
      .BetterX-copy-md-controls.in-group .BetterX-copy-md-btn { margin: -7px 0; }
      .BetterX-copy-md-controls.guest-actions { min-width: 0; flex: 1 1 0%; align-self: center; }
      .BetterX-copy-md-btn {
        display: inline-flex; align-items: center; justify-content: center;
        min-width: 34px; height: 34px; margin: 0; padding: 0 8px;
        border: none; background: transparent; color: rgb(83,100,113);
        line-height: 1; cursor: pointer; border-radius: 999px;
        transition: background .15s, color .15s;
      }
      .BetterX-copy-md-btn:hover { background: rgba(29,155,240,0.12); color: rgb(29,155,240); }
      .BetterX-copy-md-btn.is-copied { color: rgb(0,186,124); }
      .BetterX-copy-md-btn.is-copied:hover { background: rgba(0,186,124,0.12); color: rgb(0,186,124); }
      .BetterX-copy-md-icon { display: block; width: 19px; height: 19px; flex: none; pointer-events: none; }
      html.BetterX-expand-short-links article [data-testid="tweetText"] a.BetterX-expanded-link,
      html.BetterX-expand-short-links article [data-testid="tweetText"] a.BetterX-untruncated-link,
      html.BetterX-expand-short-links article [id$="-text"] a.BetterX-expanded-link,
      html.BetterX-expand-short-links article [id$="-text"] a.BetterX-untruncated-link {
        display: inline !important; max-width: none !important; overflow: visible !important;
        text-overflow: clip !important; white-space: normal !important;
        overflow-wrap: anywhere !important; word-break: break-word !important;
      }
      html.BetterX-expand-short-links article [data-testid="tweetText"] a.BetterX-untruncated-link span,
      html.BetterX-expand-short-links article [id$="-text"] a.BetterX-untruncated-link span {
        display: inline !important; max-width: none !important; overflow: visible !important;
        text-overflow: clip !important; white-space: normal !important;
      }
      html.BetterX-compact-media-enabled article:not([tabindex="-1"]):not(.BetterX-compact-media-skip) div:has(> div[style*="padding-bottom"]):has([data-testid="tweetPhoto"], [data-testid="videoComponent"], [data-testid="videoPlayer"], [data-testid="card.layoutLarge.media"], [data-testid="article-cover-image"]),
      html.BetterX-compact-media-enabled article:not([tabindex="-1"]):not(.BetterX-compact-media-skip) [data-testid="card.layoutLarge.media"] div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article:not([tabindex="-1"]):not(.BetterX-compact-media-skip) [data-testid="article-cover-image"] div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article:not([tabindex="-1"]):not(.BetterX-compact-media-skip) [id$="-attachments"] > div[style*="aspect-ratio"] {
        max-height: 280px !important; overflow: hidden !important;
      }
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box,
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only {
        position: relative !important; max-height: 280px !important; overflow: hidden !important;
        border-radius: 14px;
      }
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box.BetterX-inline-media-card {
        max-height: 260px !important; overflow: visible !important; border-radius: 0;
      }
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box.BetterX-inline-media-card [data-testid="card.layoutLarge.media"],
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box.BetterX-inline-media-card [data-testid="article-cover-image"],
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box.BetterX-inline-media-card div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box.BetterX-inline-media-card .x-image-shimmer {
        max-height: 185px !important; overflow: hidden !important;
      }
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only {
        max-width: 460px !important; max-height: 320px !important;
      }
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only.BetterX-inline-media-card {
        max-height: 340px !important; overflow: visible !important; border-radius: 0;
      }
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only.BetterX-inline-media-card [data-testid="card.layoutLarge.media"],
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only.BetterX-inline-media-card [data-testid="article-cover-image"],
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only.BetterX-inline-media-card div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only.BetterX-inline-media-card .x-image-shimmer {
        max-height: 260px !important; overflow: hidden !important;
      }
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only div:has(> div[style*="padding-bottom"]),
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box [style*="aspect-ratio"],
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only [style*="aspect-ratio"],
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only[style*="aspect-ratio"] {
        max-height: inherit !important; overflow: hidden !important;
      }
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box img,
      html.BetterX-compact-media-enabled article .BetterX-inline-media-box video,
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only img,
      html.BetterX-compact-media-enabled article .BetterX-compact-media-only video {
        max-height: inherit !important; object-fit: cover;
      }
      @media (min-width: 560px) {
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host {
          display: grid !important; grid-template-columns: minmax(0, 1fr) clamp(150px, 34%, 240px) !important;
          grid-auto-flow: dense !important; column-gap: 12px !important; align-items: start !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host:has(> .BetterX-inline-media-card) {
          grid-template-columns: minmax(0, 1fr) clamp(170px, 36%, 280px) !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > * {
          grid-column: 1 / -1 !important; min-width: 0 !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > .BetterX-inline-media-text {
          grid-column: 1 !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > .BetterX-inline-media-box {
          grid-column: 2 !important; justify-self: end !important; width: 100% !important;
          max-width: 240px !important; max-height: 220px !important; margin-top: 2px !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > .BetterX-inline-media-box:not(.BetterX-inline-media-card) div:has(> div[style*="padding-bottom"]),
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > .BetterX-inline-media-box:not(.BetterX-inline-media-card) [style*="aspect-ratio"] {
          max-height: 220px !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host > .BetterX-inline-media-box.BetterX-inline-media-card {
          max-width: 280px !important; max-height: 250px !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host.BetterX-inline-media-quote > .BetterX-inline-media-box {
          margin: 0 12px 12px 0 !important; max-width: 220px !important; max-height: 200px !important;
        }
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host.BetterX-inline-media-quote > .BetterX-inline-media-box:not(.BetterX-inline-media-card) div:has(> div[style*="padding-bottom"]),
        html.BetterX-compact-media-enabled article .BetterX-inline-media-host.BetterX-inline-media-quote > .BetterX-inline-media-box:not(.BetterX-inline-media-card) [style*="aspect-ratio"] {
          max-height: 200px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host {
          grid-template-columns: minmax(0, 1fr) clamp(120px, 38%, 190px) !important; column-gap: 10px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host:has(> .BetterX-inline-media-card) {
          grid-template-columns: minmax(0, 1fr) clamp(140px, 40%, 210px) !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host > .BetterX-inline-media-box {
          max-width: 190px !important; max-height: 180px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host > .BetterX-inline-media-box:not(.BetterX-inline-media-card) div:has(> div[style*="padding-bottom"]),
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host > .BetterX-inline-media-box:not(.BetterX-inline-media-card) [style*="aspect-ratio"] {
          max-height: 180px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-inline-media-host > .BetterX-inline-media-box.BetterX-inline-media-card {
          max-width: 210px !important; max-height: 210px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-compact-media-only:not(.BetterX-inline-media-card) {
          max-height: 240px !important;
        }
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-compact-media-only.BetterX-inline-media-card [data-testid="card.layoutLarge.media"],
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-compact-media-only.BetterX-inline-media-card [data-testid="article-cover-image"],
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-compact-media-only.BetterX-inline-media-card div:has(> div[style*="padding-bottom"]),
        html.BetterX-compact-media-enabled .BetterX-waterfall article .BetterX-compact-media-only.BetterX-inline-media-card .x-image-shimmer {
          max-height: 185px !important; overflow: hidden !important;
        }
      }
      .BetterX-mask-hidden { display: none !important; }
      /* 年龄限制媒体没有可复用的 X React 媒体节点；按旧版原生网格的结构与尺寸重建。 */
      .BetterX-unlocked.BetterX-native-media-grid {
        display: grid; gap: 2px; margin: 8px 0; width: 100%; max-width: 100%;
        border-radius: 16px; overflow: hidden; background: #000;
      }
      .BetterX-unlocked .BetterX-unlocked-tile,
      .BetterX-unlocked .BetterX-unlocked-media {
        display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden;
      }
      .BetterX-unlocked .BetterX-unlocked-photo { cursor: pointer; }
      /* 单媒体沿用 X 的“完整可见、受最大高度约束”效果。 */
      .BetterX-unlocked.xv-n1 { grid-template-columns: 1fr; background: transparent; }
      .BetterX-unlocked.xv-n1 .BetterX-unlocked-tile { height: auto; background: #000; }
      .BetterX-unlocked.xv-n1 img, .BetterX-unlocked.xv-n1 video {
        display: block; margin: 0 auto; width: auto; height: auto; max-width: 100%; max-height: 510px;
        object-fit: contain; background: #000;
      }
      /* 多媒体遵循旧版 X 的 2 / 3 / 4 项马赛克布局。 */
      .BetterX-unlocked.xv-multi img, .BetterX-unlocked.xv-multi video {
        display: block; width: 100%; height: 100%; object-fit: cover; background: #000;
      }
      .BetterX-unlocked.xv-n2 { grid-template-columns: 1fr 1fr; grid-template-rows: minmax(0, 1fr); aspect-ratio: 16 / 9; }
      .BetterX-unlocked.xv-n3 { grid-template-columns: 1fr 1fr; grid-template-rows: repeat(2, minmax(0, 1fr)); aspect-ratio: 16 / 9; }
      .BetterX-unlocked.xv-n3 > *:first-child { grid-row: span 2; }
      .BetterX-unlocked.xv-n4 { grid-template-columns: 1fr 1fr; grid-template-rows: repeat(2, minmax(0, 1fr)); aspect-ratio: 16 / 9; }
      .BetterX-unlocked.xv-nm { grid-template-columns: 1fr 1fr; }
      .BetterX-unlocked.xv-nm .BetterX-unlocked-tile { aspect-ratio: 1 / 1; }
      #BetterX-toast {
        position: fixed; left: 50%; bottom: 90px; transform: translateX(-50%) translateY(10px);
        background: rgba(21,24,28,0.98); color: #fff; padding: 10px 16px; border-radius: 10px;
        font-size: 13px; z-index: 2147483600; box-shadow: 0 6px 24px rgba(0,0,0,0.4);
        opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; max-width: 80vw;
      }
      #BetterX-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

      .BetterX-dialog-overlay {
        position: fixed; inset: 0; z-index: 2147483646;
        display: flex; align-items: center; justify-content: center;
        padding: 18px; background: rgba(0,0,0,.64); backdrop-filter: blur(4px);
        color: var(--xv-text);
      }
      .BetterX-dialog {
        position: relative;
        width: min(92vw, 460px); max-height: min(82vh, 640px); overflow: auto;
        padding: 20px; border: 1px solid var(--xv-border); border-radius: 16px;
        background: var(--xv-panel-bg); box-shadow: 0 18px 64px rgba(0,0,0,.55);
      }
      .BetterX-dialog.has-close-icon .BetterX-dialog-title { padding-right: 38px; }
      .BetterX-dialog-close {
        position: absolute; top: 12px; right: 12px; z-index: 1;
        display: inline-flex; align-items: center; justify-content: center;
        width: 40px; height: 40px; padding: 0; border: 0; border-radius: 999px;
        background: transparent; color: var(--xv-muted); cursor: pointer;
      }
      .BetterX-dialog-close[hidden] { display: none !important; }
      .BetterX-dialog-close:hover { background: var(--xv-chip-bg); color: var(--xv-text); }
      .BetterX-dialog-close:focus-visible { outline: 2px solid var(--xv-accent); outline-offset: 2px; }
      .BetterX-dialog-close svg { width: 20px; height: 20px; fill: currentColor; }
      .BetterX-dialog-body { font-size: 14px; line-height: 1.65; color: var(--xv-text); }
      .BetterX-dialog-body p { margin: 0 0 10px; }
      .BetterX-dialog-body ul { margin: 0 0 12px; padding-left: 22px; }
      .BetterX-dialog-body li { margin: 4px 0; }
      .BetterX-dialog-body code {
        padding: 1px 5px; border-radius: 5px; background: var(--xv-chip-bg);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: .92em;
      }
      .BetterX-dialog-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 9px; margin-top: 18px; }
      .BetterX-dialog-actions .BetterX-btn { min-width: 104px; padding: 9px 14px; font-size: 14px; }
      .BetterX-notification-differences { display: flex; flex-direction: column; box-sizing: border-box; width: min(92vw, 560px); overflow: hidden; }
      .BetterX-notification-differences .BetterX-dialog-title, .BetterX-notification-differences .BetterX-dialog-actions { flex: none; }
      .BetterX-notification-differences .BetterX-dialog-body { flex: 0 1 auto; overflow: auto; min-height: 48px; }
      .BetterX-notification-diff-list { flex: 1 1 auto; min-height: 48px; overflow: auto; list-style: none; padding: 0; margin: 4px 0; }
      .BetterX-notification-diff-list li { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 9px 0; border-bottom: 1px solid var(--xv-border); }
      .BetterX-notification-diff-list a { color: var(--xv-accent); overflow-wrap: anywhere; }
      .BetterX-notification-diff-list li > span { flex: none; color: var(--xv-muted); font-size: 12px; }
      .BetterX-notification-diff-progress { flex: none; margin-top: 8px; font-size: 13px; overflow-wrap: anywhere; color: var(--xv-muted); }
      .BetterX-notification-diff-counts { flex: none; margin: 0 0 10px; font-size: 13px; color: var(--xv-muted); }
  `;
