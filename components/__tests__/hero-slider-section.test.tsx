import HeroSliderSection, {
  HeroFallback,
} from "@/components/hero-slider-section";
import {
  CatalogueUnavailableError,
  getProductBySlug,
  type ProductDetail,
  type ProductImage,
} from "@/lib/supabase/catalog";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedResolveHeroPhoto } = vi.hoisted(() => ({
  mockedResolveHeroPhoto: vi.fn((): string | null => "/images/hero.jpg"),
}));

vi.mock("@/lib/hero-photo", () => ({
  resolveHeroPhoto: mockedResolveHeroPhoto,
}));

vi.mock("next/server", () => ({
  connection: vi.fn(async () => {}),
}));

vi.mock("@/lib/supabase/catalog", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/supabase/catalog")>();
  return {
    ...actual,
    getProductBySlug: vi.fn(),
  };
});

const mockedGetProductBySlug = vi.mocked(getProductBySlug);

function image(storage_path: string): ProductImage {
  return {
    id: `img-${storage_path}`,
    storage_path,
    alt_text: null,
    sort_order: 1,
    is_primary: true,
  };
}

function heroProduct(
  slug: string,
  name: string,
  price_bdt: number,
  images: ProductImage[] = [image(`/images/${slug}.webp`)],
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
  heroProduct("sample-round-a", "SAMPLE Round A", 950),
  heroProduct("sample-aviator-a", "SAMPLE Aviator A", 1450),
  heroProduct("sample-square-gold-a", "SAMPLE Square Gold A", 2400, [
    image("/images/sample-square-gold-a.jpg"),
  ]),
  heroProduct("sample-tortoise-a", "SAMPLE Tortoise A", 1900),
];

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetProductBySlug.mockImplementation(async (slug: string) => {
    const found = PRODUCTS.find((product) => product.slug === slug);
    return found ?? null;
  });
});

describe("HeroSliderSection", () => {
  it("renders the slider with live catalogue prices when all four products load", async () => {
    render(await HeroSliderSection());

    expect(
      screen.getByRole("heading", { level: 1, name: "Round" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shop Round" })).toHaveAttribute(
      "href",
      "/product/sample-round-a",
    );
    expect(screen.getByText("৳950")).toBeInTheDocument();
    expect(screen.getByText("01 / 04")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
  });

  it("renders the static hero when the catalogue cannot be loaded", async () => {
    mockedGetProductBySlug.mockRejectedValue(
      new CatalogueUnavailableError(),
    );
    render(await HeroSliderSection());

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Find sunglasses that fit you.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Shop sunglasses" }),
    ).toHaveAttribute("href", "/sunglasses");
    expect(
      screen.getByAltText(
        "Woman wearing white sunglasses outdoors in bright sunlight",
      ),
    ).toBeInTheDocument();
  });

  it("skips a missing product instead of showing a broken slide", async () => {
    mockedGetProductBySlug.mockImplementation(async (slug: string) => {
      if (slug === "sample-aviator-a") {
        return null;
      }
      const found = PRODUCTS.find((product) => product.slug === slug);
      return found ?? null;
    });
    render(await HeroSliderSection());

    expect(
      screen.getByRole("heading", { level: 1, name: "Round" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.getByText("01 / 03")).toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: "Aviator" }),
    ).not.toBeInTheDocument();
  });

  it("renders the static hero when no product can be shown", async () => {
    mockedGetProductBySlug.mockResolvedValue(null);
    render(await HeroSliderSection());

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Find sunglasses that fit you.",
      }),
    ).toBeInTheDocument();
  });

  it("renders the static hero when the products have no photos", async () => {
    mockedGetProductBySlug.mockImplementation(async (slug: string) => {
      const found = PRODUCTS.find((product) => product.slug === slug);
      return found ? { ...found, images: [] } : null;
    });
    render(await HeroSliderSection());

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Find sunglasses that fit you.",
      }),
    ).toBeInTheDocument();
  });
});

describe("HeroFallback (S-5 static hero)", () => {
  it("renders a finished typographic hero with no image when the photo is absent", () => {
    mockedResolveHeroPhoto.mockReturnValueOnce(null);
    render(<HeroFallback />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Find sunglasses that fit you.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByAltText(
        "Woman wearing white sunglasses outdoors in bright sunlight",
      ),
    ).not.toBeInTheDocument();
  });
});
