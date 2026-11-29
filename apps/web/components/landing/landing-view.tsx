import { Agents } from "./lovable/Agents";
import { FinalCta, Footer } from "./lovable/Closing";
import { Distribution } from "./lovable/Distribution";
import { Integrity } from "./lovable/Integrity";
import { Pricing } from "./lovable/Pricing";
import { Principles } from "./lovable/Principles";
import { ProductPrototype } from "./lovable/ProductPrototype";
import { SparlbyProvablyHero } from "./lovable/SparlbyProvablyHero";
import { Voices } from "./lovable/Voices";

export function LandingView() {
  return (
    <div className="sparlby-landing min-h-screen bg-background text-foreground">
      <a href="#product" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      <main>
        <SparlbyProvablyHero />
        <ProductPrototype />
        <Voices />
        <Principles />
        <Integrity />
        <Agents />
        <Distribution />
        <Pricing />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
