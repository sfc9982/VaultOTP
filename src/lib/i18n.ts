export type Locale = 'zh-CN' | 'en' | 'zh-TW' | 'ja';

export const LOCALE_OPTIONS: { value: Locale; label: string }[] = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en', label: 'English' },
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'ja', label: '日本語' },
];

export interface Translations {
  appTitle: string;
  settings: string;
  appearance: string;
  privacy: string;
  data: string;
  details: string;
  edit: string;
  save: string;
  saved: string;
  website: string;
  urlError: string;
  name: string;
  username: string;
  favorite: string;
  storage: string;
  openMenu: string;
  closeMenu: string;
  vault: string;
  tools: string;
  icons: string;
  iconHint: string;
  local: string;
  clearSearch: string;
  count: (value: number) => string;
  intro: string;
  drag: string;
  noFavorites: string;
  starHint: string;
  searchHint: string;
  remove: (value: string) => string;
  clearAll: (value: number) => string;
  replace: (value: number) => string;
  overwrite: string;
  digits: (value: number) => string;
  seconds: (value: number) => string;
  qrError: string;
  qrLoading: string;
  errorTitle: string;
  errorHelp: string;
  reloadPage: string;
  resetData: string;
  resetConfirm: string;
  resetFailed: string;
  security: string;
  passphrase: string;
  confirmPassphrase: string;
  passphraseMismatch: string;
  passphraseTooShort: string;
  enableLock: string;
  disableLock: string;
  lockNow: string;
  unlock: string;
  vaultLocked: string;
  unlockPrompt: string;
  wrongPassphrase: string;
  encryptedEnabled: string;
  encryptedDisabled: string;
  exportEncrypted: string;
  exportUriList: string;
  exportMigration: string;
  migrationSkipped: (count: number) => string;
  encryptedHint: string;
  importPassphrasePrompt: string;
  scanCamera: string;
  scanImage: string;
  qrScanUnsupported: string;
  qrCameraError: string;
  qrNotFound: string;
  invalidKey: string;
  encrypted: string;
  missingItems: string;
  unnamed: string;
  unnamedFolder: string;
  nextCodeLabel: string;
  skippedNotice: (count: number) => string;
  storageError: string;
  recovery: string;
  backupOriginal: string;
  recover: string;
  confirmRecovery: string;
  conflict: string;
  discard: string;
  reload: string;
  retry: string;
  preview: string;
  duplicate: string;
  keepDuplicates: string;
  back: string;
  provisioning: string;
  labelHint: string;
  issuer: string;
  otpAccount: string;
  labelError: string;
  copyFailed: string;
  manualCopy: string;
  fileTooLarge: string;
  uriOverridesParams: string;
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
    appTitle: 'TOTP 验证器与二维码迁移',
    settings: '设置',
    appearance: '外观',
    privacy: '隐私',
    data: '数据管理',
    details: '条目详情',
    edit: '编辑条目',
    save: '保存',
    saved: '已保存更改',
    website: '网站地址',
    urlError: '请输入有效的 HTTP 或 HTTPS 网址。',
    name: '名称',
    username: '账号',
    favorite: '收藏',
    storage: '此浏览器以明文保存密钥。导出的 JSON 包含全部密钥。',
    openMenu: '打开导航',
    closeMenu: '关闭导航',
    vault: '我的验证器',
    tools: '工具',
    icons: '显示网站图标',
    iconHint: '将网站域名发送给 Bitwarden 图标服务',
    local: '密钥仅存于此浏览器',
    clearSearch: '清除搜索',
    count: (value) => `${value} 个条目`,
    intro: '从 Bitwarden 导入 JSON 备份，或手动添加密钥。',
    drag: '也可以将 JSON 文件拖到此处',
    noFavorites: '暂无收藏',
    starHint: '点击条目旁的星标，即可在这里快速找到它。',
    searchHint: '试试其他名称、账号或域名。',
    remove: (value) => `移除「${value}」的密钥？此操作无法撤销。`,
    clearAll: (value) => `清空本浏览器中的全部 ${value} 个密钥？此操作无法撤销。`,
    replace: (value) => `用导入的 ${value} 个条目替换现有全部条目？此操作无法撤销。`,
    overwrite: '已关闭合并，将替换全部条目',
    digits: (value) => `${value} 位`,
    seconds: (value) => `${value} 秒`,
    qrError: '二维码生成失败',
    qrLoading: '正在生成二维码',
    errorTitle: '无法显示 VaultOTP',
    errorHelp: '请重新加载页面后再试。',
    reloadPage: '重新加载',
    resetData: '清除已保存的数据',
    resetConfirm: '清除本浏览器保存的所有 VaultOTP 账户并重新加载？此操作无法撤销。',
    resetFailed: '无法清除已保存的数据。',
    security: '安全锁',
    passphrase: '口令',
    confirmPassphrase: '确认口令',
    passphraseMismatch: '两次输入的口令不一致。',
    passphraseTooShort: '口令至少需要 6 个字符。',
    enableLock: '启用口令加密',
    disableLock: '移除口令加密',
    lockNow: '立即锁定',
    unlock: '解锁',
    vaultLocked: '验证器已锁定',
    unlockPrompt: '请输入口令以解密本地保存的密钥。',
    wrongPassphrase: '口令错误或数据已损坏。',
    encryptedEnabled: '已启用 AES-GCM 口令加密',
    encryptedDisabled: '已移除口令加密',
    exportEncrypted: '导出加密 JSON',
    exportUriList: '导出 URI 列表',
    exportMigration: '导出迁移 URI',
    migrationSkipped: (count) => `已跳过 ${count} 个不兼容迁移格式的条目`,
    encryptedHint: '可为本地存储启用 AES-256-GCM 口令加密，忘记口令将无法恢复数据。',
    importPassphrasePrompt: '检测到加密的 VaultOTP 备份，请输入口令解密。',
    scanCamera: '摄像头扫码',
    scanImage: '识别二维码图片',
    qrScanUnsupported: '当前浏览器不支持二维码识别（BarcodeDetector）。',
    qrCameraError: '无法打开摄像头，请检查权限设置。',
    qrNotFound: '未在图片或画面中找到有效二维码。',
    invalidKey: '无效的 TOTP 密钥',
    encrypted: '检测到加密导出，请选择未加密的 Bitwarden JSON 文件。',
    missingItems: 'Bitwarden JSON 缺少 items 数组。',
    unnamed: '未命名条目',
    unnamedFolder: '未命名文件夹',
    nextCodeLabel: '下一组',
    skippedNotice: (count) => `已跳过 ${count} 个无效条目`,
    storageError: '无法保存到浏览器本地存储，刷新页面后更改可能丢失。',
    recovery: '部分数据无法读取。原始数据已保留，当前更改仅在本页有效。',
    backupOriginal: '下载原始数据',
    recover: '保存当前列表',
    confirmRecovery: '用当前列表替换原始数据？无法读取的条目将丢失。请先下载原始数据。',
    conflict: '另一标签页已更新。请导出本页未保存的更改，再重新加载。',
    discard: '放弃本页未保存的更改，加载已保存的数据？',
    reload: '加载已保存的数据',
    retry: '重试',
    preview: '预览导入',
    duplicate: '重复',
    keepDuplicates: '保留相同密钥和参数的重复条目',
    back: '返回',
    provisioning: '二维码和导出信息',
    labelHint: '这些标签独立于显示名称和用户名。',
    issuer: '签发方',
    otpAccount: '验证账户',
    labelError: '签发方和验证账户不能为空或包含冒号。',
    copyFailed: '复制失败',
    manualCopy: '请手动复制所选内容',
    fileTooLarge: '文件过大，请选择不超过 10 MB 的 JSON 文件。',
    uriOverridesParams: '已从 URI 读取算法、位数和周期参数。',
    header: {
      batchQr: '批量扫码迁移',
      addKey: '添加密钥',
      exportJson: '导出 JSON',
      importJson: '导入数据',
      lightMode: '浅色',
      darkMode: '深色',
      switchToLight: '切换到浅色外观',
      switchToDark: '切换到深色外观',
      languageLabel: '选择语言',
    },
    sidebar: {
      folders: '文件夹',
      allItems: '全部验证码',
      favorites: '收藏夹',
      unassigned: '未分类条目',
      manualFolder: '手动添加',
      clear: '清空验证器',
    },
    toolbar: {
      searchPlaceholder: '搜索服务或账号',
      searchAria: '搜索验证码',
      nextTotp: '显示下一组',
      expandAllQr: '展开二维码',
      collapseAllQr: '收起二维码',
      viewModeAria: '视图模式切换',
      grid: '卡片',
      list: '列表',
    },
    empty: {
      title: '添加第一个验证码',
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
      itemAndAccount: '名称与账号',
      folder: '文件夹',
      code: '验证码',
      remaining: '剩余',
      actions: '操作',
    },
    notices: {
      importedCount: (count) => `已导入 ${count} 个条目`,
      mergedCount: (count) => `已合并 ${count} 个条目`,
      addedItem: (name) => `已添加「${name}」`,
      deletedItem: (name) => `已移除「${name}」`,
      exportedCount: (count) => `已导出 ${count} 个条目`,
      cleared: '已清空验证器',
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
      submitJson: '确认导入',
      serviceName: '服务名称 *',
      servicePlaceholder: 'GitHub / AWS / Google',
      accountName: '账号 / 邮箱',
      accountPlaceholder: 'user@example.com',
      secretLabel: 'TOTP 密钥（Base32、otpauth:// 或 steam://）*',
      secretPlaceholder: 'JBSWY3DPEHPK3PXP 或 otpauth://totp/...',
      folderLabel: '文件夹',
      algoLabel: '哈希算法',
      digitsLabel: '验证码位数',
      periodLabel: '刷新周期',
      submitManual: '添加密钥',
      pastedSource: 'JSON 导入',
      errEmptyName: '请输入服务名称。',
      errEmptySecret: '请输入 Base32 密钥，或 otpauth:// / steam:// URI。',
      errReadFailed: '文件读取失败，请重试。',
      errNoTotpFound: (total) => `已解析 ${total} 个条目，未找到包含 TOTP 密钥的记录。`,
    },
    qrModal: {
      title: '扫码迁移',
      closeAria: '关闭弹窗',
      prev: '上一个',
      next: '下一个',
      downloadQr: '下载二维码',
      currentCode: '当前验证码',
      remaining: (sec) => `剩余 ${sec} 秒`,
      params: '令牌参数',
      secretLabel: 'Base32 密钥',
      show: '显示',
      hide: '隐藏',
      copySecret: '复制密钥',
      uriLabel: '标准 otpauth:// URI',
      copyUri: '复制 URI',
      copiedUri: '已复制',
      quickJump: '快速切换',
    },
  },
  en: {
    appTitle: 'TOTP Authenticator & QR Migration',
    settings: 'Settings',
    appearance: 'Appearance',
    privacy: 'Privacy',
    data: 'Data management',
    details: 'Account details',
    edit: 'Edit account',
    save: 'Save',
    saved: 'Changes saved',
    website: 'Website',
    urlError: 'Enter a valid HTTP or HTTPS address.',
    name: 'Name',
    username: 'Username',
    favorite: 'Favorite',
    storage: 'This browser stores keys in plain text. Exported JSON includes all keys.',
    openMenu: 'Open navigation',
    closeMenu: 'Close navigation',
    vault: 'My authenticator',
    tools: 'Tools',
    icons: 'Show website icons',
    iconHint: 'Send site domains to the Bitwarden icon service',
    local: 'Keys stored in this browser',
    clearSearch: 'Clear search',
    count: (value) => value === 1 ? '1 item' : `${value} items`,
    intro: 'Import a Bitwarden JSON backup or enter a key manually.',
    drag: 'Or drop a JSON file here',
    noFavorites: 'No favorites yet',
    starHint: 'Star an item to find it here.',
    searchHint: 'Try another service, account or domain.',
    remove: (value) => `Remove the key for “${value}”? This cannot be undone.`,
    clearAll: (value) => `Delete all keys in this browser (${value})? This cannot be undone.`,
    replace: (value) => `Replace all keys with this import (${value})? This cannot be undone.`,
    overwrite: 'Replace all existing items',
    digits: (value) => `${value} digits`,
    seconds: (value) => `${value} s`,
    qrError: 'Could not generate the QR code.',
    qrLoading: 'Generating QR code',
    errorTitle: 'VaultOTP could not open',
    errorHelp: 'Reload the page to try again.',
    reloadPage: 'Reload',
    resetData: 'Clear saved data',
    resetConfirm: 'Clear all VaultOTP accounts saved in this browser and reload? This cannot be undone.',
    resetFailed: 'Could not clear saved data.',
    security: 'Security lock',
    passphrase: 'Passphrase',
    confirmPassphrase: 'Confirm passphrase',
    passphraseMismatch: 'Passphrases do not match.',
    passphraseTooShort: 'Passphrase must be at least 6 characters.',
    enableLock: 'Enable passphrase lock',
    disableLock: 'Remove passphrase lock',
    lockNow: 'Lock now',
    unlock: 'Unlock',
    vaultLocked: 'Vault is locked',
    unlockPrompt: 'Enter your passphrase to decrypt the keys stored in this browser.',
    wrongPassphrase: 'Incorrect passphrase or corrupted data.',
    encryptedEnabled: 'AES-GCM passphrase lock enabled',
    encryptedDisabled: 'Passphrase lock removed',
    exportEncrypted: 'Export Encrypted JSON',
    exportUriList: 'Export URI list',
    exportMigration: 'Export Migration URI',
    migrationSkipped: (count) => `Skipped ${count} item${count === 1 ? '' : 's'} incompatible with migration format`,
    encryptedHint: 'Optionally encrypt local storage with AES-256-GCM. If you forget the passphrase, saved data cannot be recovered.',
    importPassphrasePrompt: 'Encrypted VaultOTP backup detected. Enter its passphrase to decrypt.',
    scanCamera: 'Scan camera',
    scanImage: 'Scan QR image',
    qrScanUnsupported: 'QR scanning (BarcodeDetector) is not supported in this browser.',
    qrCameraError: 'Could not access the camera. Check permissions.',
    qrNotFound: 'No QR code found in the image or camera view.',
    invalidKey: 'Invalid TOTP key.',
    encrypted: 'Choose an unencrypted Bitwarden JSON export.',
    missingItems: 'The Bitwarden JSON file must contain an items array.',
    unnamed: 'Unnamed item',
    unnamedFolder: 'Unnamed folder',
    nextCodeLabel: 'Next',
    skippedNotice: (count) => `Skipped ${count} invalid item${count === 1 ? '' : 's'}`,
    storageError: 'Could not save to browser storage. Changes may be lost after reloading.',
    recovery: 'Some data could not be read. The original is preserved. Edits are temporary until you confirm recovery.',
    backupOriginal: 'Download original data',
    recover: 'Save current list',
    confirmRecovery: 'Replace the original data with the current list? Unreadable entries will be lost. Download the original first.',
    conflict: 'Another tab updated the vault. Export your unsaved changes before loading the saved version.',
    discard: 'Discard this tab’s unsaved changes and load the saved vault?',
    reload: 'Load saved vault',
    retry: 'Retry',
    preview: 'Preview import',
    duplicate: 'Duplicate',
    keepDuplicates: 'Keep duplicates with matching keys and parameters',
    back: 'Back',
    provisioning: 'QR and export labels',
    labelHint: 'These labels are independent of the display name and username.',
    issuer: 'Issuer',
    otpAccount: 'OTP account',
    labelError: 'Enter both labels without colons.',
    copyFailed: 'Copy failed',
    manualCopy: 'Copy the selected text manually',
    fileTooLarge: 'File is too large. Choose a JSON file under 10 MB.',
    uriOverridesParams: 'Algorithm, digits, and period are taken from the URI.',
    header: {
      batchQr: 'Batch QR Migration',
      addKey: 'Add Key',
      exportJson: 'Export JSON',
      importJson: 'Import Data',
      lightMode: 'Light',
      darkMode: 'Dark',
      switchToLight: 'Switch to light theme',
      switchToDark: 'Switch to dark theme',
      languageLabel: 'Language',
    },
    sidebar: {
      folders: 'Folders',
      allItems: 'All codes',
      favorites: 'Favorites',
      unassigned: 'No Folder',
      manualFolder: 'Manual',
      clear: 'Clear vault',
    },
    toolbar: {
      searchPlaceholder: 'Search accounts',
      searchAria: 'Search by name, account, or domain',
      nextTotp: 'Show next code',
      expandAllQr: 'Show QR codes',
      collapseAllQr: 'Hide QR codes',
      viewModeAria: 'View mode',
      grid: 'Grid',
      list: 'List',
    },
    empty: {
      title: 'Add your first code',
      importJson: 'Import Data',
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
      qr: 'QR Code',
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
      importedCount: (count) => `Imported ${count} TOTP item${count === 1 ? '' : 's'}`,
      mergedCount: (count) => `Merged ${count} TOTP item${count === 1 ? '' : 's'}`,
      addedItem: (name) => `Added "${name}"`,
      deletedItem: (name) => `Removed "${name}"`,
      exportedCount: (count) => `Exported ${count} item${count === 1 ? '' : 's'}`,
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
      secretLabel: 'TOTP Secret (Base32 / otpauth:// / steam://) *',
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
    appTitle: 'TOTP 驗證器與 QR 碼移轉',
    settings: '設定',
    appearance: '外觀',
    privacy: '隱私',
    data: '資料管理',
    details: '帳號詳細資料',
    edit: '編輯帳號',
    save: '儲存',
    saved: '已儲存變更',
    website: '網站網址',
    urlError: '請輸入有效的 HTTP 或 HTTPS 網址。',
    name: '名稱',
    username: '使用者名稱',
    favorite: '收藏',
    storage: '此瀏覽器以明文儲存金鑰。匯出的 JSON 包含所有金鑰。',
    openMenu: '開啟導覽',
    closeMenu: '關閉導覽',
    vault: '我的驗證器',
    tools: '工具',
    icons: '顯示網站圖示',
    iconHint: '將網站網域傳送至 Bitwarden 圖示服務',
    local: '金鑰僅存於此瀏覽器',
    clearSearch: '清除搜尋',
    count: (value) => `${value} 個項目`,
    intro: '匯入 Bitwarden JSON 備份，或手動新增驗證金鑰。',
    drag: '也可以將 JSON 檔案拖曳至此',
    noFavorites: '尚無收藏',
    starHint: '點選項目旁的星號，即可在此快速找到它。',
    searchHint: '請試試其他服務名稱、帳號或網域。',
    remove: (value) => `移除「${value}」的驗證金鑰？此操作無法復原。`,
    clearAll: (value) => `清除瀏覽器中的全部 ${value} 個驗證金鑰？此操作無法復原。`,
    replace: (value) => `以匯入的 ${value} 個項目取代現有金鑰？此操作無法復原。`,
    overwrite: '將取代所有現有項目',
    digits: (value) => `${value} 位`,
    seconds: (value) => `${value} 秒`,
    qrError: '無法產生 QR 碼',
    qrLoading: '正在產生 QR 碼',
    errorTitle: '無法顯示 VaultOTP',
    errorHelp: '請重新載入頁面後再試。',
    reloadPage: '重新載入',
    resetData: '清除已儲存的資料',
    resetConfirm: '清除此瀏覽器中儲存的所有 VaultOTP 帳號並重新載入？此操作無法復原。',
    resetFailed: '無法清除已儲存的資料。',
    security: '安全鎖',
    passphrase: '密碼片語',
    confirmPassphrase: '確認密碼片語',
    passphraseMismatch: '兩次輸入的密碼片語不一致。',
    passphraseTooShort: '密碼片語至少需要 6 個字元。',
    enableLock: '啟用密碼片語加密',
    disableLock: '移除密碼片語加密',
    lockNow: '立即鎖定',
    unlock: '解鎖',
    vaultLocked: '驗證器已鎖定',
    unlockPrompt: '請輸入密碼片語以解密本機儲存的金鑰。',
    wrongPassphrase: '密碼片語錯誤或資料已損毀。',
    encryptedEnabled: '已啟用 AES-GCM 加密鎖',
    encryptedDisabled: '已移除加密鎖',
    exportEncrypted: '匯出加密 JSON',
    exportUriList: '匯出 URI 清單',
    exportMigration: '匯出移轉 URI',
    migrationSkipped: (count) => `已略過 ${count} 個不相容移轉格式的項目`,
    encryptedHint: '可為本機儲存啟用 AES-256-GCM 加密，忘記密碼片語將無法復原資料。',
    importPassphrasePrompt: '偵測到加密的 VaultOTP 備份，請輸入密碼片語解密。',
    scanCamera: '相機掃碼',
    scanImage: '辨識 QR 圖片',
    qrScanUnsupported: '此瀏覽器不支援 QR 辨識（BarcodeDetector）。',
    qrCameraError: '無法開啟相機，請檢查權限設定。',
    qrNotFound: '未在圖片或畫面中找到有效 QR 碼。',
    invalidKey: '無效的 TOTP 金鑰',
    encrypted: '請選擇未加密的 Bitwarden JSON 匯出檔。',
    missingItems: 'Bitwarden JSON 缺少 items 陣列。',
    unnamed: '未命名項目',
    unnamedFolder: '未命名資料夾',
    nextCodeLabel: '下一組',
    skippedNotice: (count) => `已略過 ${count} 個無效項目`,
    storageError: '無法儲存至瀏覽器本機儲存空間，重新整理後變更可能會遺失。',
    recovery: '部分資料無法讀取。已保留原始資料，變更僅在此頁有效。',
    backupOriginal: '下載原始資料',
    recover: '儲存目前清單',
    confirmRecovery: '要以目前清單取代原始資料嗎？無法讀取的項目將遺失。請先下載原始資料。',
    conflict: '其他分頁已更新。請先匯出未儲存的變更，再重新載入。',
    discard: '捨棄此分頁未儲存的變更並重新載入嗎？',
    reload: '載入已儲存資料',
    retry: '重試',
    preview: '預覽匯入',
    duplicate: '重複',
    keepDuplicates: '保留相同金鑰和參數的重複項目',
    back: '返回',
    provisioning: 'QR 碼與匯出資訊',
    labelHint: '這些標籤與顯示名稱和使用者名稱分開設定。',
    issuer: '發行者',
    otpAccount: '驗證帳號',
    labelError: '發行者和驗證帳號不可留空或包含冒號。',
    copyFailed: '複製失敗',
    manualCopy: '請手動複製所選文字',
    fileTooLarge: '檔案過大，請選擇不超過 10 MB 的 JSON 檔案。',
    uriOverridesParams: '已從 URI 讀取演算法、位數與週期參數。',
    header: {
      batchQr: '批次移轉',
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
      allItems: '全部驗證碼',
      favorites: '我的最愛',
      unassigned: '未分類',
      manualFolder: '手動新增',
      clear: '清空驗證器',
    },
    toolbar: {
      searchPlaceholder: '搜尋服務或帳號',
      searchAria: '搜尋服務名稱、帳號或網域',
      nextTotp: '顯示下一組',
      expandAllQr: '展開 QR 碼',
      collapseAllQr: '收合 QR 碼',
      viewModeAria: '檢視模式切換',
      grid: '網格',
      list: '列表',
    },
    empty: {
      title: '新增第一個驗證碼',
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
      qrAlt: (name) => `${name} 轉移 QR 碼`,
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
      importedCount: (count) => `已匯入 ${count} 個項目`,
      mergedCount: (count) => `已合併 ${count} 個項目`,
      addedItem: (name) => `已新增「${name}」`,
      deletedItem: (name) => `已移除「${name}」`,
      exportedCount: (count) => `已匯出 ${count} 個項目`,
      cleared: '已清空驗證器',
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
      secretLabel: 'TOTP 金鑰 (Base32 / otpauth:// / steam://) *',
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
    appTitle: 'TOTP 認証と QR コード移行',
    settings: '設定',
    appearance: '外観',
    privacy: 'プライバシー',
    data: 'データ管理',
    details: 'アカウント詳細',
    edit: 'アカウントを編集',
    save: '保存',
    saved: '変更を保存しました',
    website: 'ウェブサイト',
    urlError: '有効な HTTP または HTTPS の URL を入力してください。',
    name: '名前',
    username: 'ユーザー名',
    favorite: 'お気に入り',
    storage: '鍵はブラウザーに平文で保存されます。エクスポートした JSON にはすべての鍵が含まれます。',
    openMenu: 'ナビゲーションを開く',
    closeMenu: 'ナビゲーションを閉じる',
    vault: '認証アプリ',
    tools: 'ツール',
    icons: 'サイトアイコンを表示',
    iconHint: 'ドメインを Bitwarden のアイコンサービスに送信します',
    local: '鍵はこのブラウザーに保存',
    clearSearch: '検索をクリア',
    count: (value) => `${value} 件`,
    intro: 'Bitwarden の JSON バックアップを読み込むか、手動で鍵を追加してください。',
    drag: 'JSON ファイルをここにドロップすることもできます',
    noFavorites: 'お気に入りはありません',
    starHint: '項目の星を押すと、ここに表示されます。',
    searchHint: '別のサービス名、アカウント、ドメインをお試しください。',
    remove: (value) => `「${value}」の鍵を削除しますか？この操作は取り消せません。`,
    clearAll: (value) => `このブラウザーの鍵をすべて削除しますか（${value} 件）？この操作は取り消せません。`,
    replace: (value) => `すべての鍵をインポートした ${value} 件で置き換えますか？この操作は取り消せません。`,
    overwrite: '既存の項目をすべて置き換える',
    digits: (value) => `${value} 桁`,
    seconds: (value) => `${value} 秒`,
    qrError: 'QR コードを生成できませんでした。',
    qrLoading: 'QR コードを生成中',
    errorTitle: 'VaultOTP を開けませんでした',
    errorHelp: 'ページを再読み込みしてください。',
    reloadPage: '再読み込み',
    resetData: '保存済みデータを消去',
    resetConfirm: 'このブラウザーに保存されたすべての VaultOTP アカウントを消去して再読み込みしますか？この操作は取り消せません。',
    resetFailed: '保存済みデータを消去できませんでした。',
    security: 'セキュリティロック',
    passphrase: 'パスフレーズ',
    confirmPassphrase: 'パスフレーズを確認',
    passphraseMismatch: 'パスフレーズが一致しません。',
    passphraseTooShort: 'パスフレーズは 6 文字以上にしてください。',
    enableLock: 'パスフレーズ暗号化を有効化',
    disableLock: '暗号化を解除',
    lockNow: '今すぐロック',
    unlock: 'ロック解除',
    vaultLocked: 'ロックされています',
    unlockPrompt: 'このブラウザーに保存された鍵を復号するにはパスフレーズを入力してください。',
    wrongPassphrase: 'パスフレーズが違うか、データが破損しています。',
    encryptedEnabled: 'AES-GCM パスフレーズ暗号化を有効にしました',
    encryptedDisabled: 'パスフレーズ暗号化を解除しました',
    exportEncrypted: '暗号化 JSON を出力',
    exportUriList: 'URI リストを出力',
    exportMigration: '移行 URI を出力',
    migrationSkipped: (count) => `移行形式非対応の ${count} 件をスキップしました`,
    encryptedHint: 'AES-256-GCM でローカル保存を暗号化できます。パスフレーズを忘れると復元できません。',
    importPassphrasePrompt: '暗号化された VaultOTP バックアップです。パスフレーズを入力してください。',
    scanCamera: 'カメラでスキャン',
    scanImage: 'QR 画像を読み取る',
    qrScanUnsupported: 'このブラウザーは QR スキャン（BarcodeDetector）に対応していません。',
    qrCameraError: 'カメラにアクセスできませんでした。権限を確認してください。',
    qrNotFound: '画像またはカメラ映像に QR コードが見つかりませんでした。',
    invalidKey: 'TOTP キーが無効です。',
    encrypted: '暗号化されていない Bitwarden JSON ファイルを選択してください。',
    missingItems: 'Bitwarden JSON に items 配列がありません。',
    unnamed: '名称未設定',
    unnamedFolder: '名称未設定のフォルダー',
    nextCodeLabel: '次のコード',
    skippedNotice: (count) => `無効な ${count} 件をスキップしました`,
    storageError: 'ブラウザーのストレージに保存できませんでした。再読み込みすると変更が失われる可能性があります。',
    recovery: '一部のデータを読み込めません。元のデータは保持され、復元を確定するまで変更は一時的です。',
    backupOriginal: '元のデータをダウンロード',
    recover: '現在の一覧を保存',
    confirmRecovery: '現在の一覧で元のデータを上書きしますか？読み込めない項目は失われます。先に元のデータをダウンロードしてください。',
    conflict: '別のタブで更新されました。保存済みデータを読み込む前に、未保存の変更をエクスポートしてください。',
    discard: 'このタブの未保存の変更を破棄して読み込みますか？',
    reload: '保存済みデータを読み込む',
    retry: '再試行',
    preview: 'インポートの確認',
    duplicate: '重複',
    keepDuplicates: '鍵と設定が同じ重複項目も追加',
    back: '戻る',
    provisioning: 'QR コードとエクスポートのラベル',
    labelHint: '表示名とユーザー名とは個別に設定します。',
    issuer: '発行元',
    otpAccount: 'OTP アカウント',
    labelError: '両方のラベルをコロンなしで入力してください。',
    copyFailed: 'コピーできませんでした',
    manualCopy: '選択したテキストを手動でコピーしてください',
    fileTooLarge: 'ファイルが大きすぎます。10 MB 以下の JSON ファイルを選択してください。',
    uriOverridesParams: 'アルゴリズム、桁数、周期は URI から読み取られます。',
    header: {
      batchQr: 'QR コード移行',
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
      allItems: 'すべてのコード',
      favorites: 'お気に入り',
      unassigned: '未分類',
      manualFolder: '手動追加',
      clear: 'すべて削除',
    },
    toolbar: {
      searchPlaceholder: 'アカウントを検索',
      searchAria: '名前、アカウント、ドメインで検索',
      nextTotp: '次のコードを表示',
      expandAllQr: 'QR コードを表示',
      collapseAllQr: 'QR コードを閉じる',
      viewModeAria: '表示モード切替',
      grid: 'グリッド',
      list: 'リスト',
    },
    empty: {
      title: '最初のコードを追加',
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
      qr: 'QRコード',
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
      importedCount: (count) => `${count} 件を読み込みました`,
      mergedCount: (count) => `${count} 件を統合しました`,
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
      secretLabel: 'TOTP キー (Base32 / otpauth:// / steam://) *',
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

export function resolveLocale(saved: string | null, languages: readonly string[]): Locale {
  const selected = LOCALE_OPTIONS.find(option => option.value === saved);
  if (selected) return selected.value;
  for (const language of languages) {
    const [base, ...tags] = language.toLowerCase().split('-');
    if (base === 'en' || base === 'ja') return base;
    if (base === 'zh') {
      if (tags.includes('hans')) return 'zh-CN';
      return tags.some(tag => ['hant', 'tw', 'hk', 'mo'].includes(tag)) ? 'zh-TW' : 'zh-CN';
    }
  }
  return 'en';
}
