import {
  buildHeroSlides,
  HERO_AUTOPLAY_MS,
  HERO_SLIDE_CONFIG,
} from "@/lib/hero-slider";
import type {
  ProductDetail,
  ProductImage,
} from "@/lib/supabase/catalog";
import { describe, expect, it } from "vitest";

function image(
  storage_path: string,
  is_primary: boolean,
  alt_text: string | null = null,
): ProductImage {
  return {
    id: `img-${storage_path}`,
    storage_path,
    alt_text,
    sort_order: 1,
    is_primary,
  };
}

function heroProduct(
  slug: string,
  name: string,
  price_bdt: number,
  images: ProductImage[],
): ProductDetail {
  return {
    id: `id-${slug}`,
    slug,
    name,
    description: `${name} description`,
    category_id: "c1",
    category_slug: "women",
    category_name: "Women",
    activities: [],
    price_bdt,
    stock_total: 5,
    is_demo: true,
    created_at: "2026-11-20T00:00:00Z",
    primary_image: null,
    variants: [],
    images,
    measurements: null,
  };
}

const PRODUCTS = [
  heroProduct("sample-round-a", "SAMPLE Round A", 950, [
    image("/images/sample-round-a.webp", true),
  ]),
  heroProduct("sample-aviator-a", "SAMPLE Aviator A", 1450, [
    image("/images/sample-aviator-a.webp", true),
  ]),
  heroProduct("sample-square-gold-a", "SAMPLE Square Gold A", 2400, [
    image("/images/sample-square-gold-a.jpg", true),
  ]),
  heroProduct("sample-tortoise-a", "SAMPLE Tortoise A", 1900, [
    image("/images/sample-tortoise-a.webp", true),
  ]),
];

describe("hero slider config — owner's v2 design (2026-11-29)", () => {
  it("has exactly the four styles, wired to their catalogue slugs", () => {
    expect(HERO_SLIDE_CONFIG.map((slide) => slide.style)).toEqual([
      "Round",
      "Aviator",
      "Square",
      "Tortoise",
    ]);
    expect(HERO_SLIDE_CONFIG.map((slide) => slide.slug)).toEqual([
      "sample-round-a",
      "sample-aviator-a",
      "sample-square-gold-a",
      "sample-tortoise-a",
    ]);
  });

  it("uses the owner's exact tag + description copy", () => {
    expect(HERO_SLIDE_CONFIG[0].tag).toBe(
      "Soft curves that flatter every face.",
    );
    expect(HERO_SLIDE_CONFIG[0].description).toBe(
      "Lightweight acetate with a classic circular silhouette.",
    );
    expect(HERO_SLIDE_CONFIG[1].tag).toBe(
      "Timeless teardrops for the open road.",
    );
    expect(HERO_SLIDE_CONFIG[1].description).toBe(
      "Fine metal frame with gradient lenses and UV400 protection.",
    );
    expect(HERO_SLIDE_CONFIG[2].tag).toBe("Sharp lines. A confident edge.");
    expect(HERO_SLIDE_CONFIG[2].description).toBe(
      "Bold geometry with a durable, comfortable all-day fit.",
    );
    expect(HERO_SLIDE_CONFIG[3].tag).toBe("Warm amber, finished by hand.");
    expect(HERO_SLIDE_CONFIG[3].description).toBe(
      "Rich tortoiseshell acetate with amber-tinted lenses.",
    );
  });

  it("uses token background classes, never hard-coded hex", () => {
    for (const slide of HERO_SLIDE_CONFIG) {
      expect(slide.background).toMatch(/^bg-/);
      expect(slide.background).not.toContain("#");
    }
    expect(HERO_SLIDE_CONFIG.map((slide) => slide.background)).toEqual([
      "bg-background",
      "bg-champagne",
      "bg-background-subtle",
      "bg-blush",
    ]);
  });

  it("autoplay step is 6s, matching the v2 file", () => {
    expect(HERO_AUTOPLAY_MS).toBe(6000);
  });
});

describe("buildHeroSlides", () => {
  it("builds four slides with LIVE catalogue prices, not the v2 file's prices", () => {
    const slides = buildHeroSlides(PRODUCTS);

    expect(slides.map((slide) => slide.style)).toEqual([
      "Round",
      "Aviator",
      "Square",
      "Tortoise",
    ]);
    // Live catalogue: 950 / 1450 / 2400 / 1900. The v2 file's
    // 1450 / 1850 / 1650 / 1950 must NOT appear.
    expect(slides.map((slide) => slide.priceLabel)).toEqual([
      "৳950",
      "৳1,450",
      "৳2,400",
      "৳1,900",
    ]);
    expect(slides.map((slide) => slide.slug)).toEqual([
      "sample-round-a",
      "sample-aviator-a",
      "sample-square-gold-a",
      "sample-tortoise-a",
    ]);
    expect(slides.map((slide) => slide.image)).toEqual([
      "/images/sample-round-a.webp",
      "/images/sample-aviator-a.webp",
      "/images/sample-square-gold-a.jpg",
      "/images/sample-tortoise-a.webp",
    ]);
  });

  it("prefers the primary image and falls back to the image alt text", () => {
    const withExtra = heroProduct("sample-round-a", "SAMPLE Round A", 950, [
      image("/images/sample-round-b.webp", false, "Round side view"),
      image("/images/sample-round-a.webp", true),
    ]);
    const slides = buildHeroSlides([
      withExtra,
      PRODUCTS[1],
      PRODUCTS[2],
      PRODUCTS[3],
    ]);

    expect(slides[0].image).toBe("/images/sample-round-a.webp");
    expect(slides[0].imageAlt).toBe("Round sunglasses");
  });

  it("uses the product image alt text when one is set", () => {
    const withAlt = heroProduct("sample-round-a", "SAMPLE Round A", 950, [
      image("/images/sample-round-a.webp", true, "Round tortoise frame"),
    ]);
    const slides = buildHeroSlides([
      withAlt,
      PRODUCTS[1],
      PRODUCTS[2],
      PRODUCTS[3],
    ]);

    expect(slides[0].imageAlt).toBe("Round tortoise frame");
  });

  it("skips a missing product instead of showing a broken slide", () => {
    const slides = buildHeroSlides([
      PRODUCTS[0],
      null,
      PRODUCTS[2],
      PRODUCTS[3],
    ]);

    expect(slides.map((slide) => slide.style)).toEqual([
      "Round",
      "Square",
      "Tortoise",
    ]);
  });

  it("skips a product with no photo", () => {
    const noPhoto = heroProduct("sample-aviator-a", "SAMPLE Aviator A", 1450, []);
    const slides = buildHeroSlides([
      PRODUCTS[0],
      noPhoto,
      PRODUCTS[2],
      PRODUCTS[3],
    ]);

    expect(slides.map((slide) => slide.style)).toEqual([
      "Round",
      "Square",
      "Tortoise",
    ]);
  });

  it("returns [] when nothing can be shown", () => {
    expect(buildHeroSlides([null, null, null, null])).toEqual([]);
  });
});
