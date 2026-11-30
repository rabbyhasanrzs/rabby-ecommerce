"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { HERO_AUTOPLAY_MS, type HeroSlide } from "@/lib/hero-slider";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

/**
 * Home hero slider — the owner's v2 design (2026-11-29), ported to
 * the real site. Split layout: copy on the left, product photo on
 * the right inside a white circle. Four style slides (Round,
 * Aviator, Square, Tortoise) with per-slide background colours,
 * tabs with progress bars, arrows, counter, 6s autoplay that pauses
 * on hover / keyboard focus / hidden tab, swipe + arrow keys, and
 * prefers-reduced-motion support. The v2 file's own header is NOT
 * used here — the site already has its header; this is the hero
 * section only. Product photos are the site's own files under
 * /images (never the v2 file's embedded base64).
 *
 * Autoplay is one steady 100ms clock, like the v2 file: hover,
 * focus, or a hidden tab only freeze it, so the JS clock and the
 * CSS progress bar stay in sync. Only the active slide's headline
 * is an <h1> (the page keeps exactly one H1); the other slides
 * render the same text as a <p>.
 *
 * Desktop height fits the viewport (viewport minus the 64px sticky
 * header, capped at 660px) so the arrows, counter and tabs stay
 * above the fold on short desktop viewports. The photo circle is a
 * stronger white (75% fill, 45% ring) so it reads on every slide
 * background, pale or saturated.
 */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdRef = useRef({ hover: false, focus: false, hidden: false });
  const elapsedRef = useRef(0);
  const reducedRef = useRef(false);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (index: number) => {
      if (count === 0) {
        return;
      }
      elapsedRef.current = 0;
      setCur(((index % count) + count) % count);
    },
    [count],
  );

  const syncPaused = useCallback(() => {
    const hold = holdRef.current;
    setPaused(hold.hover || hold.focus || hold.hidden);
  }, []);

  // Reduced motion + tab visibility. Refs only — no setState here,
  // so the set-state-in-effect rule never fires. The CSS in
  // globals.css collapses the animations for reduced-motion users;
  // the ref stops the clock advancing for them as well. The paused
  // state itself is only ever set from event handlers (below) and
  // the visibilitychange listener, never synchronously in an effect.
  // (Like the v2 file, the hidden flag starts from document.hidden
  // at mount; the first visibilitychange after that re-syncs it.)
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
    ) {
      reducedRef.current = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
    }
    holdRef.current.hidden = document.hidden;
    const onVisibilityChange = () => {
      holdRef.current.hidden = document.hidden;
      syncPaused();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [syncPaused]);

  // Autoplay clock (v2 behaviour): ticks every 100ms, advances at
  // 6s, frozen while held. Functional setCur avoids stale closures.
  useEffect(() => {
    if (count <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      const hold = holdRef.current;
      if (reducedRef.current || hold.hover || hold.focus || hold.hidden) {
        return;
      }
      elapsedRef.current += 100;
      if (elapsedRef.current >= HERO_AUTOPLAY_MS) {
        elapsedRef.current = 0;
        setCur((c) => (c + 1) % count);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [count]);

  // Arrow keys (v2: document-level, ignored inside inputs).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA/.test(target.tagName)) {
        return;
      }
      if (event.key === "ArrowRight") {
        go(cur + 1);
      } else if (event.key === "ArrowLeft") {
        go(cur - 1);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [cur, go]);

  // Swipe: pointerdown on the hero, pointerup anywhere (v2).
  useEffect(() => {
    const onPointerUp = (event: PointerEvent) => {
      const start = swipeRef.current;
      swipeRef.current = null;
      if (!start) {
        return;
      }
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        go(cur + (dx < 0 ? 1 : -1));
      }
    };
    window.addEventListener("pointerup", onPointerUp);
    return () => window.removeEventListener("pointerup", onPointerUp);
  }, [cur, go]);

  if (count === 0) {
    return null;
  }

  const counter = `${String(cur + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;

  // Keyboard focus only pauses autoplay when it is keyboard focus:
  // a mouse click leaves focus on the button and must not freeze it
  // (v2). Environments without :focus-visible (jsdom) treat focus
  // as keyboard focus.
  const isKeyboardFocus = (target: HTMLElement): boolean => {
    try {
      return target.matches(":focus-visible");
    } catch {
      return true;
    }
  };

  return (
    <section
      aria-label="Sunglasses styles"
      aria-roledescription="carousel"
      role="region"
      data-testid="hero-slider"
      className={`relative h-[760px] overflow-hidden sm:h-[720px] lg:h-[min(660px,calc(100dvh-4rem))] ${paused ? "hero-paused" : ""}`}
      style={{ "--hero-dur": `${HERO_AUTOPLAY_MS}ms` } as CSSProperties}
      onPointerDown={(event) => {
        swipeRef.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          holdRef.current.hover = true;
          syncPaused();
        }
      }}
      onPointerLeave={() => {
        holdRef.current.hover = false;
        syncPaused();
      }}
      onPointerCancel={() => {
        holdRef.current.hover = false;
        syncPaused();
      }}
      onFocus={(event) => {
        if (isKeyboardFocus(event.target as HTMLElement)) {
          holdRef.current.focus = true;
          syncPaused();
        }
      }}
      onBlur={() => {
        holdRef.current.focus = false;
        syncPaused();
      }}
    >
      <div aria-live="off">
        {slides.map((slide, i) => {
          const isActive = i === cur;
          const Headline = isActive ? "h1" : "p";
          return (
            <article
              key={slide.slug}
              aria-label={`${slide.style} sunglasses`}
              aria-hidden={isActive ? undefined : true}
              className={`hero-slide absolute inset-0 grid grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-2 px-5 pb-[130px] pt-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:gap-14 lg:px-[clamp(24px,7vw,120px)] lg:pb-[clamp(96px,14vh,128px)] lg:pt-[clamp(24px,4vh,56px)] ${slide.background} ${
                isActive ? "hero-slide-on" : ""
              }`}
            >
              <div className="hero-copy relative z-[2] max-w-[520px] self-center">
                <p className="flex items-center gap-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-action">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-8 bg-action"
                  />
                  {slide.style} Collection
                </p>
                <Headline className="mb-[0.18em] mt-[0.22em] font-display text-[clamp(40px,11vw,60px)] font-bold leading-[1] tracking-[-0.01em] text-text lg:text-[clamp(52px,min(8vw,13vh),112px)]">
                  {slide.style}
                </Headline>
                <p className="mb-4 text-base font-medium leading-[1.4] text-text lg:mb-[10px] lg:text-[clamp(18px,1.6vw,22px)]">
                  {slide.tag}
                </p>
                <p className="mb-4 hidden max-w-[420px] text-[15.5px] leading-[1.6] text-text-secondary lg:mb-7 lg:block">
                  {slide.description}
                </p>
                <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                  <Link
                    href={`/product/${slide.slug}`}
                    tabIndex={isActive ? undefined : -1}
                    className="inline-flex min-h-12 items-center gap-2.5 rounded-[9px] bg-action px-[30px] py-[15px] text-base font-semibold text-text-inverse shadow-[0_10px_24px_rgba(122,38,58,0.28)] transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-[0_14px_30px_rgba(122,38,58,0.34)]"
                  >
                    Shop {slide.style}
                    <ArrowRightIcon className="h-[18px] w-[18px]" />
                  </Link>
                  <p className="text-[15px] text-text-secondary">
                    From
                    <b className="block text-[22px] font-semibold text-text">
                      {slide.priceLabel}
                    </b>
                  </p>
                </div>
              </div>
              <div className="hero-visual order-first relative flex h-full min-h-0 items-center justify-center lg:order-none">
                <div
                  aria-hidden="true"
                  className="absolute aspect-square w-[min(80%,42vh)] rounded-full bg-white/75 lg:w-[min(78%,62vh)]"
                  style={{
                    boxShadow:
                      "0 0 0 clamp(14px, 2vw, 28px) rgba(255, 255, 255, 0.45)",
                  }}
                />
                <div className="hero-float relative flex h-full w-full items-center justify-center">
                  <div className="relative h-[78%] w-full">
                    <Image
                      src={slide.image}
                      alt={`${slide.style} sunglasses`}
                      fill
                      sizes="(max-width: 1023px) 80vw, 40vw"
                      priority={i === 0}
                      loading={i === 0 ? undefined : "eager"}
                      draggable={false}
                      className="object-contain drop-shadow-[0_26px_22px_rgba(60,40,30,0.28)]"
                    />
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col-reverse items-stretch gap-2.5 px-5 pb-[14px] lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-[clamp(24px,7vw,120px)] lg:pb-[clamp(20px,3.5vh,36px)]">
        <div className="flex items-center justify-between gap-3.5">
          <button
            type="button"
            aria-label="Previous style"
            onClick={() => go(cur - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-text/30 transition-colors hover:border-action hover:bg-white/60 hover:text-action lg:h-[46px] lg:w-[46px]"
          >
            <ArrowLeftIcon className="h-[22px] w-[22px]" />
          </button>
          <button
            type="button"
            aria-label="Next style"
            onClick={() => go(cur + 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-text/30 transition-colors hover:border-action hover:bg-white/60 hover:text-action lg:h-[46px] lg:w-[46px]"
          >
            <ArrowRightIcon className="h-[22px] w-[22px]" />
          </button>
          <span
            aria-hidden="true"
            className="ml-1.5 text-sm font-semibold tracking-[0.12em] text-text-secondary tabular-nums"
          >
            {counter}
          </span>
        </div>
        <div
          role="tablist"
          aria-label="Sunglasses styles"
          className="flex justify-between gap-2.5 lg:gap-7"
        >
          {slides.map((slide, i) => (
            <button
              key={slide.slug}
              type="button"
              role="tab"
              aria-selected={i === cur}
              onClick={() => go(i)}
              className={`hero-tab min-h-11 flex-1 px-0 pb-0 pt-2 text-left text-sm font-medium text-text-secondary transition-colors lg:min-w-[clamp(64px,9vw,120px)] lg:flex-none ${
                i === cur ? "font-semibold text-text" : ""
              }`}
            >
              <span className="mb-[9px] block">{slide.style}</span>
              <span className="relative block h-0.5 overflow-hidden bg-text/15">
                <i
                  aria-hidden="true"
                  className="hero-fill absolute inset-0 origin-left scale-x-0 bg-action"
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
