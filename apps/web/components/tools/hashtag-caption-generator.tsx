"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import { Clipboard, Copy, Hash, Image as ImageIcon, RefreshCw, Sparkles, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STOP_WORDS = new Set("a an and are as at be by for from in is it of on or that the this to was with your you our my we i about into over their they them very just more using use how what when where why".split(/\s+/));
const TOPIC_TAGS: Record<string, string[]> = {
  travel: ["travel", "wanderlust", "travelgram", "explore", "adventure"],
  food: ["foodie", "foodphotography", "instafood", "foodlover", "recipe"],
  fashion: ["fashion", "style", "ootd", "streetstyle", "fashioninspo"],
  business: ["business", "entrepreneur", "marketing", "smallbusiness", "creator"],
  fitness: ["fitness", "workout", "wellness", "fitfam", "healthylifestyle"],
  beauty: ["beauty", "skincare", "makeup", "selfcare", "beautytips"],
  nature: ["nature", "naturephotography", "outdoors", "landscape", "earth"],
  art: ["art", "artist", "creative", "design", "digitalart"],
  tech: ["technology", "tech", "innovation", "productivity", "ai"],
};

function words(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function titleCase(value: string) { return value.replace(/\b\w/g, (letter) => letter.toUpperCase()); }

function makeHashtags(content: string, filename: string, count: number) {
  const source = `${content} ${filename.replace(/[_-]/g, " ")}`.toLowerCase();
  const tags = Object.entries(TOPIC_TAGS).filter(([topic]) => source.includes(topic)).flatMap(([, values]) => values);
  const keywords = words(content).filter((word) => word.length > 3).slice(0, 8);
  const generated = [...tags, ...keywords, "contentcreator", "socialmedia", "inspiration"];
  return [...new Set(generated.map((tag) => tag.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()).filter(Boolean))].slice(0, count);
}

function makeCaptions(content: string, imageName: string, tone: string) {
  const clean = content.trim();
  const subject = clean ? clean.replace(/[.!?]+$/, "") : imageName ? titleCase(imageName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")) : "this moment";
  const openers: Record<string, string[]> = {
    warm: ["A little moment worth keeping: ", "Made for the days that feel like this: ", "Here’s to "],
    bold: ["Consider this your sign to ", "No explanation needed — ", "The energy is simple: "],
    playful: ["Plot twist: ", "Current status: ", "Proof that "],
  };
  const [one, two, three] = openers[tone] ?? openers.warm!;
  return [one + subject + ".", two + subject + ".", three + subject.toLowerCase() + " can be this good."];
}

export function HashtagCaptionGenerator() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [content, setContent] = useState("");
  const [tone, setTone] = useState("warm");
  const [count, setCount] = useState("15");
  const [captions, setCaptions] = useState<string[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);
  const imageHint = useMemo(() => image ? `${image.file.name} · ${Math.round(image.file.size / 1024)} KB` : "", [image]);

  function choose(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setStatus("Choose a JPEG, PNG, WebP, or GIF image."); return; }
    if (file.size > 25 * 1024 * 1024) { setStatus("Choose an image under 25 MB."); return; }
    if (image) URL.revokeObjectURL(image.url);
    setImage({ file, url: URL.createObjectURL(file) }); setStatus("Image ready. Add a short description for more relevant ideas.");
  }

  function generate() {
    const nextCaptions = makeCaptions(content, image?.file.name ?? "", tone);
    const nextTags = makeHashtags(content, image?.file.name ?? "", Number(count));
    setCaptions(nextCaptions); setHashtags(nextTags); setStatus(`Generated ${nextCaptions.length} caption options and ${nextTags.length} hashtags.`);
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setStatus(`${label} copied to your clipboard.`); }
    catch { setStatus("Copy is unavailable in this browser. Select the text and copy it instead."); }
  }

  return <main className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323]">
    <section className="mx-auto max-w-6xl px-5 pb-8 pt-12 sm:px-8 sm:pt-20">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#a51d35]">Sparlby tool · New · Free</p>
      <h1 className="mt-3 max-w-4xl font-display text-5xl font-bold leading-[0.98] tracking-[-0.06em] sm:text-7xl">Hashtags and captions<span className="text-[#a51d35]">.</span></h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-[#5a4f4f]">Turn a post idea or image into ready-to-edit captions and copy-ready hashtags. Everything runs locally in your browser — nothing is uploaded.</p>
    </section>
    <section className="mx-auto grid max-w-6xl gap-5 px-5 pb-14 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
      <div className="rounded-3xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_16px_45px_rgba(90,45,45,.07)] sm:p-7">
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-semibold">1. Add your content</h2><span className="rounded-full bg-[#e3f0e7] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#22704a]">On-device</span></div>
        <label htmlFor="content-brief" className="mt-6 block text-sm font-semibold">Post idea or image description <span className="font-normal text-[#766a62]">(recommended)</span></label>
        <textarea id="content-brief" value={content} onChange={(event) => setContent(event.target.value)} rows={5} placeholder="Example: A quiet sunrise hike above the clouds in Darjeeling…" className="mt-2 w-full resize-y rounded-xl border border-[#d9cdbc] bg-white p-3 text-sm leading-6 outline-none focus:border-[#a51d35] focus:ring-1 focus:ring-[#a51d35]" />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input ref={inputRef} type="file" accept="image/*" hidden onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
          {image ? <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e5dac8] bg-[#f4ece0] px-3 py-2"><img src={image.url} alt="Selected post preview" className="size-12 rounded-lg object-cover" /><span className="max-w-[190px] truncate text-sm">{imageHint}</span><Button size="icon-sm" variant="ghost" aria-label="Remove image" onClick={() => { URL.revokeObjectURL(image.url); setImage(null); }}><X className="size-4" /></Button></div> : <Button variant="outline" onClick={() => inputRef.current?.click()}><Upload className="mr-1.5 size-4" />Add image</Button>}
          <p className="text-xs text-[#766a62]">Image cues are local; add a description for accurate topics.</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Caption tone<select value={tone} onChange={(event) => setTone(event.target.value)} className="mt-2 block h-10 w-full rounded-lg border border-[#d9cdbc] bg-white px-3 font-normal outline-none"><option value="warm">Warm & thoughtful</option><option value="bold">Bold & direct</option><option value="playful">Playful</option></select></label><label className="text-sm font-semibold">Hashtag count<select value={count} onChange={(event) => setCount(event.target.value)} className="mt-2 block h-10 w-full rounded-lg border border-[#d9cdbc] bg-white px-3 font-normal outline-none"><option value="10">10 tags</option><option value="15">15 tags</option><option value="20">20 tags</option><option value="30">30 tags</option></select></label></div>
        <Button className="mt-6 h-12 w-full bg-[#a51d35] text-white hover:bg-[#701024]" onClick={generate}><Sparkles className="mr-2 size-4" />Generate ideas</Button>
        {status ? <p role="status" className="mt-3 text-sm text-[#a51d35]">{status}</p> : null}
      </div>
      <div className="space-y-5">
        <div className="rounded-3xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_16px_45px_rgba(90,45,45,.07)] sm:p-7"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-semibold">2. Captions</h2>{captions.length > 0 ? <Button size="sm" variant="outline" onClick={() => setCaptions(makeCaptions(content, image?.file.name ?? "", tone))}><RefreshCw className="mr-1.5 size-3.5" />Refresh</Button> : null}</div>{captions.length ? <div className="mt-4 space-y-3">{captions.map((caption) => <div key={caption} className="group rounded-xl border border-[#e5dac8] bg-[#fffaf4] p-3 text-sm leading-6">{caption}<Button size="icon-sm" variant="ghost" aria-label="Copy caption" className="float-right opacity-70 group-hover:opacity-100" onClick={() => void copy(caption, "Caption")}><Copy className="size-3.5" /></Button></div>)}</div> : <div className="mt-4 rounded-2xl bg-[#f9e4df] p-5 text-sm leading-6 text-[#5a4f4f]"><ImageIcon className="size-7 text-[#a51d35]" /><p className="mt-3 font-semibold text-[#292323]">Your captions will appear here</p><p className="mt-1">Add a brief, image, or both, then generate a few starting points you can make your own.</p></div>}</div>
        <div className="rounded-3xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_16px_45px_rgba(90,45,45,.07)] sm:p-7"><div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-semibold">Hashtags</h2>{hashtags.length > 0 ? <Button size="sm" variant="outline" onClick={() => void copy(hashtags.map((tag) => `#${tag}`).join(" "), "Hashtags")}><Clipboard className="mr-1.5 size-3.5" />Copy all</Button> : null}</div>{hashtags.length ? <div className="mt-4 flex flex-wrap gap-2">{hashtags.map((tag) => <button key={tag} type="button" onClick={() => void copy(`#${tag}`, "Hashtag")} className="rounded-full bg-[#e3eaf6] px-3 py-1.5 text-sm text-[#24549e] transition hover:bg-[#d4e0f2]">#{tag}</button>)}</div> : <p className="mt-4 text-sm leading-6 text-[#766a62]">Topic tags and keywords will be generated here.</p>}</div>
      </div>
    </section>
    <aside className="mx-auto mb-10 flex max-w-6xl gap-3 px-5 text-sm leading-6 text-[#5a4f4f] sm:px-8"><Hash className="mt-1 size-5 shrink-0 text-[#a51d35]" /><p><strong className="text-[#292323]">A useful starting point:</strong> these suggestions are generated from your words and image filename cues, not a remote AI model. Review them for accuracy and your platform’s hashtag limits before posting.</p></aside>
  </main>;
}
