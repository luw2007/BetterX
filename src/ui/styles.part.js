  const BETTERX_STYLE_SETTINGS = `
      .BetterX-profile-default-view-row, .BetterX-gif-format-row { flex-wrap: nowrap; justify-content: space-between; }
      .BetterX-profile-default-view-row > .BetterX-field, .BetterX-gif-format-row > .BetterX-field { flex: 1 1 auto; min-width: 0; }
      .BetterX-profile-default-view-row > .BetterX-select, .BetterX-gif-format-row > .BetterX-select { flex: 0 0 auto; min-width: 72px; }
      .BetterX-tag-editor {
        display: flex; flex-direction: column; gap: 7px; min-width: 0; padding: 8px;
        border: 1px solid var(--xv-border); border-radius: 10px; background: var(--xv-input-bg);
      }
      .BetterX-keyword-tags { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
      .BetterX-keyword-tags:empty { display: none; }
      .BetterX-main-keyword-tags { padding: 0 2px; }
      .BetterX-keyword-section > .BetterX-row { width: 100%; }
      .BetterX-keyword-tag {
        display: inline-flex; align-items: center; gap: 5px; max-width: 100%; min-height: 26px;
        padding: 3px 5px 3px 9px; border: 1px solid rgba(29,155,240,.35); border-radius: 999px;
        background: rgba(29,155,240,.12); color: var(--xv-text); font-size: 12px; line-height: 1.3;
      }
      .BetterX-keyword-tag-label { overflow-wrap: anywhere; }
      .BetterX-keyword-tag-remove {
        display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
        width: 19px; height: 19px; padding: 0; border: 0; border-radius: 50%;
        background: transparent; color: var(--xv-muted); cursor: pointer; font-size: 17px; line-height: 1;
      }
      .BetterX-keyword-tag-remove:hover { background: rgba(244,33,46,.14); color: #f4212e; }
      .BetterX-tag-editor > .BetterX-input { width: 100%; margin: 0; background: transparent; }
      .BetterX-settings-view .BetterX-field.inline {
        position: relative; min-height: 40px; padding-left: 46px; color: var(--xv-text); line-height: 1.35;
      }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"] {
        appearance: none; -webkit-appearance: none; position: absolute; left: 0; top: 50%;
        width: 40px; height: 22px; margin: 0; border: 1px solid var(--xv-border); border-radius: 999px;
        background: var(--xv-input-bg); transform: translateY(-50%); cursor: pointer;
        transition: background-color .16s ease, border-color .16s ease;
      }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"]::after {
        content: ''; position: absolute; left: 2px; top: 2px; width: 16px; height: 16px;
        border-radius: 50%; background: var(--xv-muted); box-shadow: 0 1px 2px rgba(0,0,0,.3);
        transition: transform .16s ease, background-color .16s ease;
      }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"]:checked {
        border-color: var(--xv-accent); background: var(--xv-accent);
      }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"]:checked::after {
        background: var(--bx-on-accent); transform: translateX(18px);
      }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"]:disabled { cursor: not-allowed; }
      .BetterX-settings-view .BetterX-field.inline > input[type="checkbox"]:focus-visible {
        outline: 2px solid var(--xv-accent); outline-offset: 2px;
      }
      .BetterX-settings-view .BetterX-control-row > .BetterX-field.inline {
        align-self: flex-end; justify-content: center; height: 32px;
      }

      .BetterX-item { position: relative; flex: 0 0 auto; padding: 11px 12px; border-radius: 13px; overflow: hidden; }
      .BetterX-empty, .BetterX-loadmore { flex: 0 0 auto; }
      .BetterX-item.is-unread::before {
        content: ''; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px;
        border-radius: 0 3px 3px 0; background: var(--xv-accent);
      }
      .BetterX-avatar { width: 32px; height: 32px; }
      .BetterX-author { min-width: 120px; }
      .BetterX-author-line { font-size: 14px; }
      .BetterX-submeta, .BetterX-tag, .BetterX-bottom-meta { font-size: 11px; }
      .BetterX-text { font-size: 14px; line-height: 1.55; }
      .BetterX-note-btn { font-size: 12px; }
      .BetterX-item-top { align-items: flex-start; }
      .BetterX-actions { max-width: 58%; }
      .BetterX-actions .BetterX-btn { min-height: 28px; padding: 4px 8px; }
      .BetterX-bottom-meta { padding-top: 7px; border-top: 1px solid var(--xv-border); }

      @media (max-width: 640px) {
        #BetterX-root.BetterX-mobile #BetterX-panel {
          inset: 8px; width: auto; height: calc(100dvh - 16px); max-height: none; border-radius: 18px;
        }
        #BetterX-root.BetterX-mobile #BetterX-download-pill {
          left: auto; right: 0; bottom: calc(100% + 10px); width: 52px; min-width: 52px; height: 52px; padding: 0;
          overflow: visible; border: 0; background: var(--xv-accent); color: var(--xv-accent);
          box-shadow: 0 4px 16px rgba(0,0,0,.35); opacity: var(--xv-mobile-badge-opacity, 1);
          transition: opacity 170ms ease-out, filter .15s;
        }
        #BetterX-root.BetterX-mobile #BetterX-download-pill.is-progress { border: 0; background: var(--xv-accent); }
        #BetterX-root.BetterX-mobile .BetterX-download-pill-icon {
          display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;
          border-radius: 50%; background: #fff; color: var(--xv-accent); font-size: 24px; font-weight: 900;
          box-shadow: 0 1px 5px rgba(0,0,0,.18);
        }
        #BetterX-root.BetterX-mobile .BetterX-download-pill-label { display: none; }
        #BetterX-root.BetterX-mobile .BetterX-download-pill-count {
          position: absolute; display: block; top: -2px; right: -2px; min-width: 18px; height: 18px;
          padding: 0 4px; border-radius: 999px; background: #f4212e; color: #fff;
          font-size: 11px; font-weight: 700; line-height: 18px; text-align: center;
        }
        #BetterX-root.BetterX-mobile .BetterX-download-pill-count[hidden] { display: none !important;
        }
        #BetterX-root.BetterX-mobile #BetterX-download-popover {
          position: absolute; left: auto; right: 0; bottom: calc(200% + 20px);
          width: min(360px, calc(100vw - 16px)); max-width: calc(100vw - 16px); max-height: min(52dvh, 420px);
        }
        #BetterX-root.BetterX-mobile.is-open:not(.BetterX-mobile-badge-collapsed) #BetterX-badge,
        #BetterX-root.BetterX-mobile.is-open #BetterX-download-pill { opacity: 0; pointer-events: none; }
        .BetterX-tip { margin: 7px 10px 6px; }
        .BetterX-summary, .BetterX-filter-bar { padding-left: 10px; padding-right: 10px; }
        .BetterX-section-label { padding-left: 10px; padding-right: 10px; }
        .BetterX-search-tools { padding: 0 10px 9px; }
        .BetterX-vault-filter-card { margin: 0 10px 8px; }
        .BetterX-vault-filter-card .BetterX-filter-bar,
        .BetterX-vault-filter-card .BetterX-search-tools { padding-left: 0; padding-right: 0; }
        .BetterX-toolbar-row { grid-template-columns: 1fr 1fr; }
        .BetterX-toolbar-row .BetterX-select:last-child { grid-column: 1 / -1; }
        .BetterX-list { padding: 8px 9px 12px; }
        .BetterX-notification-search-row .BetterX-btn { flex: 0 0 auto; }
        /* 通知用户卡片按实际可用宽度自适应：
           两个按钮通常可与用户名同排；按钮更多或空间不足时再自然换到下一行。 */
        .BetterX-notification-user {
          align-items: center; flex-direction: row; flex-wrap: wrap;
        }
        .BetterX-notification-user-main {
          width: auto; flex: 1 1 96px; min-width: 0;
        }
        .BetterX-notification-user-actions {
          width: auto; max-width: 100%; flex: 0 1 auto; justify-content: flex-start;
        }
        .BetterX-settings-scroll { padding: 10px 10px 16px; }
        .BetterX-settings-finder-results { grid-template-columns: 1fr; }
        .BetterX-item-top { flex-direction: column; }
        .BetterX-actions { max-width: none; justify-content: flex-start; }
        .BetterX-thumb { width: 64px; height: 64px; }
        .BetterX-image-preview {
          padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left));
        }
        .BetterX-image-preview-close {
          top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right)); width: 40px; height: 40px;
        }
      }

      /* Panel chrome shares tokens with the archive, notifications and settings. */
      #BetterX-root.is-open #BetterX-badge { visibility: hidden; }
      #BetterX-panel {
        position: fixed; top: 12px; bottom: 12px; left: 0; width: min(94vw, 520px); height: auto; max-height: none;
        display: flex; flex-direction: column; overflow: hidden; box-sizing: border-box; container: bx-panel / inline-size;
        background: var(--xv-panel-bg); color: var(--xv-text); border: 1px solid var(--xv-border);
        border-radius: 16px; box-shadow: 0 12px 48px rgba(12, 24, 36, .23); font-size: 14px; line-height: 1.45;
      }
      #BetterX-root :is(button, a, summary, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--xv-accent); outline-offset: 2px; }
      #BetterX-panel :is(.BetterX-btn,.BetterX-input,.BetterX-select,.BetterX-menu-item,.BetterX-tab) { font-family: inherit; }
      .BetterX-header { display: flex; align-items: center; justify-content: space-between; flex: 0 0 auto; min-height: 64px; gap: 12px; padding: 10px 20px; background: var(--xv-panel-bg); border-bottom: 1px solid var(--xv-border); position: relative; z-index: 3; }
      .BetterX-title { display: flex; align-items: center; gap: 12px; min-width: 0; }
      .BetterX-title-icon { width: 32px; height: 32px; flex: none; border-radius: 8px; object-fit: cover; pointer-events: none; }
      .BetterX-brand-text { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
      .BetterX-title-main { font-size: 20px; line-height: 1.2; font-weight: 650; letter-spacing: -.02em; }
      .BetterX-title-sub { font-size: 13px; line-height: 1.4; color: var(--xv-muted); }
      .BetterX-header-actions { display: flex; align-items: center; flex: none; gap: 4px; }
      .BetterX-ui-glyph { width: 18px; height: 18px; display: block; flex: 0 0 auto; pointer-events: none; }
      .BetterX-header-actions .BetterX-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 10px; border: 0; background: transparent; color: var(--xv-muted); font-weight: 550; font-size: 13px; }
      .BetterX-header-actions .BetterX-btn:is(:hover,[aria-expanded="true"]) { color: var(--xv-text); background: var(--xv-chip-bg); }
      .BetterX-header-actions .BetterX-icon-btn { width: 40px; padding: 0; }
      .BetterX-menu-wrap { position: relative; display: inline-flex; }
      .BetterX-menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 2; display: flex; flex-direction: column; padding: 6px; min-width: min(220px,70vw); max-width: min(290px,72vw); max-height: min(460px,72dvh); overflow-y: auto; overscroll-behavior: contain; background: var(--xv-panel-bg); border: 1px solid var(--xv-border); border-radius: 12px; box-shadow: 0 8px 24px rgba(12,24,36,.18); }
      .BetterX-menu[hidden] { display: none; }
      .BetterX-menu hr { display: block; width: auto; height: 1px; margin: 4px 8px; border: none; background: var(--xv-border); flex-shrink: 0; }
      .BetterX-menu-item { width: 100%; min-height: 40px; text-align: start; background: transparent; color: var(--xv-text); border: none; border-radius: 6px; padding: 8px 10px; font-size: 14px; line-height: 1.35; cursor: pointer; }
      .BetterX-menu-item:is(:hover,:focus-visible) { background: var(--xv-chip-bg); }
      .BetterX-menu-item.danger { color: var(--bx-danger); }
      .BetterX-workspace { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
      .BetterX-workspace > .BetterX-view { min-width: 0; min-height: 0; }
      .BetterX-nav { flex: none; border-bottom: 1px solid var(--xv-border); }
      .BetterX-tabs { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 4px; padding: 4px 12px; }
      .BetterX-tab { position: relative; display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 8px; background: transparent; color: var(--xv-muted); border: none; border-radius: 6px; font-size: 14px; line-height: 1.3; font-weight: 550; cursor: pointer; }
      .BetterX-tab:hover { color: var(--xv-text); background: var(--xv-chip-bg); }
      .BetterX-tab.active { background: var(--bx-selected); color: var(--xv-accent); font-weight: 650; }
      .BetterX-tab.active::after { content: ''; position: absolute; inset: auto 25% 0; height: 2px; border-radius: 2px; background: currentColor; }
      .BetterX-nav-shortcut { display: none; }
      .BetterX-notification-toolbar { flex: 0 0 auto; display: grid; gap: 12px; padding: 20px 24px 16px; border-bottom: 1px solid var(--xv-border); }
      .BetterX-notification-heading { display: flex; align-items: start; justify-content: space-between; gap: 16px; }
      .BetterX-notification-heading .BetterX-settings-intro { padding: 0; gap: 6px; min-width: 0; max-width: 68ch; }
      .BetterX-notification-heading .BetterX-settings-intro strong { font-size: 20px; line-height: 1.3; font-weight: 650; }
      .BetterX-notification-heading .BetterX-settings-intro span { color: var(--xv-muted); font-size: 13px; line-height: 1.5; }
      .BetterX-notification-heading .BetterX-btn { flex: none; }
      .BetterX-notification-search-row { display: flex; flex-wrap: nowrap; gap: 8px; margin: 0; }
      .BetterX-notification-search-row .BetterX-input { flex: 1 1 0%; min-width: 0; height: 40px; }
      .BetterX-notifications-view .BetterX-btn { min-height: 40px; font-size: 13px; }
      #BetterX-notification-status { padding: 0; color: var(--xv-muted); background: none; font-size: 13px; font-variant-numeric: tabular-nums; }
      .BetterX-notification-list { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 0 24px 20px; overscroll-behavior: contain; }
      .BetterX-notification-list .BetterX-empty { text-align: start; margin: 0; padding: 24px 0; color: var(--xv-muted); line-height: 1.6; }
      .BetterX-notification-user { min-width: 0; gap: 12px; padding: 12px 0; }
      .BetterX-notification-user.is-disabled { opacity: 1; color: var(--xv-muted); }
      .BetterX-dialog-title { font-size: 20px; font-weight: 650; line-height: 1.35; margin-bottom: 12px; }
      .BetterX-dialog-close { width: 40px; height: 40px; }
      .BetterX-dialog-actions .BetterX-btn { min-height: 40px; }
      @container bx-panel (min-width: 760px) {
        .BetterX-workspace { display: grid; grid-template-columns: clamp(136px,15cqi,164px) minmax(0,1fr); grid-template-rows: minmax(0,1fr); }
        .BetterX-nav { display: flex; flex-direction: column; justify-content: space-between; min-height: 0; background: var(--bx-soft); border-bottom: 0; border-inline-end: 1px solid var(--xv-border); }
        .BetterX-tabs { display: flex; flex-direction: column; gap: 4px; padding: 16px 10px; }
        .BetterX-tab { justify-content: flex-start; gap: 10px; min-height: 44px; padding-inline: 14px; }
        .BetterX-tab.active::after { inset: 12px auto 12px 0; height: auto; width: 3px; }
        .BetterX-nav-shortcut { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 16px 12px; color: var(--xv-muted); font-size: 12px; }
        .BetterX-nav-shortcut span { margin-inline-end: 2px; }
        .BetterX-nav-shortcut kbd { font: 11px/1.3 ui-monospace, monospace; padding: 2px 4px; color: var(--xv-muted); border: 1px solid var(--xv-border); border-radius: 4px; background: var(--xv-panel-bg); }
      }
      @container bx-panel (max-width: 540px) {
        .BetterX-header { min-height: 56px; gap: 6px; padding: 8px 12px; }
        .BetterX-title { gap: 8px; }
        .BetterX-title-icon { width: 26px; height: 26px; }
        .BetterX-title-main { font-size: 18px; }
        .BetterX-title-sub { display: none; }
        .BetterX-header-actions { gap: 0; }
        .BetterX-header-actions .BetterX-btn:not(.BetterX-icon-btn) { padding: 0 8px; }
        .BetterX-tabs { gap: 2px; padding: 4px 8px; }
        .BetterX-tab { min-height: 42px; gap: 6px; }
        .BetterX-notification-toolbar { padding: 16px 14px; }
        .BetterX-notification-heading { flex-wrap: wrap; gap: 8px; }
        .BetterX-notification-list { padding: 0 14px 16px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #BetterX-panel :is(button, input, select, summary), #BetterX-panel input::after { transition: none !important; }
      }
      .BetterX-vault-view .BetterX-vault-toolbar { border-top: 0; background: var(--xv-panel-bg); }
      .BetterX-vault-view .BetterX-tip { margin: 12px 16px 8px; padding: 0; color: var(--xv-muted); font-size: 12px; line-height: 1.5; }
      .BetterX-vault-view .BetterX-summary { padding: 0 16px 8px; }
      .BetterX-vault-view .BetterX-stat { display: inline-flex; align-items: center; gap: 8px; padding: 0; border: 0; border-radius: 0; background: none; color: var(--xv-muted); font-size: 12px; }
      .BetterX-vault-view .BetterX-stat b { color: var(--xv-text); font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .BetterX-vault-view .BetterX-vault-search { gap: 4px; min-width: 0; padding: 0 16px 12px; }
      .BetterX-vault-view .BetterX-vault-search-label { color: var(--xv-text); font-size: 13px; font-weight: 600; }
      .BetterX-vault-view .BetterX-vault-search > .BetterX-input { box-sizing: border-box; width: 100%; min-width: 0; height: 44px; padding: 8px 12px; border-radius: 8px; background: var(--xv-input-bg); font-size: 14px; }
      .BetterX-vault-view .BetterX-vault-filter-card { margin: 0 16px 12px; overflow: visible; border: 1px solid var(--xv-border); border-radius: 8px; background: var(--xv-panel-bg); }
      .BetterX-vault-view .BetterX-vault-filter-card[open] { border-color: var(--xv-border); }
      .BetterX-vault-view .BetterX-vault-filter-card > summary { box-sizing: border-box; align-items: flex-start; flex-wrap: wrap; gap: 4px 8px; min-height: 44px; max-width: 100%; padding: 12px; overflow: visible; color: var(--xv-text); font-size: 13px; line-height: 1.4; }
      .BetterX-vault-view .BetterX-vault-filter-title { font-weight: 600; }
      .BetterX-vault-view .BetterX-vault-filter-state { flex: 1 1 240px; margin: 0; overflow: visible; color: var(--xv-muted); font-size: 12px; line-height: 1.5; text-overflow: clip; white-space: normal; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-vault-filter-card > .BetterX-adv-body { gap: 12px; padding: 12px; }
      .BetterX-vault-view .BetterX-vault-filter-hint { margin: 0; color: var(--xv-muted); font-size: 12px; line-height: 1.5; }
      .BetterX-vault-view .BetterX-vault-filter-card .BetterX-filter-bar { box-sizing: border-box; flex-wrap: wrap; gap: 8px; width: 100%; padding: 0; overflow: visible; }
      .BetterX-vault-view .BetterX-filter-bar .BetterX-chip { display: inline-flex; flex: 0 1 auto; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; max-width: 100%; min-height: 40px; padding: 8px 10px; border: 1px solid var(--xv-border); border-radius: 6px; background: var(--xv-panel-bg); color: var(--xv-text); font-size: 12px; line-height: 1.4; white-space: normal; }
      .BetterX-vault-view .BetterX-vault-filter-label { min-width: 0; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-vault-filter-count { flex: 0 0 auto; color: var(--xv-muted); font-variant-numeric: tabular-nums; }
      .BetterX-vault-view .BetterX-filter-bar .BetterX-chip.active { border-color: var(--xv-accent); background: var(--bx-selected); color: var(--xv-text); font-weight: 600; box-shadow: inset 0 -2px 0 var(--xv-accent); }
      .BetterX-vault-view .BetterX-filter-bar .BetterX-chip.active .BetterX-vault-filter-count { color: var(--xv-text); }
      .BetterX-vault-view .BetterX-filter-bar .BetterX-chip:hover { background: var(--bx-soft); }
      .BetterX-vault-view .BetterX-vault-filter-card .BetterX-search-tools { gap: 8px; padding: 0; }
      .BetterX-vault-view .BetterX-toolbar-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .BetterX-vault-view .BetterX-vault-select-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; color: var(--xv-muted); font-size: 12px; line-height: 1.4; }
      .BetterX-vault-view .BetterX-vault-select-field .BetterX-select { box-sizing: border-box; width: 100%; min-width: 0; height: 40px; padding: 8px; border-radius: 6px; background: var(--xv-input-bg); color: var(--xv-text); font-size: 13px; }
      .BetterX-vault-view .BetterX-sort-hint { padding: 0; color: var(--xv-muted); font-size: 12px; line-height: 1.5; }
      .BetterX-vault-view .BetterX-list { gap: 0; padding: 0 16px 16px; scroll-padding-block: 12px; }
      .BetterX-vault-view .BetterX-item { padding: 16px 4px; overflow: visible; border: 0; border-bottom: 1px solid var(--xv-border); border-radius: 0; background: var(--xv-panel-bg); }
      .BetterX-vault-view .BetterX-item:hover,
      .BetterX-vault-view .BetterX-item.is-pinned,
      .BetterX-vault-view .BetterX-item.is-flash-lost { border-color: var(--xv-border); background: var(--xv-panel-bg); }
      .BetterX-vault-view .BetterX-item.is-unread::before { left: -12px; top: 20px; bottom: auto; width: 3px; height: 24px; border-radius: 2px; }
      .BetterX-vault-view .BetterX-item-top { display: block; }
      .BetterX-vault-view .BetterX-author { min-width: 0; }
      .BetterX-vault-view .BetterX-author-head { gap: 8px; }
      .BetterX-vault-view .BetterX-avatar { flex: 0 0 36px; width: 36px; height: 36px; }
      .BetterX-vault-view .BetterX-author-line { min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-author-profile { font-weight: 600; }
      .BetterX-vault-view .BetterX-author-handle,
      .BetterX-vault-view .BetterX-author-time { color: var(--xv-muted); font-size: 13px; font-weight: 400; }
      .BetterX-vault-view .BetterX-author-time { white-space: normal; }
      .BetterX-vault-view .BetterX-submeta { gap: 4px 12px; margin-top: 8px; color: var(--xv-muted); font-size: 12px; line-height: 1.5; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-text { margin-top: 12px; color: var(--xv-text); font-size: 15px; line-height: 1.65; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-expand-btn { min-height: 40px; margin-top: 4px; padding: 8px 0; color: var(--xv-accent); font-size: 13px; line-height: 1.4; }
      .BetterX-vault-view .BetterX-thumbs { flex-wrap: wrap; gap: 8px; margin-top: 12px; }
      .BetterX-vault-view .BetterX-thumb-button { flex: 0 0 auto; border-radius: 8px; }
      .BetterX-vault-view .BetterX-thumb { width: 80px; height: 80px; border-radius: 8px; }
      .BetterX-vault-view .BetterX-tags { gap: 4px 8px; margin-top: 12px; }
      .BetterX-vault-view .BetterX-tags:empty { display: none; }
      .BetterX-vault-view .BetterX-tag { max-width: 100%; padding: 3px 6px; border: 0; border-radius: 4px; background: var(--xv-chip-bg); color: var(--xv-muted); font-size: 12px; line-height: 1.4; white-space: normal; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-tag.pin,
      .BetterX-vault-view .BetterX-tag.fav,
      .BetterX-vault-view .BetterX-tag.opened { border: 0; background: var(--xv-chip-bg); color: var(--xv-muted); }
      .BetterX-vault-view .BetterX-tag.flash { border: 0; background: var(--xv-chip-bg); color: var(--bx-danger); }
      .BetterX-vault-view .BetterX-tag.keyword { border: 0; background: var(--bx-selected); color: var(--xv-text); }
      .BetterX-vault-view .BetterX-note-area { margin-top: 12px; }
      .BetterX-vault-view .BetterX-note-area:empty { display: none; }
      .BetterX-vault-view .BetterX-note-text { margin-top: 0; padding: 8px 12px; border: 0; border-left: 2px solid var(--xv-border); border-radius: 0; background: var(--bx-soft); color: var(--xv-text); font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-note-input { box-sizing: border-box; min-width: 0; padding: 12px; border-radius: 8px; background: var(--xv-input-bg); font-size: 14px; line-height: 1.6; }
      .BetterX-vault-view .BetterX-note-actions { flex-wrap: wrap; gap: 8px; }
      .BetterX-vault-view .BetterX-note-actions .BetterX-btn { min-height: 40px; padding: 8px 12px; font-size: 13px; white-space: normal; }
      .BetterX-vault-view .BetterX-bottom-meta { gap: 4px 12px; margin-top: 12px; padding: 0; border: 0; color: var(--xv-muted); font-size: 12px; line-height: 1.5; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-bottom-meta > span:empty { display: none; }
      .BetterX-vault-view .BetterX-vault-action-footer { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
      .BetterX-vault-view .BetterX-actions { flex-wrap: wrap; justify-content: flex-start; gap: 8px; max-width: none; }
      .BetterX-vault-view .BetterX-vault-action-footer .BetterX-btn { box-sizing: border-box; min-width: 40px; max-width: 100%; min-height: 40px; padding: 8px 12px; border: 1px solid var(--xv-border); border-radius: 6px; background: var(--xv-panel-bg); color: var(--xv-text); font-size: 13px; line-height: 1.4; font-weight: 400; white-space: normal; overflow-wrap: anywhere; }
      .BetterX-vault-view .BetterX-vault-primary-actions .BetterX-btn.primary { border-color: var(--xv-border); background: var(--xv-panel-bg); color: var(--xv-accent); font-weight: 600; }
      .BetterX-vault-view .BetterX-vault-primary-actions .BetterX-btn[aria-pressed="true"] { border-color: var(--xv-border); background: var(--bx-selected); color: var(--xv-text); font-weight: 600; }
      .BetterX-vault-view .BetterX-vault-secondary-actions .BetterX-btn { border-color: transparent; color: var(--xv-muted); }
      .BetterX-vault-view .BetterX-vault-secondary-actions .BetterX-btn.danger { margin-inline-start: auto; border-color: var(--xv-border); color: var(--bx-danger); }
      .BetterX-vault-view .BetterX-vault-action-footer .BetterX-btn:hover { border-color: var(--xv-border); background: var(--bx-soft); }
      .BetterX-vault-view .BetterX-empty { padding: 32px 16px; color: var(--xv-muted); font-size: 14px; line-height: 1.6; }
      .BetterX-vault-view .BetterX-loadmore { min-height: 40px; margin-top: 16px; padding: 8px 16px; }
      @container bx-panel (max-width: 520px) {
        .BetterX-vault-view .BetterX-toolbar-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .BetterX-vault-view .BetterX-vault-select-field:last-child { grid-column: 1 / -1; }
        .BetterX-vault-view .BetterX-vault-filter-state { flex-basis: 100%; }
        .BetterX-vault-view .BetterX-thumb { width: 64px; height: 64px; }
      }

      .BetterX-settings-view .BetterX-controls[hidden] { display: none !important; }
      .BetterX-settings-view { border-top: 0; }
      .BetterX-settings-scroll { padding: 20px 24px; }
      .BetterX-settings-view .BetterX-settings-intro { padding: 0 0 12px; gap: 4px; }
      .BetterX-settings-view .BetterX-settings-intro strong, .BetterX-vault-heading h2 { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 650; }
      .BetterX-settings-view .BetterX-settings-intro span { font-size: 13px; }
      .BetterX-settings-finder { border: 0; padding: 0; gap: 6px; margin-bottom: 16px; }
      .BetterX-settings-finder-result { min-height: 44px; }
      .BetterX-settings-card > summary { padding-block: 10px; }
      .BetterX-settings-card .BetterX-dependent-options.is-disabled { opacity: .76; }
      .BetterX-settings-view .BetterX-control-row > .BetterX-field.inline { height: auto; }
      .BetterX-vault-heading { display: flex; align-items: baseline; flex-wrap: wrap; gap: 12px; padding: 16px 16px 0; }
      .BetterX-vault-heading .BetterX-summary { padding: 0; }
      .BetterX-vault-view .BetterX-tip { background: none; margin-top: 4px; margin-bottom: 12px; }
      .BetterX-vault-view .BetterX-vault-toolbar { min-height: 0; max-height: 58%; overflow-y: auto; overscroll-behavior: contain; }
      .BetterX-vault-view .BetterX-list { min-height: 0; }
      .BetterX-vault-view .BetterX-vault-action-footer { flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; }
      .BetterX-vault-view .BetterX-vault-secondary-actions { margin-inline-start: auto; }
      .BetterX-vault-view .BetterX-sort-hint { font-family: inherit; font-weight: 400; }
      @container bx-panel (max-width: 540px) {
        .BetterX-settings-scroll { padding: 16px 14px; }
        .BetterX-settings-finder-results { grid-template-columns: minmax(0,1fr); }
        .BetterX-vault-view .BetterX-vault-secondary-actions { margin: 0; flex: 1 1 100%; }
      }
  `;

  function installStyles() {
    addStyle(`${BETTERX_STYLE_BASE} ${BETTERX_STYLE_PANEL} ${BETTERX_STYLE_SETTINGS}`);
  }
  // ── 观察器 / 定时器 / 导航 ───────────────────────────────────────────
