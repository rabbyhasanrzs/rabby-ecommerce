import HomeCatalogueSections from "@/components/home-catalogue-sections";
import HeroSliderSection, {
  HeroFallback,
} from "@/components/hero-slider-section";
import HomeReviews from "@/components/home-reviews";
import TrustStrip from "@/components/trust-strip";
import Link from "next/link";
import { Suspense } from "react";

/**
 * Home — S-5 build-out (replaces the S-0 placeholder).
 *
 * Hero (owner's v2 slider, 2026-11-29: four style slides wired to
 * the live catalogue, replacing the S-5 static hero), TrustStrip,
 * Shop by category + New arrivals from the live catalogue, Find your
 * fit teaser, customer reviews (once real — the section renders
 * nothing until the first approved review exists), FAQ teaser. No
 * "Placeholder" badges anywhere. One H1 (the active slide's style
 * name; a plain Shop link when the slider cannot load).
 *
 * The slider is an async server component in Suspense: a neutral
 * skeleton in the slider's shape (HeroFallback) renders first while
 * the slider streams in, and a plain Shop link (HeroEmpty) renders
 * when the catalogue cannot supply any slide. The old static hero
 * never appears.
 */
export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Hero slider — streams in; a neutral skeleton shows first
          while loading, and a plain Shop link shows when the
          catalogue cannot supply any slide. */}
      <Suspense fallback={<HeroFallback />}>
        <HeroSliderSection />
      </Suspense>

      <TrustStrip />

      <Suspense
        fallback={
          <p className="mx-auto w-full max-w-7xl px-4 py-12 text-base text-text-secondary md:px-8">
            Loading sunglasses…
          </p>
        }
      >
        <HomeCatalogueSections />
      </Suspense>

      {/* Find your fit teaser → Face-Shape Guide. */}
      <section
        aria-label="Find your fit"
        className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8"
      >
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm md:p-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text md:text-3xl">
            Find your fit
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-secondary">
            Not sure which frame suits your face? The face-shape guide
            shows which shapes work for round, oval, square, heart, and
            oblong faces, with frame sizes in millimetres.
          </p>
          <Link
            href="/guide/face-shape"
            className="mt-6 inline-flex min-h-11 items-center rounded-md border border-border px-6 py-3 text-base font-semibold text-text transition-colors hover:border-action hover:text-action"
          >
            Open the face-shape guide
          </Link>
        </div>
      </section>

      {/* Lens story teaser → Lens Guide, next to "Find your fit". */}
      <section
        aria-label="The RabbY Lens"
        className="mx-auto w-full max-w-7xl px-4 py-12 md:px-8"
      >
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm md:p-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text md:text-3xl">
            The RabbY Lens
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-secondary">
            Made for bright days — less glare, true colours, and comfort
            in bright light. See the scene through three tints in the
            lens guide.
          </p>
          <Link
            href="/guide/lens"
            className="mt-6 inline-flex min-h-11 items-center rounded-md border border-border px-6 py-3 text-base font-semibold text-text transition-colors hover:border-action hover:text-action"
          >
            Open the lens guide
          </Link>
        </div>
      </section>

      {/* Customer reviews — strategy §7.1 homepage order: after fit
          help, before FAQ. Renders nothing until the first approved
          review exists (S-7, migration 0011). */}
      <Suspense fallback={null}>
        <HomeReviews />
      </Suspense>

      {/* FAQ teaser → Help & FAQ. */}
      <section
        aria-label="Frequently asked questions"
        className="mx-auto w-full max-w-7xl px-4 pb-12 md:px-8"
      >
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm md:p-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-text md:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-secondary">
            Delivery times and fees, payment methods, returns, and how
            to track your order — answered in the Help &amp; FAQ page.
          </p>
          <Link
            href="/help"
            className="mt-6 inline-flex min-h-11 items-center rounded-md border border-border px-6 py-3 text-base font-semibold text-text transition-colors hover:border-action hover:text-action"
          >
            Visit Help &amp; FAQ
          </Link>
        </div>
      </section>
    </main>
  );
}
