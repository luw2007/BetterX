  function getPageWindow() {
    // Firefox 首次选择前或兼容模式开启时，不读取 unsafeWindow 的页面对象。
    if (IS_FIREFOX && firefoxCompatibilityMode !== 'normal') return window;
    return (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
  }
  let networkHookWarningShown = false;
  let networkRehookWarningShown = false;
  const networkHookInstallCounts = { fetch: 0, xhrOpen: 0, xhrSend: 0 };
  const mediaRegistry = new Map(); // statusId -> { photos:[], gifs:[], videos:[] }
  // 卡片媒体注册表（第三方引用卡片 / 内嵌播放器）
  const cardRegistry = new Map(); // statusId -> { photos:[], gifs:[], videos:[] }
  // 视频海报 -> 真实 MP4。引用帖嵌套较深时，DOM 只保留外层帖子 ID，
  // 而 GraphQL 会把媒体登记在内层帖子 ID 下；用页面可见的海报 ID 跨层关联两者。
  const videoPosterRegistry = new Map(); // posterKey -> { type:'video'|'gif', url, thumbnailUrl }
  const tweetDetailMediaLookupJobs = new Map(); // statusId -> Promise<boolean>
  // 当全局网络采集没有命中视频时按需查询单帖详情；不依赖浏览器或兼容模式。
  const TWEET_DETAIL_QUERY_ID = 'zAz9764BcLZOJ0JU2wrd1A';
  const TWEET_DETAIL_FEATURES = {
    creator_subscriptions_tweet_preview_api_enabled: true,
    premium_content_api_read_enabled: false,
    communities_web_enable_tweet_community_results_fetch: true,
    c9s_tweet_anatomy_moderator_badge_enabled: true,
    responsive_web_grok_analyze_button_fetch_trends_enabled: false,
    responsive_web_grok_analyze_post_followups_enabled: false,
    responsive_web_jetfuel_frame: false,
    responsive_web_grok_share_attachment_enabled: true,
    articles_preview_enabled: true,
    responsive_web_edit_tweet_api_enabled: true,
    graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
    view_counts_everywhere_api_enabled: true,
    longform_notetweets_consumption_enabled: true,
    longform_notetweets_inline_media_enabled: true,
    responsive_web_twitter_article_tweet_consumption_enabled: true,
    tweet_awards_web_tipping_enabled: false,
    responsive_web_grok_show_grok_translated_post: false,
    responsive_web_grok_analysis_button_from_backend: false,
    creator_subscriptions_quote_tweet_preview_enabled: false,
    freedom_of_speech_not_reach_fetch_enabled: true,
    standardized_nudges_misinfo: true,
    tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
    longform_notetweets_rich_text_read_enabled: true,
    profile_label_improvements_pcf_label_in_post_enabled: true,
    rweb_tipjar_consumption_enabled: true,
    verified_phone_label_enabled: false,
    responsive_web_grok_image_annotation_enabled: true,
    responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
    responsive_web_graphql_timeline_navigation_enabled: true,
    responsive_web_enhance_cards_enabled: false,
  };

  function setBoundedRegistryEntry(registry, key, value) {
    if (registry.has(key)) registry.delete(key);
    registry.set(key, value);
    while (registry.size > MAX_MEDIA_REGISTRY_ENTRIES) {
      registry.delete(registry.keys().next().value);
    }
  }

  function getRegistryEntry(registry, key) {
    if (!registry.has(key)) return null;
    const value = registry.get(key);
    // Map 的插入顺序用作轻量 LRU；实际下载过或再次采集到的帖子延后淘汰。
    registry.delete(key);
    registry.set(key, value);
    return value;
  }

  function getVideoPosterKey(rawUrl) {
    if (!rawUrl) return '';
    try {
      const url = new URL(String(rawUrl), 'https://pbs.twimg.com');
      if (!/(?:^|\.)twimg\.com$/i.test(url.hostname)) return '';
      const path = url.pathname;
      const directoryMatch = path.match(/\/(amplify_tw_video_thumb|amplify_video_thumb|ext_tw_video_thumb)\/([A-Za-z0-9_-]+)/i);
      if (directoryMatch) return `${directoryMatch[1].toLowerCase()}:${directoryMatch[2]}`;
      const gifMatch = path.match(/\/tweet_video_thumb\/([A-Za-z0-9_-]+)(?:\.[A-Za-z0-9]+)?$/i);
      return gifMatch ? `tweet_video_thumb:${gifMatch[1]}` : '';
    } catch (err) { return ''; }
  }

  function registerVideoPosterMedia(media, mp4Url) {
    if (!media || !mp4Url) return;
    const posterUrl = media.media_url_https || media.media_url || '';
    const posterKey = getVideoPosterKey(posterUrl);
    if (!posterKey) return;
    setBoundedRegistryEntry(videoPosterRegistry, posterKey, {
      type: media.type === 'animated_gif' ? 'gif' : 'video',
      url: mp4Url,
      thumbnailUrl: safeHttpsUrl(posterUrl, ['pbs.twimg.com']),
    });
  }

  function registerMedia(id, mediaArr) {
    if (!id || !Array.isArray(mediaArr) || !mediaArr.length) return;
    const key = String(id);
    const entry = getRegistryEntry(mediaRegistry, key) || { photos: [], gifs: [], videos: [] };
    for (const m of mediaArr) {
      if (!m || typeof m !== 'object') continue;
      if (m.type === 'photo' && m.media_url_https) {
        entry.photos.push(m.media_url_https);
      } else if ((m.type === 'video' || m.type === 'animated_gif') && m.video_info && Array.isArray(m.video_info.variants)) {
        const mp4s = m.video_info.variants.filter((v) => v && v.content_type === 'video/mp4' && v.url);
        mp4s.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        if (mp4s[0]) {
          if (m.type === 'animated_gif') entry.gifs.push(mp4s[0].url);
          else entry.videos.push(mp4s[0].url);
          registerVideoPosterMedia(m, mp4s[0].url);
        }
      }
    }
    entry.photos = uniqueStrings(entry.photos);
    entry.gifs = uniqueStrings(entry.gifs);
    entry.videos = uniqueStrings(entry.videos);
    setBoundedRegistryEntry(mediaRegistry, key, entry);
    syncMediaFlagsToPost(key);
  }

  function pushCardEntry(id, acc) {
    if (!id) return;
    if (!acc || (!acc.photos.length && !acc.gifs.length && !acc.videos.length)) return;
    const key = String(id);
    const entry = getRegistryEntry(cardRegistry, key) || { photos: [], gifs: [], videos: [] };
    acc.photos.forEach((u) => { if (u) entry.photos.push(u); });
    acc.gifs.forEach((u) => { if (u) entry.gifs.push(u); });
    acc.videos.forEach((u) => { if (u) entry.videos.push(u); });
    entry.photos = uniqueStrings(entry.photos);
    entry.gifs = uniqueStrings(entry.gifs);
    entry.videos = uniqueStrings(entry.videos);
    setBoundedRegistryEntry(cardRegistry, key, entry);
    syncMediaFlagsToPost(key);
  }

  function syncMediaFlagsToPost(idStr) {
    if (!idStr) return;
    const post = getPostById(idStr);
    if (!post) return;
    const reg = getRegistryEntry(mediaRegistry, idStr) || getRegistryEntry(cardRegistry, idStr);
    if (!reg) return;
    const hasPhoto = (reg.photos || []).length > 0;
    const hasVid = (reg.videos || []).length > 0 || (reg.gifs || []).length > 0;
    if (hasPhoto || hasVid) {
      if (post.hasImage !== hasPhoto || post.hasVideo !== hasVid) {
        upsertPost({
          ...post,
          hasImage: hasPhoto,
          hasVideo: hasVid,
        }, { countCapture: false });
      }
    }
  }

  // 从一个 media_entity（含 type/media_url_https/video_info）取最佳 URL
  function pickEntityMedia(m, acc) {
    if (!m || typeof m !== 'object') return false;
    if (m.type === 'photo' && m.media_url_https) { acc.photos.push(m.media_url_https); return true; }
    if ((m.type === 'video' || m.type === 'animated_gif') && m.video_info && Array.isArray(m.video_info.variants)) {
      const mp4s = m.video_info.variants.filter((v) => v && v.content_type === 'video/mp4' && v.url);
      mp4s.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      if (mp4s[0]) {
        (m.type === 'animated_gif' ? acc.gifs : acc.videos).push(mp4s[0].url);
        registerVideoPosterMedia(m, mp4s[0].url);
        return true;
      }
    }
    return false;
  }

  function readCookieValue(name) {
    const prefix = `${name}=`;
    try {
      const part = String(document.cookie || '').split(';').map((item) => item.trim()).find((item) => item.startsWith(prefix));
      return part ? decodeURIComponent(part.slice(prefix.length)) : '';
    } catch (err) { return ''; }
  }

  function isFirefoxCompatibilityActive() {
    return IS_FIREFOX && firefoxCompatibilityMode === 'compat';
  }

  function buildFirefoxTweetDetailHeaders() {
    const headers = {
      authorization: 'Bearer AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA',
      'x-twitter-client-language': 'en',
      'x-twitter-active-user': 'yes',
      'content-type': 'application/json',
    };
    const csrfToken = readCookieValue('ct0');
    const guestToken = readCookieValue('gt');
    if (csrfToken) headers['x-csrf-token'] = csrfToken;
    if (guestToken) headers['x-guest-token'] = guestToken;
    else headers['x-twitter-auth-type'] = 'OAuth2Session';
    return headers;
  }

  function getCurrentViewerId() {
    const twid = readCookieValue('twid');
    const match = String(twid || '').match(/(?:^|=)u?=?([0-9]{1,30})$/i)
      || String(twid || '').match(/u=([0-9]{1,30})/i);
    return match ? match[1] : '';
  }

  async function requestXSessionJson(pathOrUrl, options) {
    const opts = options || {};
    const url = new URL(pathOrUrl, location.origin).href;
    const headers = buildFirefoxTweetDetailHeaders();
    if (readCookieValue('ct0')) headers['x-twitter-auth-type'] = 'OAuth2Session';
    if (opts.form) headers['content-type'] = 'application/x-www-form-urlencoded';
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 30000) : null;
    try {
      const pageWin = getPageWindow();
      const fetchImpl = pageWin && typeof pageWin.fetch === 'function' ? pageWin.fetch : fetch;
      const response = await fetchImpl.call(pageWin || window, url, {
        method: opts.method || 'GET',
        credentials: 'include',
        ...(opts.cache ? { cache: opts.cache } : {}),
        ...(opts.skipUserDetailHarvest ? { __xvSkipUserDetailHarvest: true } : {}),
        headers,
        body: opts.body || undefined,
        signal: controller ? controller.signal : undefined,
      });
      if (!response || !response.ok) {
        let payload = null;
        try { payload = await response?.json(); } catch {}
        throw makeXSessionRequestError(response?.status, payload);
      }
      const payload = await response.json();
      if (Array.isArray(payload?.errors) && payload.errors.length) throw makeXSessionRequestError(response.status, payload);
      if (!opts.skipUserDetailHarvest) harvestUserDetailPayload(payload, response.url || url);
      return payload;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function makeXSessionRequestError(status, payload) {
    const error = new Error(`X 接口返回 ${status || '未知状态'}`);
    error.status = Number(status) || 0;
    error.codes = (Array.isArray(payload?.errors) ? payload.errors : [])
      .map((item) => Number(item?.code)).filter(Number.isFinite);
    return error;
  }

  const SHORT_LINK_HOSTS = [
    't.co', 't.cn', 'x.gd', 'bit.ly', 'c1n.cn', 'tinyurl.com', 'shrturi.com', 'dub.sh',
    'is.gd', 'v.gd', 'ow.ly', 't.ly', 'cutt.ly', 'rb.gy', 'reurl.cc', 'url.cn', 'suo.im',
  ];
  const SHORT_LINK_CACHE_KEY = 'betterx_short_links';
  let shortLinkCache = null;

  function isShortUrl(url) {
    try {
      const host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
      return SHORT_LINK_HOSTS.some((domain) => host === domain || host.endsWith('.' + domain));
    } catch { return false; }
  }

  function authorLinkLabel(href) {
    try {
      const { hostname, pathname, search } = new URL(href);
      const text = hostname.replace(/^www\./, '') + pathname.replace(/\/$/, '') + search;
      return text.length > 40 ? text.slice(0, 39) + '…' : text;
    } catch { return href; }
  }

  function normalizeAuthorLinkUrl(value) {
    if (typeof value !== 'string') return '';
    try {
      const { href, protocol, username, password } = new URL(value);
      if ((protocol !== 'http:' && protocol !== 'https:') || username || password) return '';
      return href;
    } catch { return ''; }
  }

  function readShortLinkCache() {
    if (!shortLinkCache) {
      shortLinkCache = {};
      try {
        const stored = GM_getValue(SHORT_LINK_CACHE_KEY, null);
        if (stored && typeof stored === 'object' && !Array.isArray(stored)) shortLinkCache = stored;
      } catch {}
    }
    return shortLinkCache;
  }

  function getCachedShortLink(url) {
    const entry = readShortLinkCache()[url];
    if (!Number.isFinite(entry?.expiresAt) || entry.expiresAt <= now()) return '';
    const href = normalizeAuthorLinkUrl(entry.href);
    return href && !isShortUrl(href) ? href : '';
  }

  const USER_DETAIL_API_RE = /\/(?:i\/api\/)?(?:graphql\/[^/]+\/(?:UserByScreenName|UserByRestId|UsersByRestIds|ProfileSpotlightsQuery)|1\.1\/users\/show\.json)(?:[/?#]|$)/i;
  const AUTHORITATIVE_USER_DETAIL_API_RE = /\/(?:i\/api\/)?(?:graphql\/[^/]+\/UserByScreenName|1\.1\/users\/show\.json)(?:[/?#]|$)/i;
  const TIMELINE_PROFILE_HARVEST_API_RE = /\/(?:i\/api\/)?(?:graphql\/[^/]+\/(?:Home|UserTweets|UserMedia|UserHighlights|TweetDetail|.*Timeline|Bookmarks|Likes|Explore)|2\/timeline\/)/i;
  const AD_TIMELINE_API_RE = /^\/(?:i\/api\/)?graphql\/[^/]+\/(?:[\w]+Timeline|UserTweets(?:AndReplies)?|UserMedia|UserHighlightsTweets|TweetDetail|Bookmarks|Likes|Explore(?:Page|Sidebar)?|GenericTimelineById)\/?$/i;
  const X_API_HOSTS = new Set(['x.com', 'm.x.com', 'twitter.com', 'api.x.com', 'api.twitter.com']);
  const TIMELINE_PROFILE_HARVEST_LIMIT = 500;
  const timelineHarvestedAuthorLinks = new Map();
  const harvestedLegacySubnodes = new WeakSet();

  function isXApiResponse(value, endpoint) {
    try {
      const { protocol, hostname, port, pathname } = new URL(value, location.origin);
      return protocol === 'https:' && !port && X_API_HOSTS.has(hostname) && endpoint.test(pathname);
    } catch { return false; }
  }

  function extractRequestedScreenName(url) {
    try {
      const parsed = new URL(String(url || ''), location.origin);
      const vars = parsed.searchParams.get('variables');
      if (vars) {
        const obj = JSON.parse(vars);
        if (typeof obj?.screen_name === 'string') return obj.screen_name;
      }
      const queryName = parsed.searchParams.get('screen_name');
      return typeof queryName === 'string' ? queryName : '';
    } catch { return ''; }
  }

  function extractScreenNameFromProfileNode(profile, fallbackScreenName = '') {
    const raw = profile?.legacy?.screen_name || profile?.core?.screen_name || profile?.screen_name || fallbackScreenName || '';
    const clean = String(raw).trim().replace(/^@+/, '').toLowerCase();
    return /^[a-z0-9_]{1,15}$/.test(clean) ? clean : '';
  }

  function extractLinksFromProfileNode(profile) {
    const entitySources = [profile?.profile_bio?.entities, profile?.legacy?.entities, profile?.entities];
    const links = [];
    for (const field of entitySources.flatMap((entities) => [entities?.description, entities?.url])) {
      if (!Array.isArray(field?.urls)) continue;
      for (const entry of field.urls) {
        const candidates = [entry?.unwound_url, entry?.expanded_url, entry?.url]
          .map(normalizeAuthorLinkUrl).filter(Boolean);
        const href = candidates.find((candidate) => !isShortUrl(candidate)) || candidates[0];
        if (href) links.push({ href, label: entry.display_url });
      }
    }
    return resolveAuthorProfileLinks(links);
  }

  function getProfileHarvestInfo(profile, url = '') {
    if (!profile || typeof profile !== 'object' || profile.__typename === 'UserUnavailable') return null;
    const hasProfileBioEntities = Boolean(profile.profile_bio?.entities && typeof profile.profile_bio.entities === 'object');
    const hasLegacyEntities = Boolean(profile.legacy?.entities && typeof profile.legacy.entities === 'object');
    const hasRootEntities = Boolean(profile.entities && typeof profile.entities === 'object');
    if (!hasProfileBioEntities && !hasLegacyEntities && !hasRootEntities) return null;

    const rawProfileUrl = typeof profile.legacy?.url === 'string'
      ? profile.legacy.url
      : (typeof profile.url === 'string' ? profile.url : '');
    const entitySources = [profile.legacy?.entities, profile.entities, profile.profile_bio?.entities];
    const hasUnexpandedUrl = normalizeAuthorLinkUrl(rawProfileUrl)
      && !entitySources.some((entities) => Array.isArray(entities?.url?.urls)
        && entities.url.urls.some((entry) => [entry?.unwound_url, entry?.expanded_url, entry?.url].some(normalizeAuthorLinkUrl)));
    const completenessSources = hasLegacyEntities ? entitySources : entitySources.slice(0, 2);
    const hasDescriptionOrUrlField = completenessSources.some((entities) => Array.isArray(entities?.description?.urls)
      || Array.isArray(entities?.url?.urls));
    const isCompleteProfile = (hasLegacyEntities || hasRootEntities) && hasDescriptionOrUrlField && !hasUnexpandedUrl;
    const allowEmptyCache = isCompleteProfile && isXApiResponse(url, AUTHORITATIVE_USER_DETAIL_API_RE);
    return {
      links: extractLinksFromProfileNode(profile),
      isCompleteProfile,
      allowEmptyCache,
    };
  }

  function isAuthorLinksHarvestActive() {
    return Boolean(state.settings.authorLinksEnabled
      || (!state.settingsLoaded && readSettingsMirror()?.authorLinksEnabled));
  }

  function isTimelineUserProfileNode(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    if (harvestedLegacySubnodes.has(value)) return false;
    if (value.__typename === 'UserUnavailable' || value.__typename === 'Tweet') return false;
    if (typeof value.full_text === 'string' || typeof value.legacy?.full_text === 'string') return false;
    if (value.__typename === 'User') return true;
    // 兼容未携带 __typename 的 User 节点，同时避免把 User.legacy 子对象误当成独立用户节点。
    if (value.rest_id || value.core || value.profile_bio) return true;
    return typeof value.id_str === 'string' && typeof value.screen_name === 'string'
      && Boolean(value.entities?.description || value.entities?.url);
  }

  function harvestTimelineUserProfileLinks(value, harvestedAuthors) {
    if (!isTimelineUserProfileNode(value)) return;
    if (value.legacy && typeof value.legacy === 'object') harvestedLegacySubnodes.add(value.legacy);
    const info = getProfileHarvestInfo(value);
    if (!info || !info.links.length) return;
    const screenName = extractScreenNameFromProfileNode(value);
    if (!screenName) return;
    const seenComplete = harvestedAuthors?.get(screenName);
    if (seenComplete === true || (seenComplete === false && !info.isCompleteProfile)) return;
    harvestedAuthors?.set(screenName, info.isCompleteProfile);
    if (!info.isCompleteProfile && hasValidNonEmptyAuthorLinksCache(screenName)) return;
    const rawKey = info.links.map((link) => link.href).join('\n');
    if (timelineHarvestedAuthorLinks.get(screenName) === rawKey && hasValidNonEmptyAuthorLinksCache(screenName)) return;
    if (timelineHarvestedAuthorLinks.has(screenName)) timelineHarvestedAuthorLinks.delete(screenName);
    timelineHarvestedAuthorLinks.set(screenName, rawKey);
    while (timelineHarvestedAuthorLinks.size > TIMELINE_PROFILE_HARVEST_LIMIT) {
      timelineHarvestedAuthorLinks.delete(timelineHarvestedAuthorLinks.keys().next().value);
    }
    cacheHarvestedAuthorProfileLinks(screenName, info.links, { preserveResolved: true });
  }

  function harvestUserDetailPayload(payload, url = '') {
    if (!isAuthorLinksHarvestActive() || !isXApiResponse(url, USER_DETAIL_API_RE)
        || !payload || typeof payload !== 'object' || (Array.isArray(payload.errors) && payload.errors.length)) return;
    const fallbackScreenName = extractRequestedScreenName(url);
    const candidates = [];
    if (payload.data?.user?.result) candidates.push({ result: payload.data.user.result, fallbackScreenName });
    if (payload.data?.user_result_by_screen_name?.result) {
      candidates.push({ result: payload.data.user_result_by_screen_name.result, fallbackScreenName });
    }
    if (Array.isArray(payload.data?.users)) {
      for (const item of payload.data.users) {
        if (item) candidates.push({ result: item.result || item, fallbackScreenName: '' });
      }
    }
    if (!candidates.length && payload.screen_name && payload.entities) {
      candidates.push({ result: payload, fallbackScreenName });
    }
    for (const { result, fallbackScreenName: candidateFallback } of candidates) {
      const profile = result?.user || result;
      const info = getProfileHarvestInfo(profile, url);
      if (!info) continue;
      const screenName = extractScreenNameFromProfileNode(profile, candidateFallback);
      if (!screenName) continue;
      // 只有完整的资料响应才能确认作者主动移除了所有链接。
      if (!info.links.length && !info.allowEmptyCache) continue;
      if (!info.isCompleteProfile && hasValidNonEmptyAuthorLinksCache(screenName)) continue;
      cacheHarvestedAuthorProfileLinks(screenName, info.links, { authoritative: info.allowEmptyCache });
    }
  }

  function harvestUserDetailResponseText(text, url = '') {
    if (!isAuthorLinksHarvestActive() || !text || text.length > MAX_NETWORK_RESPONSE_BYTES) return;
    try { harvestUserDetailPayload(JSON.parse(text), url); } catch {}
  }

  async function requestAuthorProfileLinks(screenName) {
    const params = new URLSearchParams({
      variables: JSON.stringify({ screen_name: screenName, withGrokTranslatedBio: true }),
      features: JSON.stringify({
        hidden_profile_subscriptions_enabled: true,
        profile_label_improvements_pcf_label_in_post_enabled: true,
        responsive_web_profile_redirect_enabled: true,
        rweb_tipjar_consumption_enabled: false,
        verified_phone_label_enabled: false,
        subscriptions_verification_info_is_identity_verified_enabled: true,
        subscriptions_verification_info_verified_since_enabled: true,
        highlights_tweets_tab_ui_enabled: true,
        responsive_web_twitter_article_notes_tab_enabled: true,
        subscriptions_feature_can_gift_premium: false,
        creator_subscriptions_tweet_preview_api_enabled: true,
        responsive_web_graphql_timeline_navigation_enabled: true,
      }),
      fieldToggles: JSON.stringify({ withPayments: false, withAuxiliaryUserLabels: true }),
    });
    const payload = await requestXSessionJson('/i/api/graphql/AMIBMjtxEEATh4z8V9GtRg/UserByScreenName?' + params, { skipUserDetailHarvest: true });
    const result = payload?.data?.user?.result;
    const profile = result?.user || result;
    if (!profile || (!profile.profile_bio && !profile.legacy)) throw new Error('X returned no readable author profile');
    return extractLinksFromProfileNode(profile);
  }

  function isShortLinkLabel(label) {
    const text = String(label || '').trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/^\/+/, '');
    return text ? isShortUrl('https://' + text) : false;
  }

  function resolveAuthorProfileLinks(links) {
    const resolved = new Map();
    for (const link of links) {
      const original = normalizeAuthorLinkUrl(link?.href);
      if (!original) continue;
      const href = (isShortUrl(original) && getCachedShortLink(original)) || original;
      if (resolved.has(href)) continue;
      const label = typeof link.label === 'string' ? link.label.trim() : '';
      const useDestinationLabel = !isShortUrl(href) && (isShortLinkLabel(label) || (!label && href !== original));
      resolved.set(href, { href, label: useDestinationLabel ? authorLinkLabel(href) : (label || href) });
    }
    return [...resolved.values()];
  }

