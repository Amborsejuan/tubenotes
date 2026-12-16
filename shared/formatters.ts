import type {
  MergedParagraph,
  TranscriptSegment,
  VideoTranscriptData,
} from './types';

export function formatTimestamp(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatSrtTime(totalSeconds: number): string {
  const msTotal = Math.max(0, Math.round(totalSeconds * 1000));
  const hrs = Math.floor(msTotal / 3600000);
  const mins = Math.floor((msTotal % 3600000) / 60000);
  const secs = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function mergeSegmentsIntoParagraphs(
  segments: TranscriptSegment[],
  maxChunkSeconds = 45,
): MergedParagraph[] {
  const first = segments[0];
  if (!first) return [];
  const paragraphs: MergedParagraph[] = [];

  let currentStart = first.startSec;
  let currentEnd = first.startSec + first.durationSec;
  let buffer: string[] = [];

  for (const seg of segments) {
    const clean = seg.text.replace(/\s+/g, ' ').trim();
    if (!clean) continue;

    if (buffer.length === 0) {
      currentStart = seg.startSec;
    }

    buffer.push(clean);
    currentEnd = seg.startSec + seg.durationSec;

    const elapsed = currentEnd - currentStart;
    const endsSentence = /[.!?。？！]$/.test(clean);

    if (elapsed >= maxChunkSeconds || (elapsed >= 20 && endsSentence)) {
      paragraphs.push({
        startSec: currentStart,
        endSec: currentEnd,
        text: buffer.join(' '),
      });
      buffer = [];
    }
  }

  if (buffer.length > 0) {
    paragraphs.push({
      startSec: currentStart,
      endSec: currentEnd,
      text: buffer.join(' '),
    });
  }

  return paragraphs;
}

export function toPlainText(paragraphs: MergedParagraph[]): string {
  return paragraphs.map((p) => p.text).join('\n\n');
}

export function toMarkdownNotes(
  data: VideoTranscriptData,
  paragraphs: MergedParagraph[],
): string {
  const header = [
    `# ${data.title}`,
    '',
    `- **Channel:** ${data.channelName || 'YouTube'}`,
    `- **URL:** ${data.videoUrl}`,
    `- **Language:** ${data.selectedLang}`,
    '',
    '## Transcript Notes',
    '',
  ].join('\n');

  const body = paragraphs
    .map((p) => {
      const ts = formatTimestamp(p.startSec);
      const link = `https://www.youtube.com/watch?v=${data.videoId}&t=${Math.floor(p.startSec)}s`;
      return `- **[${ts}](${link})** ${p.text}`;
    })
    .join('\n\n');

  return header + body;
}

export function toAiPrompt(
  data: VideoTranscriptData,
  paragraphs: MergedParagraph[],
  template: 'summary' | 'steps' | 'quotes',
): string {
  const transcriptText = paragraphs
    .map((p) => `[${formatTimestamp(p.startSec)}] ${p.text}`)
    .join('\n');

  const instruction =
    template === 'steps'
      ? 'Extract a clear, actionable step-by-step checklist with timestamps from this video transcript.'
      : template === 'quotes'
        ? 'Extract the 5 most insightful key takeaways and memorable quotes with timestamps from this video transcript.'
        : 'Summarize this YouTube video into: 1) TL;DR (2 sentences), 2) Key Sections with timestamps, 3) Actionable Takeaways.';

  return `${instruction}\n\nVideo: ${data.title} (${data.videoUrl})\n\nTranscript:\n${transcriptText}`;
}

export function toSrt(segments: TranscriptSegment[]): string {
  return segments
    .map((seg, idx) => {
      const start = formatSrtTime(seg.startSec);
      const end = formatSrtTime(seg.startSec + Math.max(seg.durationSec, 1));
      return `${idx + 1}\n${start} --> ${end}\n${seg.text.trim()}`;
    })
    .join('\n\n');
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(title: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]/g, '')
    .trim()
    .slice(0, 48);
  return cleaned || 'tubenotes-transcript';
}
