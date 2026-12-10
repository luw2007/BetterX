  function notificationUserFromRest(raw, enabled) {
    if (!raw || typeof raw !== 'object') return null;
    const legacy = raw.legacy && typeof raw.legacy === 'object' ? raw.legacy : null;
    const core = raw.core && typeof raw.core === 'object' ? raw.core : null;
    const avatar = raw.avatar && typeof raw.avatar === 'object' ? raw.avatar : null;
    return sanitizeNotificationSubscription({
      id: raw.rest_id || raw.id_str || raw.id || legacy?.id_str,
      username: legacy?.screen_name || core?.screen_name || raw.screen_name || raw.username,
      displayName: core?.name || raw.name || legacy?.name,
      avatarUrl: avatar?.image_url || avatar?.imageUrl || legacy?.profile_image_url_https
        || legacy?.profile_image_url || raw.profile_image_url_https || raw.profile_image_url,
      enabled,
      updatedAt: now(),
    });
  }

  function getNotificationEnabledState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const explicit = raw.notifications_settings?.notifications_enabled
      ?? raw.legacy?.notifications_settings?.notifications_enabled;
    if (typeof explicit === 'boolean') return explicit;
    // 关注列表的旧字段 false 不是可靠的关闭证据，保持与被动资料读取相同的规则。
    return raw.notifications === true || raw.legacy?.notifications === true ? true : null;
  }

  function parseNotificationFollowingPage(payload) {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.users)) {
      throw new Error('X 未返回有效的关注列表，请稍后重试');
    }
    if (Array.isArray(payload.errors) && payload.errors.length) throw new Error('X 返回接口错误，请稍后重试');
    const rawCursor = payload.next_cursor_str ?? payload.next_cursor;
    const nextCursor = typeof rawCursor === 'string' ? rawCursor.trim()
      : (Number.isSafeInteger(rawCursor) ? String(rawCursor) : '');
    if (!nextCursor || nextCursor.length > 200) throw new Error('关注列表分页信息缺失，请稍后重试');
    return { users: payload.users, nextCursor };
  }

  async function syncNotificationSubscriptions() {
    const accountToken = ensureNotificationAccount();
    const readRevision = accountToken.session?.stateRevision || 0;
    if (state.notificationSyncInProgress || state.notificationCleanupInProgress) return;
    const viewerId = getCurrentViewerId();
    if (!viewerId) {
      showToast('⚠️ 无法读取当前 X 用户 ID，请确认已经登录');
      return;
    }
    state.notificationSyncInProgress = true;
    closeNotificationSyncDifferences();
    renderNotificationSubscriptions();
    const collected = new Map();
    const seenCursors = new Set();
    let cursor = '-1';
    let pageCount = 0;
    try {
      do {
        if (seenCursors.has(cursor)) throw new Error('关注列表分页没有前进，已停止同步');
        seenCursors.add(cursor);
        const params = new URLSearchParams({
          include_profile_interstitial_type: '1',
          include_blocking: '1',
          include_blocked_by: '1',
          include_followed_by: '1',
          include_want_retweets: '1',
          include_mute_edge: '1',
          include_can_dm: '1',
          include_can_media_tag: '1',
          include_ext_is_blue_verified: '1',
          include_ext_verified_type: '1',
          include_ext_profile_image_shape: '1',
          skip_status: '1',
          cursor,
          user_id: viewerId,
          count: '200',
          with_total_count: 'true',
        });
        // friends/following/list 是“你关注的粉丝”，不能用来枚举自己关注的全部账号。
        const payload = await requestXSessionJson(`/i/api/1.1/friends/list.json?${params}`, {
          cache: 'no-store',
          skipUserDetailHarvest: true,
        });
        if (!isCurrentNotificationAccount(accountToken)) return;
        const { users, nextCursor } = parseNotificationFollowingPage(payload);
        for (const rawUser of users) {
          const item = notificationUserFromRest(rawUser, true);
          if (!item) continue;
          rememberFollowingRelation(item.username, true);
          if (getNotificationEnabledState(rawUser) === true) collected.set(item.id, item);
        }
        cursor = nextCursor;
        pageCount++;
        if (pageCount >= 50 && cursor && cursor !== '0') throw new Error('关注账号过多，已达到 50 页安全上限');
      } while (cursor && cursor !== '0');

      // 同步响应可能被裁剪或暂时遗漏账号，只增量合并，不据此删除本地订阅。
      // 统一合并入口，保留本地置顶，并尊重刚刚修改铃铛时的竞态保护。
      if (!isCurrentNotificationAccount(accountToken)) return;
      mergeNotificationSubscriptions(collected.values(), { accountToken, readRevision });
      state.notificationSyncedAt = now();
      scheduleNotificationSubscriptionsPersist({ render: false });
      const enabledTotal = [...notificationSubscriptions.values()].filter((item) => item.enabled).length;
      showToast(`✅ 本次识别 ${collected.size} 个，当前保留 ${enabledTotal} 个订阅`);
      const differences = getNotificationSyncDifferences(collected);
      if (differences.length) showNotificationSyncDifferences(differences, viewerId, collected.size);
    } catch (err) {
      if (!isCurrentNotificationAccount(accountToken)) return;
      console.error('[BetterX] sync notification subscriptions failed:', err);
      showToast(`⚠️ 同步失败：${safeString(err && err.message, 120) || '未知错误'}`);
    } finally {
      if (isCurrentNotificationAccount(accountToken)) state.notificationSyncInProgress = false;
      renderNotificationSubscriptions();
    }
  }

  async function updateNotificationSubscription(username, enabled, options) {
    const accountToken = ensureNotificationAccount();
    if (!accountToken.viewerId) return { status: 'accountChanged' };
    const opts = options || {};
    const key = safeString(username, 30).replace(/^@+/, '').toLowerCase();
    const existing = opts.expectedId ? getNotificationSubscriptionById(opts.expectedId) : notificationSubscriptions.get(key);
    if (!existing || !/^\d{1,30}$/.test(existing.id) || state.notificationMutationUsers.has(existing.id)
        || (state.notificationCleanupInProgress && !opts.cleanup)
        || (opts.expectedId && existing.id !== opts.expectedId)) return { status: 'skipped' };
    if (opts.viewerId && accountToken.viewerId !== opts.viewerId) return { status: 'accountChanged' };
    const desiredEnabled = enabled === true;
    const mutationGuard = beginNotificationMutationGuard(existing.id, desiredEnabled);
    const body = new URLSearchParams({
      include_profile_interstitial_type: '1',
      include_blocking: '1',
      include_blocked_by: '1',
      include_followed_by: '1',
      include_want_retweets: '1',
      include_mute_edge: '1',
      include_can_dm: '1',
      include_can_media_tag: '1',
      include_ext_is_blue_verified: '1',
      include_ext_verified_type: '1',
      include_ext_profile_image_shape: '1',
      skip_status: '1',
      cursor: '-1',
      id: existing.id,
      device: desiredEnabled ? 'true' : 'false',
    });
    state.notificationMutationUsers.add(existing.id);
    renderNotificationSubscriptions();
    try {
      await requestXSessionJson('/i/api/1.1/friendships/update.json', {
        method: 'POST',
        form: true,
        skipUserDetailHarvest: true,
        body: body.toString(),
      });
      if (!isCurrentNotificationAccount(accountToken)) {
        if (notificationMutationGuards.get(existing.id) === mutationGuard) notificationMutationGuards.delete(existing.id);
        return { status: 'accountChanged' };
      }
      rememberNotificationSubscription(getNotificationSubscriptionById(existing.id) || existing, desiredEnabled, {
        trackDisabled: true,
        authoritative: true,
        accountToken,
      });
      mutationGuard.pending = false;
      mutationGuard.expiresAt = now() + NOTIFICATION_MUTATION_GUARD_MS;
      renderNotificationSubscriptions();
      if (!opts.quiet) showToast(desiredEnabled ? `✅ 已开启 @${existing.username} 的帖子通知` : `已关闭 @${existing.username} 的帖子通知`);
      return { status: desiredEnabled ? 'enabled' : 'closed', enabled: desiredEnabled };
    } catch (err) {
      if (!isCurrentNotificationAccount(accountToken)) return { status: 'accountChanged' };
      const unavailable = opts.cleanup && !desiredEnabled && getCurrentViewerId() === opts.viewerId
        && ((err.status === 404 && err.codes?.includes(50)) || (err.status === 403 && err.codes?.includes(63)));
      if (unavailable) {
        rememberNotificationSubscription(getNotificationSubscriptionById(existing.id) || existing, false,
          { trackDisabled: true, authoritative: true, accountToken });
        mutationGuard.pending = false;
        mutationGuard.expiresAt = now() + NOTIFICATION_MUTATION_GUARD_MS;
        return { status: 'localOnly' };
      }
      if (notificationMutationGuards.get(existing.id) === mutationGuard) notificationMutationGuards.delete(existing.id);
      console.error('[BetterX] update notification subscription failed:', err);
      if (!opts.quiet) showToast(`⚠️ 修改失败：${safeString(err && err.message, 120) || '未知错误'}`);
      return { status: 'failed', rateLimited: err.status === 429 || err.codes?.includes(88) === true };
    } finally {
      if (isCurrentNotificationAccount(accountToken)) state.notificationMutationUsers.delete(existing.id);
      renderNotificationSubscriptions();
    }
  }

  function extractMediaFromTweetDetail(payload, statusId) {
    const targetId = String(statusId || '');
    if (!payload || !targetId) return false;
    const stack = [payload];
    let scanned = 0;
    let foundMedia = false;
    while (stack.length && scanned < 12000) {
      const current = stack.pop();
      scanned++;
      if (!current || typeof current !== 'object') continue;
      harvestShortUrlsFromObject(current);
      const candidates = [current, current.tweet, current.tweet_results && current.tweet_results.result].filter(Boolean);
      for (const candidate of candidates) {
        if (!candidate || typeof candidate !== 'object') continue;
        const legacy = candidate.legacy && typeof candidate.legacy === 'object' ? candidate.legacy : null;
        const candidateId = String(candidate.rest_id || candidate.id_str || candidate.id || (legacy && legacy.id_str) || '');
        const media = (candidate.extended_entities && candidate.extended_entities.media)
          || (legacy && legacy.extended_entities && legacy.extended_entities.media);
        // 同时登记内层引用帖：外层 TweetResultByRestId 的媒体可能只存在于
        // quoted_status_result / retweeted_status_result 的后代节点中。
        if (candidateId && Array.isArray(media) && media.length) {
          registerMedia(candidateId, media);
          foundMedia = true;
        }
        const card = candidate.card || (legacy && legacy.card);
        if (candidateId && card) {
          harvestCard(candidateId, card);
          const cardMedia = cardRegistry.get(candidateId);
          if (cardMedia && (cardMedia.photos.length || cardMedia.gifs.length || cardMedia.videos.length)) foundMedia = true;
        }
      }
      const children = Array.isArray(current) ? current : Object.values(current);
      for (const child of children) {
        if (child && typeof child === 'object') stack.push(child);
      }
    }
    return foundMedia;
  }

  function requestTweetDetailMediaWithGm(url, statusId) {
    if (typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(false);
    return new Promise((resolve) => {
      try {
        GM_xmlhttpRequest({
          method: 'GET',
          url,
          headers: buildFirefoxTweetDetailHeaders(),
          responseType: 'json',
          timeout: 30000,
          onload: (response) => {
            if (!response || response.status < 200 || response.status >= 300) { resolve(false); return; }
            let payload = response.response;
            // 部分 Violentmonkey + Firefox 组合即使声明 json，仍只提供 responseText。
            if ((!payload || typeof payload === 'string') && response.responseText) payload = response.responseText;
            if (typeof payload === 'string') {
              try { payload = JSON.parse(payload); } catch (err) { resolve(false); return; }
            }
            resolve(extractMediaFromTweetDetail(payload, statusId));
          },
          onerror: () => resolve(false),
          ontimeout: () => resolve(false),
          onabort: () => resolve(false),
        });
      } catch (err) { resolve(false); }
    });
  }

  function requestTweetDetailMedia(statusId) {
    const id = String(statusId || '');
    if (!id) return Promise.resolve(false);
    if (tweetDetailMediaLookupJobs.has(id)) return tweetDetailMediaLookupJobs.get(id);
    const variables = { tweetId: id, withCommunity: false, includePromotedContent: false, withVoice: false };
    const fieldToggles = { withArticleRichContentState: true, withArticlePlainText: false, withGrokAnalyze: false, withDisallowedReplyControls: false };
    const url = `https://x.com/i/api/graphql/${TWEET_DETAIL_QUERY_ID}/TweetResultByRestId?variables=${encodeURIComponent(JSON.stringify(variables))}&features=${encodeURIComponent(JSON.stringify(TWEET_DETAIL_FEATURES))}&fieldToggles=${encodeURIComponent(JSON.stringify(fieldToggles))}`;
    const task = (async () => {
      // 参考 Azuki 的 X/Twitter 媒体批量下载器（MIT）：
      // https://greasyfork.org/scripts/528890
      // 发现 DOM 视频后直接通过 GM_xmlhttpRequest 查询 TweetResultByRestId，
      // 不依赖全局 fetch/XHR Hook 是否成功，也沿用脚本管理器默认的 Cookie 行为。
      if (await requestTweetDetailMediaWithGm(url, id)) return true;
      // 脚本管理器未提供 GM 请求或请求失败时，再用带登录态的同源 fetch 兜底。
      try {
        const payload = await requestXSessionJson(url);
        return extractMediaFromTweetDetail(payload, id);
      } catch (err) {
        debugLog('same-origin tweet detail lookup failed:', err);
        return false;
      }
    })().finally(() => tweetDetailMediaLookupJobs.delete(id));
    tweetDetailMediaLookupJobs.set(id, task);
    return task;
  }

  // 解析推文的 card 结构：优先 unified_card 里的真实媒体，其次 mp4 流，最后退而用最大缩略图
