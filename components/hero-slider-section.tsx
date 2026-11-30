import HeroSlider from "@/components/hero-slider";
import {
  buildHeroSlides,
  HERO_SLIDE_CONFIG,
  type HeroSlide,
} from "@/lib/hero-slider";
import { resolveHeroPhoto } from "@/lib/hero-photo";
import {
  CatalogueUnavailableError,
  getProductBySlug,
} from "@/lib/supabase/catalog";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";

/**
 * Home hero — slider section (owner's v2 design, 2026-11-29).
 *
 * The slider's slides come from the live catalogue: each style is
 * wired to its real product by slug, so the price is the same data
 * the Shop uses. A style whose product is missing (inactive /
 * deleted) or has no photo is skipped, not shown broken.
 *
 * HeroFallback is the S-5 static hero (headline + subcopy + "Shop
 * sunglasses" CTA + hero photo). It is BOTH the Suspense fallback
 * while the catalogue reads run AND the render when the catalogue
 * cannot supply any slide — the homepage hero never looks broken
 * or empty, with or without the database.
 *
 * Build-safety (same pattern as HomeCatalogueSections): `connection()`
 * stops prerendering here, so the Supabase reads run only at request
 * time.
 */
export function HeroFallback() {
  const heroPhoto = resolveHeroPhoto();

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8 md:py-16">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        {heroPhoto ? (
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border border-border bg-background-subtle shadow-sm lg:order-2">
            <Image
              src={heroPhoto}
              alt="Woman wearing white sunglasses outdoors in bright sunlight"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ) : null}
        <div className={heroPhoto ? "lg:order-1" : ""}>
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight tracking-tight text-text md:text-5xl">
            Find sunglasses that fit you.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-text-secondary">
            Browse sunglasses in Bangladeshi Taka (৳), with delivery
            across Bangladesh. Pick a frame you like, check the fit,
            and order as a guest — no account needed.
          </p>
          <Link
            href="/sunglasses"
            className="mt-8 inline-flex h-12 items-center rounded-md bg-action px-6 text-base font-semibold text-text-inverse transition-colors hover:bg-action-hover active:bg-action-active"
          >
            Shop sunglasses
          </Link>
        </div>
      </div>
    </section>
  );
}

export default async function HeroSliderSection() {
  let slides: HeroSlide[] = [];
  try {
    // Prerendering stops here: the fetches below run only at request time.
    await connection();
    const products = await Promise.all(
      HERO_SLIDE_CONFIG.map((slide) => getProductBySlug(slide.slug)),
    );
    slides = buildHeroSlides(products);
  } catch (error) {
    if (error instanceof CatalogueUnavailableError) {
      return <HeroFallback />;
    }
    throw error;
  }

  if (slides.length === 0) {
    return <HeroFallback />;
  }

  return <HeroSlider slides={slides} />;
}
