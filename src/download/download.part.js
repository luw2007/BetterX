  function formatDownloadBytes(value) {
    const bytes = Math.max(0, Number(value) || 0);
    if (bytes < 1024) return `${bytes.toFixed(0)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function isActiveDownloadJob(job) {
    return !!job && ['queued', 'downloading', 'packing', 'saving', 'cancelling'].includes(job.status);
  }

  function getDownloadJobProgress(job) {
    if (!job) return { loaded: 0, total: 0, percent: 0, allKnown: false };
    let loaded = 0;
    let total = 0;
    let allKnown = job.itemProgress.length > 0;
    for (const progress of job.itemProgress) {
      loaded += progress.loaded || 0;
      total += progress.total || 0;
      if (!progress.totalKnown) allKnown = false;
    }
    const percent = allKnown && total > 0 ? Math.max(0, Math.min(100, Math.round((loaded / total) * 100))) : 0;
    return { loaded, total, percent, allKnown };
  }

  function describeDownloadJob(job, compact) {
    const progress = getDownloadJobProgress(job);
    if (job.status === 'queued') return compact ? '排队' : '排队中';
    if (job.itemProgress.some((item) => item.status === 'converting-gif')) {
      return compact ? '转 GIF' : '正在转换 GIF';
    }
    if (job.status === 'packing') return compact ? '打包' : `正在打包 ${job.packCompleted || 0}/${job.packTotal || job.items.length}`;
    if (job.status === 'saving') return compact ? '保存' : '正在保存';
    if (job.status === 'cancelling') return compact ? '取消中' : '正在取消下载';
    if (job.status === 'done') return job.failedCount ? `完成，跳过 ${job.failedCount}` : '下载完成';
    if (job.status === 'cancelled') return job.savedCount ? `已取消，已保存 ${job.savedCount}` : '已取消';
    if (job.status === 'error') return `失败：${job.errorMessage || '未知错误'}`;
    if (progress.allKnown) return `${progress.percent}%`;
    if (progress.loaded > 0) return formatDownloadBytes(progress.loaded);
    return compact ? '下载' : `下载中 ${job.completedCount || 0}/${job.items.length}`;
  }

  function scheduleDownloadUiRefresh() {
    if (downloadUiRaf) return;
    const run = () => { downloadUiRaf = 0; refreshDownloadUi(); };
    downloadUiRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : setTimeout(run, 16);
  }

  const DOWNLOAD_ICON = '<svg class="BetterX-download-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11m-4-4 4 4 4-4M4.5 15.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/></svg>';

  function renderDownloadButtonContent(button, label = '') {
    const renderKey = label ? `text:${label}` : 'icon';
    if (button.dataset.renderKey === renderKey) return;
    // 按下与松开之间替换 SVG 会让浏览器丢掉这次 click；进度刷新只更新变化的内容。
    if (label) {
      button.textContent = label;
    } else {
      button.innerHTML = DOWNLOAD_ICON;
    }
    button.dataset.renderKey = renderKey;
  }

  function renderDownloadTaskPopover() {
    if (!state.downloadPopoverEl || state.downloadPopoverEl.hidden) return;
    const jobs = [...downloadJobs.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (!jobs.length) {
      if (state.downloadPopoverEl.dataset.renderSignature !== 'empty') {
        state.downloadPopoverEl.innerHTML = '<div class="BetterX-download-empty">暂无下载任务</div>';
        state.downloadPopoverEl.dataset.renderSignature = 'empty';
      }
      return;
    }
    const models = jobs.map((job) => ({
      job,
      canCancel: isActiveDownloadJob(job) && job.status !== 'cancelling',
      canRetry: job.status === 'error' || job.status === 'cancelled',
    }));
    // 进度事件很频繁。只在任务结构/操作按钮变化时重建，避免 PC 鼠标按下与松开之间按钮被替换。
    const renderSignature = models.map(({ job, canCancel, canRetry }) => `${job.id}:${canCancel ? 1 : 0}:${canRetry ? 1 : 0}`).join('|');
    if (state.downloadPopoverEl.dataset.renderSignature !== renderSignature) {
      state.downloadPopoverEl.innerHTML = `
        <div class="BetterX-download-popover-title">下载任务</div>
        ${models.map(({ job, canCancel, canRetry }) => `<div class="BetterX-download-task" data-job-id="${escapeHtml(job.id)}">
            <div class="BetterX-download-task-main">
              <strong>${escapeHtml(job.baseName)}</strong>
              <span></span>
            </div>
            <div class="BetterX-download-task-actions">
              ${canCancel ? `<button type="button" data-action="download-cancel" data-job-id="${escapeHtml(job.id)}">取消</button>` : ''}
              ${canRetry ? `<button type="button" data-action="download-retry" data-job-id="${escapeHtml(job.id)}">重试</button>` : ''}
            </div>
          </div>`).join('')}
      `;
      state.downloadPopoverEl.dataset.renderSignature = renderSignature;
    }
    const taskElements = new Map(
      [...state.downloadPopoverEl.querySelectorAll('.BetterX-download-task[data-job-id]')]
        .map((element) => [element.dataset.jobId || '', element])
    );
    models.forEach(({ job }) => {
      const task = taskElements.get(String(job.id));
      if (!task) return;
      const progress = getDownloadJobProgress(job);
      task.style.setProperty('--xv-task-progress', progress.allKnown ? `${progress.percent}%` : '0%');
      const status = task.querySelector('.BetterX-download-task-main span');
      if (status) status.textContent = describeDownloadJob(job, false);
    });
  }

  function refreshDownloadUi() {
    const controls = document.querySelectorAll('.BetterX-download-controls[data-status-id]');
    controls.forEach((control) => {
      const statusId = control.dataset.statusId || '';
      const job = downloadJobs.get(statusId);
      const button = control.querySelector('.BetterX-dl-btn');
      const cancel = control.querySelector('.BetterX-dl-cancel');
      if (!button) return;
      const active = isActiveDownloadJob(job);
      const lookingUp = pendingDownloadStarts.has(statusId);
      const selecting = pendingDownloadSelections.has(statusId);
      const downloadedBefore = !active && !lookingUp && !selecting && isDownloadedPostRecorded(statusId);
      const progress = getDownloadJobProgress(job);
      control.dataset.downloadState = lookingUp ? 'looking-up' : selecting ? 'selecting' : job ? job.status : 'idle';
      button.classList.toggle('is-progress', active || lookingUp);
      button.classList.toggle('is-downloaded', downloadedBefore);
      button.style.setProperty('--xv-download-progress', `${progress.percent * 3.6}deg`);
      renderDownloadButtonContent(button,
        lookingUp ? uiText('获取中') : selecting ? uiText('选择中') : job && !downloadedBefore ? uiText(describeDownloadJob(job, true)) : '');
      button.title = lookingUp ? uiText('正在获取视频地址…') : selecting ? uiText('正在选择下载内容') : job && !downloadedBefore
        ? uiText(describeDownloadJob(job, false))
        : downloadedBefore ? `${uiText('已下载过媒体；点击可再次下载')} · ${uiText(DOWNLOAD_BUTTON_HINT)}`
          : uiText(DOWNLOAD_BUTTON_HINT);
      button.setAttribute('aria-label', button.title);
      if (cancel) cancel.hidden = !active;
      localizeBetterXTree(control);
    });

    if (!state.downloadPillEl) return;
    const jobs = [...downloadJobs.values()];
    const activeJobs = jobs.filter(isActiveDownloadJob);
    state.downloadPillEl.hidden = !!state.settings.silentDownload || jobs.length === 0;
    if (state.downloadPillEl.hidden) {
      if (state.downloadPopoverEl) state.downloadPopoverEl.hidden = true;
      return;
    }
    const loaded = activeJobs.reduce((sum, job) => sum + getDownloadJobProgress(job).loaded, 0);
    const total = activeJobs.reduce((sum, job) => sum + getDownloadJobProgress(job).total, 0);
    const allKnown = activeJobs.length > 0 && activeJobs.every((job) => getDownloadJobProgress(job).allKnown);
    const percent = allKnown && total > 0 ? Math.round((loaded / total) * 100) : 0;
    const isMobile = state.rootEl && state.rootEl.classList.contains('BetterX-mobile');
    const recentJob = jobs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
    const label = uiText(activeJobs.length
      ? `${activeJobs.length} 个任务 · ${allKnown ? percent + '%' : formatDownloadBytes(loaded)}`
      : describeDownloadJob(recentJob, false));
    const labelEl = state.downloadPillEl.querySelector('.BetterX-download-pill-label');
    const countEl = state.downloadPillEl.querySelector('.BetterX-download-pill-count');
    if (labelEl) labelEl.textContent = label;
    if (countEl) {
      countEl.hidden = !isMobile || activeJobs.length === 0;
      countEl.textContent = activeJobs.length > 99 ? '99+' : String(activeJobs.length);
    }
    state.downloadPillEl.setAttribute('aria-label', uiText(activeJobs.length ? `查看下载任务：${label}` : `查看下载任务：${describeDownloadJob(recentJob, false)}`));
    state.downloadPillEl.style.setProperty('--xv-download-progress', `${percent * 3.6}deg`);
    state.downloadPillEl.classList.toggle('is-progress', activeJobs.length > 0);
    renderDownloadTaskPopover();
  }

  function toggleDownloadPopover(force) {
    if (!state.downloadPopoverEl) return;
    if (state.settings.silentDownload || !downloadJobs.size) {
      state.downloadPopoverEl.hidden = true;
      return;
    }
    const next = typeof force === 'boolean' ? force : state.downloadPopoverEl.hidden;
    state.downloadPopoverEl.hidden = !next;
    if (next) renderDownloadTaskPopover();
  }

  function getDownloadConcurrencyLimit() {
    return clampInt(
      state.settings.downloadConcurrency,
      DOWNLOAD_MIN_CONCURRENCY,
      DOWNLOAD_MAX_CONCURRENCY,
      DEFAULT_SETTINGS.downloadConcurrency
    );
  }

  function pumpDownloadTransferQueue() {
    const concurrencyLimit = getDownloadConcurrencyLimit();
    while (activeDownloadTransfers < concurrencyLimit && downloadTransferQueue.length) {
      const entry = downloadTransferQueue.shift();
      if (entry.job.cancelRequested) { entry.reject(makeDownloadCancelledError()); continue; }
      activeDownloadTransfers++;
      Promise.resolve().then(entry.task).then(entry.resolve, entry.reject).finally(() => {
        activeDownloadTransfers--;
        pumpDownloadTransferQueue();
      });
    }
  }

  function runWithDownloadSlot(job, task) {
    return new Promise((resolve, reject) => {
      downloadTransferQueue.push({ job, task, resolve, reject });
      pumpDownloadTransferQueue();
    });
  }

  function cancelDownloadJob(jobId) {
    const job = downloadJobs.get(String(jobId || ''));
    if (!isActiveDownloadJob(job) || job.cancelRequested || job.status === 'cancelling') return;
    job.cancelRequested = true;
    job.status = 'cancelling';
    job.cancelHandles = new Set([...(job.cancelHandles || []), ...(job.requests || [])]);
    job.controllers.forEach((controller) => { try { controller.abort(); } catch (err) {} });
    (job.requests || []).forEach((request) => { try { if (request && typeof request.abort === 'function') request.abort(); } catch (err) {} });
    const repeatAbort = () => {
      (job.cancelHandles || []).forEach((request) => {
        try { if (request && typeof request.abort === 'function') request.abort(); } catch (err) {}
      });
    };
    (job.cancelAbortTimers || []).forEach((timer) => clearTimeout(timer));
    job.cancelAbortTimers = [80, 250, 700, 1500].map((delay) => setTimeout(repeatAbort, delay));
    job.cancelAbortTimers.push(setTimeout(() => {
      if (job.cancelHandles) job.cancelHandles.clear();
      job.cancelAbortTimers = [];
    }, 2500));
    for (let index = downloadTransferQueue.length - 1; index >= 0; index--) {
      const queued = downloadTransferQueue[index];
      if (queued.job !== job) continue;
      downloadTransferQueue.splice(index, 1);
      queued.reject(makeDownloadCancelledError());
    }
    job.updatedAt = now();
    scheduleDownloadUiRefresh();
  }

  function scheduleDownloadJobCleanup(job, delay) {
    if (job.cleanupTimer) clearTimeout(job.cleanupTimer);
    job.cleanupTimer = setTimeout(() => {
      if (downloadJobs.get(job.id) === job && !isActiveDownloadJob(job)) downloadJobs.delete(job.id);
      scheduleDownloadUiRefresh();
    }, delay);
  }

  function saveIndividualDownload(job, result) {
    if (!result || !result.blob) return;
    job.updatedAt = now();
    saveBlob(result.blob, getDownloadItemFilename(job, result));
    result.blob = null;
    result.saved = true;
    job.savedCount++;
    scheduleDownloadUiRefresh();
  }

  async function runDownloadJob(job) {
    job.status = 'downloading';
    job.updatedAt = now();
    scheduleDownloadUiRefresh();
    const zipMemoryLimit = isMobileBadgeViewport()
      ? DOWNLOAD_ZIP_MEMORY_LIMIT_MOBILE
      : DOWNLOAD_ZIP_MEMORY_LIMIT_DESKTOP;
    const retainedResults = [];
    let retainedBytes = 0;
    // 此任务开始时固定读取开关，避免用户在下载途中切换设置导致同一任务的保存方式混杂。
    let individualMode = job.zipEnabled === false;

    const acceptResult = (result) => {
      if (job.items.length === 1) {
        job.status = 'saving';
        saveBlob(result.blob, getDownloadItemFilename(job, result));
        result.blob = null;
        result.saved = true;
        job.savedCount++;
        return;
      }
      if (!individualMode && retainedBytes + result.blob.size > zipMemoryLimit) {
        individualMode = true;
        job.fallbackIndividual = true;
        retainedResults.splice(0).forEach((saved) => saveIndividualDownload(job, saved));
        retainedBytes = 0;
      }
      if (individualMode) saveIndividualDownload(job, result);
      else {
        retainedResults.push(result);
        retainedBytes += result.blob.size;
      }
    };

    const outcomes = await Promise.all(job.items.map((item, index) => runWithDownloadSlot(job, async () => {
      if (job.cancelRequested) throw makeDownloadCancelledError();
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (controller) job.controllers.add(controller);
      job.itemProgress[index].status = 'downloading';
      try {
        let blob = await fetchBlobWithRetry(item.url, {
          signal: controller ? controller.signal : null,
          onRequestHandle: (request, active) => {
            if (!request || !job.requests) return;
            if (active) {
              job.requests.add(request);
              if (job.cancelRequested && typeof request.abort === 'function') {
                job.cancelHandles.add(request);
                try { request.abort(); } catch (err) {}
              }
            } else job.requests.delete(request);
          },
          onProgress: (loaded, total, totalKnown) => {
            if (job.cancelRequested) return;
            const progress = job.itemProgress[index];
            progress.loaded = loaded;
            progress.total = totalKnown ? total : 0;
            progress.totalKnown = totalKnown && total > 0;
            job.updatedAt = now();
            scheduleDownloadUiRefresh();
          },
          onRetry: () => {
            const progress = job.itemProgress[index];
            progress.loaded = 0;
            progress.total = 0;
            progress.totalKnown = false;
            job.retryCount++;
            scheduleDownloadUiRefresh();
          },
        });
        const progress = job.itemProgress[index];
        if (item.convertToGif) {
          progress.status = 'converting-gif';
          job.updatedAt = now();
          scheduleDownloadUiRefresh();
          blob = await convertMp4BlobToGif(blob, {
            signal: controller ? controller.signal : null,
            onProgress: (completed, total) => {
              progress.gifFramesCompleted = completed;
              progress.gifFramesTotal = total;
              job.updatedAt = now();
              scheduleDownloadUiRefresh();
            },
          });
        }
        progress.loaded = blob.size;
        progress.total = blob.size;
        progress.totalKnown = true;
        progress.status = 'done';
        job.completedCount++;
        const result = { blob, ext: item.ext, mediaType: item.mediaType, url: item.url, index };
        acceptResult(result);
        return { ok: true, result };
      } catch (error) {
        job.itemProgress[index].status = error && error.code === 'DOWNLOAD_CANCELLED' ? 'cancelled' : 'error';
        return { ok: false, error, index };
      } finally {
        if (controller) job.controllers.delete(controller);
        job.updatedAt = now();
        scheduleDownloadUiRefresh();
      }
    }).catch((error) => {
      job.itemProgress[index].status = error && error.code === 'DOWNLOAD_CANCELLED' ? 'cancelled' : 'error';
      return { ok: false, error, index };
    })));

    if (job.cancelRequested) {
      retainedResults.forEach((result) => { result.blob = null; });
      job.status = 'cancelled';
      job.updatedAt = now();
      scheduleDownloadJobCleanup(job, 5000);
      scheduleDownloadUiRefresh();
      return;
    }

    const failures = outcomes.filter((outcome) => !outcome.ok && (!outcome.error || outcome.error.code !== 'DOWNLOAD_CANCELLED'));
    job.failedCount = failures.length;
    if (!job.savedCount && !retainedResults.length) {
      job.status = 'error';
      job.errorMessage = failures[0] && failures[0].error ? failures[0].error.message : '全部媒体下载失败';
      job.updatedAt = now();
      scheduleDownloadJobCleanup(job, 30000);
      scheduleDownloadUiRefresh();
      return;
    }

    if (!individualMode && retainedResults.length === 1) {
      saveIndividualDownload(job, retainedResults[0]);
      retainedResults.length = 0;
    } else if (!individualMode && retainedResults.length > 1) {
      job.status = 'packing';
      job.packCompleted = 0;
      job.packTotal = retainedResults.length;
      scheduleDownloadUiRefresh();
      const files = [];
      try {
        for (const result of retainedResults) {
          if (job.cancelRequested) throw makeDownloadCancelledError();
          const buffer = await blobToArrayBuffer(result.blob);
          if (job.cancelRequested) throw makeDownloadCancelledError();
          result.blob = null;
          files.push({ resultIndex: result.index, name: getDownloadItemFilename(job, result), data: new Uint8Array(buffer), modifiedAt: new Date() });
          job.packCompleted++;
          scheduleDownloadUiRefresh();
        }
        if (job.cancelRequested) throw makeDownloadCancelledError();
        const content = buildStoreZip(files, new Date());
        if (job.cancelRequested) throw makeDownloadCancelledError();
        job.status = 'saving';
        saveBlob(content, getDownloadZipFilename(job));
        job.savedCount = files.length;
        files.length = 0;
      } catch (error) {
        if (error && error.code === 'DOWNLOAD_CANCELLED') {
          retainedResults.forEach((result) => { result.blob = null; });
          files.length = 0;
          throw error;
        }
        job.fallbackIndividual = true;
        job.status = 'saving';
        let fallbackSaved = 0;
        for (let index = 0; index < retainedResults.length; index++) {
          const result = retainedResults[index];
          const prepared = files.find((file) => file.resultIndex === result.index);
          const fallbackBlob = result.blob || (prepared ? new Blob([prepared.data]) : null);
          if (fallbackBlob) {
            saveBlob(fallbackBlob, getDownloadItemFilename(job, result));
            fallbackSaved++;
          }
          result.blob = null;
        }
        job.savedCount += fallbackSaved;
        files.length = 0;
        if (error && error.code !== 'ZIP_CLASSIC_LIMIT') console.error('[BetterX] ZIP 打包失败，已改为逐个保存:', error);
      }
      retainedResults.length = 0;
    }

    job.status = 'done';
    job.updatedAt = now();
    job.errorMessage = '';
    if (job.savedCount > 0) recordDownloadedPost(job.statusId);
    scheduleDownloadJobCleanup(job, 8000);
    scheduleDownloadUiRefresh();
    showToast(job.fallbackIndividual || job.individualDownloads
      ? `✅ 下载完成：已逐个保存 ${job.savedCount} 个文件`
      : `✅ 下载完成${job.failedCount ? `，跳过 ${job.failedCount} 个失败项` : ''}`,
    5000);
  }

  function startDownloadJob(items, author, statusId, postText, postDate) {
    const id = String(statusId || '');
    const previous = downloadJobs.get(id);
    if (isActiveDownloadJob(previous)) { toggleDownloadPopover(true); return previous; }
    if (previous && previous.cleanupTimer) clearTimeout(previous.cleanupTimer);
    const uname = String((author && author.username) || 'x').replace(/^@/, '') || 'x';
    const job = {
      id, statusId: id, username: uname, displayName: String((author && author.displayName) || '').trim(),
      postText: String(postText || '').slice(0, 2000), postDate: postDate || '', items: items.map((item) => ({ ...item })),
      fileNameTemplate: state.settings.downloadFileNameTemplate || DEFAULT_SETTINGS.downloadFileNameTemplate,
      zipNameTemplate: state.settings.downloadZipNameTemplate || DEFAULT_SETTINGS.downloadZipNameTemplate,
      downloadNameRegex: state.settings.downloadNameRegex || '',
      downloadNameReplacement: state.settings.downloadNameReplacement || '',
      itemProgress: items.map(() => ({ loaded: 0, total: 0, totalKnown: false, status: 'queued' })),
      status: 'queued', createdAt: now(), updatedAt: now(), completedCount: 0, failedCount: 0,
      savedCount: 0, retryCount: 0, packCompleted: 0, packTotal: 0, fallbackIndividual: false,
      zipEnabled: state.settings.downloadZip !== false, individualDownloads: state.settings.downloadZip === false,
      cancelRequested: false, controllers: new Set(), requests: new Set(), cancelHandles: new Set(),
      cancelAbortTimers: [], cleanupTimer: null, errorMessage: '',
    };
    job.baseName = buildDownloadNameBase(job, 'zip');
    downloadJobs.set(id, job);
    scheduleDownloadUiRefresh();
    Promise.resolve(runDownloadJob(job)).catch((error) => {
      job.status = error && error.code === 'DOWNLOAD_CANCELLED' ? 'cancelled' : 'error';
      job.errorMessage = (error && error.message) || '未知错误';
      job.updatedAt = now();
      scheduleDownloadJobCleanup(job, job.status === 'cancelled' ? 5000 : 30000);
      scheduleDownloadUiRefresh();
    });
    return job;
  }

  function retryDownloadJob(jobId) {
    const previous = downloadJobs.get(String(jobId || ''));
    if (!previous || isActiveDownloadJob(previous)) return;
    return startDownloadJob(previous.items, {
      username: previous.username,
      displayName: previous.displayName,
    }, previous.statusId, previous.postText, previous.postDate);
  }

  async function handleDownloadClick(article, author, statusId, options) {
    const id = String(statusId || '');
    const selectMedia = options?.selectMedia === true;
    if (pendingDownloadSelections.has(id)) return;
    if (pendingDownloadStarts.has(id)) { showToast('正在获取视频地址…'); return; }
    const existing = downloadJobs.get(id);
    if (isActiveDownloadJob(existing)) { toggleDownloadPopover(true); return; }
    if (isDownloadedPostRecorded(statusId)
      && !uiConfirm('该帖子内媒体文件曾下载过，是否继续下载？')) return;
    if (selectMedia) pendingDownloadSelections.add(id);
    try {
      const postText = extractText(article);
      const postDate = getDownloadPostIdentity(article).date;
      let items = collectDownloadItems(article, statusId);
      if (needsOnDemandVideoLookup(article, statusId)) {
        pendingDownloadStarts.add(id);
        scheduleDownloadUiRefresh();
        showToast('正在获取视频地址…');
        try {
          const found = await requestTweetDetailMedia(statusId);
          // X 可能在查询期间复用文章节点；不能把新帖的 DOM 媒体放进旧帖任务。
          if (getDownloadPostIdentity(article).id !== id) return;
          if (found) items = collectDownloadItems(article, statusId);
        } catch (error) {
          debugLog('download media lookup failed:', error);
        } finally {
          pendingDownloadStarts.delete(id);
          scheduleDownloadUiRefresh();
        }
      }
      if (state.settings.mediaDownload === false) return;
      if (!items.length) {
        showToast(getMissingMediaMessage(article), IS_VIOLENTMONKEY ? 7000 : undefined);
        return;
      }
      if (selectMedia) {
        scheduleDownloadUiRefresh();
        items = await showDownloadMediaPicker(items, article);
        if (!items?.length || state.settings.mediaDownload === false) return;
      }
      const activeAfterLookup = downloadJobs.get(id);
      if (isActiveDownloadJob(activeAfterLookup)) { toggleDownloadPopover(true); return; }
      startDownloadJob(items, author, statusId, postText, postDate);
    } finally {
      pendingDownloadSelections.delete(id);
      scheduleDownloadUiRefresh();
    }
  }

  function isDownloadExcludedArticle(article) {
    if (!article) return false;
    // 通知卡片会复用 tweetText / pbs.twimg.com/media，但它不是可下载的帖子操作区。
    if (article.matches && article.matches('[data-testid="notification"]')) return true;
    return !!(article.closest && article.closest('[data-testid="notification"]'));
  }

  function findTopLevelArticleElement(article, selector) {
    return [...article.querySelectorAll(selector)].find((element) => (
      !element.closest || element.closest('article') === article
    )) || null;
  }

  function getDownloadPostIdentity(article) {
    const link = findPostPermalink(article);
    if (!link) return { id: '', date: '' };
    const time = link.time || [...article.querySelectorAll('time[datetime]')].find((el) => isOwnPostMetadata(article, el));
    return { id: extractStatusIdFromUrl(link.href), date: time?.getAttribute('datetime') || '' };
  }

  function findGuestDownloadActionPlacement(article) {
    const reply = findTopLevelArticleElement(article, '[data-engagement-action="reply"]');
    const repost = findTopLevelArticleElement(article, '[data-engagement-action="retweet"]');
    const like = findTopLevelArticleElement(article, '[data-engagement-action="like"]');
    const share = findTopLevelArticleElement(article, '[data-engagement-action="share"]');
    const row = reply && reply.parentElement;
    if (!row || repost?.parentElement !== row || like?.parentElement !== row || !share) return null;
    let trailing = share;
    for (let depth = 0; depth < 4 && trailing.parentElement && trailing.parentElement !== row; depth++) {
      trailing = trailing.parentElement;
    }
    if (trailing.parentElement !== row) return null;
    return { host: row, before: trailing };
  }

  function findDownloadActionPlacement(article) {
    const actionSelector = '[data-testid="reply"], [data-testid="retweet"], [data-testid="unretweet"], [data-testid="like"], [data-testid="unlike"], [data-engagement-action="reply"], [data-engagement-action="retweet"], [data-engagement-action="like"]';
    const groups = [...article.querySelectorAll('[role="group"]')].filter((group) => (
      group.closest('article') === article && !group.closest(VIDEO_CONTAINER_SELECTORS)
      && !group.querySelector('[role="slider"]')
    ));
    // 操作按钮必须同时归属当前帖子和当前操作组，避免认领内嵌帖子或子组的按钮。
    const actionGroup = groups.find((group) => [...group.querySelectorAll(actionSelector)].some((action) => (
      action.closest('article') === article && action.closest('[role="group"]') === group
    )));
    if (actionGroup) return { host: actionGroup, before: null };
    const guest = findGuestDownloadActionPlacement(article);
    if (guest) return guest;
    const fallback = groups.find((group) => !group.querySelector('article, [role="group"], video, ' + VIDEO_CONTAINER_SELECTORS));
    return fallback ? { host: fallback, before: null } : null;
  }

  function placeDownloadControls(article, controls) {
    const placement = findDownloadActionPlacement(article);
    if (placement) {
      const { host, before } = placement;
      controls.classList.remove('floating');
      controls.classList.add('in-group');
      if (before) controls.classList.add('guest-actions');
      else controls.classList.remove('guest-actions');
      if (controls.parentElement !== host || (before && controls.nextSibling !== before)) host.insertBefore(controls, before);
      return;
    }
    controls.classList.remove('in-group', 'guest-actions');
    controls.classList.add('floating');
    if (!article.style.position) article.style.position = 'relative';
    if (controls.parentElement !== article) article.appendChild(controls);
  }

  const downloadControlsByArticle = new WeakMap();

  function injectDownloadButtons(scope, includeNested = true) {
    if (!state.settings.mediaDownload) return;
    const root = (scope && scope.querySelectorAll) ? scope : document;
    const descendants = includeNested ? root.querySelectorAll('article') : [];
    const articles = root.matches?.('article') ? [root, ...descendants] : descendants;
    articles.forEach((article) => {
      if (article.closest('#BetterX-root')) return;
      const statusId = isDownloadExcludedArticle(article) ? '' : getDownloadPostIdentity(article).id;
      const hasMedia = statusId && (mediaRegistry.has(statusId) || cardRegistry.has(statusId) ||
        findTopLevelArticleElement(article, '[data-testid="tweetPhoto"], [data-testid="videoComponent"], [data-testid="videoPlayer"], img[src*="pbs.twimg.com/media/"], video[poster]'));
      // 外壳和任一按钮都可能被单独替换。只有控件及其两个按钮仍是原节点时才复用。
      const bound = downloadControlsByArticle.get(article);
      const intact = bound && bound.controls.childElementCount === 2
        && bound.button.parentElement === bound.controls && bound.cancel.parentElement === bound.controls;
      let existingControls;
      for (const control of article.querySelectorAll('.BetterX-download-controls')) {
        if (control.closest('article') !== article) continue;
        if (hasMedia && intact && control === bound.controls) existingControls = control;
        else control.remove();
      }
      if (!hasMedia) {
        downloadControlsByArticle.delete(article);
        return;
      }
      if (existingControls) {
        existingControls.dataset.statusId = statusId;
        placeDownloadControls(article, existingControls);
        return;
      }
      const controls = document.createElement('span');
      controls.className = 'BetterX-download-controls';
      controls.dataset.statusId = statusId;
      const btn = document.createElement('button');
      btn.className = 'BetterX-dl-btn';
      btn.type = 'button';
      btn.title = uiText(DOWNLOAD_BUTTON_HINT);
      btn.setAttribute('aria-label', btn.title);
      renderDownloadButtonContent(btn);
      bindDownloadButtonGestures(btn, article, controls);
      const cancel = document.createElement('button');
      cancel.className = 'BetterX-dl-cancel';
      cancel.type = 'button';
      cancel.title = '取消下载';
      cancel.textContent = '×';
      cancel.hidden = true;
      cancel.addEventListener('click', (event) => {
        event.preventDefault(); event.stopPropagation(); cancelDownloadJob(controls.dataset.statusId);
      }, true);
      controls.append(btn, cancel);
      localizeBetterXTree(controls);
      downloadControlsByArticle.set(article, { controls, button: btn, cancel });
      placeDownloadControls(article, controls);
    });
    scheduleDownloadUiRefresh();
  }

  function removeDownloadButtons() {
    closeDownloadMediaPicker();
    document.querySelectorAll('.BetterX-download-controls, .BetterX-dl-btn').forEach((el) => el.remove());
  }

  function applyMediaDownload() {
    if (state.settings.mediaDownload) injectDownloadButtons(document);
    else removeDownloadButtons();
  }

  // ── 恢复多媒体网格视图 ────────────────────────────────────────────
  // X 现将多媒体放进 ScrollSnap 轮播；只给含两项以上媒体的列表加类，
  // 保留原有链接、视频控件和 React 事件处理，关闭设置时也能无损还原。
