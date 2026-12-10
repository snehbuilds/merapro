import { drawCaptions, type CaptionTracks, type CaptionDesign } from "./kinetic-captions";

function waitForMedia(element: HTMLVideoElement, event: "loadeddata" | "ended", signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const listeners = new AbortController();
    const complete = (error?: unknown) => {
      listeners.abort();
      signal.removeEventListener("abort", cancel);
      if (error) reject(error);
      else resolve();
    };
    const cancel = () => complete(signal.reason);
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener("abort", cancel, { once: true });
    element.addEventListener(event, () => complete(), { signal: listeners.signal });
    element.addEventListener("error", () => complete(new Error("The browser could not read this video.")), { signal: listeners.signal });
  });
}

export async function exportCaptionedVideo({
  url, tracks, design, signal, onProgress,
}: {
  url: string;
  tracks: CaptionTracks;
  design: CaptionDesign;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}) {
  if (!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream || !globalThis.AudioContext) {
    throw new Error("Video export is unavailable in this browser. Try Chrome, Edge, or Safari.");
  }

  const video = document.createElement("video");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The browser could not prepare the export.");
  video.playsInline = true;
  video.preload = "auto";

  const audio = new AudioContext();
  const destination = audio.createMediaStreamDestination();
  const source = audio.createMediaElementSource(video);
  source.connect(destination);
  let videoStream: MediaStream | undefined;
  let recorder: MediaRecorder | undefined;
  let frame = 0;

  try {
    const audioReady = audio.resume();
    const mediaReady = waitForMedia(video, "loadeddata", signal);
    video.src = url;
    await Promise.all([audioReady, mediaReady]);
    signal.throwIfAborted();

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const draw = () => {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      drawCaptions(context, tracks, video.currentTime, design);
    };
    draw();
    videoStream = canvas.captureStream(30);
    const stream = new MediaStream([...videoStream.getVideoTracks(), ...destination.stream.getAudioTracks()]);
    const mimeType = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("This browser could not find a supported video format.");
    const recording = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    recorder = recording;
    const chunks: Blob[] = [];
    const result = new Promise<Blob>((resolve, reject) => {
      recording.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recording.onstop = () => resolve(new Blob(chunks, { type: recording.mimeType || mimeType }));
      recording.onerror = () => reject(new Error("Video encoding failed. Try closing other tabs and exporting again."));
    });
    const exportLifetime = new AbortController();
    const cancel = () => exportLifetime.abort(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
    let percent = -1;
    const tick = () => {
      draw();
      const next = Math.min(99, Math.floor(100 * video.currentTime / video.duration));
      if (next !== percent) { percent = next; onProgress(next); }
      frame = requestAnimationFrame(tick);
    };

    try {
      const playback = waitForMedia(video, "ended", exportLifetime.signal).then(() => recording.stop());
      await Promise.all([
        playback,
        result,
        (async () => {
          recording.start(250);
          frame = requestAnimationFrame(tick);
          await video.play();
        })(),
      ]);
      signal.throwIfAborted();
      const blob = await result;
      if (!blob.size) throw new Error("The browser produced an empty video. Try exporting again.");
      return blob;
    } finally {
      exportLifetime.abort();
      signal.removeEventListener("abort", cancel);
    }
  } finally {
    cancelAnimationFrame(frame);
    video.pause();
    if (recorder && recorder.state !== "inactive") recorder.stop();
    video.removeAttribute("src");
    video.load();
    videoStream?.getTracks().forEach(track => track.stop());
    destination.stream.getTracks().forEach(track => track.stop());
    await audio.close();
  }
}
