import HeroSlider from "@/components/hero-slider";
import {
  buildHeroSlides,
  HERO_SLIDE_CONFIG,
  type HeroSlide,
} from "@/lib/hero-slider";
import {
  CatalogueUnavailableError,
  getProductBySlug,
} from "@/lib/supabase/catalog";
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
 * HeroFallback is a neutral skeleton in the slider's own shape —
 * the first slide's background with grey placeholder bars where
 * the headline, tag, button and photo go. It is the Suspense
 * fallback while the catalogue reads run. The old S-5 static hero
 * ("Find sunglasses that fit you." + hero photo) is NOT used
 * anywhere here: the owner asked for it to be replaced, so it must
 * never appear — not even briefly while loading.
 *
 * HeroEmpty is the render when the catalogue cannot supply any
 * slide (DB down, product missing/inactive, or no photo): a plain
 * block with a "Shop sunglasses" link and nothing else.
 *
 * Build-safety (same pattern as HomeCatalogueSections): `connection()`
 * stops prerendering here, so the Supabase reads run only at request
 * time.
 */
export function HeroFallback() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading sunglasses"
      data-testid="hero-skeleton"
      className="relative h-[760px] overflow-hidden bg-background sm:h-[720px] lg:h-[660px]"
    >
      <span className="sr-only">Loading sunglasses…</span>
      {/* Placeholder bars only — no headline, no photo, no link. */}
      <div
        aria-hidden="true"
        className="grid h-full grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-2 px-5 pb-[130px] pt-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:gap-14 lg:px-[clamp(24px,7vw,120px)] lg:pb-[clamp(96px,14vh,128px)] lg:pt-[clamp(24px,4vh,56px)]"
      >
        <div className="relative z-[2] max-w-[520px] self-center">
          <div className="h-3 w-32 rounded bg-text/10" />
          <div className="mb-[0.18em] mt-[0.22em] h-[clamp(40px,11vw,60px)] w-4/5 rounded bg-text/10 lg:h-[clamp(52px,min(8vw,13vh),112px)]" />
          <div className="mb-4 h-5 w-3/5 rounded bg-text/10 lg:mb-[10px]" />
          <div className="mb-4 hidden h-4 w-2/3 rounded bg-text/10 lg:mb-7 lg:block" />
          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <div className="h-12 w-44 rounded-[9px] bg-text/10" />
            <div className="h-8 w-16 rounded bg-text/10" />
          </div>
        </div>
        <div className="order-first relative flex h-full min-h-0 items-center justify-center lg:order-none">
          <div
            aria-hidden="true"
            className="absolute aspect-square w-[min(80%,42vh)] rounded-full bg-white/75 lg:w-[min(78%,62vh)]"
            style={{
              boxShadow:
                "0 0 0 clamp(14px, 2vw, 28px) rgba(255, 255, 255, 0.45)",
            }}
          />
          <div className="relative h-8 w-2/5 rounded bg-text/10" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col-reverse items-stretch gap-2.5 px-5 pb-[14px] lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-[clamp(24px,7vw,120px)] lg:pb-[clamp(20px,3.5vh,36px)]"
      >
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-full bg-text/10 lg:h-[46px] lg:w-[46px]" />
          <div className="h-11 w-11 rounded-full bg-text/10 lg:h-[46px] lg:w-[46px]" />
          <div className="ml-1.5 h-4 w-14 rounded bg-text/10" />
        </div>
        <div className="flex justify-between gap-2.5 lg:gap-7">
          <div className="h-2 w-16 rounded bg-text/10 lg:w-[clamp(64px,9vw,120px)]" />
          <div className="h-2 w-16 rounded bg-text/10 lg:w-[clamp(64px,9vw,120px)]" />
          <div className="h-2 w-16 rounded bg-text/10 lg:w-[clamp(64px,9vw,120px)]" />
          <div className="h-2 w-16 rounded bg-text/10 lg:w-[clamp(64px,9vw,120px)]" />
        </div>
      </div>
    </section>
  );
}

/** Minimal state when the catalogue cannot supply any slide. */
export function HeroEmpty() {
  return (
    <section
      aria-label="Sunglasses"
      className="bg-background px-4 py-16 md:px-8"
    >
      <div className="mx-auto flex w-full max-w-7xl justify-center">
        <Link
          href="/sunglasses"
          className="inline-flex h-12 items-center rounded-md bg-action px-6 text-base font-semibold text-text-inverse transition-colors hover:bg-action-hover active:bg-action-active"
        >
          Shop sunglasses
        </Link>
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
      return <HeroEmpty />;
    }
    throw error;
  }

  if (slides.length === 0) {
    return <HeroEmpty />;
  }

  return <HeroSlider slides={slides} />;
}
