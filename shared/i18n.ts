export type Lang = 'zh' | 'en';

export const LANG_STORAGE_KEY = 'tubenotes_ui_lang';

export function detectDefaultLang(): Lang {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

export const COPY = {
  en: {
    subtitle: 'YouTube Transcript & Markdown',
    upgrade: 'Upgrade',
    grab: 'Grab Transcript',
    extracting: 'Extracting...',
    emptyTitle: 'Clean YouTube transcripts in 1 click',
    emptyDesc: 'Open any YouTube video and click Grab Transcript. Click any timestamp to jump in the video, or export to Notion, Obsidian, or ChatGPT.',
    promptSummary: 'AI Prompt: TL;DR + Key Sections',
    promptSteps: 'AI Prompt: Step-by-Step Checklist',
    promptQuotes: 'AI Prompt: Top Insights & Quotes',
    copyAi: 'Copy AI Prompt',
    copied: 'Copied!',
    searchPlaceholder: 'Search inside transcript...',
    freeLimitPrefix: 'Free plan shows',
    of: 'of',
    sections: 'sections.',
    unlockAll: 'Unlock All',
    textBtn: 'Text',
    mdBtn: 'MD',
    modalSub: 'Full transcripts, Markdown & SRT',
    feat1: 'Full-length video transcripts (no 15-section cap)',
    feat2: 'Clickable-timestamp Markdown for Obsidian & Notion',
    feat3: '1-click .srt subtitle & .md file downloads',
    licenseLabel: 'License Key (Test key:',
    licensePlaceholder: 'Enter Polar license key...',
    activate: 'Activate',
    buyBtn: 'Get Pro License ($15 lifetime)',
  },
  zh: {
    subtitle: 'YouTube 字幕與 Markdown 筆記',
    upgrade: '升級 Pro',
    grab: '擷取影片字幕',
    extracting: '擷取中...',
    emptyTitle: '一鍵整理 YouTube 字幕筆記',
    emptyDesc: '打開任一支 YouTube 影片點擊「擷取影片字幕」，可點擊時間軸跳轉秒數，或一鍵匯出至 Notion、Obsidian 與 ChatGPT。',
    promptSummary: 'AI 提示詞：重點摘要＋章節',
    promptSteps: 'AI 提示詞：實作步驟清單',
    promptQuotes: 'AI 提示詞：核心觀點與金句',
    copyAi: '複製 AI 提示詞',
    copied: '已複製！',
    searchPlaceholder: '搜尋字幕內容...',
    freeLimitPrefix: '免費版顯示前',
    of: '段，共',
    sections: '段。',
    unlockAll: '解鎖全部',
    textBtn: '純文字',
    mdBtn: 'MD',
    modalSub: '完整字幕、Markdown 與 SRT 匯出',
    feat1: '完整影片字幕（解除 15 段上限）',
    feat2: 'Obsidian / Notion 可點擊時間軸 Markdown',
    feat3: '一鍵下載 .srt 字幕檔與 .md 筆記檔',
    licenseLabel: '授權序號（測試序號：',
    licensePlaceholder: '輸入 Polar 授權序號...',
    activate: '啟用',
    buyBtn: '購買 Pro 終身授權 ($15)',
  },
} as const;
