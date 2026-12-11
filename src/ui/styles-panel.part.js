  const BETTERX_STYLE_PANEL = `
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
      .BetterX-screenshot-menu-item {
        display: flex; align-items: center; gap: 12px; padding: 12px 16px; min-height: 44px;
        box-sizing: border-box; font: inherit; font-weight: 700; cursor: pointer;
      }
      .BetterX-screenshot-menu-item:hover, .BetterX-screenshot-menu-item:focus-visible { background: rgba(127,127,127,.12); outline: none; }
      .BetterX-screenshot-menu-item svg { width: 20px; height: 20px; fill: currentColor; flex: 0 0 auto; }
      .BetterX-media-picker-overlay, .BetterX-media-picker-overlay * { box-sizing: border-box; }
      .BetterX-media-picker {
        display: flex; flex-direction: column; width: min(92vw, 560px); max-height: 82dvh; overflow: hidden;
      }
      .BetterX-media-picker .BetterX-dialog-title { flex: 0 0 auto; }
      .BetterX-media-picker-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .BetterX-media-picker-count { color: var(--xv-muted); font-size: 13px; }
      .BetterX-media-picker-grid {
        display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;
        overflow: auto; overscroll-behavior: contain; min-height: 0; padding: 3px;
      }
      .BetterX-media-picker-item {
        position: relative; display: flex; flex-direction: column; min-width: 0; cursor: pointer;
        border: 2px solid var(--xv-border); border-radius: 10px; overflow: hidden; background: var(--xv-chip-bg);
      }
      .BetterX-media-picker-item:has(input:checked) { border-color: var(--xv-accent); }
      .BetterX-media-picker-item:focus-within { outline: 2px solid var(--xv-accent); outline-offset: 1px; }
      .BetterX-media-picker-item input {
        position: absolute; top: 7px; right: 7px; z-index: 2; width: 18px; height: 18px; margin: 0;
        accent-color: var(--xv-accent); cursor: pointer;
      }
      .BetterX-media-picker-thumb { position: relative; display: block; aspect-ratio: 1; overflow: hidden; }
      .BetterX-media-picker-placeholder { position: absolute; inset: 0; display: grid; place-items: center; color: var(--xv-muted); font-size: 12px; }
      .BetterX-media-picker-thumb img { position: relative; display: block; width: 100%; height: 100%; object-fit: cover; }
      .BetterX-media-picker-caption { padding: 5px 6px; color: var(--xv-text); font-size: 12px; text-align: center; }
      .BetterX-media-picker .BetterX-dialog-actions { flex: 0 0 auto; }
      .BetterX-media-picker button:disabled { opacity: .45; cursor: default; }
      @media (max-width: 420px) {
        .BetterX-media-picker { padding: 14px; }
        .BetterX-media-picker-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .BetterX-language-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
      .BetterX-language-option {
        display: grid; grid-template-columns: 38px minmax(0, 1fr) 18px; align-items: center; gap: 9px;
        min-height: 48px; padding: 8px 10px; border: 1px solid var(--xv-border); border-radius: 10px;
        background: var(--xv-chip-bg); color: var(--xv-text); text-align: left; cursor: pointer;
      }
      .BetterX-language-option:hover, .BetterX-language-option:focus-visible { border-color: var(--xv-accent); outline: none; }
      .BetterX-language-option.is-current { border-color: var(--xv-accent); box-shadow: inset 0 0 0 1px var(--xv-accent); }
      .BetterX-language-code { color: var(--xv-muted); font-size: 11px; font-weight: 800; }
      .BetterX-language-check { color: var(--xv-accent); font-size: 16px; font-weight: 900; text-align: right; }
      .BetterX-language-note { margin: 12px 0 0 !important; color: var(--xv-muted); font-size: 12px; }

      #BetterX-panel * { box-sizing: border-box; }
      .BetterX-tip { padding: 0 14px 8px; font-size: 13px; color: var(--xv-muted); }

      .BetterX-btn {
        background: var(--xv-chip-bg); color: var(--xv-text); border: 1px solid var(--xv-border);
        border-radius: 8px; padding: 5px 10px; font-size: 12px; cursor: pointer; white-space: nowrap;
      }
      .BetterX-btn:hover { border-color: var(--xv-accent); }
      .BetterX-btn.primary { background: var(--xv-accent); color: var(--bx-on-accent, #fff); border-color: var(--xv-accent); }
      .BetterX-btn.danger { color: var(--bx-danger, #f4212e); }
      .BetterX-btn.danger:hover { border-color: #f4212e; }

      .BetterX-summary { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 14px 10px; }
      .BetterX-stat { background: var(--xv-chip-bg); border-radius: 8px; padding: 4px 8px; font-size: 11px; color: var(--xv-muted); }
      .BetterX-stat b { color: var(--xv-text); font-size: 12px; }

      .BetterX-filter-bar, .BetterX-chip-row { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 14px 10px; }
      .BetterX-chip-row { padding: 6px 0 0; }
      .BetterX-chip {
        background: var(--xv-chip-bg); color: var(--xv-text); border: 1px solid var(--xv-border);
        border-radius: 999px; padding: 4px 12px; font-size: 12px; cursor: pointer;
      }
      .BetterX-chip.active { background: var(--xv-accent); color: #fff; border-color: var(--xv-accent); }

      .BetterX-controls { padding: 0 14px 10px; display: flex; flex-direction: column; gap: 8px; }
      .BetterX-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
      .BetterX-control-row { align-items: flex-end; }
      .BetterX-control-row > .BetterX-btn,
      .BetterX-control-row > .BetterX-field > .BetterX-input { height: 32px; }
      .BetterX-control-row > .BetterX-field.inline {
        height: 32px; justify-content: center; align-self: flex-end;
      }
      .BetterX-row .BetterX-input { flex: 1 1 120px; }
      .BetterX-input {
        background: var(--xv-input-bg); color: var(--xv-text); border: 1px solid var(--xv-border);
        border-radius: 8px; padding: 7px 10px; font-size: 13px; width: 100%;
      }
      .BetterX-input.small { width: 90px; flex: 0 0 auto; }
      .BetterX-select {
        background: var(--xv-input-bg); color: var(--xv-text); border: 1px solid var(--xv-border);
        border-radius: 8px; padding: 6px 8px; font-size: 12px; cursor: pointer;
      }
      .BetterX-select option { color: #000; }
      .BetterX-light .BetterX-select option { color: #0f1419; }

      .BetterX-advanced { border: 1px solid var(--xv-border); border-radius: 8px; padding: 6px 10px; }
      .BetterX-advanced > summary { cursor: pointer; font-size: 13px; color: var(--xv-muted); }
      .BetterX-adv-body { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; }
      .BetterX-field { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: var(--xv-muted); }
      .BetterX-field.inline { flex-direction: row; align-items: center; gap: 6px; }
      .BetterX-download-zip-option { margin-left: 0; }
      .BetterX-adv-label { font-size: 12px; color: var(--xv-muted); }
      .BetterX-content-status { font-size: 11px; color: var(--xv-muted); padding: 5px 8px; border-radius: 7px; background: var(--xv-chip-bg); }

      .BetterX-list { overflow-y: auto; padding: 4px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
      .BetterX-empty { padding: 24px 8px; text-align: center; color: var(--xv-muted); font-size: 13px; }
      .BetterX-loadmore {
        margin-top: 4px; background: var(--xv-chip-bg); color: var(--xv-text); border: 1px dashed var(--xv-border);
        border-radius: 8px; padding: 8px; font-size: 12px; cursor: pointer;
      }

      .BetterX-item { background: var(--xv-item-bg); border: 1px solid var(--xv-border); border-radius: 12px; padding: 10px 12px; }
      .BetterX-item.is-flash-lost { border-color: rgba(244,33,46,0.5); }
      .BetterX-item.is-pinned { border-color: rgba(29,155,240,0.6); }
      .BetterX-item-top { display: flex; justify-content: space-between; gap: 8px; }
      .BetterX-author-head { display: flex; align-items: center; gap: 8px; }
      .BetterX-avatar { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; flex: 0 0 auto; }
      .BetterX-author-line { font-size: 13px; font-weight: 700; word-break: break-word; line-height: 1.35; }
      .BetterX-author-profile { color: inherit; text-decoration: none; }
      .BetterX-author-profile:hover { color: var(--xv-accent); text-decoration: underline; }
      .BetterX-author-handle { color: var(--xv-muted); font-weight: 400; font-size: 12px; }
      .BetterX-author-time { color: var(--xv-muted); font-weight: 400; font-size: 12px; white-space: nowrap; }
      .BetterX-submeta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 3px; font-size: 10px; color: var(--xv-muted); }
      .BetterX-actions { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; align-content: flex-start; }

      .BetterX-text { margin: 8px 0 4px; font-size: 13px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
      .BetterX-text.collapsed { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      .BetterX-expand-btn { background: none; border: none; color: var(--xv-accent); font-size: 12px; cursor: pointer; padding: 0; }
      .BetterX-hl { background: #ffd400; color: #000; border-radius: 3px; padding: 0 1px; }

      .BetterX-thumbs { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
      .BetterX-thumb-button { padding: 0; border: 0; border-radius: 8px; background: none; cursor: zoom-in; line-height: 0; }
      .BetterX-thumb-button:focus-visible { outline: 2px solid var(--xv-accent); outline-offset: 2px; }
      .BetterX-thumb { display: block; width: 72px; height: 72px; object-fit: cover; border-radius: 8px; border: 1px solid var(--xv-border); transition: transform .16s ease, box-shadow .16s ease; }
      .BetterX-thumb-button:hover .BetterX-thumb { transform: scale(1.04); box-shadow: 0 3px 12px rgba(0, 0, 0, .28); }
      .BetterX-image-preview {
        position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;
        box-sizing: border-box; overflow: hidden; overscroll-behavior: contain; touch-action: none;
        padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
        background: rgba(0, 0, 0, .86); cursor: zoom-out;
      }
      .BetterX-image-preview-box {
        position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%;
        min-width: 0; min-height: 0; overflow: hidden; cursor: default; touch-action: none; user-select: none;
      }
      .BetterX-image-preview-box img {
        display: block; width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain;
        border-radius: 10px; box-shadow: 0 12px 46px rgba(0, 0, 0, .55);
        transform: translate3d(0, 0, 0) scale(1); transform-origin: center center; will-change: transform;
        cursor: zoom-in; touch-action: none; user-select: none; -webkit-user-drag: none;
      }
      .BetterX-image-preview-box.is-zoomed img { cursor: grab; }
      .BetterX-image-preview-box.is-panning img { cursor: grabbing; }
      .BetterX-image-preview-close {
        position: fixed; top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); z-index: 3;
        display: grid; place-items: center; width: 38px; height: 38px; padding: 0; border: 1px solid rgba(255,255,255,.52); border-radius: 50%;
        background: rgba(20,20,20,.9); color: #fff; text-align: center; text-indent: 0; cursor: pointer;
        box-shadow: 0 3px 14px rgba(0,0,0,.38); touch-action: manipulation;
      }
      .BetterX-image-preview-close > span {
        display: block; margin: 0; padding: 0; font: 700 27px/1 Arial, sans-serif; line-height: 1; transform: translateY(-1px);
      }
      .BetterX-image-preview-nav {
        position: fixed; z-index: 2; display: grid; place-items: center; width: 44px; height: 44px; padding: 0;
        border: 1px solid rgba(255,255,255,.48); border-radius: 50%; background: rgba(20,20,20,.78); color: #fff;
        text-align: center; text-indent: 0; cursor: pointer; box-shadow: 0 3px 14px rgba(0,0,0,.34);
        touch-action: manipulation; transition: opacity .14s ease, background .14s ease, transform .14s ease;
      }
      .BetterX-image-preview-nav > span { display: block; font: 700 34px/1 Arial, sans-serif; line-height: 1; transform: translateY(-1px); }
      .BetterX-image-preview-nav:hover:not(:disabled) { background: rgba(20,20,20,.94); transform: scale(1.06); }
      .BetterX-image-preview-nav:disabled { opacity: .24; cursor: default; }
      .BetterX-image-preview-nav[hidden] { display: none !important; }
      @media (hover: none), (pointer: coarse) {
        .BetterX-image-preview-nav { display: none !important; }
      }

      .BetterX-tags { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
      .BetterX-tag { font-size: 10px; padding: 2px 6px; border-radius: 6px; background: var(--xv-chip-bg); color: var(--xv-muted); }
      .BetterX-tag.fav { background: rgba(255,212,0,0.15); color: #ffd400; }
      .BetterX-tag.pin { background: rgba(29,155,240,0.15); color: var(--xv-accent); }
      .BetterX-tag.flash { background: rgba(244,33,46,0.15); color: #f4212e; }
      .BetterX-tag.opened { background: rgba(0,186,124,0.15); color: #00ba7c; }
      .BetterX-tag.keyword { background: rgba(255,212,0,0.15); color: #ffd400; }

      .BetterX-note-area { margin-top: 4px; }
      .BetterX-note-btn { font-size: 11px; padding: 3px 8px; }
      .BetterX-note-text { margin-top: 4px; font-size: 12px; color: var(--xv-text); background: var(--xv-chip-bg); border-radius: 6px; padding: 6px 8px; word-break: break-word; }
      .BetterX-note-input { width: 100%; min-height: 60px; resize: vertical; background: var(--xv-input-bg); color: var(--xv-text); border: 1px solid var(--xv-border); border-radius: 8px; padding: 7px; font-size: 12px; }
      .BetterX-note-actions { display: flex; gap: 6px; margin-top: 6px; }
      .BetterX-bottom-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; font-size: 10px; color: var(--xv-muted); }

      .BetterX-list::-webkit-scrollbar { width: 8px; }
      .BetterX-list::-webkit-scrollbar-thumb { background: var(--xv-border); border-radius: 8px; }

      /* ===== UI/UX 优化：吸顶 / 分区 / 菜单 / 视觉统一 ===== */
      .BetterX-panel-top { flex: 0 0 auto; }
      .BetterX-list { flex: 1 1 auto; min-height: 120px; }
      .BetterX-section-label { padding: 8px 14px 2px; font-size: 11px; font-weight: 700; letter-spacing: .03em; color: var(--xv-muted); }
      .BetterX-controls .BetterX-section-label { padding: 4px 0 0; }
      .BetterX-controls { border-top: 1px solid var(--xv-border); padding-top: 12px; }
      .BetterX-icon-btn { padding: 5px 10px; font-weight: 700; line-height: 1; }
      /* 视觉统一：过渡 / 悬停 / 聚焦 */
      .BetterX-btn { transition: background .15s, border-color .15s, color .15s; }
      .BetterX-btn:hover { background: var(--xv-chip-bg); }
      .BetterX-btn.primary:hover { background: var(--xv-accent); filter: brightness(1.08); }
      .BetterX-chip { transition: background .15s, border-color .15s, color .15s; }
      .BetterX-input, .BetterX-select, .BetterX-note-input { transition: border-color .15s, box-shadow .15s; }
      .BetterX-input:focus, .BetterX-select:focus, .BetterX-note-input:focus { outline: none; border-color: var(--xv-accent); box-shadow: 0 0 0 2px rgba(29,155,240,0.25); }
      .BetterX-item { transition: border-color .15s, background .15s; }
      .BetterX-item:hover { border-color: rgba(29,155,240,0.5); }
      /* 折叠区：箭头指示 */
      .BetterX-advanced { transition: border-color .15s; }
      .BetterX-advanced[open] { border-color: rgba(29,155,240,0.4); }
      .BetterX-advanced > summary { list-style: none; display: flex; align-items: center; gap: 6px; font-weight: 600; user-select: none; }
      .BetterX-advanced > summary::-webkit-details-marker { display: none; }
      .BetterX-advanced > summary::before { content: '▸'; font-size: 10px; color: var(--xv-muted); transition: transform .15s; }
      .BetterX-advanced[open] > summary::before { transform: rotate(90deg); }

      /* ===== v1.7：双视图工作台 ===== */
      #BetterX-root:not(.BetterX-mobile) #BetterX-panel {
        min-width: min(420px, calc(100vw - 24px)); max-width: calc(100vw - 24px);
      }
      .BetterX-panel-resize-handle {
        position: absolute; top: 0; bottom: 0; width: 7px; z-index: 8;
        cursor: ew-resize; touch-action: none; user-select: none;
      }
      .BetterX-panel-resize-left { left: 0; }
      .BetterX-panel-resize-right { right: 0; }
      .BetterX-panel-resize-handle:hover { background: rgba(29,155,240,.25); }
      #BetterX-root.BetterX-mobile .BetterX-panel-resize-handle { display: none; }
      #BetterX-panel.is-settings-view .BetterX-vault-action { display: none; }
      .BetterX-btn:disabled, .BetterX-input:disabled, .BetterX-select:disabled {
        cursor: not-allowed; opacity: .48; filter: none;
      }

      .BetterX-view { flex: 1 1 auto; min-height: 0; }
      .BetterX-view[hidden] { display: none !important; }
      .BetterX-vault-view { display: flex; flex-direction: column; }
      .BetterX-notifications-view { display: flex; flex-direction: column; min-height: 0; }
      .BetterX-notification-actions { margin: 8px 0; flex-wrap: wrap; }
      .BetterX-notification-user { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--xv-border); }
      .BetterX-notification-user.is-pinned { box-shadow: inset 3px 0 0 var(--xv-accent); padding-left: 8px; }
      .BetterX-notification-user.is-disabled { opacity: .68; }
      .BetterX-notification-user.is-disabled.is-pinned { opacity: .82; }
      .BetterX-notification-pin-mark { font-size: 12px; vertical-align: 1px; }
      .BetterX-btn.notification-pinned { color: var(--xv-accent); border-color: var(--xv-accent); font-weight: 700; }
      .BetterX-notification-user-main { display: flex; align-items: center; gap: 9px; min-width: 0; color: var(--xv-text); text-decoration: none; }
      .BetterX-notification-user-main img, .BetterX-notification-avatar-fallback { width: 38px; height: 38px; flex: 0 0 38px; border-radius: 50%; object-fit: cover; }
      .BetterX-notification-avatar-fallback { display: grid; place-items: center; background: var(--xv-chip-bg); color: var(--xv-muted); font-weight: 800; }
      .BetterX-notification-user-main span span, .BetterX-notification-user-main > span { min-width: 0; }
      .BetterX-notification-user-main b, .BetterX-notification-user-main small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .BetterX-notification-user-main small { color: var(--xv-muted); font-size: 12px; }
      .BetterX-notification-user-actions { display: flex; justify-content: flex-end; gap: 6px; flex-wrap: wrap; }
      .BetterX-vault-toolbar {
        flex: 0 0 auto; border-top: 1px solid var(--xv-border); border-bottom: 1px solid var(--xv-border);
        background: var(--xv-panel-bg);
      }
      .BetterX-tip {
        margin: 9px 14px 7px; padding: 7px 9px; border-radius: 8px;
        background: rgba(29,155,240,.08); color: var(--xv-muted); font-size: 12px; line-height: 1.45;
      }
      .BetterX-summary {
        flex-wrap: wrap; overflow-x: visible; padding: 0 14px 8px;
      }
      .BetterX-summary::-webkit-scrollbar, .BetterX-filter-bar::-webkit-scrollbar { display: none; }
      .BetterX-stat { flex: 0 0 auto; border: 1px solid transparent; padding: 4px 8px; font-size: 12px; }
      .BetterX-stat b { font-size: 13px; }
      .BetterX-section-label { padding: 2px 14px 5px; font-size: 11px; text-transform: uppercase; }
      .BetterX-filter-bar {
        flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; min-width: 0; width: 100%;
        scrollbar-width: none; padding: 0 14px 9px; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch;
      }
      .BetterX-filter-bar.is-dragging { cursor: grabbing; user-select: none; }
      .BetterX-filter-bar.is-dragging .BetterX-chip { pointer-events: none; }
      .BetterX-chip { flex: 0 0 auto; min-height: 28px; padding: 4px 11px; }
      .BetterX-search-tools { display: grid; gap: 7px; padding: 0 14px 11px; }
      .BetterX-search-tools > .BetterX-input { height: 36px; padding-left: 12px; border-radius: 10px; }
      .BetterX-toolbar-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
      .BetterX-toolbar-row .BetterX-select { width: 100%; min-width: 0; height: 32px; border-radius: 9px; font-size: 13px; }
      .BetterX-sort-hint { min-height: 18px; padding: 0 2px; color: var(--xv-text); font-family: SimHei, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; font-size: 12px; font-weight: 600; line-height: 1.5; }
      .BetterX-vault-filter-card { margin: 0 14px 10px; min-width: 0; }
      .BetterX-vault-filter-card > summary { min-width: 0; max-width: 100%; overflow: hidden; }
      .BetterX-vault-filter-title { flex: 0 0 auto; }
      .BetterX-vault-filter-state {
        flex: 1 1 auto; min-width: 0; max-width: 100%; margin-left: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        color: var(--xv-muted); font-size: 11px; font-weight: 500;
      }
      .BetterX-vault-filter-card .BetterX-adv-body { min-width: 0; }
      .BetterX-vault-filter-card .BetterX-filter-bar { padding: 0 0 3px; }
      .BetterX-vault-filter-card .BetterX-search-tools { padding: 0; min-width: 0; }
      .BetterX-list {
        flex: 1 1 auto; min-height: 120px; overflow-y: auto; padding: 10px 12px 14px; gap: 8px;
        overscroll-behavior: contain;
      }

      .BetterX-settings-view { display: flex; flex-direction: column; border-top: 1px solid var(--xv-border); }
      .BetterX-settings-scroll {
        flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
        padding: 12px 14px 18px; scrollbar-color: var(--xv-border) transparent;
      }
      .BetterX-settings-intro { display: flex; flex-direction: column; gap: 2px; padding: 0 2px 10px; }
      .BetterX-settings-intro strong { font-size: 15px; }
      .BetterX-settings-intro span { color: var(--xv-muted); font-size: 12px; line-height: 1.45; }
      .BetterX-settings-finder {
        display: grid; grid-template-columns: 1fr auto; gap: 5px 8px;
        margin-bottom: 12px; padding: 10px; border: 1px solid var(--xv-border);
        border-radius: 12px; background: var(--xv-panel-bg);
      }
      .BetterX-settings-finder-label { color: var(--xv-text); font-size: 13px; font-weight: 600; }
      .BetterX-settings-finder > .BetterX-input {
        grid-column: 1 / -1; width: 100%; min-height: 40px; padding: 8px 11px; border-radius: 9px;
      }
      .BetterX-settings-finder-status { min-height: 17px; color: var(--xv-muted); font-size: 11px; line-height: 1.5; }
      .BetterX-settings-finder-status:empty { display: none; }
      .BetterX-settings-finder-results {
        grid-column: 1 / -1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px; padding-top: 2px;
      }
      .BetterX-settings-finder-results[hidden] { display: none !important; }
      .BetterX-settings-finder-result {
        display: flex; min-width: 0; min-height: 40px; flex-direction: column; align-items: flex-start;
        justify-content: center; gap: 1px; padding: 6px 8px; border: 1px solid var(--xv-border);
        border-radius: 8px; background: var(--xv-item-bg); color: var(--xv-text);
        font: inherit; font-size: 12px; line-height: 1.3; text-align: left; cursor: pointer;
      }
      .BetterX-settings-finder-result:hover { border-color: var(--xv-accent); background: var(--bx-soft); }
      .BetterX-settings-finder-result:focus-visible { outline: 2px solid var(--xv-accent); outline-offset: 2px; }
      .BetterX-settings-finder-section {
        max-width: 100%; overflow: hidden; color: var(--xv-muted); font-size: 12px;
        text-overflow: ellipsis; white-space: nowrap;
      }
      .BetterX-settings-view .BetterX-controls {
        gap: 9px; padding: 0; border-top: 0;
      }
      .BetterX-settings-card, .BetterX-vault-filter-card {
        padding: 0; overflow: hidden; border-radius: 12px; background: var(--xv-item-bg);
      }
      .BetterX-settings-card > summary, .BetterX-vault-filter-card > summary {
        min-height: 44px; padding: 0 12px; color: var(--xv-text); font-size: 14px;
      }
      .BetterX-settings-card[open], .BetterX-vault-filter-card[open] { border-color: var(--bx-selected); }
      .BetterX-settings-card[open] > summary, .BetterX-vault-filter-card[open] > summary { border-bottom: 1px solid var(--xv-border); }
      .BetterX-settings-card > .BetterX-adv-body, .BetterX-vault-filter-card > .BetterX-adv-body { gap: 12px; min-width: 0; padding: 12px; }
      .BetterX-settings-card .BetterX-field,
      .BetterX-settings-card .BetterX-adv-label { font-size: 13px; line-height: 1.45; }
      .BetterX-settings-card label.BetterX-field.inline + .BetterX-adv-label { margin-top: -8px; padding-left: 46px; }
      .BetterX-settings-card .BetterX-row + .BetterX-adv-label,
      .BetterX-settings-card .BetterX-dependent-options + .BetterX-adv-label { margin-top: -4px; }
      .BetterX-download-name-tokens { gap: 6px; }
      .BetterX-download-name-tokens .BetterX-chip { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; color: var(--xv-text); font-weight: 650; }
      .BetterX-download-name-preview { color: var(--xv-text); font-weight: 650; }
      .BetterX-download-advanced { width: 100%; box-sizing: border-box; padding: 0; background: var(--xv-input-bg); }
      .BetterX-download-advanced > summary { min-height: 48px; padding: 6px 10px; }
      .BetterX-download-advanced[open] > summary { border-bottom: 1px solid var(--xv-border); }
      .BetterX-download-advanced > .BetterX-adv-body { padding: 10px; }
      .BetterX-download-advanced-summary { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 1px; }
      .BetterX-download-advanced-title { color: var(--xv-text); font-size: 13px; }
      .BetterX-download-advanced-subtitle { color: var(--xv-muted); font-size: 11px; font-weight: 500; line-height: 1.35; }
      .BetterX-download-advanced-state { flex: 0 0 auto; padding: 2px 6px; border-radius: 999px; background: rgba(29,155,240,.12); color: var(--xv-accent); font-size: 10px; font-weight: 650; }
      .BetterX-settings-card .BetterX-content-status { font-size: 12px; line-height: 1.4; }
      .BetterX-dependent-options { display: flex; flex-direction: column; gap: 9px; }
      .BetterX-dependent-options.is-disabled { opacity: .5; }
      .BetterX-field.is-disabled { opacity: .5; }
      .BetterX-adultspam-master-row { flex-wrap: nowrap; justify-content: space-between; }
      .BetterX-adultspam-master-row > .BetterX-field { flex: 1 1 auto; min-width: 0; }
      .BetterX-adultspam-master-row > .BetterX-select { flex: 0 0 auto; min-width: 72px; }
  `;
