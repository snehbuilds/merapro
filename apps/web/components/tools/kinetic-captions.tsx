"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Captions, Download, FileVideo, Pause, Play, Sparkles, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  alignBilingualTracks, drawCaptions, parseCaptionTrack, parseSrt, SECONDARY_CAPTION_ACCENT,
  type CaptionStyle, type CaptionTracks,
} from "@/lib/tools/kinetic-captions";
import { exportCaptionedVideo } from "@/lib/tools/export-captioned-video";
import { generateBilingualCaptions, type SpokenLanguage } from "@/lib/tools/generate-bilingual-captions";

const STYLES: { value: CaptionStyle; label: string }[] = [
  { value: "highlight", label: "Highlight" },
  { value: "pop", label: "Pop in" },
  { value: "word", label: "One word" },
];

const COLORS = [
  { label: "Gold", value: "#ffdb72" },
  { label: "Mint", value: SECONDARY_CAPTION_ACCENT },
  { label: "Pink", value: "#ffadce" },
  { label: "White", value: "#ffffff" },
];

function formatTime(value: number) {
  const seconds = Math.floor(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

type CaptionDraft = { text: string; isSrt: boolean };
const EMPTY_CAPTION_DRAFT: CaptionDraft = { text: "", isSrt: false };

function CaptionInput({ id, language, draft, parsed, onChange, onError }: {
  id: string;
  language?: string;
  draft: CaptionDraft;
  parsed: ReturnType<typeof parseCaptionTrack>;
  onChange: (draft: CaptionDraft) => void;
  onError: (message: string) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const edit = useRef(0);

  async function importSubtitles(file: File | undefined) {
    if (!file) return;
    const revision = ++edit.current;
    try {
      const text = await file.text();
      if (revision !== edit.current) return;
      parseSrt(text);
      onChange({ text, isSrt: true });
    } catch (error) {
      if (revision !== edit.current) return;
      const message = error instanceof Error ? error.message : "This subtitle file could not be read.";
      onError(language ? `${language}: ${message}` : message);
    }
  }

  const hint = draft.isSrt
    ? `${parsed.cues.length} timed subtitle${parsed.cues.length === 1 ? "" : "s"}`
    : language ? "One caption per line." : "Text is spaced across the clip. Import SRT for exact cue timing.";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="font-display text-xl font-bold">{language ? `${language} captions` : "Caption text"}</label>
        <Button size="sm" variant="outline" aria-label={language ? `Import ${language} SRT` : undefined}
          onClick={() => fileInput.current?.click()}>Import SRT</Button>
        <input ref={fileInput} type="file" accept=".srt,application/x-subrip" hidden
          onChange={event => { void importSubtitles(event.target.files?.[0]); event.target.value = ""; }} />
      </div>
      <textarea id={id} value={draft.text} rows={language ? 3 : 5} aria-describedby={`${id}-help`}
        aria-invalid={Boolean(parsed.error)}
        onChange={event => {
          edit.current++;
          const text = event.target.value;
          onChange({ text, isSrt: text.includes("-->") });
        }}
        placeholder={language ? `Paste ${language} caption text.` : "Type or paste the words you want to caption."}
        className="mt-3 w-full resize-y rounded-lg border border-[#d9cdbc] bg-white p-3 text-sm leading-6 outline-none focus:border-[#a51d35] focus:ring-1 focus:ring-[#a51d35]" />
      <p id={`${id}-help`} className={`mt-1 text-sm ${parsed.error ? "text-[#a51d35]" : "text-[#5a4f4f]"}`}>
        {parsed.error ?? hint}
      </p>
    </div>
  );
}

export function KineticCaptions() {
  const videoInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const exportController = useRef<AbortController | null>(null);
  const generationController = useRef<AbortController | null>(null);
  const [source, setSource] = useState<{ file: File; url: string } | null>(null);
  const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bilingual, setBilingual] = useState(false);
  const [spokenLanguage, setSpokenLanguage] = useState<SpokenLanguage>("hi");
  const [primary, setPrimary] = useState(EMPTY_CAPTION_DRAFT);
  const [secondary, setSecondary] = useState(EMPTY_CAPTION_DRAFT);
  const [style, setStyle] = useState<CaptionStyle>("highlight");
  const [accent, setAccent] = useState("#ffdb72");
  const [progress, setProgress] = useState<number | null>(null);
  const [generationStatus, setGenerationStatus] = useState<string | null>(null);
  const [generationFeedback, setGenerationFeedback] = useState("");
  const [message, setMessage] = useState("");
  const busy = progress !== null || generationStatus !== null;

  const upper = useMemo(() => parseCaptionTrack(primary.text, primary.isSrt, duration), [primary, duration]);
  const lower = useMemo(() => parseCaptionTrack(secondary.text, secondary.isSrt, duration), [secondary, duration]);
  const bothReady = upper.cues.length > 0 && lower.cues.length > 0;
  const aligned = useMemo(() => bilingual && bothReady ? alignBilingualTracks(upper, lower, duration) : null,
    [bilingual, bothReady, upper, lower, duration]);
  const tracks = useMemo<CaptionTracks>(() => aligned ?? { primary: upper.cues, secondary: bilingual ? lower.cues : undefined },
    [aligned, bilingual, upper, lower]);
  const ready = duration > 0 && (bilingual ? Boolean(aligned) : upper.cues.length > 0);

  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);
  useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);
  useEffect(() => () => { exportController.current?.abort(); }, []);
  useEffect(() => () => { generationController.current?.abort(); }, []);

  const paint = useCallback(() => {
    const media = video.current;
    const surface = canvas.current;
    if (!media || !surface || media.readyState < 2) return;
    const scale = Math.min(1, 960 / Math.max(media.videoWidth, media.videoHeight));
    const width = Math.round(media.videoWidth * scale);
    const height = Math.round(media.videoHeight * scale);
    if (surface.width !== width) surface.width = width;
    if (surface.height !== height) surface.height = height;
    const context = surface.getContext("2d");
    if (!context) return;
    context.drawImage(media, 0, 0, width, height);
    drawCaptions(context, tracks, media.currentTime, { style, accent }, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [tracks, style, accent]);

  useEffect(() => {
    let frame = requestAnimationFrame(function draw() {
      paint();
      if (playing) frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [paint, playing]);

  function chooseVideo(file: File | undefined) {
    if (!file || busy) return;
    if (!file.type.startsWith("video/") && !/\.(mp4|webm|mov|m4v)$/i.test(file.name)) {
      setMessage("Choose an MP4, WebM, or MOV video.");
      return;
    }
    video.current?.pause();
    setDuration(0);
    setTime(0);
    setSource({ file, url: URL.createObjectURL(file) });
    setDownload(null);
    setMessage("");
    setGenerationFeedback("");
  }

  function clearExport() {
    setDownload(null);
    setMessage("");
    setGenerationFeedback("");
  }

  function togglePlayback() {
    const media = video.current;
    if (!media) return;
    if (media.paused) void media.play().catch(() => setMessage("The video could not play. Try opening another file."));
    else media.pause();
  }

  async function generateFromAudio() {
    if (!source || !duration || exportController.current || generationController.current) return;
    video.current?.pause();
    const controller = new AbortController();
    generationController.current = controller;
    setMessage("");
    setGenerationFeedback("");
    setGenerationStatus("Preparing automatic captions…");
    try {
      const captions = await generateBilingualCaptions(source.file, spokenLanguage, controller.signal, setGenerationStatus);
      controller.signal.throwIfAborted();
      setPrimary({ text: captions.hindi, isSrt: true });
      setSecondary({ text: captions.bangla, isSrt: true });
      setDownload(null);
      setGenerationFeedback("Hindi and Bangla drafts are ready. Review the text and timing before exporting.");
    } catch (error) {
      setGenerationFeedback(controller.signal.aborted ? "Caption generation cancelled." : error instanceof Error ? error.message : "Caption generation failed.");
    } finally {
      generationController.current = null;
      setGenerationStatus(null);
    }
  }

  async function saveVideo() {
    if (!source || !ready || exportController.current || generationController.current) return;
    video.current?.pause();
    const controller = new AbortController();
    exportController.current = controller;
    setDownload(null);
    setMessage("");
    setProgress(0);
    try {
      const blob = await exportCaptionedVideo({
        url: source.url, tracks, design: { style, accent },
        signal: controller.signal, onProgress: setProgress,
      });
      const extension = blob.type.startsWith("video/mp4") ? "mp4" : "webm";
      const name = `${source.file.name.replace(/\.[^.]+$/, "")}-captioned.${extension}`;
      setDownload({ url: URL.createObjectURL(blob), name });
      setMessage("Your captioned video is ready.");
    } catch (error) {
      setMessage(controller.signal.aborted ? "Export cancelled." : error instanceof Error ? error.message : "Video export failed.");
    } finally {
      exportController.current = null;
      setProgress(null);
    }
  }

  return (
    <main className="sparlby-landing bg-[#f8f1e5] text-[#292323]">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <h1 className="font-display text-5xl font-bold leading-none tracking-[-0.055em] sm:text-7xl">Kinetic captions</h1>
        <p className="mt-4 max-w-xl text-base text-[#5a4f4f] sm:text-lg">Animate captions on your video. Preview and export in your browser.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section aria-label="Video preview" className="overflow-hidden rounded-2xl border border-[#41313d] bg-[#221820] text-white">
            <input ref={videoInput} type="file" accept="video/*,.mov,.m4v" hidden
              onChange={event => { chooseVideo(event.target.files?.[0]); event.target.value = ""; }} />
            <video ref={video} src={source?.url} playsInline preload="auto" className="hidden"
              onLoadedData={event => {
                const media = event.currentTarget;
                if (!Number.isFinite(media.duration) || !media.duration || !media.videoWidth) {
                  setMessage("Choose a video with a readable duration and picture.");
                  return;
                }
                setDuration(media.duration);
                paint();
              }}
              onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
              onSeeked={paint} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              onError={() => { setDuration(0); setMessage("This video couldn’t be opened. Try an MP4 or WebM file."); }} />

            {duration > 0 ? (
              <div className="flex min-h-44 items-center justify-center bg-[#160f19]">
                <canvas ref={canvas} aria-label="Captioned video preview" className="block h-auto max-h-[58vh] max-w-full object-contain" />
              </div>
            ) : (
              <button type="button" onClick={() => videoInput.current?.click()}
                className="flex min-h-64 w-full flex-col items-center justify-center gap-6 px-6 py-10 text-center hover:bg-[#2d202b] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#ffdb72] sm:min-h-80">
                <span aria-hidden="true" className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
                  Make <span style={{ color: style === "pop" ? "#fff" : accent }}>words</span> move.
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#756172] px-5 py-2 text-sm font-semibold">
                  <Upload aria-hidden="true" className="size-4" /> {source ? "Choose another video" : "Choose a video"}
                </span>
              </button>
            )}

            {source && duration > 0 && (
              <div className="border-t border-[#41313d] px-4 py-3">
                <div className="flex items-center gap-3">
                  <Button aria-label={playing ? "Pause preview" : "Play preview"} size="icon" variant="ghost"
                    disabled={busy} onClick={togglePlayback} className="text-white hover:bg-white/10">
                    {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                  </Button>
                  <input aria-label="Video position" type="range" min={0} max={duration} step={0.01} value={time}
                    disabled={busy} onChange={event => { if (video.current) video.current.currentTime = Number(event.target.value); setTime(Number(event.target.value)); }}
                    className="min-w-0 flex-1 accent-[#ffdb72]" />
                  <span className="font-mono text-xs text-[#e4d2e2]">{formatTime(time)} / {formatTime(duration)}</span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-sm text-[#e4d2e2]">
                  <FileVideo aria-hidden="true" className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{source.file.name}</span>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => videoInput.current?.click()}
                    className="text-white hover:bg-white/10">Replace video</Button>
                </div>
              </div>
            )}
          </section>

          <section aria-label="Caption settings" className="rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-5 sm:p-6">
            <fieldset disabled={busy} className="mb-5">
              <legend className="text-sm font-semibold">Caption layout</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant={bilingual ? "outline" : "primary"} aria-pressed={!bilingual}
                  onClick={() => { setBilingual(false); clearExport(); }}>Single language</Button>
                <Button variant={bilingual ? "primary" : "outline"} aria-pressed={bilingual}
                  onClick={() => { setBilingual(true); clearExport(); }}>Bilingual</Button>
              </div>
              {bilingual && <p className="mt-2 text-sm text-[#5a4f4f]">Hindi appears above Bangla. Paste matching lines or import an SRT for each language.</p>}
            </fieldset>
            {bilingual && (
              <div className="mb-5 rounded-lg border border-[#e5dac8] bg-[#f8f1e5] p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm font-semibold">
                    Spoken language
                    <select value={spokenLanguage} disabled={busy}
                      onChange={event => { setSpokenLanguage(event.target.value as SpokenLanguage); setGenerationFeedback(""); }}
                      className="h-8 rounded-md border border-[#d9cdbc] bg-white px-2 text-sm font-normal">
                      <option value="hi">Hindi</option>
                      <option value="bn">Bangla</option>
                      <option value="en">English</option>
                    </select>
                  </label>
                  {generationStatus ? (
                    <Button variant="outline" onClick={() => generationController.current?.abort()}>Cancel generation</Button>
                  ) : (
                    <Button variant="outline" disabled={!duration || busy} onClick={() => void generateFromAudio()}>
                      <Sparkles className="size-4" /> Generate from audio
                    </Button>
                  )}
                </div>
                <p className="mt-2 text-sm text-[#5a4f4f]">Runs on this device. The first run downloads about 750 MB of models.</p>
                <p role="status" className="mt-1 text-sm text-[#5a4f4f]">
                  {generationStatus ?? (generationFeedback || ((primary.text || secondary.text) ? "Generating replaces the current drafts." : ""))}
                </p>
              </div>
            )}
            <fieldset disabled={busy} className="min-w-0">
              <CaptionInput id="caption-text" language={bilingual ? "Hindi" : undefined} draft={primary} parsed={upper}
                onChange={draft => { setPrimary(draft); clearExport(); }} onError={setMessage} />
              {bilingual && (
                <div className="mt-4 border-t border-[#e5dac8] pt-4">
                  <CaptionInput id="secondary-caption-text" language="Bangla" draft={secondary} parsed={lower}
                    onChange={draft => { setSecondary(draft); clearExport(); }} onError={setMessage} />
                  {bothReady && !aligned && (
                    <p role="status" className="mt-2 text-sm text-[#a51d35]">Enter one matching line for each caption in the other language.</p>
                  )}
                </div>
              )}

              <fieldset className="mt-5">
                <legend className="text-sm font-semibold">Animation</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {STYLES.map(option => (
                    <Button key={option.value} variant={option.value === style ? "primary" : "outline"}
                      aria-pressed={option.value === style}
                      onClick={() => { setStyle(option.value); clearExport(); }}>{option.label}</Button>
                  ))}
                </div>
              </fieldset>

              {style !== "pop" && (
                <fieldset className="mt-5">
                  <legend className="text-sm font-semibold">{bilingual ? "Hindi highlight color" : "Highlight color"}</legend>
                  <div className="mt-2 flex gap-2">
                    {COLORS.map(color => (
                      <button key={color.value} type="button" aria-label={color.label} aria-pressed={accent === color.value}
                        onClick={() => { setAccent(color.value); clearExport(); }}
                        className="size-9 rounded-full border border-[#b8a898] aria-pressed:border-2 aria-pressed:border-[#292323] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a51d35]"
                        style={{ backgroundColor: color.value }} />
                    ))}
                  </div>
                </fieldset>
              )}
            </fieldset>

            <div className="mt-6 border-t border-[#e5dac8] pt-5">
              {progress !== null ? (
                <div className="flex flex-wrap items-center gap-3">
                  <progress aria-label="Export progress" value={progress} max={100} className="min-w-28 flex-1 accent-[#a51d35]" />
                  <span className="font-mono text-xs">{progress}%</span>
                  <Button variant="outline" onClick={() => exportController.current?.abort()}>Cancel</Button>
                </div>
              ) : download && !busy ? (
                <Button asChild variant="primary" size="lg">
                  <a href={download.url} download={download.name}><Download className="size-4" /> Download video</a>
                </Button>
              ) : (
                <Button variant="primary" size="lg" disabled={!ready || busy} onClick={() => void saveVideo()}>
                  <Captions className="size-4" /> Export captioned video
                </Button>
              )}
              <p role="status" className="mt-3 text-sm text-[#5a4f4f]">
                {progress !== null ? "Keep this tab in front while your video exports." : message || "Your files stay on this device."}
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
