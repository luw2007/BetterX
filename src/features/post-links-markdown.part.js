  // ── 帖子 Markdown 复制（含长文 Articles 与引用帖） ──────────────────
  const copyMarkdownControlsByArticle = new WeakMap();
  const GENERIC_IMAGE_ALT_RE = /^(?:image|图像|圖片|画像|사진|photo|embedded video)$/i;
  const COPY_MARKDOWN_ICON = '<svg class="BetterX-copy-md-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const COPY_MARKDOWN_DONE_ICON = '<svg class="BetterX-copy-md-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';

  function escapeMarkdownLabel(text) {
    return String(text || '').replace(/([\[\]\\])/g, '\\$1').replace(/\s+/g, ' ').trim();
  }

  function readAnchorVisibleTextForMarkdown(anchor) {
    let out = '';
    for (const child of anchor.childNodes) {
      if (child.nodeType === 3) {
        out += child.nodeValue || '';
      } else if (child.nodeType === 1) {
        const el = child;
        const text = (el.textContent || '').trim();
        if (el.getAttribute('aria-hidden') === 'true' && (text === '…' || text === '...')) continue;
        if (el.tagName === 'IMG') out += el.getAttribute('alt') || '';
        else out += readAnchorVisibleTextForMarkdown(el);
      }
    }
    return out;
  }

  function serializeTweetNodeToMarkdown(node, seenUrls) {
    if (!node) return '';
    if (node.nodeType === 3) return node.nodeValue || '';
    if (node.nodeType !== 1) return '';
    const tag = node.tagName.toUpperCase();
    if (tag === 'BR') return '\n';
    if (tag === 'IMG') {
      const src = node.currentSrc || node.getAttribute('src') || '';
      if (/pbs\.twimg\.com\/media\//i.test(src)) return '';
      return node.getAttribute('alt') || '';
    }
    if (tag === 'A') {
      const rec = expandedPostLinkOriginals.get(node);
      const rawHref = rec ? rec.origHref : (node.getAttribute('href') || '');
      const expanded = resolveExpandedPostUrl(rawHref, node) || toAbsoluteXUrl(rawHref);
      const rawLabel = rec && rec.appliedText !== null && node.textContent === rec.appliedText
        ? rec.origText
        : readAnchorVisibleTextForMarkdown(node).replace(/\s+/g, ' ').trim();
      if (!expanded) return rawLabel;
      seenUrls.add(expanded);
      const isShortOrExternal = Boolean(normalizeTcoKey(rawHref)) || /^https?:\/\//i.test(rawHref);
      if (isShortOrExternal && looksLikeTweetUrlText(rawLabel, expanded)) {
        return `[${expanded}](${expanded})`;
      }
      const label = escapeMarkdownLabel(rawLabel) || expanded;
      return `[${label}](${expanded})`;
    }
    let out = '';
    for (const child of node.childNodes) {
      out += serializeTweetNodeToMarkdown(child, seenUrls);
    }
    if (tag === 'DIV' || tag === 'P' || tag === 'LI') {
      return out ? `${out}\n` : '';
    }
    return out;
  }

  function extractTweetBodyMarkdown(root, seenUrls, scopedArticle) {
    let textNodes = scopedArticle
      ? getPostElements(scopedArticle, '[data-testid="tweetText"]', root)
      : [...root.querySelectorAll('[data-testid="tweetText"]')];
    if (!textNodes.length) {
      textNodes = scopedArticle
        ? getPostElements(scopedArticle, '[id$="-text"]', root)
        : [...root.querySelectorAll('[id$="-text"]')];
    }
    const blocks = textNodes
      .map((node) => serializeTweetNodeToMarkdown(node, seenUrls).replace(/\n{3,}/g, '\n\n').trim())
      .filter(Boolean);
    return blocks.join('\n\n');
  }

  function collectDomImageAlts(root, scopedArticle) {
    const alts = new Map();
    const imgs = scopedArticle
      ? getPostElements(scopedArticle, '[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]', root)
      : [...root.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]')];
    imgs.forEach((img) => {
      const src = img.currentSrc || img.src || '';
      if (!src || AGE_PLACEHOLDER_RE.test(src)) return;
      const alt = String(img.getAttribute('alt') || '').trim();
      if (alt && !GENERIC_IMAGE_ALT_RE.test(alt)) alts.set(photoKey(src), alt);
    });
    return alts;
  }

  function extractCardDataForMarkdown(root, seenUrls, seenPhotos, scopedArticle, excludeNode = null) {
    const links = [];
    const images = [];
    const cards = scopedArticle
      ? getPostElements(scopedArticle, '[data-testid="card.wrapper"], [data-testid^="card.layout"]', root)
      : [...root.querySelectorAll('[data-testid="card.wrapper"], [data-testid^="card.layout"]')];
    if (!cards.length) {
      const attachments = scopedArticle
        ? getPostElements(scopedArticle, '[id$="-attachments"]', root)
        : [...root.querySelectorAll('[id$="-attachments"]')];
      for (const attach of attachments) {
        if (excludeNode && excludeNode.contains(attach)) continue;
        for (const child of attach.children) {
          if (excludeNode && excludeNode.contains(child)) continue;
          if (child.matches?.('article') || child.querySelector?.('article')) continue;
          if (child.querySelector?.('a[href^="http"]')) cards.push(child);
        }
      }
    }
    const visitedCards = new Set();
    for (const card of cards) {
      if (excludeNode && excludeNode.contains(card)) continue;
      const container = card.closest('[data-testid="card.wrapper"]') || card;
      if (excludeNode && excludeNode.contains(container)) continue;
      if (visitedCards.has(container)) continue;
      visitedCards.add(container);
      const anchors = scopedArticle
        ? getPostElements(scopedArticle, 'a[href]', container)
        : [...container.querySelectorAll('a[href]')];
      for (const anchor of anchors) {
        const rec = expandedPostLinkOriginals.get(anchor);
        const rawHref = rec ? rec.origHref : (anchor.getAttribute('href') || '');
        const expanded = resolveExpandedPostUrl(rawHref, anchor) || toAbsoluteXUrl(rawHref);
        if (!expanded || seenUrls.has(expanded)) continue;
        seenUrls.add(expanded);
        const leafTexts = [...anchor.querySelectorAll('span, div, p, h1, h2, h3')]
          .filter((el) => !el.querySelector('span, div, p, h1, h2, h3'))
          .map((el) => (el.innerText || el.textContent || '').trim())
          .filter(Boolean);
        const titleLines = leafTexts.length
          ? uniqueStrings(leafTexts)
          : (anchor.innerText || anchor.textContent || '').split('\n').map((line) => line.trim()).filter(Boolean);
        const meaningful = titleLines.filter((line) => !/^(?:from\s+)?[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(line));
        const title = escapeMarkdownLabel(meaningful[0] || titleLines[0] || expanded);
        links.push(`- [${title}](${expanded})`);
      }
      const cardImgs = scopedArticle
        ? getPostElements(scopedArticle, 'img[src*="pbs.twimg.com/"]', container)
        : [...container.querySelectorAll('img[src*="pbs.twimg.com/"]')];
      for (const img of cardImgs) {
        const src = img.currentSrc || img.src || '';
        if (!src || /profile_images|emoji/i.test(src) || AGE_PLACEHOLDER_RE.test(src)) continue;
        const key = photoKey(src);
        if (seenPhotos.has(key)) continue;
        seenPhotos.add(key);
        const finalUrl = /pbs\.twimg\.com\/media\//.test(src) ? upgradePhoto(src) : src;
        const alt = String(img.getAttribute('alt') || '').trim();
        const label = alt && !GENERIC_IMAGE_ALT_RE.test(alt) ? escapeMarkdownLabel(alt) : 'card-image';
        images.push(`![${label}](${finalUrl})`);
      }
    }
    return { links, images };
  }

  function findQuotedTweetContainer(article) {
    const nestedArticle = [...article.querySelectorAll('article')].find((el) => (
      el !== article && !isArticleReadView(el)
    ));
    if (nestedArticle) return { node: nestedArticle, isArticle: true };
    const explicit = article.querySelector('[data-testid="quoteTweet"], [data-testid="quoteTweetContainer"]');
    if (explicit) return { node: explicit, isArticle: false };
    const roleLinks = [...article.querySelectorAll('div[role="link"][tabindex="0"]')].filter((el) => (
      el.closest('article') === article && !isArticleReadView(el) && el.querySelector('[data-testid="User-Name"]')
      && (el.querySelector('[data-testid="tweetText"]') || el.querySelector('[data-testid="tweetPhoto"]') || el.querySelector('video'))
    ));
    return roleLinks[0] ? { node: roleLinks[0], isArticle: false } : null;
  }

  function extractArticleReadViewMarkdown(article, seenUrls, seenPhotos) {
    const readView = article.querySelector('[data-testid="twitterArticleReadView"]');
    if (!readView) return { title: '', markdown: '' };
    const parts = [];
    const title = (readView.querySelector('[data-testid="twitter-article-title"]')?.innerText
      || readView.querySelector('[data-testid="twitter-article-title"]')?.textContent || '').trim();

    const richText = readView.querySelector('[data-testid="twitterArticleRichTextView"], [data-testid="longformRichTextComponent"]');
    const addInlineImage = (img, fallbackAlt) => {
      const src = img.currentSrc || img.src || '';
      if (!src || /profile_images|emoji/i.test(src) || AGE_PLACEHOLDER_RE.test(src)) return '';
      const key = photoKey(src);
      if (seenPhotos.has(key)) return '';
      seenPhotos.add(key);
      const url = /pbs\.twimg\.com\/media\//.test(src) ? upgradePhoto(src) : src;
      const alt = String(img.getAttribute('alt') || '').trim();
      const label = alt && !GENERIC_IMAGE_ALT_RE.test(alt) ? escapeMarkdownLabel(alt) : fallbackAlt;
      return `![${label}](${url})`;
    };

    // 封面图（位于正文富文本容器之外）
    const coverImgs = [...readView.querySelectorAll('[data-testid="article-cover-image"] img, [data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]')]
      .filter((img) => !richText || !richText.contains(img));
    for (const img of coverImgs) {
      const md = addInlineImage(img, 'article-cover');
      if (md) parts.push(md);
    }

    if (richText) {
      let imageIndex = 0;
      const rawBlocks = [...richText.querySelectorAll('[data-block="true"], h1, h2, h3, blockquote, pre, li, section')];
      const topBlocks = rawBlocks.filter((el) => {
        let cur = el.parentElement;
        while (cur && cur !== richText) {
          if (cur.matches?.('[data-block="true"], h1, h2, h3, blockquote, pre, li, section')) return false;
          cur = cur.parentElement;
        }
        return true;
      });
      for (const block of topBlocks) {
        const tag = block.tagName.toUpperCase();
        const cls = typeof block.className === 'string' ? block.className : '';
        const blockImgs = [...block.querySelectorAll('img[src*="pbs.twimg.com/"]')];
        const imgLines = [];
        for (const img of blockImgs) {
          const md = addInlineImage(img, `article-image-${++imageIndex}`);
          if (md) imgLines.push(md);
        }
        if (tag === 'PRE' || /\blongform-code-block\b/.test(cls)) {
          const code = (block.innerText || block.textContent || '').replace(/\n+$/, '');
          if (code.trim()) parts.push(`\`\`\`\n${code}\n\`\`\``);
          continue;
        }
        const text = serializeTweetNodeToMarkdown(block, seenUrls).replace(/\n{3,}/g, '\n\n').trim();
        if (text) {
          if (tag === 'H1' || /\blongform-header-one\b/.test(cls)) parts.push(`# ${text.replace(/\s*\n+\s*/g, ' ')}`);
          else if (tag === 'H2' || /\blongform-header-two\b/.test(cls)) parts.push(`## ${text.replace(/\s*\n+\s*/g, ' ')}`);
          else if (tag === 'H3' || /\blongform-header-three\b/.test(cls)) parts.push(`### ${text.replace(/\s*\n+\s*/g, ' ')}`);
          else if (tag === 'BLOCKQUOTE' || /\blongform-blockquote\b/.test(cls)) {
            parts.push(text.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n'));
          } else if (tag === 'LI' || /\blongform-(?:unordered|ordered)-list-item\b/.test(cls)) {
            const prefix = /\blongform-ordered-list-item\b/.test(cls) || block.parentElement?.tagName === 'OL' ? '1. ' : '- ';
            parts.push(`${prefix}${text.replace(/\n+/g, '\n  ')}`);
          } else {
            parts.push(text);
          }
        }
        if (imgLines.length) parts.push(imgLines.join('\n'));
      }
      if (!topBlocks.length) {
        const fallbackText = serializeTweetNodeToMarkdown(richText, seenUrls).replace(/\n{3,}/g, '\n\n').trim();
        if (fallbackText) parts.push(fallbackText);
      }
    }
    return { title, markdown: parts.filter(Boolean).join('\n\n') };
  }

  function extractArticlePreviewCardMarkdown(article, seenPhotos) {
    const cover = getPostElements(article, '[data-testid="article-cover-image"]')[0];
    if (!cover) return { title: '', text: '', images: [] };
    const images = [];
    cover.querySelectorAll('img[src*="pbs.twimg.com/"]').forEach((img) => {
      const src = img.currentSrc || img.src || '';
      if (!src || /profile_images|emoji/i.test(src) || AGE_PLACEHOLDER_RE.test(src)) return;
      const key = photoKey(src);
      if (seenPhotos.has(key)) return;
      seenPhotos.add(key);
      const url = /pbs\.twimg\.com\/media\//.test(src) ? upgradePhoto(src) : src;
      const alt = String(img.getAttribute('alt') || '').trim();
      const label = alt && !GENERIC_IMAGE_ALT_RE.test(alt) ? escapeMarkdownLabel(alt) : 'article-cover';
      images.push(`![${label}](${url})`);
    });
    let cardBox = cover.parentElement;
    while (cardBox && cardBox !== article) {
      if (cardBox.querySelector('[data-testid="User-Name"], [role="group"]')) {
        cardBox = null;
        break;
      }
      const raw = (cardBox.innerText || cardBox.textContent || '').trim();
      if (raw.length > 10) break;
      cardBox = cardBox.parentElement;
    }
    if (!cardBox) return { title: '', text: '', images };
    const lines = uniqueStrings(
      (cardBox.innerText || cardBox.textContent || '')
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s && !/^(?:文章|Article|記事|아티클)$/i.test(s))
    );
    if (!lines.length) return { title: '', text: '', images };
    const [headline, ...rest] = lines;
    return { title: headline, text: rest.join('\n\n'), images };
  }

  function buildQuotedTweetMarkdown(quoteInfo) {
    if (!quoteInfo?.node) return '';
    const root = quoteInfo.node;
    const seenUrls = new Set();
    const seenPhotos = new Set();
    const scoped = quoteInfo.isArticle ? root : null;
    const quoteLink = [...root.querySelectorAll('a[href*="/status/"]')].find((a) => !a.closest('.BetterX-copy-md-controls'));
    const quoteUrl = quoteLink ? toAbsoluteXUrl(quoteLink.getAttribute('href') || '') : '';
    const quoteId = extractStatusIdFromUrl(quoteUrl);
    const quoteAuthor = quoteInfo.isArticle
      ? extractAuthor(root, quoteUrl)
      : (() => {
        const userNode = root.querySelector('[data-testid="User-Name"]');
        const leafTexts = [...(userNode?.querySelectorAll('span') || [])]
          .filter((el) => !el.querySelector('span') && !el.closest('time'))
          .map((el) => (el.innerText || el.textContent || '').trim())
          .filter(Boolean);
        const lines = leafTexts.length
          ? leafTexts
          : (userNode?.innerText || userNode?.textContent || '').split('\n').map((s) => s.trim()).filter(Boolean);
        const handle = lines.find((s) => /^@[a-z0-9_]{1,15}$/i.test(s)) || '';
        const name = lines.find((s) => s !== handle && s !== '·' && s !== '•') || handle || 'X';
        const timeNode = root.querySelector('time[datetime]');
        const timeLabel = timeNode?.getAttribute('datetime')?.slice(0, 10) || (timeNode?.textContent || '').trim();
        return { displayName: name, username: handle, timeLabel };
      })();
    const parts = [];
    const headerAuthor = quoteAuthor.displayName
      ? `**${escapeMarkdownLabel(quoteAuthor.displayName)}**${quoteAuthor.username && quoteAuthor.username.toLowerCase() !== quoteAuthor.displayName.toLowerCase() ? ` (${quoteAuthor.username})` : ''}`
      : (quoteAuthor.username || '');
    const header = [headerAuthor, quoteUrl ? `[${quoteAuthor.timeLabel || quoteUrl}](${quoteUrl})` : ''].filter(Boolean).join(' · ');
    if (header) parts.push(header);

    const body = extractTweetBodyMarkdown(root, seenUrls, scoped);
    if (body) parts.push(body);

    const alts = collectDomImageAlts(root, scoped);
    const mediaLines = [];
    const reg = quoteId ? getRegistryEntry(mediaRegistry, quoteId) : null;
    const addPhoto = (src) => {
      if (!src || AGE_PLACEHOLDER_RE.test(src)) return;
      const key = photoKey(src);
      if (seenPhotos.has(key)) return;
      seenPhotos.add(key);
      const url = upgradePhoto(src);
      const alt = alts.get(key) ? escapeMarkdownLabel(alts.get(key)) : `image-${mediaLines.length + 1}`;
      mediaLines.push(`![${alt}](${url})`);
    };
    if (reg) reg.photos.forEach(addPhoto);
    root.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]').forEach((img) => {
      const src = img.currentSrc || img.src || '';
      if (/pbs\.twimg\.com\/media\//.test(src)) addPhoto(src);
    });
    const quoteCards = extractCardDataForMarkdown(root, seenUrls, seenPhotos, scoped);
    if (quoteCards.links.length) parts.push(quoteCards.links.join('\n'));
    const allQuoteMedia = [...mediaLines, ...quoteCards.images];
    if (allQuoteMedia.length) parts.push(allQuoteMedia.join('\n'));

    if (!parts.length) return '';
    return parts.join('\n\n').split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n');
  }

  const METRIC_TOKEN_RE = /^(\d+(?:[.,]\d+)*(?:\s*[kKmMbB万萬亿億千])?)(?=\s|$|[^\d.,])/;

  function formatMetricCount(raw) {
    const cleaned = String(raw || '').replace(/\s+/g, '').trim();
    if (!cleaned) return '';
    if (/^\d[\d,]*$/.test(cleaned)) {
      const num = Number(cleaned.replace(/,/g, ''));
      return Number.isFinite(num) ? num.toLocaleString('en-US') : cleaned;
    }
    return cleaned;
  }

  function extractLeadingMetricToken(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return '';
    const match = trimmed.match(METRIC_TOKEN_RE);
    return match ? formatMetricCount(match[1]) : '';
  }

  function readActionMetric(actionHost, selector) {
    if (!actionHost) return '';
    const btn = actionHost.querySelector(selector);
    if (!btn) return '';
    const fromLabel = extractLeadingMetricToken(btn.getAttribute('aria-label') || '');
    if (fromLabel) return fromLabel;
    const transitionText = btn.querySelector('[data-testid="app-text-transition-container"]')?.textContent || '';
    const fromTransition = extractLeadingMetricToken(transitionText);
    if (fromTransition) return fromTransition;
    return extractLeadingMetricToken(btn.innerText || btn.textContent || '');
  }

  function extractMetricFromGroupLabel(groupLabel, keywordPattern) {
    if (!groupLabel) return '';
    const re = new RegExp(`(\\d+(?:[.,]\\d+)*(?:\\s*[kKmMbB万萬亿億千])?)\\s*(?:${keywordPattern})`, 'i');
    const match = groupLabel.match(re);
    return match ? formatMetricCount(match[1]) : '';
  }

  function extractPostMetrics(article, statusId) {
    const placement = findDownloadActionPlacement(article);
    const actionHost = placement?.host || null;
    const groupLabel = actionHost?.getAttribute?.('aria-label') || '';

    let replies = readActionMetric(actionHost, '[data-testid="reply"], [data-engagement-action="reply"]');
    let reposts = readActionMetric(actionHost, '[data-testid="retweet"], [data-testid="unretweet"], [data-engagement-action="retweet"]');
    let likes = readActionMetric(actionHost, '[data-testid="like"], [data-testid="unlike"], [data-engagement-action="like"]');
    let bookmarks = readActionMetric(actionHost, '[data-testid="bookmark"], [data-testid="removeBookmark"]');

    let views = '';
    const analyticsLinks = [...article.querySelectorAll('a[href*="/analytics"]')].filter((a) => (
      (a.closest('article') === article || isArticleReadView(a))
      && (!statusId || (a.getAttribute('href') || '').includes(`/status/${statusId}/analytics`))
    ));
    for (const link of analyticsLinks) {
      views = extractLeadingMetricToken(link.getAttribute('aria-label') || '')
        || extractLeadingMetricToken(link.innerText || link.textContent || '');
      if (views) break;
    }

    if (!views) views = extractMetricFromGroupLabel(groupLabel, '次观看|次查看|观看|查看|次瀏覽|瀏覽|views?|件の表示|表示|조회');
    if (!replies) replies = extractMetricFromGroupLabel(groupLabel, '条?回复|則回覆|回覆|repl(?:y|ies)|件の返信|返信|답글');
    if (!reposts) reposts = extractMetricFromGroupLabel(groupLabel, '次转[帖贴发]|次轉[帖貼發]|转[帖贴发]|reposts?|retweets?|件のリポスト|リポスト|재게시');
    if (!likes) likes = extractMetricFromGroupLabel(groupLabel, '次?喜欢(?:次数)?|個喜歡|喜歡|likes?|件のいいね|いいね|마음에\\s*듦');
    if (!bookmarks) bookmarks = extractMetricFromGroupLabel(groupLabel, '次?书签|個書籤|書籤|bookmarks?|件のブックマーク|ブックマーク|북마크');

    return { views, likes, replies, reposts, bookmarks };
  }

  function formatMarkdownTimestamp(timeNode, fallbackLabel) {
    const iso = timeNode?.getAttribute?.('datetime') || '';
    if (iso) {
      const date = new Date(iso);
      if (!Number.isNaN(date.getTime())) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
      }
      return iso.slice(0, 10);
    }
    return String(fallbackLabel || '').trim();
  }

  function derivePostTitle(bodyMarkdown, articleTitle, articlePreviewTitle, cardLinks, fallbackAuthor) {
    const explicit = String(articleTitle || articlePreviewTitle || '').replace(/\s+/g, ' ').trim();
    if (explicit) return explicit;
    if (bodyMarkdown) {
      const firstLine = bodyMarkdown
        .split('\n')
        .map((line) => line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`>#]+/g, '').replace(/\s+/g, ' ').trim())
        .find(Boolean);
      if (firstLine) {
        return firstLine.length > 80 ? `${firstLine.slice(0, 80).trimEnd()}…` : firstLine;
      }
    }
    if (Array.isArray(cardLinks) && cardLinks.length) {
      const match = cardLinks[0].match(/^- \[([^\]]+)\]\(/);
      if (match && match[1]) return match[1].replace(/\\([\[\]\\])/g, '$1').trim();
    }
    return fallbackAuthor ? `${fallbackAuthor} 的帖子` : 'X 帖子';
  }

  function buildPostMarkdown(article) {
    const statusUrl = getStatusLink(article);
    const statusId = extractStatusIdFromUrl(statusUrl);
    const author = extractAuthor(article, statusUrl);
    const quoteInfo = findQuotedTweetContainer(article);
    const seenUrls = new Set();
    const seenPhotos = new Set();
    const sections = [];

    const displayName = escapeMarkdownLabel(author.displayName || author.username || 'X');
    const showHandle = author.username
      && author.username.toLowerCase() !== (author.displayName || '').toLowerCase()
      && author.username.replace(/^@/, '').toLowerCase() !== (author.displayName || '').toLowerCase();
    const authorLabel = `${displayName}${showHandle ? ` (${author.username})` : ''}`;
    const timeNode = [...article.querySelectorAll('time[datetime]')].find((el) => isOwnPostMetadata(article, el));
    const publishedAt = formatMarkdownTimestamp(timeNode, author.timeLabel);
    const metrics = extractPostMetrics(article, statusId);

    // 正文（排除内嵌引用帖内的 tweetText）
    let rawOwnTextNodes = getPostElements(article, '[data-testid="tweetText"]');
    if (!rawOwnTextNodes.length) rawOwnTextNodes = getPostElements(article, '[id$="-text"]');
    const ownTextNodes = rawOwnTextNodes.filter((el) => (
      !quoteInfo || quoteInfo.isArticle || !quoteInfo.node.contains(el)
    ));
    const body = ownTextNodes
      .map((node) => serializeTweetNodeToMarkdown(node, seenUrls).replace(/\n{3,}/g, '\n\n').trim())
      .filter(Boolean)
      .join('\n\n');

    // X 长文 Articles（详情页全文或时间线长文预览卡片）
    const articleRead = extractArticleReadViewMarkdown(article, seenUrls, seenPhotos);
    const articlePreview = !articleRead.markdown && !articleRead.title && !body
      ? extractArticlePreviewCardMarkdown(article, seenPhotos)
      : { title: '', text: '', images: [] };

    // 媒体（原图 + GIF + 视频）
    const media = collectMedia(article, statusId);
    const domAlts = collectDomImageAlts(article, article);
    const mediaLines = [];
    const quoteNode = quoteInfo && !quoteInfo.isArticle ? quoteInfo.node : null;
    const quotePhotoKeys = new Set();
    if (quoteNode) {
      quoteNode.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media/"]').forEach((img) => {
        const src = img.currentSrc || img.src || '';
        if (src) quotePhotoKeys.add(photoKey(src));
      });
    }
    media.photos.forEach((photoUrl) => {
      const key = photoKey(photoUrl);
      if (quotePhotoKeys.has(key) || seenPhotos.has(key)) return;
      seenPhotos.add(key);
      const alt = domAlts.get(key) ? escapeMarkdownLabel(domAlts.get(key)) : `image-${mediaLines.length + 1}`;
      mediaLines.push(`![${alt}](${photoUrl})`);
    });
    media.gifs.forEach((gifUrl, index) => {
      mediaLines.push(`[GIF ${media.gifs.length > 1 ? index + 1 : ''}`.trim() + `](${gifUrl})`);
    });
    media.videos.forEach((videoUrl, index) => {
      mediaLines.push(`[Video ${media.videos.length > 1 ? index + 1 : ''}`.trim() + `](${videoUrl})`);
    });
    if (!media.videos.length && !media.gifs.length) {
      getPostElements(article, 'video[poster]').forEach((video) => {
        if (quoteNode && quoteNode.contains(video)) return;
        const poster = safeHttpsUrl(video.getAttribute('poster') || '', ['pbs.twimg.com']);
        if (poster && !seenPhotos.has(photoKey(poster))) {
          seenPhotos.add(photoKey(poster));
          mediaLines.push(`![video-poster](${poster})`);
        }
      });
    }

    // 卡片链接与卡片预览图
    const cardData = extractCardDataForMarkdown(article, seenUrls, seenPhotos, article, quoteNode);

    // 标题 + 原文元信息（作者、时间、链接、互动数据）
    const postTitle = derivePostTitle(body, articleRead.title, articlePreview.title, cardData.links, displayName);
    if (postTitle) sections.push(`# ${postTitle}`);

    const metaLines = [`- **作者**：${authorLabel}`];
    if (publishedAt) metaLines.push(`- **时间**：${publishedAt}`);
    if (statusUrl) metaLines.push(`- **链接**：${statusUrl}`);
    const statParts = [];
    if (metrics.views) statParts.push(`阅读 ${metrics.views}`);
    if (metrics.likes) statParts.push(`点赞 ${metrics.likes}`);
    if (metrics.replies) statParts.push(`回复 ${metrics.replies}`);
    if (metrics.reposts) statParts.push(`转发 ${metrics.reposts}`);
    if (metrics.bookmarks) statParts.push(`收藏 ${metrics.bookmarks}`);
    if (statParts.length) metaLines.push(`- **数据**：${statParts.join(' · ')}`);
    sections.push(metaLines.join('\n'));

    if (body) sections.push(body);
    if (articleRead.markdown) sections.push(articleRead.markdown);
    else if (articlePreview.text) sections.push(articlePreview.text);
    if (cardData.links.length) sections.push(cardData.links.join('\n'));
    const allMediaLines = [...articlePreview.images, ...mediaLines, ...cardData.images];
    if (allMediaLines.length) sections.push(allMediaLines.join('\n'));

    // 引用帖
    if (quoteInfo) {
      const quoteMd = buildQuotedTweetMarkdown(quoteInfo);
      if (quoteMd) sections.push(quoteMd);
    }

    return sections.filter(Boolean).join('\n\n');
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
      textarea.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function hasUnresolvedShortLink(article) {
    return getPostElements(article, 'a[href]').some((anchor) => {
      const rec = expandedPostLinkOriginals.get(anchor);
      const rawHref = rec ? rec.origHref : (anchor.getAttribute('href') || '');
      return Boolean(normalizeTcoKey(rawHref)) && !resolveExpandedPostUrl(rawHref, anchor);
    });
  }

  async function handleCopyMarkdownClick(article, button) {
    const statusId = getDownloadPostIdentity(article).id;
    if (statusId && hasUnresolvedShortLink(article) && !isFirefoxCompatibilityActive()) {
      try {
        await Promise.race([
          requestTweetDetailMedia(statusId),
          new Promise((resolve) => setTimeout(resolve, 2500)),
        ]);
        if (state.settings.expandPostShortLinks) expandPostShortLinksInArticle(article);
      } catch {}
    }
    const markdown = buildPostMarkdown(article);
    const copied = await copyTextToClipboard(markdown);
    if (!copied) {
      showToast('⚠️ 复制 Markdown 失败');
      return;
    }
    button.classList.add('is-copied');
    button.innerHTML = COPY_MARKDOWN_DONE_ICON;
    showToast('✅ 已复制 Markdown');
    clearTimeout(button.__bxCopyResetTimer);
    button.__bxCopyResetTimer = setTimeout(() => {
      button.classList.remove('is-copied');
      button.innerHTML = COPY_MARKDOWN_ICON;
    }, 1500);
  }

  function placeCopyMarkdownControls(article, controls) {
    const placement = findDownloadActionPlacement(article);
    if (!placement) return false;
    const { host, before } = placement;
    controls.classList.add('in-group');
    if (before) controls.classList.add('guest-actions');
    else controls.classList.remove('guest-actions');
    const dlControls = [...host.children].find((child) => child.classList?.contains('BetterX-download-controls'));
    if (dlControls) {
      if (controls.parentElement !== host || controls.previousElementSibling !== dlControls) {
        dlControls.after(controls);
      }
      return true;
    }
    if (controls.parentElement !== host || (before && controls.nextSibling !== before)) {
      host.insertBefore(controls, before);
    }
    return true;
  }

  function injectCopyMarkdownButtons(scope, includeNested = true) {
    const root = (scope && scope.querySelectorAll) ? scope : document;
    const descendants = includeNested ? root.querySelectorAll('article') : [];
    const articles = root.matches?.('article') ? [root, ...descendants] : descendants;
    articles.forEach((article) => {
      if (article.closest('#BetterX-root') || isDownloadExcludedArticle(article) || isArticleReadView(article)) return;
      const statusId = getDownloadPostIdentity(article).id;
      const bound = copyMarkdownControlsByArticle.get(article);
      const intact = bound && bound.controls.childElementCount === 1 && bound.button.parentElement === bound.controls;
      let existingControls = null;
      for (const control of article.querySelectorAll('.BetterX-copy-md-controls')) {
        if (control.closest('article') !== article) continue;
        if (statusId && intact && control === bound.controls) existingControls = control;
        else control.remove();
      }
      if (!statusId) {
        copyMarkdownControlsByArticle.delete(article);
        return;
      }
      if (existingControls) {
        existingControls.dataset.statusId = statusId;
        if (!placeCopyMarkdownControls(article, existingControls)) existingControls.remove();
        return;
      }
      const controls = document.createElement('span');
      controls.className = 'BetterX-copy-md-controls';
      controls.dataset.statusId = statusId;
      const btn = document.createElement('button');
      btn.className = 'BetterX-copy-md-btn';
      btn.type = 'button';
      btn.title = uiText('复制 Markdown');
      btn.setAttribute('aria-label', btn.title);
      btn.innerHTML = COPY_MARKDOWN_ICON;
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        handleCopyMarkdownClick(article, btn);
      });
      controls.append(btn);
      copyMarkdownControlsByArticle.set(article, { controls, button: btn });
      if (!placeCopyMarkdownControls(article, controls)) {
        copyMarkdownControlsByArticle.delete(article);
      }
    });
  }
