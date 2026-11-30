import HeroSlider from "@/components/hero-slider";
import type { HeroSlide } from "@/lib/hero-slider";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SLIDES: HeroSlide[] = [
  {
    style: "Round",
    slug: "sample-round-a",
    background: "bg-background",
    tag: "Soft curves that flatter every face.",
    description: "Lightweight acetate with a classic circular silhouette.",
    priceLabel: "৳950",
    image: "/images/sample-round-a.webp",
    imageAlt: "Round sunglasses",
  },
  {
    style: "Aviator",
    slug: "sample-aviator-a",
    background: "bg-champagne",
    tag: "Timeless teardrops for the open road.",
    description: "Fine metal frame with gradient lenses and UV400 protection.",
    priceLabel: "৳1,450",
    image: "/images/sample-aviator-a.webp",
    imageAlt: "Aviator sunglasses",
  },
  {
    style: "Square",
    slug: "sample-square-gold-a",
    background: "bg-background-subtle",
    tag: "Sharp lines. A confident edge.",
    description: "Bold geometry with a durable, comfortable all-day fit.",
    priceLabel: "৳2,400",
    image: "/images/sample-square-gold-a.jpg",
    imageAlt: "Square sunglasses",
  },
  {
    style: "Tortoise",
    slug: "sample-tortoise-a",
    background: "bg-blush",
    tag: "Warm amber, finished by hand.",
    description: "Rich tortoiseshell acetate with amber-tinted lenses.",
    priceLabel: "৳1,900",
    image: "/images/sample-tortoise-a.webp",
    imageAlt: "Tortoise sunglasses",
  },
];

function stubMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function heading() {
  return screen.getByRole("heading", { level: 1 });
}

