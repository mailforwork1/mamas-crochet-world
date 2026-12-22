import type { Product } from "./components/ProductCard";
import raw from "./catalog.json";

/* ==================================================================
   CATALOG DATA
   All products and categories live in  src/catalog.json  (one entry per product, with
   its photos in /public/images/p/). The build also reads that file to create one
   search-engine-friendly page per product (see scripts/prerender.mjs).
   Prices in the file are starting prices — change them any time in Admin → Products.
   ================================================================== */

export type ProductDetail = Product & {
  category: string;         // Top-level (e.g. "Keychains & Charms")
  categorySlug: string;     // e.g. "keychains"
  subcategory?: string;     // e.g. "Cartoon & Anime Characters"
  type?: string;            // short type used in page titles, e.g. "Keychain"
  tagline?: string;
  description?: string;
  details?: string[];
  care?: string[];
  materials?: string;
  dimensions?: string;
  gallery?: string[];
  colors?: { name: string; hex: string }[];
  sizes?: string[];
};

export type CategoryMeta = {
  slug: string;
  name: string;
  short: string;
  tagline: string;
  image: string;
  /** search-engine title / description / intro paragraph for the category page */
  seoTitle?: string;
  seoDescription?: string;
  intro?: string;
};

/** Bump when catalog.json changes in a big way, so an older published copy is replaced. */
export const CATALOG_VERSION: number = (raw as { version: number }).version;

export const allProducts: ProductDetail[] = (raw as { products: unknown }).products as ProductDetail[];
export const categories: CategoryMeta[] = (raw as { categories: unknown }).categories as CategoryMeta[];

export const getProduct = (id: string) => allProducts.find((x) => x.id === id);

export const productsByCategory = (slug: string) =>
  allProducts.filter((p) => p.categorySlug === slug);

/* Sub-category cover images — empty = use the first product's photo */
export const subImages: Record<string, string> = {};

export const productsBySubcategory = (slug: string) => {
  const list = productsByCategory(slug);
  const groups = new Map<string, ProductDetail[]>();
  list.forEach((p) => {
    const key = p.subcategory ?? "Everything";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  });
  return Array.from(groups.entries()).map(([name, items]) => ({
    name,
    items,
    image: subImages[name] ?? items[0]?.image ?? "",
  }));
};

/* Home-page groupings (a curated slice of the catalog) */
export const newArrivals: Product[] = allProducts.filter((p) => p.badge === "New").slice(0, 5);
export const favorites: Product[] = allProducts.filter((p) => p.badge === "Bestseller").slice(0, 8);

export const homeDecorFeatured: Product[] = productsByCategory("home-decor").slice(0, 4);
export const kitchenFeatured: Product[] = productsByCategory("kitchen").slice(0, 4);
export const apparelFeatured: Product[] = productsByCategory("apparel").slice(0, 4);
export const keychainsFeatured: Product[] = productsByCategory("keychains").slice(0, 4);

/* ---------- Sample reviews (hidden by default — replace with real customer reviews) ---------- */
export type Review = { quote: string; name: string; role: string };

export const testimonials: Review[] = [
  {
    quote:
      "Ordered a cardigan for my daughter's birthday and it came wrapped so neatly, with a little handwritten note. The stitching is far better than the readymade ones from Liberty Market.",
    name: "Ayesha Tariq",
    role: "Lahore",
  },
  {
    quote:
      "I got the strawberry basket for my kitchen counter and everyone who visits asks where it's from. Delivery to Karachi took four days, packed properly, nothing damaged.",
    name: "Fatima Siddiqui",
    role: "Karachi",
  },
  {
    quote:
      "Bought keychains for my nieces on Eid. Honestly did not expect this quality at this price — the yarn is soft and the little faces are stitched so neatly. Will order again.",
    name: "Hira Khan",
    role: "Islamabad",
  },
];
