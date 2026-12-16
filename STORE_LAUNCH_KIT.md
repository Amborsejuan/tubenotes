# TubeNotes — Chrome Web Store 上架文案

## 1. Store Listing
- **Summary (132 chars):**
  `Extract clean YouTube transcripts, click timestamps to jump, and export to Obsidian/Notion Markdown, SRT, or AI prompts locally.`
- **Description:**
  ```text
  Turn any YouTube video into clean, searchable, timestamped notes right inside your Chrome Side Panel.

  KEY FEATURES
  • 1-Click Transcript Extraction: Instantly pulls available captions (including multi-language and auto-generated tracks).
  • Smart Paragraph Merging: Automatically combines fragmented 2-second captions into clean, readable paragraphs.
  • Interactive Timestamps: Click any timestamp in the Side Panel to jump the YouTube player directly to that moment.
  • 1-Click AI Summary Prompts: Copy pre-formatted prompts (TL;DR, Step-by-Step Checklist, or Key Insights) ready for ChatGPT, Gemini, or Claude.
  • Markdown & SRT Export (Pro): Export clickable-timestamp Markdown for Obsidian/Notion or download .srt subtitle files.

  PRIVACY FIRST
  All transcript extraction and formatting happen 100% locally in your browser. No watch history or transcript data is sent to any external server.
  ```
- **Category:** `Productivity`（工具 / 提升效率）
- **Language:** `English (United States)`

## 2. Privacy Practices
- **Single Purpose:**
  `TubeNotes allows users to extract, search, and export transcripts from YouTube videos they are watching into clean text, Markdown, SRT, or AI prompt formats inside the Chrome Side Panel.`
- **Permission Justifications:**
  - `activeTab`: `Used to identify the active YouTube tab when the user clicks "Grab Transcript" or clicks a timestamp.`
  - `sidePanel`: `Used to display the transcript reader, search bar, and export controls alongside the YouTube video.`
  - `scripting`: `Used to inject the local transcript reader script on demand when the user clicks "Grab Transcript" or clicks a timestamp to seek.`
  - `storage`: `Used to store the user's Pro license activation state locally in chrome.storage.local.`
  - `host_permissions`: `Required to read YouTube video caption tracks from youtube.com and youtu.be pages inside the persistent Side Panel.`
- **Privacy Policy URL:**
  `https://amborsejuan.github.io/tubenotes/privacy.html`
