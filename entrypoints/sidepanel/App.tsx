import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Download,
  FileCode2,
  FileText,
  Languages,
  PlayCircle,
  Search,
  Sparkles,
  Subtitles,
  X,
} from 'lucide-react';
import {
  FREE_PARAGRAPH_LIMIT,
  type TranscriptCommand,
  type TranscriptEvent,
  type VideoTranscriptData,
} from '../../shared/types';
import {
  downloadTextFile,
  formatTimestamp,
  mergeSegmentsIntoParagraphs,
  slugifyFilename,
  toAiPrompt,
  toMarkdownNotes,
  toPlainText,
  toSrt,
} from '../../shared/formatters';
import {
  PRO_CHECKOUT_URL,
  TEST_LICENSE_KEY,
  activateLicense,
  clearStoredLicenseState,
  getStoredLicenseState,
} from '../../shared/license';
import {
  COPY,
  LANG_STORAGE_KEY,
  detectDefaultLang,
  type Lang,
} from '../../shared/i18n';

export default function App() {
  const [data, setData] = useState<VideoTranscriptData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [promptTemplate, setPromptTemplate] = useState<'summary' | 'steps' | 'quotes'>('summary');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [lang, setLang] = useState<Lang>(detectDefaultLang);
  const t = COPY[lang];

  useEffect(() => {
    chrome.storage?.local?.get([LANG_STORAGE_KEY], (res: Record<string, unknown>) => {
      const saved = res?.[LANG_STORAGE_KEY];
      if (saved === 'zh' || saved === 'en') setLang(saved);
    });
    void getStoredLicenseState().then((state) => {
      setIsPro(state.isPro);
    });

    const handleMessage = (message: TranscriptEvent) => {
      if (message.type === 'TRANSCRIPT_RESULT') {
        setIsLoading(false);
        setError(null);
        setData(message.payload);
        setSearchQuery('');
      } else if (message.type === 'TRANSCRIPT_ERROR') {
        setIsLoading(false);
        setError(message.error);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    return () => chrome.runtime.onMessage.removeListener(handleMessage);
  }, []);

  async function sendToActiveTab(command: TranscriptCommand) {
    setError(null);
    try {
      let [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tab?.id) {
        [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      }
      if (!tab?.id) {
        setIsLoading(false);
        setError('No active browser tab found.');
        return;
      }
      if (
        tab.url &&
        !tab.url.includes('youtube.com/') &&
        !tab.url.includes('youtu.be/')
      ) {
        setIsLoading(false);
        setError('Please open a YouTube video page first.');
        return;
      }

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['transcript.js'],
      });

      await chrome.tabs.sendMessage(tab.id, command);
    } catch (err) {
      setIsLoading(false);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to connect to YouTube tab. Try refreshing the page.',
      );
    }
  }

  async function handleGrabTranscript(langCode?: string) {
    setIsLoading(true);
    await sendToActiveTab({ type: 'EXTRACT_TRANSCRIPT', langCode });
  }

  async function handleSeek(seconds: number) {
    await sendToActiveTab({ type: 'SEEK_VIDEO', seconds });
  }

  const allParagraphs = useMemo(() => {
    if (!data) return [];
    return mergeSegmentsIntoParagraphs(data.rawSegments, 45);
  }, [data]);

  const filteredParagraphs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allParagraphs;
    return allParagraphs.filter((p) => p.text.toLowerCase().includes(q));
  }, [allParagraphs, searchQuery]);

  const exportableParagraphs = useMemo(() => {
    if (isPro) return filteredParagraphs;
    return filteredParagraphs.slice(0, FREE_PARAGRAPH_LIMIT);
  }, [filteredParagraphs, isPro]);

  const isTruncated = !isPro && filteredParagraphs.length > FREE_PARAGRAPH_LIMIT;

  function markCopied(key: string) {
    setCopiedType(key);
    setTimeout(() => setCopiedType(null), 1800);
  }

  async function handleCopyPlainText() {
    if (!data) return;
    await navigator.clipboard.writeText(toPlainText(exportableParagraphs));
    markCopied('text');
  }

  async function handleCopyMarkdown() {
    if (!data) return;
    if (!isPro) {
      setShowProModal(true);
      return;
    }
    await navigator.clipboard.writeText(toMarkdownNotes(data, exportableParagraphs));
    markCopied('md');
  }

  async function handleCopyAiPrompt() {
    if (!data) return;
    await navigator.clipboard.writeText(
      toAiPrompt(data, exportableParagraphs, promptTemplate),
    );
    markCopied('ai');
  }

  function handleDownloadSrt() {
    if (!data) return;
    if (!isPro) {
      setShowProModal(true);
      return;
    }
    const srt = toSrt(data.rawSegments);
    downloadTextFile(srt, `${slugifyFilename(data.title)}.srt`, 'text/plain;charset=utf-8;');
  }

  function handleDownloadMd() {
    if (!data) return;
    if (!isPro) {
      setShowProModal(true);
      return;
    }
    const md = toMarkdownNotes(data, exportableParagraphs);
    downloadTextFile(md, `${slugifyFilename(data.title)}.md`, 'text/markdown;charset=utf-8;');
  }

  async function handleActivateLicense() {
    setIsActivating(true);
    setLicenseError(null);
    const res = await activateLicense(licenseInput);
    setIsActivating(false);
    if (res.ok) {
      setIsPro(true);
      setShowProModal(false);
      setLicenseInput('');
    } else {
      setLicenseError(res.error ?? 'Activation failed.');
    }
  }

  async function handleResetPro() {
    setIsPro(false);
    await clearStoredLicenseState();
  }

  function toggleLang() {
    const next: Lang = lang === 'zh' ? 'en' : 'zh';
    setLang(next);
    chrome.storage?.local?.set({ [LANG_STORAGE_KEY]: next });
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600 text-white">
            <PlayCircle className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-none text-slate-900">TubeNotes</h1>
            <p className="mt-0.5 text-[11px] text-slate-500">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleLang}
            className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
          >
            {lang === 'zh' ? 'EN' : '繁中'}
          </button>
          {isPro ? (
            <button
              onClick={handleResetPro}
              title="Click to deactivate Pro (for testing)"
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
            >
              <Crown className="h-3.5 w-3.5" />
              PRO
            </button>
          ) : (
            <button
              onClick={() => setShowProModal(true)}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Crown className="h-3.5 w-3.5" />
              {t.upgrade}
            </button>
          )}
        </div>
      </header>

      {/* Primary Action Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <button
          onClick={() => handleGrabTranscript()}
          disabled={isLoading}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
        >
          <Subtitles className="h-3.5 w-3.5" />
          {isLoading ? t.extracting : t.grab}
        </button>

        {data && data.languages.length > 1 && (
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
            <Languages className="h-3.5 w-3.5 text-slate-500" />
            <select
              value={data.selectedLang}
              onChange={(e) => handleGrabTranscript(e.target.value)}
              className="max-w-[110px] bg-transparent text-xs font-medium text-slate-700 outline-none"
            >
              {data.languages.map((lang) => (
                <option key={`${lang.code}-${lang.isAutoGenerated}`} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mx-4 mt-3 flex items-start justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="shrink-0 text-rose-500 hover:text-rose-700">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      {!data ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Subtitles className="h-6 w-6" />
          </div>
          <h2 className="text-sm font-semibold text-slate-800">{t.emptyTitle}</h2>
          <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-slate-500">
            {t.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Video Title & AI Prompt Bar */}
          <div className="border-b border-slate-200 bg-slate-100/70 px-4 py-2.5">
            <p className="truncate text-xs font-semibold text-slate-800" title={data.title}>
              {data.title}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <select
                value={promptTemplate}
                onChange={(e) =>
                  setPromptTemplate(e.target.value as 'summary' | 'steps' | 'quotes')
                }
                className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
              >
                <option value="summary">{t.promptSummary}</option>
                <option value="steps">{t.promptSteps}</option>
                <option value="quotes">{t.promptQuotes}</option>
              </select>
              <button
                onClick={handleCopyAiPrompt}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
              >
                {copiedType === 'ai' ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    {t.copyAi}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="border-b border-slate-200 bg-white px-4 py-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-rose-400 focus:bg-white"
              />
            </div>
          </div>

          {/* Merged Transcript Paragraphs */}
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-white p-4">
            {exportableParagraphs.map((para, idx) => (
              <div
                key={idx}
                className="group rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 transition hover:border-rose-200 hover:bg-rose-50/30"
              >
                <button
                  onClick={() => handleSeek(para.startSec)}
                  title="Jump video to this timestamp"
                  className="mb-1 inline-block rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700 hover:bg-rose-200"
                >
                  {formatTimestamp(para.startSec)}
                </button>
                <p className="text-xs leading-relaxed text-slate-700">{para.text}</p>
              </div>
            ))}
          </div>

          {/* Free Limit Banner */}
          {isTruncated && (
            <div className="flex items-center justify-between border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
              <span>
                {t.freeLimitPrefix} <strong>{FREE_PARAGRAPH_LIMIT}</strong> {t.of}{' '}
                <strong>{filteredParagraphs.length}</strong> {t.sections}
              </span>
              <button
                onClick={() => setShowProModal(true)}
                className="font-semibold text-rose-700 underline hover:text-rose-900"
              >
                {t.unlockAll}
              </button>
            </div>
          )}

          {/* Export Footer */}
          <footer className="grid grid-cols-4 gap-1.5 border-t border-slate-200 bg-white px-3 py-3">
            <button
              onClick={handleCopyPlainText}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-2 py-2 text-[11px] font-semibold text-white hover:bg-slate-800"
            >
              {copiedType === 'text' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {t.textBtn}
            </button>

            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copiedType === 'md' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <FileCode2 className="h-3.5 w-3.5" />
              )}
              {t.mdBtn}
            </button>

            <button
              onClick={handleDownloadMd}
              title="Download Obsidian/Notion .md file (Pro)"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5" />
              .md
            </button>

            <button
              onClick={handleDownloadSrt}
              title="Download .srt subtitles (Pro)"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              .srt
            </button>
          </footer>
        </div>
      )}

      {/* Pro Modal */}
      {showProModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Crown className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">TubeNotes Pro</h3>
                  <p className="text-xs text-slate-500">{t.modalSub}</p>
                </div>
              </div>
              <button
                onClick={() => setShowProModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                {t.feat1}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                {t.feat2}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                {t.feat3}
              </li>
            </ul>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <label className="block text-[11px] font-medium text-slate-600">
                {t.licenseLabel} <code className="font-mono">{TEST_LICENSE_KEY}</code>)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder={t.licensePlaceholder}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-rose-500"
                />
                <button
                  onClick={handleActivateLicense}
                  disabled={isActivating}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {isActivating ? '...' : t.activate}
                </button>
              </div>
              {licenseError && <p className="text-[11px] text-rose-600">{licenseError}</p>}
            </div>

            <a
              href={PRO_CHECKOUT_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              {t.buyBtn}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
