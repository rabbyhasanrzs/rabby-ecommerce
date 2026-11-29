import { formatPriceBdt } from "@/lib/format";
import type { ProductDetail } from "@/lib/supabase/catalog";

/**
 * Home hero slider (owner's v2 design, 2026-11-29) — the four style
 * slides of the Rabby homepage hero.
 *
 * Copy (tag + description) is the owner's own wording from his v2
 * file, used exactly. Prices are NOT in this file: each slide is
 * wired to its real catalogue product (by slug) and the price comes
 * from the same data the Shop uses — one source of truth, never
 * invented (owner decision 2026-11-29: live catalogue prices).
 * The "Square" slide is the Square Gold product.
 *
 * Backgrounds are Tailwind token classes, never hard-coded hex
 * (globals.css: "No hard-coded hex in any component"). Round is the
 * Warm Ivory background token, Aviator the Champagne token, Square
 * the Light Neutral token, Tortoise the Blush token (added for this
 * feature — the v2 file's soft burgundy tint #EFD9DE).
 */
export interface HeroSlideConfig {
  /** Style name — the slide's big headline. */
  style: string;
  /** Catalogue slug the slide links to. */
  slug: string;
  /** Tailwind background class for the slide panel. */
  background: string;
  /** Owner's tag line. */
  tag: string;
  /** Owner's description. */
  description: string;
}

export const HERO_SLIDE_CONFIG: HeroSlideConfig[] = [
  {
    style: "Round",
    slug: "sample-round-a",
    background: "bg-background",
    tag: "Soft curves that flatter every face.",
    description: "Lightweight acetate with a classic circular silhouette.",
  },
  {
    style: "Aviator",
    slug: "sample-aviator-a",
    background: "bg-champagne",
    tag: "Timeless teardrops for the open road.",
    description: "Fine metal frame with gradient lenses and UV400 protection.",
  },
  {
    style: "Square",
    slug: "sample-square-gold-a",
    background: "bg-background-subtle",
    tag: "Sharp lines. A confident edge.",
    description: "Bold geometry with a durable, comfortable all-day fit.",
  },
  {
    style: "Tortoise",
    slug: "sample-tortoise-a",
    background: "bg-blush",
    tag: "Warm amber, finished by hand.",
    description: "Rich tortoiseshell acetate with amber-tinted lenses.",
  },
];

/** One slide, ready for the client slider — all values serializable. */
export interface HeroSlide {
  style: string;
  slug: string;
  background: string;
  tag: string;
  description: string;
  /** Live catalogue price, formatted (e.g. "৳950"). */
  priceLabel: string;
  /** Primary product photo path (e.g. "/images/sample-round-a.webp"). */
  image: string;
  imageAlt: string;
}

/** Autoplay step, matching the v2 file (6s) and the CSS fill bar. */
export const HERO_AUTOPLAY_MS = 6000;

/**
 * Build the slides from the fetched products, in config order.
 * A product that is missing (inactive / deleted) or has no photo is
 * skipped — the slider shows the remaining styles instead of a
 * broken slide. Returns [] when nothing can be shown; the caller
 * renders the static hero instead.
 */
export function buildHeroSlides(
  products: (ProductDetail | null)[],
): HeroSlide[] {
  const slides: HeroSlide[] = [];
  for (let i = 0; i < HERO_SLIDE_CONFIG.length; i += 1) {
    const config = HERO_SLIDE_CONFIG[i];
    const product = products[i];
    if (!product) {
      continue;
    }
    const primary =
      product.images.find((image) => image.is_primary) ??
      product.images[0];
    if (!primary) {
      continue;
    }
    slides.push({
      style: config.style,
      slug: config.slug,
      background: config.background,
      tag: config.tag,
      description: config.description,
      priceLabel: formatPriceBdt(product.price_bdt),
      image: primary.storage_path,
      imageAlt: primary.alt_text ?? `${config.style} sunglasses`,
    });
  }
  return slides;
}
