  // ── 帖子短链展开与链接完整显示 ───────────────────────────────────────
  const MAX_POST_SHORT_URL_ENTRIES = 5000;
  const postShortUrlRegistry = new Map();
  const expandedPostLinkOriginals = new WeakMap();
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
    if (href.startsWith('//')) return normalizeAuthorLinkUrl(`https:${href}`) || `https:${href}`;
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

  function isArticleReadView(el) {
    return Boolean(el && (el.matches?.('[data-testid="twitterArticleReadView"]') || el.closest?.('[data-testid="twitterArticleReadView"]')));
  }

  function isInlineTextUrlAnchor(anchor) {
    if (!anchor || !anchor.closest) return false;
    if (!anchor.closest('[data-testid="tweetText"], [id$="-text"], [data-testid="twitterArticleRichTextView"], [data-testid="longformRichTextComponent"]')) return false;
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
    if (article.closest('#BetterX-root') || isDownloadExcludedArticle(article) || isArticleReadView(article)) return;
    const articleAnchors = getPostElements(article, 'a[href]');
    const readView = article.querySelector('[data-testid="twitterArticleReadView"]');
    if (readView) {
      readView.querySelectorAll('a[href]').forEach((a) => {
        if (!articleAnchors.includes(a)) articleAnchors.push(a);
      });
    }
    articleAnchors.forEach((anchor) => {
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
