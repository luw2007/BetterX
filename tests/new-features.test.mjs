import assert from 'node:assert/strict';
import { loadUserscript } from './helpers/userscript-harness.mjs';

function createHarness(extra = {}) {
  const menuItems = new Map();
  let nextMenuId = 0;
  let unregisters = 0;
  const ctx = loadUserscript(`
    normalizeTcoKey, registerPostShortUrl, harvestShortUrlsFromObject, harvestShortUrlsFromCard,
    toAbsoluteXUrl, looksLikeTweetUrlText,
    registerMenuCommands, refreshMenuCommands, toggleMenuSetting,
    isWaterfallExcludedRoute, isInlineWhoToFollowExcludedRoute, buildLayoutCss,
    formatMetricCount, extractLeadingMetricToken, extractMetricFromGroupLabel, derivePostTitle,
    getPostElementText, extractAuthor,
    syncRepostHidingRoot, syncQuickComposeHidingRoot, syncMediaLightboxRoot,
    layoutRootAffectsStructure, BETTERX_STYLE_BASE
  `, 'persistSettings = async () => {};', {
    GM_registerMenuCommand(title, handler) {
      const id = ++nextMenuId;
      menuItems.set(id, { id, title, handler });
      return id;
    },
    GM_unregisterMenuCommand(id) {
      unregisters++;
      menuItems.delete(id);
    },
    document: {
      body: null,
      cookie: '',
      head: { appendChild() {} },
      documentElement: { lang: 'zh-CN', classList: { toggle() {}, add() {}, remove() {} }, appendChild() {} },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', isConnected: false }),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    ...extra,
  });
  return { ctx, api: ctx.__test, menuItems, getUnregisters: () => unregisters };
}

// 1. Short link normalization, registry & protocol-relative URLs
{
  const { api } = createHarness();
  assert.equal(api.normalizeTcoKey('http://T.CO/AbC123/'), 'https://t.co/AbC123');
  assert.equal(api.normalizeTcoKey('https://t.co/a/b'), '');
  assert.equal(api.normalizeTcoKey('https://example.com/abc'), '');

  assert.equal(api.registerPostShortUrl('https://t.co/abc1', 'https://example.com/article?id=1'), true);
  assert.equal(api.registerPostShortUrl('https://t.co/abc1', 'https://example.com/article?id=1'), false, 'Duplicate registration should be no-op');
  assert.equal(api.registerPostShortUrl('https://t.co/abc2', 'https://t.co/loop'), false, 't.co -> t.co loop must be rejected');
  assert.equal(api.registerPostShortUrl('https://t.co/abc3', 'javascript:alert(1)'), false, 'Unsafe scheme must be rejected');

  api.harvestShortUrlsFromObject({
    url: 'https://t.co/obj1',
    expanded_url: 'https://docs.example.org/short',
    unwound_url: 'https://docs.example.org/full-guide',
  });
  api.harvestShortUrlsFromCard(
    { url: 'https://t.co/card1' },
    [{ key: 'unified_card', value: { string_value: JSON.stringify({ destination_objects: { d1: { data: { url_data: { url: 'https://news.example.org/story' } } } } }) } }],
  );
  api.harvestShortUrlsFromCard(
    { url: 'https://t.co/card2' },
    [{ key: 'card_url', value: { string_value: 'https://blog.example.org/post' } }],
  );
  assert.equal(api.registerPostShortUrl('https://t.co/obj1', 'https://docs.example.org/full-guide'), false, 'unwound_url should take precedence');
  assert.equal(api.registerPostShortUrl('https://t.co/card1', 'https://news.example.org/story'), false, 'unified_card destination URL should register');
  assert.equal(api.registerPostShortUrl('https://t.co/card2', 'https://blog.example.org/post'), false, 'card_url should register');

  assert.equal(api.toAbsoluteXUrl('//flow.google.com/path'), 'https://flow.google.com/path', 'Protocol-relative URL must resolve to https://');
  assert.equal(api.toAbsoluteXUrl('/alice/status/123'), 'https://x.com/alice/status/123');
  assert.equal(api.toAbsoluteXUrl('https://example.com/a'), 'https://example.com/a');
  assert.equal(api.looksLikeTweetUrlText('example.com/foo…', 'https://example.com/foo/bar'), true);
  assert.equal(api.looksLikeTweetUrlText('@alice', 'https://x.com/alice'), false);
  assert.equal(api.looksLikeTweetUrlText('#AI', 'https://x.com/hashtag/AI'), false);
}

// 2. Tampermonkey menu commands registration, refresh, and dependency toggling
{
  const { api, menuItems, getUnregisters } = createHarness();
  api.state.settings.layoutEnabled = false;
  api.state.settings.layoutMasonry = false;
  api.state.settings.compactMediaLayout = true;
  api.state.settings.expandPostShortLinks = true;
  api.registerMenuCommands();
  const initialTitles = [...menuItems.values()].map((item) => item.title);
  assert.ok(initialTitles.some((t) => t.includes('打开 / 关闭面板')), 'Panel toggle command missing');
  assert.ok(initialTitles.some((t) => t.startsWith('[✓]') && t.includes('图文混排')), 'Enabled compactMediaLayout should show [✓]');
  assert.ok(initialTitles.some((t) => t.startsWith('[ ]') && t.includes('双栏瀑布流')), 'Disabled layoutMasonry should show [ ]');

  const countBefore = getUnregisters();
  api.refreshMenuCommands(['theme']);
  assert.equal(getUnregisters(), countBefore, 'Untracked setting should not re-register menu commands');

  api.state.settings.compactMediaLayout = false;
  api.refreshMenuCommands(['compactMediaLayout']);
  assert.ok(getUnregisters() > countBefore, 'Tracked setting change should refresh menu commands');
  const refreshedTitles = [...menuItems.values()].map((item) => item.title);
  assert.ok(refreshedTitles.some((t) => t.startsWith('[ ]') && t.includes('图文混排')), 'Updated menu label should reflect off state');

  // Toggling masonry from menu auto-enables layoutEnabled
  const masonryCmd = [...menuItems.values()].find((item) => item.title.includes('双栏瀑布流'));
  assert.ok(masonryCmd, 'Masonry menu command must exist');
  masonryCmd.handler();
  assert.equal(api.state.settings.layoutMasonry, true);
  assert.equal(api.state.settings.layoutEnabled, true, 'Enabling masonry from menu must also enable layoutEnabled');
}

// 3. Waterfall & inline Who-to-follow route exclusions
{
  const { ctx, api } = createHarness();
  const excludedWaterfall = [
    ['/notifications', ''],
    ['/notifications/mentions', ''],
    ['/explore', ''],
    ['/explore/tabs/for-you', ''],
    ['/i/connect_people', ''],
    ['/i/trends', ''],
    ['/i/lists', ''],
    ['/alice/lists', ''],
    ['/alice/media', ''],
    ['/alice/followers', ''],
    ['/alice/following', ''],
    ['/alice/status/12345', ''],
    ['/compose/post', ''],
    ['/search', '?q=ai&f=user'],
  ];
  for (const [pathname, search] of excludedWaterfall) {
    ctx.location.pathname = pathname;
    ctx.location.search = search;
    assert.equal(api.isWaterfallExcludedRoute(), true, `Waterfall must exclude ${pathname}${search}`);
  }
  const allowedWaterfall = [
    ['/home', ''],
    ['/i/history', ''],
    ['/i/lists/123456789', ''],
    ['/search', '?q=ai&f=live'],
    ['/alice', ''],
  ];
  for (const [pathname, search] of allowedWaterfall) {
    ctx.location.pathname = pathname;
    ctx.location.search = search;
    assert.equal(api.isWaterfallExcludedRoute(), false, `Waterfall must allow ${pathname}${search}`);
  }

  const excludedWho = [
    ['/alice/followers', ''],
    ['/alice/following', ''],
    ['/alice/verified_followers', ''],
    ['/i/connect_people', ''],
    ['/search', '?q=bob&f=user'],
  ];
  for (const [pathname, search] of excludedWho) {
    ctx.location.pathname = pathname;
    ctx.location.search = search;
    assert.equal(api.isInlineWhoToFollowExcludedRoute(), true, `Inline Who-to-follow must exclude ${pathname}${search}`);
  }
  ctx.location.pathname = '/home';
  ctx.location.search = '';
  assert.equal(api.isInlineWhoToFollowExcludedRoute(), false);
}

// 4. Layout CSS clamps manual width to viewport and hides drawers without off-screen translation
{
  const { api } = createHarness();
  api.state.settings.layoutHideMessageGrok = true;
  const css = api.buildLayoutCss({
    autoWidth: false,
    timelineWidth: 1400,
    leftbarWidth: 150,
    effectiveLeftbarWidth: 150,
    hideLeftbar: false,
    hideSidebar: false,
    expandCenter: false,
  });
  assert.match(css, /\.BetterX-layout-main > div\s*\{[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100%\s*!important;/);
  assert.match(css, /\.BetterX-layout-row\s*\{[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100%\s*!important;/);
  assert.match(css, /\.BetterX-layout-primary\s*\{[^}]*max-width:\s*1400px\s*!important;[^}]*flex:\s*1 1 1400px\s*!important;/);
  assert.match(css, /@media \(min-width: 500px\)/, 'Desktop leftbar width must be guarded for mobile viewports');
  assert.doesNotMatch(css, /translate\(200px,\s*200px\)/, 'Hidden drawers must not translate off-screen and cause horizontal overflow');
  assert.match(css, /\[data-testid="GrokDrawer"\][^{]*\[data-slot="xds-dock-window"\][^{]*\{[^}]*visibility:\s*hidden\s*!important;[^}]*width:\s*0\s*!important;/);
  assert.match(css, /main:has\(~ aside form\[role="search"\]\)/, 'New X search bar should dock to the top of <main> when sidebar is visible');
  assert.match(css, /main ~ aside div:has\(> div > form\[role="search"\]\)/);
  assert.match(css, /\.BetterX-layout-left-col\s*\{[^}]*width:\s*150px\s*!important;/);
  assert.match(css, /main\.BetterX-layout-primary\s*\{[^}]*max-width:\s*min\(1400px,\s*100%\)\s*!important;/);
  assert.match(css, /\.BetterX-layout-outer-grid > \.BetterX-layout-row\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1400px\)\s*minmax\(0,\s*1fr\)\s*!important;/, 'Manual timelineWidth should take priority over right sidebar track');
  assert.match(css, /\.BetterX-layout-shell:has\(\.BetterX-layout-sidebar\):not\(:has\(\.BetterX-layout-sidebar /, 'Empty sidebar should drop +424px shell width reserve without nesting :has()');

  const narrowLeftCss = api.buildLayoutCss({
    autoWidth: false,
    timelineWidth: 900,
    leftbarWidth: 80,
    effectiveLeftbarWidth: 80,
    hideLeftbar: false,
    hideSidebar: false,
    expandCenter: false,
  });
  assert.match(narrowLeftCss, /--x-sidebar-expanded:\s*0\s*!important;/, 'Narrow manual leftbar should collapse new X sidebar to icon mode');

  api.state.settings.layoutMasonry = true;
  const expandCss = api.buildLayoutCss({
    autoWidth: true,
    timelineWidth: 600,
    leftbarWidth: 256,
    effectiveLeftbarWidth: 256,
    hideLeftbar: true,
    hideSidebar: true,
    expandCenter: true,
  });
  assert.match(expandCss, /\.BetterX-layout-left-col\s*\{\s*display:\s*none\s*!important;/);
  assert.match(expandCss, /\.BetterX-layout-sidebar\s*\{\s*display:\s*none\s*!important;/);
  assert.match(expandCss, /\.BetterX-layout-outer-grid > \.BetterX-layout-row\s*\{\s*grid-column:\s*1 \/ -1\s*!important;/);
  assert.match(expandCss, /\.BetterX-waterfall > li\.BetterX-waterfall-card\s*\{\s*width:\s*calc\(50% - 6px\)\s*!important;/);
  assert.match(expandCss, /\.BetterX-waterfall > li > \.BetterX-long-toggle\s*\{[^}]*translate:\s*0 var\(--bx-lane-y,\s*0px\)/, 'Long-post toggle must translate with its waterfall card');
  assert.match(expandCss, /\.BetterX-waterfall > li\.BetterX-waterfall-empty[^{]*\{\s*height:\s*0\s*!important;/, 'Hidden waterfall cards must collapse to 0px height');
  assert.match(css, /\.BetterX-layout-left-width-target nav a[^{]*\{\s*padding-inline:\s*10px\s*!important;/, '150px manual leftbar should tighten nav padding to prevent label truncation');
  api.state.settings.layoutMasonry = false;
}

// 5. Markdown metadata helpers: metric token parsing & title derivation
{
  const { api } = createHarness();
  assert.equal(api.formatMetricCount('1174'), '1,174');
  assert.equal(api.formatMetricCount('0'), '0');
  assert.equal(api.formatMetricCount('1.2万'), '1.2万');
  assert.equal(api.extractLeadingMetricToken('13 回复。回复'), '13');
  assert.equal(api.extractLeadingMetricToken('1174 次查看。查看帖子分析'), '1,174');
  assert.equal(api.extractLeadingMetricToken('书签'), '');
  assert.equal(api.extractMetricFromGroupLabel('13 回复、2 次转帖、17 喜欢、10 书签、1174 次观看', '次观看|观看|views?'), '1,174');
  assert.equal(api.derivePostTitle('First line with [docs](https://docs.example.org)\nSecond line', '', '', [], 'Alice'), 'First line with docs');
  assert.equal(api.derivePostTitle('', 'Explicit Article Title', '', [], 'Alice'), 'Explicit Article Title');
  assert.equal(api.derivePostTitle('', '', '', ['- [Docs Portal](https://portal.example.org)'], 'Alice'), 'Docs Portal');
  assert.equal(api.derivePostTitle('', '', '', [], 'Alice'), 'Alice 的帖子');
}

// 6. getPostElementText & extractAuthor avoid cloneNode(true) on nested-article New X posts
{
  const { api } = createHarness();
  const textNode = (value) => ({ nodeType: 3, nodeValue: value });
  const elem = (tagName, children = [], attrs = {}) => {
    const node = {
      nodeType: 1, tagName: tagName.toUpperCase(), childNodes: children,
      getAttribute: (k) => attrs[k] ?? null,
      get textContent() { return children.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join(''); },
      get innerText() { return this.textContent; },
      querySelector: () => null,
      querySelectorAll: () => [],
      closest: () => null,
      cloneNode() { throw new Error('cloneNode must not be called on live post DOM'); },
    };
    return node;
  };
  const outerText = elem('span', [textNode('Outer body ')]);
  const quoted = elem('article', [elem('span', [textNode('Quoted text')])]);
  const nameDiv = elem('div', [textNode('Dev User')], { dir: 'auto' });
  const nameLink = elem('a', [nameDiv], { href: '/dev_user' });
  const article = elem('article', [nameLink, outerText, quoted]);
  nameLink.querySelector = (sel) => (sel.includes('dir="auto"') ? nameDiv : null);
  nameLink.closest = (sel) => (sel === 'article' ? article : null);
  article.querySelector = (sel) => (sel === 'article' ? quoted : null);
  article.querySelectorAll = (sel) => (sel === 'a[href^="/"]' ? [nameLink] : []);

  const extracted = api.getPostElementText(article);
  assert.ok(extracted.includes('Outer body') && !extracted.includes('Quoted text'), 'must skip nested article text without cloneNode');
  const author = api.extractAuthor(article, 'https://x.com/dev_user/status/950001');
  assert.equal(author.displayName, 'Dev User');
  assert.equal(author.username, '@dev_user');
}

// 7. Lightbox preserves background repost/compose hiding, hides badge, and narrows waterfall compact media
{
  const rootClasses = new Set();
  const { ctx, api } = createHarness({
    document: {
      body: null,
      cookie: '',
      head: { appendChild() {} },
      documentElement: {
        lang: 'zh-CN',
        classList: {
          toggle(cls, force) {
            const next = force === undefined ? !rootClasses.has(cls) : Boolean(force);
            if (next) rootClasses.add(cls); else rootClasses.delete(cls);
            return next;
          },
          add(cls) { rootClasses.add(cls); },
          remove(cls) { rootClasses.delete(cls); },
          contains(cls) { return rootClasses.has(cls); },
        },
        appendChild() {},
      },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '', isConnected: false }),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  });
  api.state.settings.hideReposts = true;
  api.state.settings.hideQuickCompose = true;

  ctx.location.pathname = '/home';
  api.syncMediaLightboxRoot();
  api.syncRepostHidingRoot();
  api.syncQuickComposeHidingRoot();
  assert.equal(rootClasses.has('BetterX-hide-reposts'), true);
  assert.equal(rootClasses.has('BetterX-hide-quick-compose'), true);
  assert.equal(rootClasses.has('BetterX-media-lightbox-open'), false);

  ctx.location.pathname = '/alice/status/123456789/photo/1';
  api.syncMediaLightboxRoot();
  api.syncRepostHidingRoot();
  api.syncQuickComposeHidingRoot();
  assert.equal(rootClasses.has('BetterX-hide-reposts'), true, 'Lightbox must keep background reposts hidden');
  assert.equal(rootClasses.has('BetterX-hide-quick-compose'), true, 'Lightbox must keep background quick compose hidden');
  assert.equal(rootClasses.has('BetterX-media-lightbox-open'), true, 'Lightbox route must mark root to hide floating badge');

  ctx.location.pathname = '/alice/status/123456789';
  api.syncMediaLightboxRoot();
  api.syncRepostHidingRoot();
  api.syncQuickComposeHidingRoot();
  assert.equal(rootClasses.has('BetterX-hide-reposts'), false, 'Post detail must restore repost visibility');
  assert.equal(rootClasses.has('BetterX-hide-quick-compose'), false, 'Post detail must not apply home quick-compose hiding');
  assert.equal(rootClasses.has('BetterX-media-lightbox-open'), false);

  assert.match(api.BETTERX_STYLE_BASE, /html\.BetterX-media-lightbox-open #BetterX-root:not\(\.is-open\) #BetterX-badge/);
  assert.match(api.BETTERX_STYLE_BASE, /\.BetterX-waterfall\.BetterX-waterfall-narrow article \.BetterX-inline-media-host\s*\{\s*display:\s*block\s*!important;/);
  assert.equal(api.layoutRootAffectsStructure({
    closest: () => null,
    matches: (sel) => sel.includes('nav:not(.BetterX-media-grid)'),
    querySelector: () => null,
  }), true, 'Re-mounted New X sidebar nav must trigger layout structure rebind');
  assert.equal(api.layoutRootAffectsStructure({
    closest: (sel) => (sel.includes('article') ? {} : null),
    matches: () => true,
    querySelector: () => null,
  }), false, 'Nodes inside tweet articles must not trigger full layout refresh');
}

console.log('New feature unit regressions passed: short links, menu commands, route guards and responsive layout CSS.');
