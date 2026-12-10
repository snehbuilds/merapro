import { env, pipeline, type ProgressInfo } from "@huggingface/transformers";
import type { CaptionWorkerMessage, CaptionWorkerRequest, SpokenLanguage, TimedCaptionText } from "./generate-bilingual-captions";

const worker = globalThis as unknown as {
  onmessage: ((event: MessageEvent<CaptionWorkerRequest>) => void) | null;
  postMessage: (message: CaptionWorkerMessage) => void;
};

env.allowLocalModels = false;
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
}

function status(message: string) {
  worker.postMessage({ type: "status", message });
}

function reportModelDownload(name: string, byteSize: number) {
  const files = new Map<string, number>();
  let previousPercent = -1;
  return (event: ProgressInfo) => {
    if (event.status !== "progress" || !event.file.endsWith(".onnx")) return;
    files.set(event.file, event.loaded);
    const bytes = [...files.values()].reduce((sum, loaded) => sum + loaded, 0);
    const percent = Math.min(99, Math.round(bytes * 100 / byteSize));
    if (percent === previousPercent) return;
    previousPercent = percent;
    status(`Downloading the ${name} model (${percent}%)…`);
  };
}

async function recognizeToEnglish(samples: Float32Array, language: SpokenLanguage) {
  status("Preparing the speech model…");
  const whisper = await pipeline("automatic-speech-recognition", "Xenova/whisper-base", {
    device: "wasm",
    dtype: "q8",
    revision: "64da57285918e20ea79ea5c88eed7197933abaa8",
    progress_callback: reportModelDownload("speech", 76_908_389),
  });
  try {
    status("Transcribing the video audio…");
    const result = await whisper(samples, {
      language,
      task: "translate",
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 4,
    });
    const output = Array.isArray(result) ? result[0] : result;
    const duration = samples.length / 16000;
    return (output?.chunks ?? []).flatMap(({ text, timestamp: [start, end] }) => {
      const trimmed = text.trim();
      const from = Math.max(0, start ?? 0);
      const to = Math.min(duration, end ?? duration);
      return trimmed && to > from ? [{ text: trimmed, start: from, end: to }] : [];
    });
  } finally {
    await whisper.dispose();
  }
}

async function translateTracks(cues: TimedCaptionText[]) {
  status("Preparing the translation model…");
  const translate = await pipeline("translation", "Xenova/m2m100_418M", {
    device: "wasm",
    dtype: "q8",
    revision: "9c374f0b7aca709787cea97b047bfbbd1559d177",
    progress_callback: reportModelDownload("translation", 631_990_000),
  });
  try {
    async function translateCue(cue: TimedCaptionText, target: "hi" | "bn") {
      const options = { src_lang: "en", tgt_lang: target, num_beams: 2, max_new_tokens: 128 };
      // Transformers.js 3 accepts partial options with language IDs, but its declaration requires the full config.
      const results = await translate(cue.text, options as unknown as Parameters<typeof translate>[1]);
      const result = results.flat()[0]?.translation_text?.trim();
      if (!result) throw new Error("Empty translation");
      return { ...cue, text: result };
    }

    const hindi: TimedCaptionText[] = [];
    const bangla: TimedCaptionText[] = [];
    for (const [index, cue] of cues.entries()) {
      status(`Translating caption ${index + 1} of ${cues.length}…`);
      hindi.push(await translateCue(cue, "hi"));
      bangla.push(await translateCue(cue, "bn"));
    }
    return { hindi, bangla };
  } finally {
    await translate.dispose();
  }
}

worker.onmessage = async ({ data: { samples, language } }) => {
  try {
    const cues = await recognizeToEnglish(samples, language);
    if (!cues.length) {
      worker.postMessage({ type: "error", message: "The speech model didn’t find any captionable speech. Check the spoken language or try another clip." });
      return;
    }
    const tracks = await translateTracks(cues);
    worker.postMessage({ type: "done", ...tracks });
  } catch (error) {
    console.error("Local caption generation failed.", error);
    worker.postMessage({ type: "error", message: "The caption models couldn’t load or run. Check your connection and available memory, then try again." });
  }
};
