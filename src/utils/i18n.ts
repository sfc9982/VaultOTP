export type Locale = 'zh-CN' | 'en' | 'zh-TW' | 'ja';

export const LOCALE_OPTIONS: { value: Locale; label: string }[] = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en', label: 'English' },
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'ja', label: '日本語' },
];

export interface Translations {
  appTitle: string;
  header: {
    batchQr: string;
    addKey: string;
    exportJson: string;
    importJson: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    languageLabel: string;
  };
  sidebar: {
    folders: string;
    allItems: string;
    favorites: string;
    unassigned: string;
    manualFolder: string;
    clear: string;
  };
  toolbar: {
    searchPlaceholder: string;
    searchAria: string;
    nextTotp: string;
    expandAllQr: string;
    collapseAllQr: string;
    viewModeAria: string;
    grid: string;
    list: string;
  };
  empty: {
    title: string;
    importJson: string;
    addKey: string;
    noMatch: string;
    resetFilter: string;
    dropHint: string;
  };
  card: {
    copy: string;
    copied: string;
    copyAria: (name: string, code: string) => string;
    secret: string;
    showSecretAria: (name: string) => string;
    hideSecretAria: (name: string) => string;
    qr: string;
    expandQr: string;
    expandQrAria: (name: string) => string;
    favoriteAria: (name: string) => string;
    unfavoriteAria: (name: string) => string;
    deleteAria: (name: string) => string;
    remainingTitle: (sec: number) => string;
    nextCodeTitle: string;
    qrAlt: (name: string) => string;
  };
  table: {
    fav: string;
    itemAndAccount: string;
    folder: string;
    code: string;
    remaining: string;
    actions: string;
  };
  notices: {
    importedCount: (count: number) => string;
    mergedCount: (count: number) => string;
    addedItem: (name: string) => string;
    deletedItem: (name: string) => string;
    exportedCount: (count: number) => string;
    cleared: string;
    noTotpInFile: (file: string) => string;
    parseFailed: string;
    close: string;
  };
  importModal: {
    title: string;
    closeAria: string;
    tabJson: string;
    tabManual: string;
    dropText: string;
    chooseFile: string;
    fileInputAria: string;
    pasteLabel: string;
    mergeLabel: string;
    cancel: string;
    submitJson: string;
    serviceName: string;
    servicePlaceholder: string;
    accountName: string;
    accountPlaceholder: string;
    secretLabel: string;
    secretPlaceholder: string;
    folderLabel: string;
    algoLabel: string;
    digitsLabel: string;
    periodLabel: string;
    submitManual: string;
    pastedSource: string;
    errEmptyName: string;
    errEmptySecret: string;
    errReadFailed: string;
    errNoTotpFound: (total: number) => string;
  };
  qrModal: {
    title: string;
    closeAria: string;
    prev: string;
    next: string;
    downloadQr: string;
    currentCode: string;
    remaining: (sec: number) => string;
    params: string;
    secretLabel: string;
    show: string;
    hide: string;
    copySecret: string;
    uriLabel: string;
    copyUri: string;
    copiedUri: string;
    quickJump: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  'zh-CN': {
    appTitle: 'Bitwarden Authenticator',
    header: {
      batchQr: '批量扫码',
      addKey: '添加密钥',
      exportJson: '导出 JSON',
      importJson: '导入 JSON',
      lightMode: '浅色',
      darkMode: '深色',
      switchToLight: '切换到浅色外观',
      switchToDark: '切换到深色外观',
      languageLabel: '选择语言',
    },
    sidebar: {
      folders: '文件夹',
      allItems: '全部项目',
      favorites: '收藏夹',
      unassigned: '未分类',
      manualFolder: '手动添加',
      clear: '清空',
    },
    toolbar: {
      searchPlaceholder: '搜索密码库...',
      searchAria: '搜索服务名称、账号或域名',
      nextTotp: 'Next TOTP',
      expandAllQr: '展开全部二维码',
      collapseAllQr: '收起全部二维码',
      viewModeAria: '视图模式切换',
      grid: '网格',
      list: '列表',
    },
    empty: {
      title: '导入 Bitwarden JSON 备份',
      importJson: '导入 JSON',
      addKey: '添加密钥',
      noMatch: '无匹配项目',
      resetFilter: '重置筛选',
      dropHint: '松开以导入 Bitwarden JSON',
    },
    card: {
      copy: '复制',
      copied: '已复制',
      copyAria: (name, code) => `复制 ${name} 验证码 ${code}`,
      secret: '密钥',
      showSecretAria: (name) => `查看 ${name} 密钥`,
      hideSecretAria: (name) => `隐藏 ${name} 密钥`,
      qr: '二维码',
      expandQr: '大图',
      expandQrAria: (name) => `打开 ${name} 扫码弹窗`,
      favoriteAria: (name) => `收藏 ${name}`,
      unfavoriteAria: (name) => `取消收藏 ${name}`,
      deleteAria: (name) => `移除 ${name}`,
      remainingTitle: (sec) => `剩余 ${sec} 秒`,
      nextCodeTitle: '下一周期验证码',
      qrAlt: (name) => `${name} 迁移二维码`,
    },
    table: {
      fav: '星标',
      itemAndAccount: '项目与账号',
      folder: '文件夹',
      code: '验证码',
      remaining: '剩余',
      actions: '操作',
    },
    notices: {
      importedCount: (count) => `已导入 ${count} 个令牌`,
      mergedCount: (count) => `已合并 ${count} 个令牌`,
      addedItem: (name) => `已添加「${name}」`,
      deletedItem: (name) => `已移除「${name}」`,
      exportedCount: (count) => `已导出 ${count} 个项目`,
      cleared: '已清空密码库',
      noTotpInFile: (file) => `「${file}」中未找到 TOTP 密钥`,
      parseFailed: 'JSON 解析失败',
      close: '关闭',
    },
    importModal: {
      title: '导入与添加',
      closeAria: '关闭弹窗',
      tabJson: 'Bitwarden JSON',
      tabManual: '手动添加',
      dropText: '拖拽 .json 文件到此处，或',
      chooseFile: '选择文件',
      fileInputAria: '选择 Bitwarden JSON 备份文件',
      pasteLabel: '粘贴 Bitwarden JSON 内容',
      mergeLabel: '合并到现有列表',
      cancel: '取消',
      submitJson: '导入 JSON',
      serviceName: '名称 *',
      servicePlaceholder: 'GitHub / AWS / Google',
      accountName: '账号',
      accountPlaceholder: 'user@example.com',
      secretLabel: 'TOTP 密钥 (Base32 / otpauth://) *',
      secretPlaceholder: 'JBSWY3DPEHPK3PXP 或 otpauth://totp/...',
      folderLabel: '文件夹',
      algoLabel: '算法',
      digitsLabel: '位数',
      periodLabel: '周期',
      submitManual: '保存',
      pastedSource: 'JSON 导入',
      errEmptyName: '请输入项目名称。',
      errEmptySecret: '请输入有效的 TOTP 密钥或 otpauth:// 链接。',
      errReadFailed: '文件读取失败，请重试。',
      errNoTotpFound: (total) => `已解析 ${total} 个项目，未找到包含 TOTP 密钥的记录。`,
    },
    qrModal: {
      title: '二维码迁移',
      closeAria: '关闭弹窗',
      prev: '上一个',
      next: '下一个',
      downloadQr: '下载二维码',
      currentCode: '当前验证码',
      remaining: (sec) => `剩余 ${sec}s`,
      params: '参数',
      secretLabel: 'Base32 密钥',
      show: '显示',
      hide: '隐藏',
      copySecret: '复制密钥',
      uriLabel: 'otpauth:// URI',
      copyUri: '复制 URI',
      copiedUri: '已复制',
      quickJump: '快速切换',
    },
  },
  en: {
    appTitle: 'Bitwarden Authenticator',
    header: {
      batchQr: 'Batch QR',
      addKey: 'Add Key',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      lightMode: 'Light',
      darkMode: 'Dark',
      switchToLight: 'Switch to light theme',
      switchToDark: 'Switch to dark theme',
      languageLabel: 'Language',
    },
    sidebar: {
      folders: 'Folders',
      allItems: 'All Items',
      favorites: 'Favorites',
      unassigned: 'No Folder',
      manualFolder: 'Manual',
      clear: 'Clear',
    },
    toolbar: {
      searchPlaceholder: 'Search vault...',
      searchAria: 'Search by name, account, or domain',
      nextTotp: 'Next TOTP',
      expandAllQr: 'Show all QR codes',
      collapseAllQr: 'Hide all QR codes',
      viewModeAria: 'View mode',
      grid: 'Grid',
      list: 'List',
    },
    empty: {
      title: 'Import Bitwarden JSON Backup',
      importJson: 'Import JSON',
      addKey: 'Add Key',
      noMatch: 'No matching items',
      resetFilter: 'Reset filters',
      dropHint: 'Drop to import Bitwarden JSON',
    },
    card: {
      copy: 'Copy',
      copied: 'Copied',
      copyAria: (name, code) => `Copy ${name} code ${code}`,
      secret: 'Key',
      showSecretAria: (name) => `Show ${name} secret`,
      hideSecretAria: (name) => `Hide ${name} secret`,
      qr: 'QR',
      expandQr: 'Zoom',
      expandQrAria: (name) => `Open ${name} QR modal`,
      favoriteAria: (name) => `Favorite ${name}`,
      unfavoriteAria: (name) => `Unfavorite ${name}`,
      deleteAria: (name) => `Delete ${name}`,
      remainingTitle: (sec) => `${sec}s remaining`,
      nextCodeTitle: 'Next TOTP code',
      qrAlt: (name) => `${name} migration QR code`,
    },
    table: {
      fav: 'Fav',
      itemAndAccount: 'Item & Account',
      folder: 'Folder',
      code: 'TOTP',
      remaining: 'Time',
      actions: 'Actions',
    },
    notices: {
      importedCount: (count) => `Imported ${count} TOTP items`,
      mergedCount: (count) => `Merged ${count} TOTP items`,
      addedItem: (name) => `Added "${name}"`,
      deletedItem: (name) => `Removed "${name}"`,
      exportedCount: (count) => `Exported ${count} items`,
      cleared: 'Vault cleared',
      noTotpInFile: (file) => `No TOTP keys found in "${file}"`,
      parseFailed: 'Failed to parse JSON',
      close: 'Close',
    },
    importModal: {
      title: 'Import & Add',
      closeAria: 'Close modal',
      tabJson: 'Bitwarden JSON',
      tabManual: 'Manual Entry',
      dropText: 'Drop .json file here, or',
      chooseFile: 'Browse',
      fileInputAria: 'Select Bitwarden JSON file',
      pasteLabel: 'Paste Bitwarden JSON',
      mergeLabel: 'Merge with existing items',
      cancel: 'Cancel',
      submitJson: 'Import JSON',
      serviceName: 'Name *',
      servicePlaceholder: 'GitHub / AWS / Google',
      accountName: 'Account',
      accountPlaceholder: 'user@example.com',
      secretLabel: 'TOTP Secret (Base32 / otpauth://) *',
      secretPlaceholder: 'JBSWY3DPEHPK3PXP or otpauth://totp/...',
      folderLabel: 'Folder',
      algoLabel: 'Algorithm',
      digitsLabel: 'Digits',
      periodLabel: 'Period',
      submitManual: 'Save',
      pastedSource: 'JSON Import',
      errEmptyName: 'Please enter a service name.',
      errEmptySecret: 'Please enter a valid TOTP secret or otpauth:// URI.',
      errReadFailed: 'Failed to read file.',
      errNoTotpFound: (total) => `Parsed ${total} items, but none contained a TOTP key.`,
    },
    qrModal: {
      title: 'QR Migration',
      closeAria: 'Close modal',
      prev: 'Prev',
      next: 'Next',
      downloadQr: 'Download PNG',
      currentCode: 'Current TOTP',
      remaining: (sec) => `${sec}s left`,
      params: 'Parameters',
      secretLabel: 'Base32 Secret',
      show: 'Show',
      hide: 'Hide',
      copySecret: 'Copy Key',
      uriLabel: 'otpauth:// URI',
      copyUri: 'Copy URI',
      copiedUri: 'Copied',
      quickJump: 'Items',
    },
  },
  'zh-TW': {
    appTitle: 'Bitwarden Authenticator',
    header: {
      batchQr: '批次掃碼',
      addKey: '新增金鑰',
      exportJson: '匯出 JSON',
      importJson: '匯入 JSON',
      lightMode: '淺色',
      darkMode: '深色',
      switchToLight: '切換至淺色外觀',
      switchToDark: '切換至深色外觀',
      languageLabel: '選擇語言',
    },
    sidebar: {
      folders: '資料夾',
      allItems: '所有項目',
      favorites: '我的最愛',
      unassigned: '未分類',
      manualFolder: '手動新增',
      clear: '清空',
    },
    toolbar: {
      searchPlaceholder: '搜尋密碼庫...',
      searchAria: '搜尋服務名稱、帳號或網域',
      nextTotp: 'Next TOTP',
      expandAllQr: '展開全部二維碼',
      collapseAllQr: '收起全部二維碼',
      viewModeAria: '檢視模式切換',
      grid: '網格',
      list: '列表',
    },
    empty: {
      title: '匯入 Bitwarden JSON 備份',
      importJson: '匯入 JSON',
      addKey: '新增金鑰',
      noMatch: '無符合項目',
      resetFilter: '重設篩選',
      dropHint: '放開以匯入 Bitwarden JSON',
    },
    card: {
      copy: '複製',
      copied: '已複製',
      copyAria: (name, code) => `複製 ${name} 驗證碼 ${code}`,
      secret: '金鑰',
      showSecretAria: (name) => `顯示 ${name} 金鑰`,
      hideSecretAria: (name) => `隱藏 ${name} 金鑰`,
      qr: '二維碼',
      expandQr: '大圖',
      expandQrAria: (name) => `開啟 ${name} 掃碼視窗`,
      favoriteAria: (name) => `收藏 ${name}`,
      unfavoriteAria: (name) => `取消收藏 ${name}`,
      deleteAria: (name) => `移除 ${name}`,
      remainingTitle: (sec) => `剩餘 ${sec} 秒`,
      nextCodeTitle: '下一週期驗證碼',
      qrAlt: (name) => `${name} 轉移二維碼`,
    },
    table: {
      fav: '星號',
      itemAndAccount: '項目與帳號',
      folder: '資料夾',
      code: '驗證碼',
      remaining: '剩餘',
      actions: '操作',
    },
    notices: {
      importedCount: (count) => `已匯入 ${count} 個權杖`,
      mergedCount: (count) => `已合併 ${count} 個權杖`,
      addedItem: (name) => `已新增「${name}」`,
      deletedItem: (name) => `已移除「${name}」`,
      exportedCount: (count) => `已匯出 ${count} 個項目`,
      cleared: '已清空密碼庫',
      noTotpInFile: (file) => `「${file}」中未找到 TOTP 金鑰`,
      parseFailed: 'JSON 解析失敗',
      close: '關閉',
    },
    importModal: {
      title: '匯入與新增',
      closeAria: '關閉視窗',
      tabJson: 'Bitwarden JSON',
      tabManual: '手動新增',
      dropText: '拖曳 .json 檔案至此，或',
      chooseFile: '選擇檔案',
      fileInputAria: '選擇 Bitwarden JSON 備份檔案',
      pasteLabel: '貼上 Bitwarden JSON 內容',
      mergeLabel: '合併至現有清單',
      cancel: '取消',
      submitJson: '匯入 JSON',
      serviceName: '名稱 *',
      servicePlaceholder: 'GitHub / AWS / Google',
      accountName: '帳號',
      accountPlaceholder: 'user@example.com',
      secretLabel: 'TOTP 金鑰 (Base32 / otpauth://) *',
      secretPlaceholder: 'JBSWY3DPEHPK3PXP 或 otpauth://totp/...',
      folderLabel: '資料夾',
      algoLabel: '演算法',
      digitsLabel: '位數',
      periodLabel: '週期',
      submitManual: '儲存',
      pastedSource: 'JSON 匯入',
      errEmptyName: '請輸入項目名稱。',
      errEmptySecret: '請輸入有效的 TOTP 金鑰或 otpauth:// 連結。',
      errReadFailed: '檔案讀取失敗，請重試。',
      errNoTotpFound: (total) => `已解析 ${total} 個項目，未找到包含 TOTP 金鑰的紀錄。`,
    },
    qrModal: {
      title: '二維碼轉移',
      closeAria: '關閉視窗',
      prev: '上一個',
      next: '下一個',
      downloadQr: '下載二維碼',
      currentCode: '目前驗證碼',
      remaining: (sec) => `剩餘 ${sec}s`,
      params: '參數',
      secretLabel: 'Base32 金鑰',
      show: '顯示',
      hide: '隱藏',
      copySecret: '複製金鑰',
      uriLabel: 'otpauth:// URI',
      copyUri: '複製 URI',
      copiedUri: '已複製',
      quickJump: '快速切換',
    },
  },
  ja: {
    appTitle: 'Bitwarden Authenticator',
    header: {
      batchQr: '一括QR',
      addKey: 'キー追加',
      exportJson: 'JSON出力',
      importJson: 'JSON読込',
      lightMode: 'ライト',
      darkMode: 'ダーク',
      switchToLight: 'ライトテーマに切替',
      switchToDark: 'ダークテーマに切替',
      languageLabel: '言語',
    },
    sidebar: {
      folders: 'フォルダー',
      allItems: 'すべての項目',
      favorites: 'お気に入り',
      unassigned: '未分類',
      manualFolder: '手動追加',
      clear: 'クリア',
    },
    toolbar: {
      searchPlaceholder: '保管庫を検索...',
      searchAria: '名前、アカウント、ドメインで検索',
      nextTotp: 'Next TOTP',
      expandAllQr: 'すべてのQRを表示',
      collapseAllQr: 'すべてのQRを隠す',
      viewModeAria: '表示モード切替',
      grid: 'グリッド',
      list: 'リスト',
    },
    empty: {
      title: 'Bitwarden JSON バックアップを読込',
      importJson: 'JSON読込',
      addKey: 'キー追加',
      noMatch: '一致する項目がありません',
      resetFilter: 'フィルターをリセット',
      dropHint: 'ドロップして Bitwarden JSON を読込',
    },
    card: {
      copy: 'コピー',
      copied: '完了',
      copyAria: (name, code) => `${name} のコード ${code} をコピー`,
      secret: 'キー',
      showSecretAria: (name) => `${name} のキーを表示`,
      hideSecretAria: (name) => `${name} のキーを隠す`,
      qr: 'QR',
      expandQr: '拡大',
      expandQrAria: (name) => `${name} のQRモーダルを開く`,
      favoriteAria: (name) => `${name} をお気に入り登録`,
      unfavoriteAria: (name) => `${name} のお気に入りを解除`,
      deleteAria: (name) => `${name} を削除`,
      remainingTitle: (sec) => `残り ${sec} 秒`,
      nextCodeTitle: '次回のTOTPコード',
      qrAlt: (name) => `${name} 移行用QRコード`,
    },
    table: {
      fav: '★',
      itemAndAccount: '項目・アカウント',
      folder: 'フォルダー',
      code: 'コード',
      remaining: '残り',
      actions: '操作',
    },
    notices: {
      importedCount: (count) => `${count} 件のトークンを読み込みました`,
      mergedCount: (count) => `${count} 件のトークンを統合しました`,
      addedItem: (name) => `「${name}」を追加しました`,
      deletedItem: (name) => `「${name}」を削除しました`,
      exportedCount: (count) => `${count} 件の項目を出力しました`,
      cleared: 'リストをクリアしました',
      noTotpInFile: (file) => `「${file}」にTOTPキーが見つかりません`,
      parseFailed: 'JSONの解析に失敗しました',
      close: '閉じる',
    },
    importModal: {
      title: 'インポート・追加',
      closeAria: '閉じる',
      tabJson: 'Bitwarden JSON',
      tabManual: '手動追加',
      dropText: '.json ファイルをドロップ、または',
      chooseFile: 'ファイル選択',
      fileInputAria: 'Bitwarden JSON ファイルを選択',
      pasteLabel: 'Bitwarden JSON テキストを貼り付け',
      mergeLabel: '既存のリストと統合する',
      cancel: 'キャンセル',
      submitJson: 'JSONを読込',
      serviceName: 'サービス名 *',
      servicePlaceholder: 'GitHub / AWS / Google',
      accountName: 'アカウント',
      accountPlaceholder: 'user@example.com',
      secretLabel: 'TOTP キー (Base32 / otpauth://) *',
      secretPlaceholder: 'JBSWY3DPEHPK3PXP または otpauth://totp/...',
      folderLabel: 'フォルダー',
      algoLabel: 'アルゴリズム',
      digitsLabel: '桁数',
      periodLabel: '周期',
      submitManual: '保存',
      pastedSource: 'JSON読込',
      errEmptyName: 'サービス名を入力してください。',
      errEmptySecret: '有効なTOTPキーまたは otpauth:// URIを入力してください。',
      errReadFailed: 'ファイルの読み込みに失敗しました。',
      errNoTotpFound: (total) => `${total} 件解析しましたが、TOTPキーが含まれていません。`,
    },
    qrModal: {
      title: 'QRコード移行',
      closeAria: '閉じる',
      prev: '前へ',
      next: '次へ',
      downloadQr: 'QRを保存',
      currentCode: '現在のコード',
      remaining: (sec) => `残り ${sec}s`,
      params: 'パラメータ',
      secretLabel: 'Base32 キー',
      show: '表示',
      hide: '隠す',
      copySecret: 'キーをコピー',
      uriLabel: 'otpauth:// URI',
      copyUri: 'URIをコピー',
      copiedUri: '完了',
      quickJump: 'クイック切替',
    },
  },
};
