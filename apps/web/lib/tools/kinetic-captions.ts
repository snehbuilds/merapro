export type CaptionCue = { start: number; end: number; words: string[] };
export type CaptionStyle = "highlight" | "pop" | "word";
export type CaptionDesign = { style: CaptionStyle; accent: string };
export type CaptionTracks = { primary: CaptionCue[]; secondary?: CaptionCue[] };
export const SECONDARY_CAPTION_ACCENT = "#9ef2c7";

type ParsedCaptionTrack = { cues: CaptionCue[]; lines?: string[][]; error?: string };
type CaptionLane = { center: number; height: number; preferSingleLine?: boolean };

const TIMESTAMP = "(\\d{2,}):([0-5]\\d):([0-5]\\d)[,.](\\d{3})";
const SRT_TIME = new RegExp(`^${TIMESTAMP}\\s*-->\\s*${TIMESTAMP}(?:\\s+.*)?$`);

function seconds(parts: string[]) {
  const [hours = 0, minutes = 0, seconds = 0, milliseconds = 0] = parts.map(Number);
  return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
}

export function parseSrt(source: string): CaptionCue[] {
  const blocks = source.replace(/^\uFEFF/, "").trim().split(/\r?\n[ \t]*\r?\n/);
  return blocks.map((block, index) => {
    const lines = block.split(/\r?\n/);
    if (/^\d+$/.test(lines[0]?.trim() ?? "")) lines.shift();
    const time = lines.shift()?.trim().match(SRT_TIME);
    const words = lines.join(" ").replace(/<\/?(?:b|i|u|font)\b[^>]*>/gi, "").trim().split(/\s+/).filter(Boolean);
    if (!time || !words.length) throw new Error(`Check the text and timestamps in subtitle ${index + 1}.`);
    const start = seconds(time.slice(1, 5));
    const end = seconds(time.slice(5, 9));
    if (end <= start) throw new Error(`Subtitle ${index + 1} must end after it starts.`);
    return { start, end, words };
  }).sort((a, b) => a.start - b.start);
}

export function timePlainText(source: string, duration: number): CaptionCue[] {
  const groups = captionLines(source).flatMap(words => {
    const groups: string[][] = [];
    for (let index = 0; index < words.length; index += 6) groups.push(words.slice(index, index + 6));
    return groups;
  });
  const total = groups.reduce((sum, words) => sum + words.length, 0);
  let elapsed = 0;
  return groups.map(words => {
    const start = elapsed / total * duration;
    elapsed += words.length;
    return { start, end: elapsed / total * duration, words };
  });
}

function captionLines(source: string) {
  return source.split(/\r?\n/).map(line => line.trim().split(/\s+/).filter(Boolean)).filter(words => words.length);
}

export function parseCaptionTrack(text: string, isSrt: boolean, duration: number): ParsedCaptionTrack {
  if (!text.trim()) return { cues: [] };
  try {
    if (!isSrt) return { cues: timePlainText(text, duration), lines: captionLines(text) };
    const cues = parseSrt(text);
    if (duration > 0 && !cues.some(cue => cue.start < duration)) {
      return { cues: [], error: "Your subtitles start after this video ends. Adjust the timestamps or choose another clip." };
    }
    return { cues };
  } catch (error) {
    return { cues: [], error: error instanceof Error ? error.message : "Check your subtitle file." };
  }
}

export function alignBilingualTracks(
  primary: ParsedCaptionTrack,
  secondary: ParsedCaptionTrack,
  duration: number,
): CaptionTracks | null {
  if (!primary.lines && !secondary.lines) return { primary: primary.cues, secondary: secondary.cues };
  const upper = primary.lines ?? primary.cues.map(cue => cue.words);
  const lower = secondary.lines ?? secondary.cues.map(cue => cue.words);
  if (upper.length !== lower.length) return null;

  // A timed track supplies the cue times for its pasted translation. Two pasted tracks share a timeline.
  const timings = !primary.lines ? primary.cues : !secondary.lines ? secondary.cues :
    upper.map((words, index) => ({ start: index * duration / upper.length, end: (index + 1) * duration / upper.length, words }));
  return {
    primary: primary.lines ? timings.map((cue, index) => ({ ...cue, words: upper[index] ?? [] })) : primary.cues,
    secondary: secondary.lines ? timings.map((cue, index) => ({ ...cue, words: lower[index] ?? [] })) : secondary.cues,
  };
}

