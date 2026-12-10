  const UI_TEXT_ENTRIES_FEATURES = [
    ['当前 X 账号', '目前 X 帳號', '現在の X アカウント', 'Current X account'],
    ['登录 X 后可查看当前账号的通知订阅。', '登入 X 後可查看目前帳號的通知訂閱。', 'X にログインすると現在のアカウントの通知購読を表示できます。', 'Sign in to X to view notification subscriptions for the current account.'],
    ['旧版通知记录未记录所属账号，已保留。请同步当前账号重新建立名单。', '舊版通知記錄未記錄所屬帳號，已保留。請同步目前帳號重新建立清單。', '旧バージョンの通知記録には所有アカウント情報がないため、保持しています。現在のアカウントを同期して一覧を作成してください。', 'Legacy notification records have no account ownership information and have been kept. Sync the current account to build its list.'],
    ['正在关闭通知…', '正在關閉通知…', '通知を無効にしています…', 'Disabling notifications…'],
    ['已处理', '已處理', '処理済み', 'Processed'], ['仅关闭本地记录', '僅關閉本機記錄', 'ローカル記録のみ無効', 'Local record disabled only'],
    ['已跳过', '已略過', 'スキップ済み', 'Skipped'], ['未能关闭', '未能關閉', '無効化できませんでした', 'Could not disable'],
    ['X 请求受限，已停止处理，请稍后重新同步。', 'X 請求受限，已停止處理，請稍後重新同步。', 'X のリクエスト制限により停止しました。時間をおいて再同期してください。', 'X rate limited the request. Processing stopped; sync again later.'],
    ['X 账号已切换，已停止处理。', 'X 帳號已切換，已停止處理。', 'X アカウントが切り替わったため停止しました。', 'The X account changed. Processing stopped.'],
    ['处理未完成，未关闭的用户保持原状态。', '處理未完成，未關閉的使用者維持原狀態。', '処理は未完了です。未処理のユーザーは元の状態を保持しています。', 'Processing is incomplete. Users not disabled keep their previous state.'],
    ['已取消后续处理。', '已取消後續處理。', '残りの処理をキャンセルしました。', 'Remaining processing cancelled.'],
    ['处理完成。', '處理完成。', '処理が完了しました。', 'Processing complete.'],
    ['同步失败：', '同步失敗：', '同期失敗：', 'Sync failed: '], ['修改失败：', '修改失敗：', '変更失敗：', 'Update failed: '],
    ['X 未返回有效的关注列表，请稍后重试', 'X 未傳回有效的關注清單，請稍後重試', 'X から有効なフォロー一覧を取得できませんでした。後でもう一度お試しください', 'X did not return a valid following list. Please try again later'],
    ['X 返回接口错误，请稍后重试', 'X 傳回介面錯誤，請稍後重試', 'X API でエラーが発生しました。後でもう一度お試しください', 'X returned an API error. Please try again later'],
    ['关注列表分页信息缺失，请稍后重试', '關注清單缺少分頁資訊，請稍後重試', 'フォロー一覧のページ情報がありません。後でもう一度お試しください', 'Following list pagination is missing. Please try again later'],
    ['关注列表分页没有前进，已停止同步', '關注清單分頁未前進，已停止同步', 'フォロー一覧のページが進まないため、同期を停止しました', 'Following list pagination did not advance. Sync stopped'],
    ['已开启', '已開啟', '有効化しました', 'Enabled'], ['的帖子通知', '的貼文通知', 'のポスト通知', ' post notifications'], ['已关闭', '已關閉', '無効化しました', 'Disabled'],
    ['下载完成：已逐个保存', '下載完成：已逐一儲存', 'ダウンロード完了：個別に保存', 'Download complete: saved separately'], ['个文件', '個檔案', 'ファイル', ' files'],
    ['，跳过', '，略過', '、スキップ', '; skipped'], ['个失败项', '個失敗項目', '件の失敗', ' failed items'],
    ['正在开启 Firefox 兼容模式并刷新…', '正在開啟 Firefox 相容模式並重新整理…', 'Firefox 互換モードを有効にして更新中…', 'Enabling Firefox compatibility and reloading…'],
    ['正在关闭 Firefox 兼容模式并刷新…', '正在關閉 Firefox 相容模式並重新整理…', 'Firefox 互換モードを無効にして更新中…', 'Disabling Firefox compatibility and reloading…'],
    ['此选项仅用于 Firefox', '此選項僅適用於 Firefox', 'この設定は Firefox 専用です', 'This option is only for Firefox'],
    ['已开启 Firefox 兼容模式', '已開啟 Firefox 相容模式', 'Firefox 互換モードを有効にしました', 'Firefox compatibility enabled'],
    ['已使用 Firefox 完整功能模式', '已使用 Firefox 完整功能模式', 'Firefox フル機能モードを使用します', 'Using full Firefox mode'],
    ['已导出 Firefox 兼容诊断', '已匯出 Firefox 相容診斷', 'Firefox 互換診断をエクスポートしました', 'Firefox compatibility diagnostics exported'],
    ['已恢复应用徽标', '已恢復應用徽章', 'アプリバッジを復元しました', 'App badge restored'], ['已显示应用徽标', '已顯示應用徽章', 'アプリバッジを表示しました', 'App badge shown'],
    ['已隐藏应用徽标 · Alt+X 可打开面板', '已隱藏應用徽章 · Alt+X 可開啟面板', 'アプリバッジを非表示にしました · Alt+X でパネルを開けます', 'App badge hidden · Press Alt+X to open the panel'],
    ['点击屏幕右侧小蓝条可显示徽标', '點擊螢幕右側小藍條可顯示徽章', '画面右の青いバーをタップしてバッジを表示', 'Tap the blue bar on the right to show the badge'],
    ['已切换为屏幕右侧小蓝条', '已切換為螢幕右側小藍條', '画面右の青いバーに切り替えました', 'Switched to the blue right-edge bar'],
    ['显示 BetterX 应用徽标', '顯示 BetterX 應用徽章', 'BetterX アプリバッジを表示', 'Show BetterX app badge'], ['打开 BetterX 面板', '開啟 BetterX 面板', 'BetterX パネルを開く', 'Open BetterX panel'], ['关闭 BetterX 面板', '關閉 BetterX 面板', 'BetterX パネルを閉じる', 'Close BetterX panel'],
    ['点按显示 BetterX 徽标', '點按以顯示 BetterX 徽章', 'タップして BetterX バッジを表示', 'Tap to show the BetterX badge'],
    ['正则无效或风险过高，未保存', '正則無效或風險過高，未儲存', '正規表現が無効または危険なため保存しませんでした', 'Regex was invalid or too risky and was not saved'],
    ['已保存下载命名', '已儲存下載命名', 'ダウンロード命名設定を保存しました', 'Download naming saved'], ['已将当前列表全部标为已读', '已將目前列表全部標為已讀', '現在の一覧をすべて既読にしました', 'Marked the current list as read'],
    ['已保存关键词', '已儲存關鍵字', 'キーワードを保存しました', 'Keywords saved'], ['已保存排除词', '已儲存排除詞', '除外語を保存しました', 'Exclusions saved'],
    ['已保存自定义屏蔽词', '已儲存自訂封鎖詞', 'カスタムブロック語を保存しました', 'Custom blocked words saved'], ['已保存账号白名单', '已儲存帳號白名單', 'アカウント許可リストを保存しました', 'Account allowlist saved'],
    ['已切换为手动宽度并应用', '已切換為手動寬度並套用', '手動幅へ切り替えて適用しました', 'Switched to manual widths and applied'], ['已应用高级设置', '已套用進階設定', '詳細設定を適用しました', 'Advanced settings applied'],
    ['确定要清空', '確定要清空', '消去しますか：', 'Clear'], ['条未收藏/未置顶的帖子吗？此操作不可撤销。', '筆未收藏／未置頂的貼文嗎？此操作無法復原。', '件のお気に入り／固定されていないポスト。この操作は取り消せません。', ' unfavorited/unpinned posts? This cannot be undone.'],
    ['导入失败：单次最多允许', '匯入失敗：單次最多允許', 'インポート失敗：一度に許可される上限は', 'Import failed: at most'], ['条帖子。', '筆貼文。', '件です。', ' posts are allowed.'],
    ['导入完成：新增', '匯入完成：新增', 'インポート完了：追加', 'Import complete: added'], ['条，合并', '筆，合併', '件、統合', ', merged'], ['条，跳过', '筆，略過', '件、スキップ', ', skipped'], ['条无效记录', '筆無效記錄', '件の無効な記録', ' invalid records'],
    ['该帖子内媒体文件曾下载过，是否继续下载？', '此貼文的媒體曾下載過，是否繼續？', 'このポストのメディアはダウンロード済みです。続行しますか？', 'Media from this post was downloaded before. Continue?'],
    ['是否同时恢复备份中的设置？', '是否同時還原備份中的設定？', 'バックアップ内の設定も復元しますか？', 'Restore settings from the backup too?'],
    ['页面尚未就绪，诊断信息已输出到控制台。', '頁面尚未就緒，診斷資訊已輸出至主控台。', 'ページの準備ができていません。診断情報をコンソールへ出力しました。', 'The page is not ready; diagnostics were written to the console.'],
    ['当前筛选结果为空，没有可导出的内容。', '目前篩選結果為空，沒有可匯出的內容。', '現在の絞り込み結果は空です。エクスポートする内容がありません。', 'The current filtered result is empty; there is nothing to export.'],
    ['导入失败：备份文件不能超过 25 MB。', '匯入失敗：備份檔不得超過 25 MB。', 'インポート失敗：バックアップは 25 MB 以下にしてください。', 'Import failed: backup files cannot exceed 25 MB.'],
    ['无法识别的备份文件格式。', '無法識別的備份檔格式。', '認識できないバックアップ形式です。', 'Unrecognized backup format.'],
    ['导入失败：文件解析出错。', '匯入失敗：檔案解析錯誤。', 'インポート失敗：ファイルを解析できませんでした。', 'Import failed: file parsing error.'],
    ['当前列表没有未读的帖子喂～', '目前列表沒有未讀貼文喔～', '現在の一覧に未読ポストはありません。', 'There are no unread posts in the current list.'],
    ['确定要把当前列表的 ', '確定要將目前列表中的 ', '現在の一覧にある', 'Mark all '], [' 条未读帖子全部标为已读吗？', ' 筆未讀貼文全部標為已讀嗎？', '件の未読ポストをすべて既読にしますか？', ' unread posts in the current list as read?'],
    ['⚠️ 已忽略', '⚠️ 已忽略', '⚠️ 無視しました：', '⚠️ Ignored'], ['条高风险或无效正则', '筆高風險或無效正則', '件の危険または無効な正規表現', ' risky or invalid regex rules'],
    ['最多保存 50 个', '最多儲存 50 個', '保存できる上限は50件です：', 'At most 50 can be saved: '],
    ['自定义屏蔽词', '自訂封鎖詞', 'カスタムブロック語', 'custom blocked words'], ['关键词', '關鍵字', 'キーワード', 'keywords'], ['排除词', '排除詞', '除外語', 'exclusions'],
    ['没有找到与“', '找不到與「', '「', 'No username or @username matched “'], ['”匹配的用户名或 @用户名。', '」相符的使用者名稱或 @使用者名稱。', '」に一致するユーザー名または @ユーザー名はありません。', '”.'],
    ['开启“兼容 Firefox”？', '開啟「Firefox 相容模式」？', 'Firefox 互換モードを有効にしますか？', 'Enable Firefox compatibility?'],
    ['开启后 BetterX 不再改写页面的', '開啟後 BetterX 將不再改寫頁面的', '有効にすると BetterX はページの', 'When enabled, BetterX will stop wrapping the page’s'],
    ['可避免部分 Firefox 环境或多个 X 脚本冲突时一直卡在 X 图标。', '可避免部分 Firefox 環境或多個 X 腳本衝突時一直卡在 X 圖示。', 'を変更しなくなり、一部の Firefox 環境や複数の X スクリプトが競合した際に X ロゴで停止する問題を避けられます。', ', which can prevent X from getting stuck on its logo in some Firefox setups or when multiple X scripts conflict.'],
    ['以下能力可能降级：', '以下功能可能受限：', '次の機能が制限される場合があります：', 'The following features may be limited:'],
    ['部分视频 / GIF 无法取得真实下载地址；', '部分影片 / GIF 可能無法取得實際下載網址；', '一部の動画 / GIF の実際のダウンロード URL を取得できない場合があります。', 'Some videos / GIFs may not expose a direct download URL;'],
    ['部分年龄限制视频无法内联显示；', '部分年齡限制影片可能無法直接顯示；', '一部の年齢制限動画をページ内表示できない場合があります。', 'Some age-restricted videos may not display inline;'],
    ['无法从接口响应学习关注关系，主要依靠主页按钮和“正在关注”时间线。', '無法從介面回應學習關注關係，主要依靠個人主頁按鈕與「正在關注」時間軸。', 'API 応答からフォロー関係を学習できず、プロフィールのボタンと「フォロー中」タイムラインが主な情報源になります。', 'Following relationships cannot be learned from API responses and instead rely mainly on profile buttons and the Following timeline.'],
    ['帖子记录、搜索、面板、内容净化、广告过滤、布局和图片 DOM 兜底不受影响。确认后页面会刷新。', '貼文記錄、搜尋、面板、內容淨化、廣告過濾、版面配置與圖片 DOM 備援不受影響。確認後頁面會重新整理。', 'ポスト記録、検索、パネル、コンテンツフィルター、広告非表示、レイアウト、画像の DOM フォールバックには影響しません。確認後にページを更新します。', 'Post history, search, the panel, content filtering, ad hiding, layout, and the image DOM fallback are unaffected. The page will reload after confirmation.'],
    ['开启并刷新', '開啟並重新整理', '有効にして更新', 'Enable and reload'],
    ['关闭“兼容 Firefox”？', '關閉「Firefox 相容模式」？', 'Firefox 互換モードを無効にしますか？', 'Disable Firefox compatibility?'],
    ['关闭后将恢复 v1.7 的网络媒体与关注关系采集。如果当前环境曾卡在只显示 X 图标的页面，建议继续保持开启。确认后页面会刷新。', '關閉後將恢復 v1.7 的網路媒體與關注關係擷取。如果目前環境曾卡在只顯示 X 圖示的頁面，建議繼續保持開啟。確認後頁面會重新整理。', '無効にすると v1.7 のネットワークメディア・フォロー関係の取得を再開します。X ロゴだけの画面で停止したことがある環境では、有効のままにすることをおすすめします。確認後にページを更新します。', 'Disabling restores v1.7 network media and following-relationship capture. If this setup has ever stalled on the X logo, keeping compatibility enabled is recommended. The page will reload after confirmation.'],
    ['关闭并刷新', '關閉並重新整理', '無効にして更新', 'Disable and reload'],
    ['检测到 Firefox', '偵測到 Firefox', 'Firefox を検出しました', 'Firefox detected'],
    ['请问你在使用 BetterX 时，能否正常进入 X？', '使用 BetterX 時，是否能正常進入 X？', 'BetterX の使用中、X を正常に開けていますか？', 'Can you open X normally while using BetterX?'],
    ['目前已知部分 Firefox 用户会一直卡在', '目前已知部分 Firefox 使用者會一直卡在', '一部の Firefox ユーザーでは', 'Some Firefox users may remain stuck on the'],
    ['只显示 X 图标', '只顯示 X 圖示', 'X ロゴだけが表示される', 'X-logo-only'],
    ['的启动页面，常见于广告过滤、媒体下载等多个 X 脚本同时运行的环境。', '的啟動畫面，常見於廣告過濾、媒體下載等多個 X 腳本同時執行的環境。', '起動画面で停止することがあります。広告フィルターやメディア保存など、複数の X スクリプトを同時に使う環境で起きやすい問題です。', ' startup screen, especially when multiple X scripts such as ad filters and media downloaders run together.'],
    ['如果遇到异常，请点击', '如果遇到異常，請點擊', '問題がある場合は', 'If you encounter this issue, click'],
    ['有异常', '有異常', '問題あり', 'Having problems'],
    ['，BetterX 会开启', '，BetterX 會開啟', 'を選ぶと、BetterX は', '; BetterX will enable'],
    ['“设置 → 其他功能 → 兼容 Firefox”', '「設定 → 其他功能 → Firefox 相容模式」', '「設定 → その他の機能 → Firefox 互換モード」', '“Settings → Other features → Firefox compatibility”'],
    ['。该模式会停用页面网络 Hook；部分视频 / GIF 下载、年龄限制视频和接口关注关系识别可能降级，其他主体功能不受影响。', '。此模式會停用頁面網路 Hook；部分影片 / GIF 下載、年齡限制影片與介面關注關係識別可能受限，其他主要功能不受影響。', '。このモードはページのネットワーク Hook を無効化します。一部の動画 / GIF の保存、年齢制限動画、API によるフォロー関係の認識は制限される場合がありますが、その他の主要機能には影響しません。', '. This disables page network hooks. Some video / GIF downloads, age-restricted videos, and API-based following detection may be limited; other main features are unaffected.'],
    ['目前正常', '目前正常', '現在は正常', 'Working normally'],
    ['确定', '確定', '確認', 'OK'], ['未知错误', '未知錯誤', '不明なエラー', 'Unknown error'],
    ['分类数量基于全部记录，不受搜索及其他筛选影响。', '分類數量以全部記錄為準，不受搜尋及其他篩選影響。', '分類の件数は全記録が対象です。検索や他の絞り込みでは変わりません。', 'Category counts cover all records, before search and other filters.'],
    ['帖子操作', '貼文操作', 'ポストの操作', 'Post actions'],
    ['其他操作', '其他操作', 'その他の操作', 'Other actions'],
    ['删除记录', '刪除記錄', '記録を削除', 'Delete record'],
    ['搜索设置或功能', '搜尋設定或功能', '設定や機能を検索', 'Search settings or features'],
    ['设置搜索', '設定搜尋', '設定検索', 'Settings search'],
    ['没有匹配的设置', '找不到符合的設定', '一致する設定はありません', 'No matching settings'],
    ['找到 {count} 个匹配项', '找到 {count} 個符合項目', '{count} 件の設定が見つかりました', '{count} matches'],
    ['浏览工作台', '瀏覽工作台', '閲覧ワークスペース', 'Browsing workspace'],
    ['面板开关', '面板開關', 'パネル切替', 'Toggle panel'],
    ['导出当前筛选', '匯出目前篩選', '絞り込み結果を出力', 'Export filtered posts'],
    ['清空未收藏且未置顶的帖子…', '清除未收藏且未置頂的貼文…', 'お気に入りでも固定済みでもない記録を消去…', 'Clear unstarred, unpinned posts…'],
    ['帖子记录', '貼文記錄', 'ポストの記録', 'Post archive'],
    ['折叠超过一屏的帖子', '摺疊超過一屏的貼文', '画面より長いポストを折りたたむ', 'Fold posts taller than the viewport'],
    ['展开更多', '展開更多', 'もっと見る', 'Show more'],
    ['双栏瀑布流', '雙欄瀑布流', '2 列のウォーターフォール', 'Two-column masonry'],
    ['展开帖子短链并完整显示链接', '展開貼文短鏈並完整顯示連結', 'ポストの短縮 URL を展開して全文表示', 'Expand post short links without truncation'],
    ['将帖子中的 t.co 短链还原为原始地址，并完整显示链接文字不截断，方便查看和复制；关闭后会恢复 X 默认显示。', '將貼文中的 t.co 短鏈還原為原始網址，並完整顯示連結文字不截斷，方便檢視與複製；關閉後會恢復 X 預設顯示。', 'ポスト内の t.co 短縮 URL を元のアドレスに展開し、省略せずに全文表示してコピーしやすくします。オフにすると X の標準表示に戻ります。', 'Replaces t.co short links in posts with original URLs and displays full untruncated link text for easy copying. Turn off to restore X defaults.'],
    ['复制 Markdown', '複製 Markdown', 'Markdown をコピー', 'Copy Markdown'],
    ['✅ 已复制 Markdown', '✅ 已複製 Markdown', '✅ Markdown をコピーしました', '✅ Copied Markdown'],
    ['⚠️ 复制 Markdown 失败', '⚠️ 複製 Markdown 失敗', '⚠️ Markdown のコピーに失敗しました', '⚠️ Failed to copy Markdown'],
    ['BetterX：打开 / 关闭面板 (Alt+X)', 'BetterX：開啟 / 關閉面板 (Alt+X)', 'BetterX：パネルを開閉 (Alt+X)', 'BetterX: Toggle panel (Alt+X)'],
    ['BetterX：打开设置', 'BetterX：開啟設定', 'BetterX：設定を開く', 'BetterX: Open settings'],
    ['已开启：', '已開啟：', '有効にしました：', 'Enabled: '],
    ['已关闭：', '已關閉：', '無効にしました：', 'Disabled: '],
    ['图文混排（紧凑图片）', '圖文混排（緊湊圖片）', 'テキストと画像の横並び（コンパクト表示）', 'Inline compact media layout'],
    ['正文与图片左右混排并限制大图高度，避免单张大图占满整屏；点击图片仍可查看原图，关闭后恢复默认大图显示。', '內文與圖片左右混排並限制大圖高度，避免單張大圖佔滿整個畫面；點擊圖片仍可檢視原圖，關閉後恢復預設大圖顯示。', '本文と画像を横並びにし、大きな画像の高さを制限して画面占有を抑えます。クリックで元画像を表示でき、オフにすると標準表示に戻ります。', 'Places post text and media side by side with capped image height so tall images do not dominate the viewport. Click media to view full size; turn off to restore default layout.'],
  ];
  const UI_TEXT_ENTRIES = [...UI_TEXT_ENTRIES_CORE, ...UI_TEXT_ENTRIES_SETTINGS, ...UI_TEXT_ENTRIES_FEATURES];

  function readUiLanguageOverride() {
    try {
      if (typeof GM_getValue !== 'function') return '';
      const value = String(GM_getValue(UI_LANGUAGE_OVERRIDE_KEY, '') || '');
      return SUPPORTED_UI_LANGUAGES.has(value) ? value : '';
    } catch (err) { return ''; }
  }

  function detectUiLanguage() {
    const override = readUiLanguageOverride();
    if (override) return override;
    let raw = '';
    try { raw = (document.documentElement && document.documentElement.lang) || ''; } catch (err) {}
    if (!raw) raw = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    const value = String(raw).toLowerCase();
    if (/^zh-(?:tw|hk|mo|hant)/.test(value)) return 'zh-TW';
    if (/^ja(?:-|$)/.test(value)) return 'ja';
    if (/^en(?:-|$)/.test(value)) return 'en';
    return 'zh-CN';
  }

  const UI_LANGUAGE = detectUiLanguage();
  const UI_LANGUAGE_INDEX = { 'zh-TW': 1, ja: 2, en: 3 };
  const UI_TRANSLATION_INDEX = UI_LANGUAGE_INDEX[UI_LANGUAGE] || 0;
  const UI_TRANSLATION_MAP = new Map(
    UI_TEXT_ENTRIES.map((entry) => [entry[0], UI_TRANSLATION_INDEX ? entry[UI_TRANSLATION_INDEX] : entry[0]])
  );
  const UI_TRANSLATION_PATTERN = UI_TRANSLATION_INDEX
    ? new RegExp(UI_TEXT_ENTRIES.map((entry) => entry[0])
      .sort((a, b) => b.length - a.length)
      .map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
    : null;
  const UI_LOCALIZATION_SKIP_SELECTOR = [
    '.BetterX-text', '.BetterX-note-text', '.BetterX-note-input', '.BetterX-author-profile',
    '.BetterX-notification-user-main b', '.BetterX-notification-user-main small',
    '.BetterX-keyword-tags', '.BetterX-i18n-user-text', 'code', 'script', 'style',
  ].join(',');

  function uiText(value) {
    const input = String(value == null ? '' : value);
    if (!UI_TRANSLATION_PATTERN || !input) return input;
    return input.replace(UI_TRANSLATION_PATTERN, (matched) => UI_TRANSLATION_MAP.get(matched) || matched);
  }

  function uiHtml(strings, ...values) {
    return strings.reduce((html, chunk, index) => (
      html + uiText(chunk) + (index < values.length ? values[index] : '')
    ), '');
  }

  function shouldSkipUiLocalization(node) {
    const element = node && (node.nodeType === 1 ? node : node.parentElement);
    return !!(element && element.closest && element.closest(UI_LOCALIZATION_SKIP_SELECTOR));
  }

  function localizeBetterXTree(root) {
    if (!UI_TRANSLATION_PATTERN || !root) return;
    if (root.nodeType === 3) {
      if (shouldSkipUiLocalization(root)) return;
      const before = root.nodeValue || '';
      const after = uiText(before);
      if (after !== before) root.nodeValue = after;
      return;
    }
    const localizeElement = (element) => {
      if (!element || element.nodeType !== 1 || element.matches('code, script, style')) return;
      ['title', 'placeholder', 'aria-label'].forEach((name) => {
        if (!element.hasAttribute(name)) return;
        const before = element.getAttribute(name) || '';
        const after = uiText(before);
        if (after !== before) element.setAttribute(name, after);
      });
    };
    if (root.nodeType === 1) localizeElement(root);
    if (root.querySelectorAll) root.querySelectorAll('*').forEach(localizeElement);
    const showText = typeof NodeFilter !== 'undefined' ? NodeFilter.SHOW_TEXT : 4;
    if (!document.createTreeWalker) return;
    const walker = document.createTreeWalker(root, showText);
    let node;
    while ((node = walker.nextNode())) {
      if (shouldSkipUiLocalization(node)) continue;
      const before = node.nodeValue || '';
      const after = uiText(before);
      if (after !== before) node.nodeValue = after;
    }
  }

  // 下载弹层本轮不改造；暂时只观察这一个小容器，不再观察整棵 BetterX UI。
  let downloadUiLocalizationObserver = null;
  function installDownloadUiLocalizationFallback(root) {
    if (typeof MutationObserver !== 'function' || !root.querySelector) return;
    const downloadRoot = root.querySelector('#BetterX-download-popover');
    if (!downloadRoot) return;
    if (downloadUiLocalizationObserver) downloadUiLocalizationObserver.disconnect();
    downloadUiLocalizationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          localizeBetterXTree(mutation.target.parentElement);
        } else {
          mutation.addedNodes.forEach((node) => localizeBetterXTree(node));
        }
      }
    });
    downloadUiLocalizationObserver.observe(downloadRoot, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  function uiAlert(message) { window.alert(uiText(message)); }
  function uiConfirm(message) { return window.confirm(uiText(message)); }
