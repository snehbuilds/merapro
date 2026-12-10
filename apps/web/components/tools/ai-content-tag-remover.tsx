"use client";
/* Blob previews are intentionally unoptimized and never sent to Next's image loader. */
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, RotateCcw, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_BYTES = 25 * 1024 * 1024;
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);

function cleanName(name: string, type: string) {
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const base = name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "image";
  return `${base}-clean.${ext}`;
}

export function AiContentTagRemover() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: "" });

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choose(next: File | undefined) {
    if (!next) return;
    if (!ACCEPTED.has(next.type)) { setStatus({ text: "Choose a JPEG, PNG, or WebP image.", error: true }); return; }
    if (next.size > MAX_BYTES) { setStatus({ text: "Choose an image under 25 MB.", error: true }); return; }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next); setPreview(URL.createObjectURL(next)); setStatus({ text: "Image ready. Export a clean copy when you’re ready." });
  }

  async function removeTags() {
    if (!file || busy) return;
    setBusy(true); setStatus({ text: "Removing embedded metadata…" });
    try {
      const source = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = source.width; canvas.height = source.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      if (file.type === "image/jpeg") { context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height); }
      context.drawImage(source, 0, 0); source.close();
      const outputType = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Export failed. Try another image.")), outputType, 0.92));
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = cleanName(file.name, outputType); anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus({ text: "Done. Your clean copy has been downloaded." });
    } catch (error) { setStatus({ text: error instanceof Error ? error.message : "Export failed.", error: true }); }
    finally { setBusy(false); }
  }

  return (
    <main className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323]">
      <section className="mx-auto max-w-6xl px-5 pb-8 pt-12 sm:px-8 sm:pt-20">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#a51d35]">Sparlby tool · New · Free</p>
          <h1 className="mt-3 font-display text-5xl font-bold leading-[0.98] tracking-[-0.06em] sm:text-7xl">AI content tag remover<span className="text-[#a51d35]">.</span></h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-[#5a4f4f]">Export a fresh image copy with embedded EXIF, XMP, and software metadata stripped. Everything runs locally in your browser; your image is never uploaded.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-5 px-5 pb-14 sm:px-8 lg:grid-cols-[1.1fr_.9fr]">
        <div className="rounded-3xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_16px_45px_rgba(90,45,45,.07)] sm:p-7">
          <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-semibold">1. Choose an image</h2><span className="rounded-full bg-[#f9e4df] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#701024]">On-device</span></div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => choose(event.target.files?.[0])} />
          {preview ? <div className="mt-5 overflow-hidden rounded-2xl border border-[#e5dac8] bg-[#f4ece0]"><img src={preview} alt="Selected image preview" className="max-h-[420px] w-full object-contain" /><div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5dac8] bg-[#fffcf7] px-4 py-3 text-sm text-[#5a4f4f]"><span className="min-w-0 break-all">{file?.name}</span><Button size="sm" variant="ghost" onClick={() => inputRef.current?.click()}><RotateCcw className="mr-1.5 size-4" />Replace</Button></div></div> : <button type="button" onClick={() => inputRef.current?.click()} className="mt-5 flex min-h-[290px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#edab9e] bg-gradient-to-br from-[#fffcf7] to-[#f9e4df] px-6 text-center transition hover:bg-[#f9e4df]"><Upload className="size-10 text-[#a51d35]" /><strong className="mt-4 text-lg">Choose a photo</strong><span className="mt-2 text-sm text-[#5a4f4f]">JPEG, PNG, or WebP · up to 25 MB</span></button>}
        </div>
        <div className="rounded-3xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_16px_45px_rgba(90,45,45,.07)] sm:p-7"><h2 className="font-display text-2xl font-semibold">2. Export clean copy</h2><div className="mt-6 rounded-2xl bg-[#f9e4df] p-5"><ShieldCheck className="size-7 text-[#a51d35]" /><p className="mt-3 font-semibold">Private by design</p><p className="mt-1 text-sm leading-6 text-[#5a4f4f]">The original stays on your device. Canvas re-encoding creates a new file without common embedded metadata.</p></div><Button className="mt-5 h-12 w-full bg-[#a51d35] text-white hover:bg-[#701024]" disabled={!file || busy} onClick={() => void removeTags()}><Download className="mr-2 size-4" />{busy ? "Preparing…" : "Download clean image"}</Button>{status.text ? <p role="status" className={`mt-3 text-sm ${status.error ? "text-[#9b361d]" : "text-[#a51d35]"}`}>{status.text}</p> : null}</div>
      </section>
      <aside className="mx-auto mb-10 flex max-w-6xl gap-3 px-5 text-sm leading-6 text-[#5a4f4f] sm:px-8"><ImageIcon className="mt-1 size-5 shrink-0 text-[#a51d35]" /><p><strong className="text-[#292323]">Important:</strong> this removes embedded file metadata only. It cannot remove a platform’s AI label, alter provenance records, or guarantee how Facebook, Instagram, YouTube, or another service classifies content.</p></aside>
    </main>
  );
}
