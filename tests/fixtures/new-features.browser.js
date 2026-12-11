(() => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const visible = (el) => getComputedStyle(el).display !== 'none';

  window.__runNewFeatureTests = async (api, check) => {
    await check('short links expand inline and restore cleanly when toggled off', async () => {
      const previous = { ...api.state.settings };
      const host = document.createElement('div');
      host.innerHTML = `<article data-testid="tweet">
        <a href="/alice/status/910001"><time datetime="2026-12-10T01:00:00Z">1h</time></a>
        <div data-testid="tweetText">
          Read <a id="tco-link" href="https://t.co/xyz987">example.com/very/long…</a>
          and <a id="x-link" href="/alice/status/910002"><span>x.com/alice/stat</span><span aria-hidden="true">…</span></a>
          with <a id="mention-link" href="/bob">@bob</a>
        </div>
      </article>`;
      document.body.appendChild(host);
      try {
        api.registerPostShortUrl('https://t.co/xyz987', 'https://example.com/very/long/full-article?ref=bx');
        api.applySettingsSnapshot({ ...previous, expandPostShortLinks: true });
        api.applyPostShortLinks(host);
        const tco = host.querySelector('#tco-link');
        const xlink = host.querySelector('#x-link');
        const mention = host.querySelector('#mention-link');
        assert(tco.getAttribute('href') === 'https://example.com/very/long/full-article?ref=bx', 't.co href was not expanded');
        assert(tco.textContent === 'https://example.com/very/long/full-article?ref=bx', 't.co display text was not expanded');
        assert(tco.classList.contains('BetterX-expanded-link'), 'Missing expanded class on t.co link');
        assert(xlink.textContent === 'https://x.com/alice/status/910002', 'Truncated x.com link text was not expanded');
        assert(mention.textContent === '@bob' && mention.getAttribute('href') === '/bob', 'Mention anchor should not be rewritten');

        api.applySettingsSnapshot({ ...previous, expandPostShortLinks: false });
        api.applyPostShortLinks(host);
        assert(tco.getAttribute('href') === 'https://t.co/xyz987', 't.co href did not restore');
        assert(tco.textContent === 'example.com/very/long…', 't.co display text did not restore');
        assert(xlink.querySelector('span[aria-hidden="true"]'), 'Truncated x.com link innerHTML did not restore');
        assert(!document.documentElement.classList.contains('BetterX-expand-short-links'), 'Root class was not cleared');
        return { expanded: true, restored: true };
      } finally {
        host.remove();
        api.applySettingsSnapshot(previous);
        await api.state.dbWriteQueue;
      }
    });

    await check('markdown copy handles standard posts, X Articles, protocol-relative links and preview cards', async () => {
      const previous = { ...api.state.settings };
      const host = document.createElement('div');
      host.innerHTML = `
        <article id="std-post" data-testid="tweet">
          <div data-testid="User-Name"><a href="/alice"><span>Elena Chen</span></a><span>@alice</span></div>
          <a href="/alice/status/920001"><time datetime="2026-12-10T02:00:00Z">2h</time></a>
          <div data-testid="tweetText">Check <a href="https://t.co/mdlink1">docs.example.org/g…</a></div>
          <div data-testid="tweetPhoto"><img alt="Architecture diagram" src="https://pbs.twimg.com/media/MdImgOne?format=jpg&amp;name=small"></div>
          <div data-testid="tweetPhoto"><img alt="Image" src="https://pbs.twimg.com/media/MdImgTwo?format=png&amp;name=medium"></div>
          <div data-testid="card.wrapper"><a href="https://t.co/mdcard1"><span>Docs Portal</span></a></div>
          <div data-testid="quoteTweet">
            <div data-testid="User-Name"><span>Bob</span><span>@bob</span></div>
            <a href="/bob/status/920002"><time datetime="2026-12-09T02:00:00Z">1d</time></a>
            <div data-testid="tweetText">Quoted body text</div>
          </div>
          <div role="group" aria-label="42 回复、8 次转帖、128 喜欢、2345 次观看">
            <button data-testid="reply" type="button" aria-label="42 回复。回复">42</button>
            <button data-testid="retweet" type="button" aria-label="8 次转帖。转帖">8</button>
            <button data-testid="like" type="button" aria-label="128 喜欢次数。喜欢">128</button>
            <a href="/alice/status/920001/analytics" aria-label="2345 次查看。查看帖子分析">2,345</a>
            <button data-testid="bookmark" type="button" aria-label="书签"></button>
          </div>
        </article>
        <article id="x-article-post" data-testid="tweet" tabindex="-1">
          <div data-testid="User-Name"><span>Serva</span><span>@servasyy_ai</span></div>
          <a href="/servasyy_ai/status/920010"><time datetime="2026-12-10T03:00:00Z">3h</time></a>
          <article data-testid="twitterArticleReadView" role="article">
            <a href="/servasyy_ai/article/920010/media/1"><div data-testid="article-cover-image"><img src="https://pbs.twimg.com/media/ArtCover?format=jpg&amp;name=large"></div></a>
            <div data-testid="twitter-article-title">Deep Guide to AI Plans</div>
            <a href="/servasyy_ai/status/920010/analytics" aria-label="1174 次查看。查看帖子分析">1,174</a>
            <div data-testid="twitterArticleRichTextView">
              <div data-block="true" class="longform-unstyled">Opening paragraph with <a href="//flow.google.com">flow.google.com</a>.</div>
              <h2 data-block="true" class="longform-header-two">Section One</h2>
              <section data-block="true"><div data-testid="tweetPhoto"><img alt="Chart" src="https://pbs.twimg.com/media/ArtInline1?format=png&amp;name=large"></div></section>
              <blockquote data-block="true" class="longform-blockquote">Important takeaway</blockquote>
            </div>
          </article>
          <div role="group" aria-label="13 回复、2 次转帖、17 喜欢、10 书签、1174 次观看">
            <button data-testid="reply" type="button" aria-label="13 回复。回复">13</button>
            <button data-testid="retweet" type="button" aria-label="2 次转帖。转帖">2</button>
            <button data-testid="like" type="button" aria-label="17 喜欢次数。喜欢">17</button>
            <button data-testid="bookmark" type="button" aria-label="10 书签。加入书签">10</button>
          </div>
        </article>
        <article id="x-article-preview" data-testid="tweet">
          <div data-testid="User-Name"><span>Serva</span><span>@servasyy_ai</span></div>
          <a href="/servasyy_ai/status/920011"><time datetime="2026-12-10T04:00:00Z">4h</time></a>
          <div>
            <div data-testid="article-cover-image"><img src="https://pbs.twimg.com/media/ArtPrev?format=jpg&amp;name=large"></div>
            <div><span>文章</span><div>Preview Headline Here</div><div>First line of the article excerpt.</div></div>
          </div>
          <div role="group"><button data-testid="reply" type="button" aria-label="3 回复。回复">3</button><button data-testid="like" type="button" aria-label="9 喜欢次数。喜欢">9</button></div>
        </article>
      `;
      document.body.appendChild(host);
      try {
        api.registerPostShortUrl('https://t.co/mdlink1', 'https://docs.example.org/guide');
        api.registerPostShortUrl('https://t.co/mdcard1', 'https://portal.example.org/start');
        api.applySettingsSnapshot({ ...previous, mediaDownload: true, expandPostShortLinks: true });
        api.injectDownloadButtons(host);
        api.injectCopyMarkdownButtons(host);

        const std = host.querySelector('#std-post');
        const stdGroup = std.querySelector('[role="group"]');
        const dlCtrl = stdGroup.querySelector('.BetterX-download-controls');
        const mdCtrl = stdGroup.querySelector('.BetterX-copy-md-controls');
        assert(dlCtrl && mdCtrl && dlCtrl.nextElementSibling === mdCtrl, 'Copy MD button must mount right after download controls');
        assert(Math.round(stdGroup.getBoundingClientRect().height) <= 26, 'Action bar height inflated: ' + stdGroup.getBoundingClientRect().height);

        const stdMd = api.buildPostMarkdown(std);
        assert(!stdMd.includes('t.co/'), 'Standard post Markdown still contains t.co short URL: ' + stdMd);
        assert(stdMd.startsWith('# Check https://docs.example.org/guide'), 'Missing H1 title on standard post: ' + stdMd);
        assert(stdMd.includes('- **作者**：Elena Chen (@alice)'), 'Missing author metadata: ' + stdMd);
        assert(stdMd.includes('- **链接**：') && stdMd.includes('/alice/status/920001'), 'Missing original link metadata');
        assert(stdMd.includes('- **数据**：阅读 2,345 · 点赞 128 · 回复 42 · 转发 8'), 'Missing engagement metrics on standard post: ' + stdMd);
        assert(!stdMd.includes('收藏'), 'Timeline bookmark button without count must not emit fake bookmark metric');
        assert(stdMd.includes('[https://docs.example.org/guide](https://docs.example.org/guide)'), 'Missing expanded body link');
        assert(stdMd.includes('![Architecture diagram](https://pbs.twimg.com/media/MdImgOne?format=jpg&name=orig)'), 'Missing upgraded photo 1 with alt');
        assert(stdMd.includes('![image-2](https://pbs.twimg.com/media/MdImgTwo?format=jpg&name=orig)'), 'Missing upgraded photo 2');
        assert(stdMd.includes('- [Docs Portal](https://portal.example.org/start)'), 'Missing card link');
        assert(stdMd.includes('> **Bob** (@bob)') && stdMd.includes('> Quoted body text'), 'Missing quoted tweet blockquote');

        const artPost = host.querySelector('#x-article-post');
        const readView = artPost.querySelector('[data-testid="twitterArticleReadView"]');
        assert(!readView.querySelector('.BetterX-copy-md-controls'), 'Copy button must not inject inside twitterArticleReadView');
        const artMd = api.buildPostMarkdown(artPost);
        assert(artMd.startsWith('# Deep Guide to AI Plans\n'), 'X Article H1 title should be at top: ' + artMd);
        assert(artMd.split('# Deep Guide to AI Plans').length === 2, 'X Article H1 title was duplicated');
        assert(artMd.includes('- **数据**：阅读 1,174 · 点赞 17 · 回复 13 · 转发 2 · 收藏 10'), 'Missing X Article engagement metrics: ' + artMd);
        assert(artMd.includes('## Section One'), 'Missing X Article H2 heading');
        assert(artMd.includes('[flow.google.com](https://flow.google.com/)'), 'Protocol-relative link was not normalized to https://: ' + artMd);
        assert(!artMd.includes('https://x.com//flow.google.com'), 'Broken x.com// protocol-relative URL');
        assert(!artMd.includes('/analytics'), 'Article read view must not be misidentified as a quoted tweet pointing to /analytics');
        assert(artMd.includes('![Chart](https://pbs.twimg.com/media/ArtInline1?format=jpg&name=orig)'), 'Missing inline article image');
        assert(!artMd.includes('\n\nChart\n\n'), 'Media alt text leaked as duplicate plain paragraph');
        assert(artMd.split('ArtInline1').length === 2, 'Inline article image was duplicated at bottom');
        assert(artMd.includes('> Important takeaway'), 'Missing article blockquote');

        const prevMd = api.buildPostMarkdown(host.querySelector('#x-article-preview'));
        assert(prevMd.startsWith('# Preview Headline Here\n') && prevMd.includes('First line of the article excerpt.'), 'Missing timeline Article preview title/excerpt: ' + prevMd);
        assert(prevMd.includes('- **数据**：点赞 9 · 回复 3'), 'Missing preview card engagement metrics: ' + prevMd);
        assert(prevMd.includes('ArtPrev') && prevMd.includes('name=orig'), 'Missing timeline Article preview cover image');
        return { standardMd: true, articleReadViewMd: true, articlePreviewMd: true };
      } finally {
        host.remove();
        api.applySettingsSnapshot(previous);
        await api.state.dbWriteQueue;
      }
    });

    await check('compact media layout formats timeline posts/cards, skips focal detail posts and cleans up on toggle off', async () => {
      const previous = { ...api.state.settings };
      const previousUrl = location.href;
      const previousHistory = history.state;
      const host = document.createElement('div');
      host.style.cssText = 'width:700px';
      host.innerHTML = `
        <article id="focal-post" data-testid="tweet" tabindex="-1">
          <a href="/alice/status/930001"><time datetime="2026-12-10T01:00:00Z">1h</time></a>
          <div>
            <div data-testid="tweetText">Focal detail tweet</div>
            <div><div data-testid="tweetPhoto"><img src="https://pbs.twimg.com/media/Hero1?format=jpg&amp;name=large"></div></div>
          </div>
        </article>
        <article id="reply-post" data-testid="tweet">
          <a href="/bob/status/930002"><time datetime="2026-12-10T01:05:00Z">55m</time></a>
          <div>
            <div data-testid="tweetText">Reply with photo</div>
            <div><div data-testid="tweetPhoto"><img src="https://pbs.twimg.com/media/Reply1?format=jpg&amp;name=large"></div></div>
          </div>
        </article>
        <article id="card-post" data-testid="tweet">
          <a href="/carol/status/930003"><time datetime="2026-12-10T01:10:00Z">50m</time></a>
          <div>
            <div data-testid="tweetText">Link preview post</div>
            <div><div data-testid="card.wrapper"><div data-testid="card.layoutLarge.media"><img src="https://pbs.twimg.com/card_img/123"></div></div></div>
          </div>
        </article>
        <article id="poll-post" data-testid="tweet">
          <a href="/dave/status/930004"><time datetime="2026-12-10T01:15:00Z">45m</time></a>
          <div>
            <div data-testid="tweetText">Poll post</div>
            <div><div data-testid="card.wrapper"><div data-testid="cardPoll">Option A</div></div></div>
          </div>
        </article>
      `;
      document.body.appendChild(host);
      try {
        history.replaceState(null, '', '/alice/status/930001');
        api.applySettingsSnapshot({ ...previous, compactMediaLayout: true });
        api.applyCompactMediaLayout(host);

        const focal = host.querySelector('#focal-post');
        const reply = host.querySelector('#reply-post');
        const card = host.querySelector('#card-post');
        const poll = host.querySelector('#poll-post');
        assert(focal.classList.contains('BetterX-compact-media-skip'), 'Focal detail tweet must be marked skip');
        assert(!focal.querySelector('.BetterX-inline-media-box, .BetterX-compact-media-only'), 'Focal detail tweet must not be compacted');
        assert(reply.querySelector('.BetterX-inline-media-host') && reply.querySelector('.BetterX-inline-media-box'), 'Reply tweet should use inline media layout');
        assert(getComputedStyle(reply.querySelector('.BetterX-inline-media-host')).display === 'grid', 'Desktop inline media host should render as grid');
        assert(card.querySelector('.BetterX-inline-media-box.BetterX-inline-media-card'), 'Large link card should use compact card layout');
        assert(!poll.querySelector('.BetterX-inline-media-box, .BetterX-compact-media-only'), 'Polls must not be compacted');

        api.applySettingsSnapshot({ ...previous, compactMediaLayout: false });
        api.applyCompactMediaLayout(host);
        assert(!host.querySelector('.BetterX-inline-media-box, .BetterX-compact-media-skip, .BetterX-inline-media-host'), 'Compact classes were not cleared on toggle off');
        return { focalSkipped: true, replyCompacted: true, cardCompacted: true, pollPreserved: true };
      } finally {
        host.remove();
        history.replaceState(previousHistory, '', previousUrl);
        api.applySettingsSnapshot(previous);
        await api.state.dbWriteQueue;
      }
    });

    await check('inline Who-to-follow hides primary-column modules while protecting /followers and /search?f=user', async () => {
      const previous = { ...api.state.settings };
      const previousUrl = location.href;
      const previousHistory = history.state;
      const primary = document.querySelector('main [data-testid="primaryColumn"]');
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div data-testid="cellInnerDiv" id="normal-tweet-cell"><div><article data-testid="tweet"><div data-testid="tweetText">Ordinary post</div></article></div></div>
        <div data-testid="cellInnerDiv" id="wtf-heading"><div><h2>推荐关注</h2></div></div>
        <div data-testid="cellInnerDiv" id="wtf-user-1"><div><div data-testid="UserCell">Suggested 1</div></div></div>
        <div data-testid="cellInnerDiv" id="wtf-user-2"><div><div data-testid="UserCell">Suggested 2</div></div></div>
        <div data-testid="cellInnerDiv" id="wtf-connect"><div><a href="/i/connect_people?user_id=99">显示更多</a></div></div>
        <div data-testid="cellInnerDiv" id="wtf-divider"><div></div></div>
      `;
      primary.appendChild(wrap);
      const cellVisible = (id) => visible(wrap.querySelector(`#${id}`).firstElementChild);
      try {
        history.replaceState(null, '', '/home');
        api.applySettingsSnapshot({ ...previous, hideWhoToFollow: true });
        api.applyDismissWidgetHiding();
        assert(cellVisible('normal-tweet-cell'), 'Ordinary timeline post was hidden');
        for (const id of ['wtf-heading', 'wtf-user-1', 'wtf-user-2', 'wtf-connect', 'wtf-divider']) {
          assert(!cellVisible(id), `Inline Who-to-follow cell was not hidden: ${id}`);
        }

        // Route protection: /followers and /search?f=user must restore UserCells
        history.replaceState(null, '', '/alice/followers');
        api.sweepInlineWhoToFollow(primary);
        assert(cellVisible('wtf-user-1') && cellVisible('wtf-user-2'), '/followers UserCells were mistakenly hidden');

        history.replaceState(null, '', '/search?q=ai&f=user');
        api.sweepInlineWhoToFollow(primary);
        assert(cellVisible('wtf-user-1') && cellVisible('wtf-user-2'), '/search?f=user UserCells were mistakenly hidden');

        // Back to /home -> hidden again, then toggle off -> restored
        history.replaceState(null, '', '/home');
        api.sweepInlineWhoToFollow(primary);
        assert(!cellVisible('wtf-user-1'), 'Returning to /home did not re-hide inline Who-to-follow');

        api.applySettingsSnapshot({ ...previous, hideWhoToFollow: false });
        api.applyDismissWidgetHiding();
        assert(cellVisible('wtf-heading') && cellVisible('wtf-user-1') && cellVisible('wtf-connect'), 'Disabling hideWhoToFollow did not restore inline cells');
        return { hiddenOnHome: true, followersProtected: true, userSearchProtected: true, reversible: true };
      } finally {
        wrap.remove();
        history.replaceState(previousHistory, '', previousUrl);
        api.applySettingsSnapshot(previous);
        await api.state.dbWriteQueue;
      }
    });

    await check('long-post ResizeObserver batches via rAF without errors and manual layout clamps without horizontal overflow', async () => {
      const previous = { ...api.state.settings };
      const previousUrl = location.href;
      const previousHistory = history.state;
      const primary = document.querySelector('main [data-testid="primaryColumn"]');
      const cell = document.createElement('div');
      cell.setAttribute('data-testid', 'cellInnerDiv');
      cell.innerHTML = `<div class="holder"><article data-testid="tweet" style="height:2600px">
        <a href="/alice/status/940001"><time datetime="2026-12-10T05:00:00Z">5h</time></a>
        <div data-testid="tweetText">Very long post</div>
      </article></div>`;
      const grok = document.createElement('div');
      grok.setAttribute('data-testid', 'GrokDrawer');
      grok.style.cssText = 'position:fixed;right:0;bottom:0;width:400px;height:60px';
      primary.appendChild(cell);
      document.body.appendChild(grok);
      const errCountBefore = window.__browserErrors.length;
      try {
        history.replaceState(null, '', '/home');
        api.applySettingsSnapshot({
          ...previous,
          layoutEnabled: true,
          layoutAutoWidth: false,
          timelineWidth: 1400,
          leftbarWidth: 150,
          layoutHideSidebar: false,
          layoutHideLeftbar: false,
          layoutFillCenter: false,
          layoutHideMessageGrok: true,
          foldLongPosts: true,
        });
        api.applyLayoutEnhancements();
        await nextFrame();
        await sleep(60);

        const toggle = cell.querySelector('.BetterX-long-toggle');
        const holder = cell.querySelector('.holder');
        assert(toggle && holder.classList.contains('BetterX-long-clipped'), 'Long post was not folded via rAF');
        toggle.click();
        assert(!holder.classList.contains('BetterX-long-clipped') && toggle.getAttribute('aria-expanded') === 'true', 'Clicking toggle did not expand long post');
        toggle.click();
        assert(holder.classList.contains('BetterX-long-clipped') && toggle.getAttribute('aria-expanded') === 'false', 'Clicking toggle did not re-fold long post');
        assert(window.__browserErrors.length === errCountBefore, 'Unexpected browser errors during long-post fold: ' + JSON.stringify(window.__browserErrors));

        const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
        assert(overflowPx <= 1, `Manual width + hidden GrokDrawer caused horizontal overflow: scrollW=${document.documentElement.scrollWidth}, innerW=${window.innerWidth}`);
        return { foldedViaRaf: true, toggledCleanly: true, horizontalOverflowPx: overflowPx };
      } finally {
        cell.remove();
        grok.remove();
        history.replaceState(previousHistory, '', previousUrl);
        api.applySettingsSnapshot(previous);
        api.applyLayoutEnhancements();
        await api.state.dbWriteQueue;
      }
    });

    await check('new X Tailwind/semantic DOM supports layout modes, compact media, short links, markdown and dismiss widgets', async () => {
      const previous = { ...api.state.settings };
      const previousUrl = location.href;
      const previousHistory = history.state;
      const legacyMain = document.querySelector('main[role="main"]');
      const legacyDisplay = legacyMain.style.display;
      const legacyPrimary = legacyMain.querySelector('[data-testid="primaryColumn"]');
      const legacyPrimaryParent = legacyPrimary?.parentElement;
      const legacyPrimaryNext = legacyPrimary?.nextSibling;
      legacyPrimary?.remove();
      legacyMain.style.display = 'none';

      const appFrame = document.createElement('div');
      appFrame.className = 'group/app-frame';
      appFrame.style.cssText = 'max-width:1280px;margin:0 auto;display:flex;flex-direction:column;--x-main-column-width:600px;';
      appFrame.innerHTML = `
        <div class="outer-grid" style="display:grid;grid-template-columns:auto 1fr;width:100%;">
          <div class="left-col" style="width:256px;">
            <div class="left-sticky" style="width:256px;--x-sidebar-expanded:1;">
              <nav aria-label="主要">
                <a href="/home">主页</a>
                <a href="/i/premium">订阅</a>
                <a href="/i/money">Money</a>
              </nav>
              <div id="new-nav-compose"><a href="/compose/post" aria-label="帖子">帖子</a></div>
            </div>
          </div>
          <div class="content-row" style="grid-column-start:2;display:grid;grid-template-columns:var(--x-main-column-width) minmax(0,1fr);">
            <main style="width:100%;max-width:var(--x-main-column-width);margin:0 auto;display:flex;flex-direction:column;">
              <div style="display:flex;flex-direction:column;">
                <header class="x-page-header-surface sticky" style="height:57px;">主页</header>
                <div id="new-quick-compose" style="height:108px;"><form><textarea aria-label="有什么新鲜事？"></textarea></form></div>
                <div class="max-w-[var(--x-timeline-max-width,600px)]" style="width:100%;max-width:var(--x-timeline-max-width,600px);margin:0 auto;">
                <ul style="position:relative;width:100%;height:900px;list-style:none;margin:0;padding:0;">
                  <li style="position:absolute;top:0;left:0;width:100%;">
                    <div role="article">
                      <a href="/dev_user/status/950001" tabindex="-1"></a>
                      <article role="none">
                        <div style="display:flex;gap:8px;">
                          <div style="width:40px;flex:none;"></div>
                          <div style="display:flex;flex-direction:column;flex:1;min-width:0;">
                            <div>
                              <div><a href="/dev_user">Dev User</a> <span>@dev_user</span> <a href="/dev_user/status/950001"><time datetime="2026-12-11T08:00:00Z">1h</time></a></div>
                              <div dir="auto"><span id="_r_1_-text">Check out <a href="https://github.com/example/betterx-new-dom">github.com/example/betterx…</a></span></div>
                            </div>
                            <div id="_r_1_-attachments">
                              <div style="aspect-ratio:16/9;"><img src="https://pbs.twimg.com/media/NewDomPhoto1.jpg" alt="diagram" style="width:100%;height:320px;"></div>
                            </div>
                            <div><div id="_r_1_-counts" role="group" aria-label="4 回复、2 转帖、19 点赞、120 次观看"></div></div>
                          </div>
                        </div>
                      </article>
                    </div>
                  </li>
                </ul>
              </div>
              </div>
            </main>
            <aside style="width:424px;display:flex;flex-direction:column;">
              <div class="new-search-wrap"><div><form role="search"><input data-testid="SearchBox_Search_Input"></form></div></div>
              <section id="new-live-on-x"><h2>X 上的直播</h2><ul data-fleetline-rows="true"><li><a href="/i/spaces/1abc/peek">Live Space</a></li></ul></section>
              <section id="new-whats-new"><h2>有什么新鲜事</h2><a href="/explore">显示更多</a></section>
              <section id="new-who-to-follow"><h2>推荐关注</h2><a href="/i/connect_people?user_id=1">显示更多</a></section>
              <nav aria-label="页脚"><a href="/tos">条款</a></nav>
            </aside>
          </div>
        </div>
        <div data-slot="xds-dock-window" id="new-grok-dock" style="width:52px;height:52px;"><button aria-label="展开 Grok"></button></div>
      `;
      document.body.appendChild(appFrame);

      try {
        history.replaceState(null, '', '/home');
        api.applySettingsSnapshot({
          ...previous,
          layoutEnabled: true,
          layoutAutoWidth: true,
          layoutHideSidebar: true,
          layoutHideLeftbar: false,
          layoutFillCenter: false,
          layoutCleanNavigation: true,
          compactMediaLayout: true,
          expandPostShortLinks: true,
          hideWhatsHappening: true,
          hideWhoToFollow: true,
          hideMoney: true,
          hideQuickCompose: true,
          hideNavCompose: true,
        });
        api.applyLayoutEnhancements();
        api.applyCompactMediaLayout(appFrame);
        api.applyPostShortLinks(appFrame);
        api.applyDismissWidgetHiding();
        await nextFrame();

        const newMain = appFrame.querySelector('main');
        const newAside = appFrame.querySelector('aside');
        const newLeft = appFrame.querySelector('.left-col');
        assert(newMain.classList.contains('BetterX-layout-primary'), 'New X <main> was not marked BetterX-layout-primary');
        assert(getComputedStyle(newAside).display === 'none', 'New X <aside> was not hidden when layoutHideSidebar=true');
        assert(appFrame.querySelector('a[href="/i/premium"]').classList.contains('BetterX-layout-clean-hidden'), 'New X nav premium link was not cleaned');
        assert(appFrame.querySelector('nav[aria-label="页脚"]').classList.contains('BetterX-layout-clean-hidden'), 'New X footer nav was not cleaned');
        assert(appFrame.querySelector('#new-live-on-x').classList.contains('BetterX-whatsnew-hidden'), 'New X Live on X card was not hidden');
        assert(appFrame.querySelector('#new-whats-new').classList.contains('BetterX-whatsnew-hidden'), 'New X What\'s happening card was not hidden');
        assert(appFrame.querySelector('#new-who-to-follow').classList.contains('BetterX-who-to-follow-hidden'), 'New X Who to follow card was not hidden');
        assert(appFrame.querySelector('a[href="/i/money"]').classList.contains('BetterX-money-hidden'), 'New X Money link was not hidden');
        assert(getComputedStyle(appFrame.querySelector('#new-quick-compose')).display === 'none', 'New X home quick-compose box was not hidden');
        assert(getComputedStyle(appFrame.querySelector('#new-nav-compose')).display === 'none', 'New X left sidebar Post button was not hidden');

        // Compact media + short link + markdown
        const newArticle = appFrame.querySelector('article');
        assert(newArticle.querySelector('.BetterX-inline-media-host'), 'New X compact media host was not applied');
        assert(newArticle.querySelector('#_r_1_-attachments').classList.contains('BetterX-inline-media-box'), 'New X attachments box was not marked inline media box');
        const expandedLink = newArticle.querySelector('a.BetterX-expanded-link');
        assert(expandedLink && expandedLink.textContent === 'https://github.com/example/betterx-new-dom', 'New X truncated link inside [id$="-text"] was not expanded');
        const md = api.buildPostMarkdown(newArticle);
        assert(md.includes('Check out [https://github.com/example/betterx-new-dom](https://github.com/example/betterx-new-dom)'), 'New X Markdown missed body text: ' + md);
        assert(md.includes('阅读 120'), 'New X Markdown missed engagement metrics: ' + md);

        // Hide leftbar mode releases col-start-2 and hides new X dock window
        api.applySettingsSnapshot({ ...api.state.settings, layoutHideLeftbar: true, layoutHideSidebar: false, layoutHideMessageGrok: true });
        api.applyLayoutEnhancements();
        await nextFrame();
        assert(getComputedStyle(newLeft).display === 'none', 'New X left column was not hidden');
        const newDock = appFrame.querySelector('#new-grok-dock');
        assert(getComputedStyle(newDock).visibility === 'hidden' && newDock.getBoundingClientRect().width === 0, 'New X Grok/Chat dock window was not hidden');
        assert(document.documentElement.scrollWidth - window.innerWidth <= 1, 'New X hideLeftbar caused horizontal overflow');

        // Manual timelineWidth mode prioritizes main column and collapses empty aside via valid non-nested :has() CSS
        api.applySettingsSnapshot({
          ...api.state.settings,
          layoutAutoWidth: false,
          timelineWidth: 1900,
          leftbarWidth: 150,
          layoutHideLeftbar: false,
          layoutHideSidebar: false,
          hideWhatsHappening: true,
          hideWhoToFollow: true,
          layoutCleanNavigation: true,
        });
        api.applyLayoutEnhancements();
        api.applyDismissWidgetHiding();
        await nextFrame();
        const layoutStyle = document.getElementById('BetterX-layout-style');
        const media1024 = [...(layoutStyle?.sheet?.cssRules || [])].filter((r) => r.conditionText === '(min-width: 1024px)');
        const shellCollapseRule = media1024.flatMap((r) => [...r.cssRules]).find((r) => r.selectorText?.includes('.BetterX-layout-shell:has('));
        const rowCollapseRule = media1024.flatMap((r) => [...r.cssRules]).find((r) => r.selectorText?.includes('.BetterX-layout-row:has('));
        assert(shellCollapseRule && rowCollapseRule, 'Empty-sidebar @media(min-width:1024px) rules failed to parse in Chromium CSSOM');
        const newRow = appFrame.querySelector('.content-row');
        assert(appFrame.matches(shellCollapseRule.selectorText), 'Empty New X <aside> should match shell width-collapse selector');
        assert(newRow.matches(rowCollapseRule.selectorText), 'Empty New X <aside> should match row 0px-sidebar selector');
        // Unhiding a sidebar card should immediately disengage the empty-sidebar collapse rules
        appFrame.querySelector('#new-whats-new').classList.remove('BetterX-whatsnew-hidden');
        assert(!appFrame.matches(shellCollapseRule.selectorText), 'Visible sidebar card must keep shell sidebar width');
        assert(!newRow.matches(rowCollapseRule.selectorText), 'Visible sidebar card must keep row sidebar track');
        appFrame.querySelector('#new-whats-new').classList.add('BetterX-whatsnew-hidden');
        assert(document.documentElement.scrollWidth - window.innerWidth <= 1, 'New X manual timelineWidth caused horizontal overflow');

        // Photo lightbox route (/status/<id>/photo/1) must keep background waterfall and compact media stable without jitter
        api.applySettingsSnapshot({
          ...api.state.settings,
          layoutAutoWidth: true,
          layoutHideLeftbar: false,
          layoutHideSidebar: true,
          layoutMasonry: true,
          compactMediaLayout: true,
        });
        api.applyLayoutEnhancements();
        api.applyCompactMediaLayout(appFrame);
        await nextFrame();
        const feedList = appFrame.querySelector('main ul');
        assert(feedList.classList.contains('BetterX-waterfall'), 'New X waterfall should activate on /home');
        history.pushState(null, '', '/dev_user/status/950001/photo/1');
        api.applyLayoutEnhancements();
        api.applyCompactMediaLayout(appFrame);
        await nextFrame();
        assert(feedList.classList.contains('BetterX-waterfall'), 'Opening photo lightbox must not tear down background waterfall');
        assert(newArticle.querySelector('.BetterX-inline-media-host') && !newArticle.classList.contains('BetterX-compact-media-skip'), 'Opening photo lightbox must not un-compact background timeline card');
        history.replaceState(null, '', '/home');
        api.applyLayoutEnhancements();
        await nextFrame();
        assert(feedList.classList.contains('BetterX-waterfall'), 'Closing photo lightbox must keep waterfall active');

        // Clicking a post (/home -> /status/<id>) must keep outgoing waterfall intact until React unmounts the old list
        history.pushState(null, '', '/dev_user/status/950001');
        api.applyLayoutEnhancements();
        api.applyCompactMediaLayout(appFrame);
        assert(feedList.classList.contains('BetterX-waterfall'), 'Outgoing /home waterfall must not snap to 1-column before unmount');
        assert(!newArticle.classList.contains('BetterX-compact-media-skip'), 'Outgoing /home waterfall card must not un-compact before unmount');
        history.replaceState(null, '', '/home');

        return { newLayout: true, compactMedia: true, expandedLink: true, markdownBody: true, dismissWidgets: true, dockHidden: true, manualWidthCollapse: true, lightboxStable: true };
      } finally {
        appFrame.remove();
        if (legacyPrimary && legacyPrimaryParent) legacyPrimaryParent.insertBefore(legacyPrimary, legacyPrimaryNext || null);
        legacyMain.style.display = legacyDisplay;
        history.replaceState(previousHistory, '', previousUrl);
        api.applySettingsSnapshot(previous);
        api.applyLayoutEnhancements();
        api.applyCompactMediaLayout(document);
        api.applyPostShortLinks(document);
        api.applyDismissWidgetHiding();
        await api.state.dbWriteQueue;
      }
    });
  };
})();