beforeEach(() => {
  vi.useFakeTimers();
  stubMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("HeroSlider (owner's v2 design)", () => {
  it("renders the first slide — one H1, Shop link to its PDP, live price, counter", () => {
    render(<HeroSlider slides={SLIDES} />);

    expect(heading()).toHaveTextContent("Round");
    expect(screen.getByRole("link", { name: "Shop Round" })).toHaveAttribute(
      "href",
      "/product/sample-round-a",
    );
    expect(screen.getByText("৳950")).toBeInTheDocument();
    expect(screen.getByText("01 / 04")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getByRole("tab", { name: "Round" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByAltText("Round sunglasses")).toBeInTheDocument();
  });

  it("fits the viewport on desktop and the photo circle reads clearly", () => {
    render(<HeroSlider slides={SLIDES} />);

    // Desktop height is the viewport minus the 64px sticky header,
    // capped at 660px — the arrows, counter and tabs stay above the
    // fold on short desktop viewports.
    expect(screen.getByTestId("hero-slider").className).toContain(
      "lg:h-[min(660px,calc(100dvh-4rem))]",
    );
    // Stronger white circle (75% fill, 45% ring) so it reads on
    // every slide background, not just the pale ones.
    const circle = document.querySelector(".hero-visual .rounded-full");
    expect(circle?.className).toContain("bg-white/75");
    expect((circle as HTMLElement | null)?.style.boxShadow).toContain(
      "0.45",
    );
  });

  it("renders nothing when there are no slides", () => {
    const { container } = render(<HeroSlider slides={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("switches slide on tab click — H1, counter, Shop link and price follow", () => {
    render(<HeroSlider slides={SLIDES} />);

    fireEvent.click(screen.getByRole("tab", { name: "Square" }));

    expect(heading()).toHaveTextContent("Square");
    expect(screen.getByText("03 / 04")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop Square" })).toHaveAttribute(
      "href",
      "/product/sample-square-gold-a",
    );
    expect(screen.getByText("৳2,400")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Square" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // Exactly one H1 on the page — the other slides render <p>.
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("arrows move one slide and wrap around both ends", () => {
    render(<HeroSlider slides={SLIDES} />);

    fireEvent.click(screen.getByRole("button", { name: "Next style" }));
    expect(heading()).toHaveTextContent("Aviator");

    fireEvent.click(screen.getByRole("button", { name: "Previous style" }));
    expect(heading()).toHaveTextContent("Round");

    fireEvent.click(screen.getByRole("button", { name: "Previous style" }));
    expect(heading()).toHaveTextContent("Tortoise");
    expect(screen.getByText("04 / 04")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next style" }));
    expect(heading()).toHaveTextContent("Round");
  });

  it("autoplay advances every 6s", () => {
    render(<HeroSlider slides={SLIDES} />);

    advance(5999);
    expect(heading()).toHaveTextContent("Round");
    advance(1);
    expect(heading()).toHaveTextContent("Aviator");
    advance(6000);
    expect(heading()).toHaveTextContent("Square");
    advance(12000);
    expect(heading()).toHaveTextContent("Round");
  });

  it("mouse hover pauses autoplay and leaving resumes it", () => {
    render(<HeroSlider slides={SLIDES} />);
    const hero = screen.getByTestId("hero-slider");

    fireEvent.pointerEnter(hero, { pointerType: "mouse" });
    advance(6000);
    expect(heading()).toHaveTextContent("Round");

    fireEvent.pointerLeave(hero);
    advance(6000);
    expect(heading()).toHaveTextContent("Aviator");
  });

  it("touch pointer hover does not pause autoplay (v2: mouse only)", () => {
    render(<HeroSlider slides={SLIDES} />);
    const hero = screen.getByTestId("hero-slider");

    fireEvent.pointerEnter(hero, { pointerType: "touch" });
    advance(6000);
    expect(heading()).toHaveTextContent("Aviator");
  });

  it("arrow keys move between slides", () => {
    render(<HeroSlider slides={SLIDES} />);

    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(heading()).toHaveTextContent("Aviator");
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(heading()).toHaveTextContent("Round");
  });

  it("swipe left goes next, swipe right goes previous", () => {
    render(<HeroSlider slides={SLIDES} />);
    const hero = screen.getByTestId("hero-slider");

    fireEvent.pointerDown(hero, { clientX: 300, clientY: 200 });
    fireEvent.pointerUp(hero, { clientX: 200, clientY: 200 });
    expect(heading()).toHaveTextContent("Aviator");

    fireEvent.pointerDown(hero, { clientX: 200, clientY: 200 });
    fireEvent.pointerUp(hero, { clientX: 300, clientY: 200 });
    expect(heading()).toHaveTextContent("Round");
  });

  it("keyboard focus pauses autoplay and blur resumes it", () => {
    // jsdom does not match :focus-visible for a fireEvent focus, so
    // stub it: a real keyboard focus matches :focus-visible in the
    // browser, a mouse-click focus does not.
    const originalMatches = Element.prototype.matches;
    Element.prototype.matches = function (
      this: Element,
      selector: string,
    ): boolean {
      if (selector === ":focus-visible") {
        return true;
      }
      return originalMatches.call(this, selector);
    };
    try {
      render(<HeroSlider slides={SLIDES} />);

      fireEvent.focusIn(screen.getByRole("tab", { name: "Round" }));
      advance(6000);
      expect(heading()).toHaveTextContent("Round");

      fireEvent.focusOut(screen.getByRole("tab", { name: "Round" }));
      advance(6000);
      expect(heading()).toHaveTextContent("Aviator");
    } finally {
      Element.prototype.matches = originalMatches;
    }
  });

  it("reduced motion never auto-advances", () => {
    stubMatchMedia(true);
    render(<HeroSlider slides={SLIDES} />);

    advance(12000);
    expect(heading()).toHaveTextContent("Round");
  });

  it("manual navigation restarts the autoplay clock", () => {
    render(<HeroSlider slides={SLIDES} />);

    advance(5000);
    fireEvent.click(screen.getByRole("tab", { name: "Square" }));
    expect(heading()).toHaveTextContent("Square");
    advance(5000);
    expect(heading()).toHaveTextContent("Square");
    advance(1000);
    expect(heading()).toHaveTextContent("Tortoise");
  });
});