export function drawCaptions(
  context: CanvasRenderingContext2D,
  tracks: CaptionTracks,
  time: number,
  design: CaptionDesign,
  reduceMotion = false,
) {
  const { width, height } = context.canvas;
  const center = height * 0.79;
  if (!tracks.secondary) {
    drawCaption(context, tracks.primary, time, design, reduceMotion, { center, height: height * 0.68 });
    return;
  }

  // Keep each language in its own lane, including when only one cue is active.
  const spacing = Math.min(width, height) * 0.105;
  const laneHeight = spacing * 0.88;
  drawCaption(context, tracks.primary, time, design, reduceMotion, {
    center: center - spacing / 2, height: laneHeight, preferSingleLine: true,
  });
  drawCaption(context, tracks.secondary, time, { ...design, accent: SECONDARY_CAPTION_ACCENT }, reduceMotion, {
    center: center + spacing / 2, height: laneHeight, preferSingleLine: true,
  });
}

function drawCaption(
  context: CanvasRenderingContext2D,
  cues: CaptionCue[],
  time: number,
  design: CaptionDesign,
  reduceMotion: boolean,
  lane: CaptionLane,
) {
  const cue = cues.findLast(({ start, end }) => time >= start && time < end);
  if (!cue) return;

  const { width, height } = context.canvas;
  const currentWord = Math.min(cue.words.length - 1, Math.floor(cue.words.length * (time - cue.start) / (cue.end - cue.start)));
  const words = design.style === "word" ? cue.words.slice(currentWord, currentWord + 1) : cue.words;
  let fontSize = Math.min(width, height) * 0.066;
  const maxWidth = width * 0.86;
  let line: { words: string[]; width: number } = { words: [], width: 0 };
  const lines = [line];

  context.save();
  context.font = `bold ${fontSize}px Arial, sans-serif`;
  if (lane.preferSingleLine) {
    const space = context.measureText(" ").width;
    const unwrappedWidth = words.reduce((total, word) => total + context.measureText(word).width, 0) + space * (words.length - 1);
    if (unwrappedWidth > maxWidth) {
      fontSize *= Math.max(0.76, 0.99 * maxWidth / unwrappedWidth);
      context.font = `bold ${fontSize}px Arial, sans-serif`;
    }
  }
  const lineHeight = fontSize * 1.22;
  context.textAlign = "left";
  context.textBaseline = "middle";
  const gap = context.measureText(" ").width;

  for (const word of words) {
    const wordWidth = context.measureText(word).width;
    if (line.words.length && line.width + gap + wordWidth > maxWidth) {
      line = { words: [], width: 0 };
      lines.push(line);
    }
    line.width += (line.words.length ? gap : 0) + wordWidth;
    line.words.push(word);
  }

  const progress = Math.min(1, (time - cue.start) / 0.24);
  const pop = design.style === "pop" && !reduceMotion ? 1 - (1 - progress) ** 3 * 0.24 : 1;
  const fit = Math.min(1, maxWidth / Math.max(...lines.map(line => line.width)), lane.height / (lineHeight * lines.length));
  context.translate(width / 2, lane.center);
  context.scale(pop * fit, pop * fit);
  context.lineWidth = fontSize * 0.105;
  context.lineJoin = "round";
  context.strokeStyle = "#160f19";
  context.shadowColor = "#160f1999";
  context.shadowBlur = fontSize * 0.13;

  let wordIndex = 0;
  lines.forEach((line, row) => {
    let x = -line.width / 2;
    const y = (row - (lines.length - 1) / 2) * lineHeight;
    for (const word of line.words) {
      const highlight = design.style === "word" || (design.style === "highlight" && wordIndex === currentWord);
      context.fillStyle = highlight ? design.accent : "#ffffff";
      context.strokeText(word, x, y);
      context.fillText(word, x, y);
      x += context.measureText(word).width + gap;
      wordIndex++;
    }
  });
  context.restore();
}
