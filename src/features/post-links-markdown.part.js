  // ── 帖子短链展开、链接不截断 & Markdown 复制 ─────────────────────────
  const MAX_POST_SHORT_URL_ENTRIES = 5000;
  const postShortUrlRegistry = new Map();
  const expandedPostLinkOriginals = new WeakMap();
  const copyMarkdownControlsByArticle = new WeakMap();
  const GENERIC_IMAGE_ALT_RE = /^(?:image|图像|圖片|画像|사진|photo|embedded video)$/i;
  const COPY_MARKDOWN_ICON = '<svg class="BetterX-copy-md-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const COPY_MARKDOWN_DONE_ICON = '<svg class="BetterX-copy-md-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';
  let postShortLinksRefreshTimer = null;

  function normalizeTcoKey(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl) return '';
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      if (parsed.hostname.toLowerCase().replace(/\.$/, '') !== 't.co') return '';
      const token = parsed.pathname.replace(/^\/+|\/+$/g, '');
      if (!token || token.includes('/')) return '';
      return `https://t.co/${token}`;
    } catch { return ''; }
  }

  function schedulePostShortLinksRefresh() {
    if (!state.settings.expandPostShortLinks || postShortLinksRefreshTimer !== null) return;
    postShortLinksRefreshTimer = setTimeout(() => {
      postShortLinksRefreshTimer = null;
      if (state.settings.expandPostShortLinks && document.body) applyPostShortLinks(document);
    }, 120);
  }

  function registerPostShortUrl(shortUrl, expandedUrl) {
    const key = normalizeTcoKey(shortUrl);
    if (!key) return false;
    const target = normalizeAuthorLinkUrl(expandedUrl);
    if (!target || normalizeTcoKey(target)) return false;
    const prev = postShortUrlRegistry.get(key);
    if (prev === target) return false;
    if (postShortUrlRegistry.has(key)) postShortUrlRegistry.delete(key);
    postShortUrlRegistry.set(key, target);
    while (postShortUrlRegistry.size > MAX_POST_SHORT_URL_ENTRIES) {
      postShortUrlRegistry.delete(postShortUrlRegistry.keys().next().value);
    }
    schedulePostShortLinksRefresh();
    return true;
  }

  function harvestShortUrlsFromObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    if (typeof value.url === 'string' && value.url.includes('t.co/')) {
      const expanded = value.unwound_url || value.expanded_url;
      if (typeof expanded === 'string') registerPostShortUrl(value.url, expanded);
    }
  }

  function harvestShortUrlsFromCard(legacy, entries) {
    if (!legacy || typeof legacy !== 'object') return;
    const shortUrl = typeof legacy.url === 'string' ? legacy.url : '';
    const tcoKey = normalizeTcoKey(shortUrl);
    if (!tcoKey || !Array.isArray(entries)) return;
    let candidate = '';
    for (const entry of entries) {
      const key = entry?.key || '';
      const sv = entry?.value?.string_value;
      if (!sv || typeof sv !== 'string') continue;
      if (key === 'unified_card') {
        try {
          const uc = JSON.parse(sv);
          const destinations = uc?.destination_objects && typeof uc.destination_objects === 'object'
            ? Object.values(uc.destination_objects) : [];
          for (const dest of destinations) {
            const url = dest?.data?.url_data?.url;
            if (typeof url === 'string' && !normalizeTcoKey(url) && normalizeAuthorLinkUrl(url)) {
              candidate = url;
              break;
            }
          }
        } catch {}
      } else if (/^(?:card_url|website_url|app_url|destination_url)$/i.test(key) && !normalizeTcoKey(sv)) {
        if (normalizeAuthorLinkUrl(sv)) candidate = sv;
      }
      if (candidate) break;
    }
    if (candidate) registerPostShortUrl(shortUrl, candidate);
  }

  function getPlainAnchorText(anchor) {
    return String(anchor?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function resolveExpandedPostUrl(rawHref, anchorEl) {
    const href = String(rawHref || '').trim();
    const tcoKey = normalizeTcoKey(href);
    if (tcoKey) {
      const mapped = postShortUrlRegistry.get(tcoKey);
      if (mapped) return mapped;
      const cached = getCachedShortLink(tcoKey) || getCachedShortLink(href);
      if (cached) return cached;
      const titleUrl = normalizeAuthorLinkUrl(anchorEl?.getAttribute?.('title') || '');
      if (titleUrl && !normalizeTcoKey(titleUrl)) return titleUrl;
      const text = getPlainAnchorText(anchorEl);
      if (text && !text.endsWith('…') && !text.endsWith('...')) {
        const fromText = normalizeAuthorLinkUrl(/^https?:\/\//i.test(text) ? text : '');
        if (fromText && !normalizeTcoKey(fromText)) return fromText;
      }
      return '';
    }
    return normalizeAuthorLinkUrl(href);
  }

  function toAbsoluteXUrl(rawHref) {
    const href = String(rawHref || '').trim();
    if (!href) return '';
    if (/^https?:\/\//i.test(href)) return normalizeAuthorLinkUrl(href) || href;
    if (href.startsWith('/')) return `https://x.com${href}`;
    return '';
  }

  function looksLikeTweetUrlText(text, targetUrl) {
    const clean = String(text || '').trim();
    if (!clean) return true;
    if (clean.startsWith('@') || clean.startsWith('#') || clean.startsWith('$')) return false;
    if (/^https?:\/\//i.test(clean)) return true;
    if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/|\?|#|…|\.\.\.|$)/i.test(clean)) return true;
    if (targetUrl) {
      try {
        const host = new URL(targetUrl).hostname.replace(/^www\./i, '').toLowerCase();
        if (host && clean.toLowerCase().startsWith(host)) return true;
      } catch {}
    }
    return false;
  }

  function isInlineTextUrlAnchor(anchor) {
    if (!anchor || !anchor.closest) return false;
    if (!anchor.closest('[data-testid="tweetText"]')) return false;
    return !anchor.querySelector('img, svg, video, div, figure, picture');
  }

  function getOriginalAnchorState(anchor) {
    const currentHref = anchor.getAttribute('href') || '';
    const existing = expandedPostLinkOriginals.get(anchor);
    if (existing && (currentHref === existing.appliedHref || currentHref === existing.origHref)) {
      return existing;
    }
    const fresh = {
      origHref: currentHref,
      origTitle: anchor.getAttribute('title'),
      origHtml: anchor.innerHTML,
      origText: getPlainAnchorText(anchor),
      appliedHref: currentHref,
      appliedText: null,
    };
    expandedPostLinkOriginals.set(anchor, fresh);
    return fresh;
  }

  function expandPostShortLinksInArticle(article) {
    if (!state.settings.expandPostShortLinks || !article || !article.querySelectorAll) return;
    if (article.closest('#BetterX-root') || isDownloadExcludedArticle(article)) return;
    getPostElements(article, 'a[href]').forEach((anchor) => {
      if (anchor.closest('.BetterX-author-links, .BetterX-download-controls, .BetterX-copy-md-controls')) return;
      const rec = getOriginalAnchorState(anchor);
      const tcoKey = normalizeTcoKey(rec.origHref);
      const inlineUrlAnchor = isInlineTextUrlAnchor(anchor);

      if (tcoKey) {
        const expanded = resolveExpandedPostUrl(rec.origHref, anchor);
        if (expanded) {
          if (anchor.getAttribute('href') !== expanded) anchor.setAttribute('href', expanded);
          anchor.setAttribute('data-betterx-short-link', rec.origHref);
          if (!rec.origTitle || normalizeTcoKey(rec.origTitle)) anchor.setAttribute('title', expanded);
          rec.appliedHref = expanded;
          if (inlineUrlAnchor && looksLikeTweetUrlText(rec.origText, expanded)) {
            if (anchor.textContent !== expanded) anchor.textContent = expanded;
            anchor.classList.add('BetterX-expanded-link');
            rec.appliedText = expanded;
          }
        } else if (inlineUrlAnchor) {
          anchor.classList.add('BetterX-untruncated-link');
        }
        return;
      }

      // 非 t.co 链接（例如 x.com 内部链接）在正文中同样可能被 X 截断显示为省略号；完整展示原地址方便复制。
      if (inlineUrlAnchor) {
        const fullUrl = toAbsoluteXUrl(rec.origHref);
        if (fullUrl && looksLikeTweetUrlText(rec.origText, fullUrl)
            && (rec.origText.endsWith('…') || rec.origText.endsWith('...') || anchor.querySelector('span[aria-hidden="true"]'))) {
          anchor.setAttribute('data-betterx-short-link', rec.origHref);
          if (!rec.origTitle) anchor.setAttribute('title', fullUrl);
          if (anchor.textContent !== fullUrl) anchor.textContent = fullUrl;
          anchor.classList.add('BetterX-expanded-link');
          rec.appliedText = fullUrl;
        } else {
          anchor.classList.add('BetterX-untruncated-link');
        }
      }
    });
  }

  function restorePostShortLinks(root = document) {
    if (document.documentElement) document.documentElement.classList.remove('BetterX-expand-short-links');
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('a[data-betterx-short-link], a.BetterX-expanded-link, a.BetterX-untruncated-link').forEach((anchor) => {
      const rec = expandedPostLinkOriginals.get(anchor);
      if (rec) {
        if (rec.origHref && anchor.getAttribute('href') === rec.appliedHref) {
          anchor.setAttribute('href', rec.origHref);
        }
        if (rec.origTitle === null) anchor.removeAttribute('title');
        else if (typeof rec.origTitle === 'string') anchor.setAttribute('title', rec.origTitle);
        if (rec.appliedText !== null && anchor.textContent === rec.appliedText) {
          anchor.innerHTML = rec.origHtml;
        }
        expandedPostLinkOriginals.delete(anchor);
      }
      anchor.removeAttribute('data-betterx-short-link');
      anchor.classList.remove('BetterX-expanded-link', 'BetterX-untruncated-link');
    });
  }

  function applyPostShortLinks(scope = document) {
    if (!document.documentElement) return;
    const enabled = !!state.settings.expandPostShortLinks;
    document.documentElement.classList.toggle('BetterX-expand-short-links', enabled);
    if (!enabled) {
      restorePostShortLinks(scope);
      return;
    }
    getArticlesFromScope(scope).forEach(expandPostShortLinksInArticle);
  }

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
    if (tag === 'IMG') return node.getAttribute('alt') || '';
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
    const textNodes = scopedArticle
      ? getPostElements(scopedArticle, '[data-testid="tweetText"]', root)
      : [...root.querySelectorAll('[data-testid="tweetText"]')];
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
    const nestedArticle = [...article.querySelectorAll('article')].find((el) => el !== article);
    if (nestedArticle) return { node: nestedArticle, isArticle: true };
    const explicit = article.querySelector('[data-testid="quoteTweet"], [data-testid="quoteTweetContainer"]');
    if (explicit) return { node: explicit, isArticle: false };
    const roleLinks = [...article.querySelectorAll('div[role="link"][tabindex="0"]')].filter((el) => (
      el.closest('article') === article && el.querySelector('[data-testid="User-Name"]')
      && (el.querySelector('[data-testid="tweetText"]') || el.querySelector('[data-testid="tweetPhoto"]') || el.querySelector('video'))
    ));
    return roleLinks[0] ? { node: roleLinks[0], isArticle: false } : null;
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
    const authorPart = `**${displayName}**${showHandle ? ` (${author.username})` : ''}`;
    const timeNode = [...article.querySelectorAll('time[datetime]')].find((el) => isOwnPostMetadata(article, el));
    const dateText = timeNode?.getAttribute('datetime')
      ? timeNode.getAttribute('datetime').slice(0, 10)
      : (author.timeLabel || '');
    const linkPart = statusUrl ? `[${dateText || statusUrl}](${statusUrl})` : '';
    sections.push([authorPart, linkPart].filter(Boolean).join(' · '));

    // 正文（排除内嵌引用帖内的 tweetText）
    const ownTextNodes = getPostElements(article, '[data-testid="tweetText"]').filter((el) => (
      !quoteInfo || quoteInfo.isArticle || !quoteInfo.node.contains(el)
    ));
    const body = ownTextNodes
      .map((node) => serializeTweetNodeToMarkdown(node, seenUrls).replace(/\n{3,}/g, '\n\n').trim())
      .filter(Boolean)
      .join('\n\n');
    if (body) sections.push(body);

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
    if (cardData.links.length) sections.push(cardData.links.join('\n'));
    const allMediaLines = [...mediaLines, ...cardData.images];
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
      if (article.closest('#BetterX-root') || isDownloadExcludedArticle(article)) return;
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
