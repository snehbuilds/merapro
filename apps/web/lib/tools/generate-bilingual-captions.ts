export type SpokenLanguage = "en" | "hi" | "bn";
export type TimedCaptionText = { start: number; end: number; text: string };
export type CaptionWorkerRequest = { samples: Float32Array; language: SpokenLanguage };
type CaptionWorkerTracks = { hindi: TimedCaptionText[]; bangla: TimedCaptionText[] };
export type CaptionWorkerMessage =
  | { type: "status" | "error"; message: string }
  | ({ type: "done" } & CaptionWorkerTracks);

async function decodeAudio(file: File) {
  try {
    const context = new OfflineAudioContext(1, 1, 16000);
    const audio = await context.decodeAudioData(await file.arrayBuffer());
    const mono = new Float32Array(audio.length);
    for (let channel = 0; channel < audio.numberOfChannels; channel++) {
      const samples = audio.getChannelData(channel);
      for (let index = 0; index < samples.length; index++) {
        mono[index] = (mono[index] ?? 0) + (samples[index] ?? 0) / audio.numberOfChannels;
      }
    }
    if (!mono.some(sample => Math.abs(sample) > 0.001)) throw new Error("Silent audio");
    return mono;
  } catch {
    throw new Error("The browser could not read an audible track from this video. Try a video with sound in MP4 or WebM format.");
  }
}

function runCaptionWorker(request: CaptionWorkerRequest, signal: AbortSignal, onStatus: (message: string) => void) {
  signal.throwIfAborted();
  return new Promise<CaptionWorkerTracks>((resolve, reject) => {
    const worker = new Worker(new URL("./caption-speech.worker.ts", import.meta.url), { type: "module" });
    function cleanup() {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    }
    function cancel() {
      cleanup();
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = ({ data }: MessageEvent<CaptionWorkerMessage>) => {
      if (data.type === "status") {
        onStatus(data.message);
        return;
      }
      cleanup();
      if (data.type === "done") resolve({ hindi: data.hindi, bangla: data.bangla });
      else reject(new Error(data.message));
    };
    worker.onerror = () => {
      cleanup();
      reject(new Error("The browser could not start the caption models. Reload this page and try again."));
    };
    try {
      worker.postMessage(request, [request.samples.buffer]);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

function formatSrt(cues: TimedCaptionText[]) {
  function timestamp(time: number) {
    const milliseconds = Math.round(time * 1000);
    const h = Math.floor(milliseconds / 3_600_000);
    const m = Math.floor(milliseconds / 60_000) % 60;
    const s = Math.floor(milliseconds / 1000) % 60;
    return [h, m, s].map(value => String(value).padStart(2, "0")).join(":") + "," + String(milliseconds % 1000).padStart(3, "0");
  }
  return cues.map(({ start, end, text }, index) =>
    `${index + 1}\n${timestamp(start)} --> ${timestamp(end)}\n${text}`,
  ).join("\n\n");
}

export async function generateBilingualCaptions(
  file: File,
  language: SpokenLanguage,
  signal: AbortSignal,
  onStatus: (message: string) => void,
) {
  if (typeof OfflineAudioContext === "undefined" || typeof Worker === "undefined" || typeof WebAssembly === "undefined") {
    throw new Error("Automatic captions require a browser with Web Audio and WebAssembly support. You can still paste text or import an SRT.");
  }
  signal.throwIfAborted();
  onStatus("Reading the video audio…");
  const samples = await decodeAudio(file);
  const { hindi, bangla } = await runCaptionWorker({ samples, language }, signal, onStatus);
  return { hindi: formatSrt(hindi), bangla: formatSrt(bangla) };
}
