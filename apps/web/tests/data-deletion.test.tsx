import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DataDeletionPage, { metadata } from "@/app/data-deletion/page";
import { Footer } from "@/components/landing/lovable/Closing";

describe("Data deletion page & legal footer", () => {
  it("exports SEO metadata for /data-deletion", () => {
    expect(metadata.title).toBe("Data Deletion");
    expect(metadata.description).toContain("Sparlby Technologies");
    expect(metadata.alternates?.canonical).toBe("https://www.sparlby.com/data-deletion");
  });

  it("renders Sparlby Technologies business details and Facebook, Instagram, and Threads deletion instructions", () => {
    const html = renderToStaticMarkup(<DataDeletionPage />);
    expect(html).toContain("Sparlby Technologies");
    expect(html).toContain("30 November 2026");
    expect(html).toContain("support@sparlby.com");
    expect(html).toContain("Facebook, Instagram &amp; Threads");
    expect(html).toContain("Threads profile");
    expect(html).toContain("hello@sparlby.com");
    expect(html).toContain("Disconnect a Social Account");
    expect(html).toContain("Delete Meta Platform Data");
    expect(html).toContain("Delete Entire Sparlby Account");
    expect(html).toContain('href="/data-deletion"');
    expect(html).toContain('href="/data-deletion/status"');
  });

  it("includes Data Deletion in the website footer", () => {
    const html = renderToStaticMarkup(<Footer />);
    expect(html).toContain('href="/data-deletion"');
    expect(html).toContain("Data Deletion");
    expect(html).toContain("Sparlby Technologies");
  });
});
