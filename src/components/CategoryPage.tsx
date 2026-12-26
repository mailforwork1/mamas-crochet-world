import { useEffect, useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import { useRouter, Link } from "../router";
import { useCatalog } from "../catalog";
import { SparkleIcon } from "./Icons";
import { useSeo, organizationLd } from "../seo";
import { stillOf } from "../utils/media";
import Media from "./Media";

export default function CategoryPage({ slug }: { slug?: string }) {
  const { navigate } = useRouter();
  const { categories, products: allProducts, productsByCategory, productsBySubcategory, settings } = useCatalog();
  const meta = categories.find((c) => c.slug === slug);
  const isShop = !slug || slug === "all";

  const items = useMemo(
    () => (isShop ? allProducts : productsByCategory(slug!)),
    [slug, isShop]
  );
  const subgroups = useMemo(
    () => (isShop ? [] : productsBySubcategory(slug!)),
    [slug, isShop]
  );

  const [sub, setSub] = useState<string>("all");

  // reset to the first sub-category whenever the category changes
  useEffect(() => {
    setSub("all");
  }, [slug, isShop]);
  const [sort, setSort] = useState<"featured" | "priceAsc" | "priceDesc">("featured");

  const filtered = useMemo(() => {
    let list = sub === "all" ? items : items.filter((p) => p.subcategory === sub);
    if (sort === "priceAsc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "priceDesc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [items, sub, sort]);

  const seoName = isShop ? "All Handmade Crochet Products" : meta?.name ?? "Shop";
  useSeo({
    title: isShop
      ? `Shop Handmade Crochet in Pakistan | Keychains, Baby Wear, Bags | ${settings.siteName}`
      : meta?.seoTitle ?? `${seoName} | ${settings.siteName}`,
    description: isShop
      ? "Browse every handmade crochet product: keychains, pouches, baby dresses, bags, home decor, cards and more. Made to order in Pakistan. Order on WhatsApp."
      : meta?.seoDescription ?? settings.seoDescription,
    path: isShop ? "/shop" : `/category/${slug}`,
    image: stillOf(items.slice(0, 12).map((p) => p.image)) ?? "/og-image.jpg",
    noindex: !isShop && !meta,
    jsonLd: [
      organizationLd(settings),
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: seoName,
        url: typeof window !== "undefined" ? window.location.origin + (isShop ? "/shop" : `/category/${slug}`) : "",
        hasPart: items.slice(0, 24).map((p) => ({
          "@type": "Product",
          name: p.name,
          image: typeof window !== "undefined" ? window.location.origin + p.image : p.image,
          url: typeof window !== "undefined" ? window.location.origin + `/product/${p.id}` : "",
          offers: { "@type": "Offer", priceCurrency: "PKR", price: String(p.price), availability: "https://schema.org/InStock" },
        })),
      },
    ],
  });

  return (
    <div className="relative">
      {/* Hero banner */}
      <section className="relative overflow-hidden border-b border-[#fde2e3]/50">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#fde2e3]/40 blur-3xl" />
        <div className="pointer-events-none absolute top-20 -right-24 h-96 w-96 rounded-full bg-[#e4d6f6]/40 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 pt-10 pb-14">
          {/* Breadcrumb */}
          <nav className="text-xs tracking-[0.18em] uppercase text-[#1a2560]/60">
            <Link to={{ name: "home" }}  className="hover:text-[#d9101f]">Home</Link>
            <span className="mx-2">·</span>
            <Link to={{ name: "shop" }}  className="hover:text-[#d9101f]">Shop</Link>
            {!isShop && (
              <>
                <span className="mx-2">·</span>
                <span className="text-[#1a2560]">{meta?.name}</span>
              </>
            )}
          </nav>

          <div className="mt-8 grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="inline-flex items-center gap-2 text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">
                <SparkleIcon size={12} /> {isShop ? "The Whole Cottage" : meta?.name}
              </p>
              <h1 className="font-serif mt-4 text-5xl md:text-6xl leading-[1.05] text-[#1a2560]">
                {isShop ? "Shop the Full Collection" : meta?.name}
              </h1>
              <p className="mt-4 max-w-xl text-[#1a2560]/75 leading-relaxed">
                {isShop
                  ? "Everything we make — keychains, pouches, baby wear, bags, home decor and handmade gifts, crocheted by hand and made to order."
                  : meta?.tagline}
              </p>
            </div>
            <div className="lg:col-span-4 text-sm text-[#1a2560]/70">
              <div className="rounded-2xl bg-white/70 ring-1 ring-[#f7a1a6]/25 p-5">
                <p className="text-[0.7rem] tracking-[0.22em] uppercase text-[#d9101f]">Handmade care</p>
                <p className="mt-2 leading-relaxed">
                  Every piece is crocheted by hand and made to order. Message us on WhatsApp for your own colours and sizes.
                </p>
              </div>
            </div>
          </div>

          {/* Sub-category cards */}
          {!isShop && subgroups.length > 0 && (
            <div className="mt-10">
              <p className="text-[0.65rem] tracking-[0.28em] uppercase text-[#1a2560]/50 mb-4">
                Browse {meta?.name}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                <button
                  type="button"
                  onClick={() => setSub("all")}
                  aria-pressed={sub === "all"}
                  className={`group relative aspect-[4/3] overflow-hidden rounded-3xl text-left transition-all duration-500 ${
                    sub === "all" ? "ring-2 ring-[#d9101f] shadow-lg" : "ring-1 ring-[#f7a1a6]/30 hover:shadow-xl"
                  }`}
                >
                  <Media src={meta?.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  <div className={`absolute inset-0 ${sub === "all" ? "bg-gradient-to-t from-[#d9101f]/90 via-[#0f1740]/40 to-[#0f1740]/10" : "bg-gradient-to-t from-[#0f1740]/85 via-[#0f1740]/25 to-[#0f1740]/5"}`} />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-white/20 backdrop-blur-sm text-white rounded-full mb-1.5">{items.length} Products</span>
                    <h3 className="font-serif text-sm md:text-base font-semibold text-white leading-tight">Show everything</h3>
                  </div>
                </button>
                {subgroups.map((g) => {
                  const active = sub === g.name;
                  return (
                    <button
                      key={g.name}
                      onClick={() => setSub(g.name)}
                      aria-pressed={active}
                      className={`group relative aspect-[4/3] overflow-hidden rounded-3xl text-left transition-all duration-500 ${
                        active
                          ? "ring-2 ring-[#d9101f] shadow-lg"
                          : "ring-1 ring-[#f7a1a6]/30 hover:shadow-xl"
                      }`}
                    >
                      <Media
                        src={g.image}
                        alt={g.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        className={`absolute inset-0 transition ${
                          active
                            ? "bg-gradient-to-t from-[#d9101f]/90 via-[#0f1740]/40 to-[#0f1740]/10"
                            : "bg-gradient-to-t from-[#0f1740]/85 via-[#0f1740]/25 to-[#0f1740]/5"
                        }`}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-white/20 backdrop-blur-sm text-white rounded-full mb-1.5">
                          {g.items.length} Products
                        </span>
                        <h3 className="font-serif text-sm md:text-base font-semibold text-white leading-tight">
                          {g.name}
                        </h3>
                      </div>
                      {active && (
                        <span className="absolute top-3 right-3 grid h-6 w-6 place-items-center rounded-full bg-white text-[#d9101f]">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                            <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Category quick-links (shop page only) */}
      {isShop && (
        <section className="mx-auto max-w-7xl px-6 pt-12">
          <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
            {categories.map((c) => (
              <Link to={{ name: "category", slug: c.slug }}
                key={c.slug}
                className="group rounded-2xl bg-white/60 ring-1 ring-[#f7a1a6]/25 p-3 hover:bg-white hover:shadow transition text-center"
              >
                <div className="mx-auto h-14 w-14 rounded-xl overflow-hidden">
                  <Media src={c.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover group-hover:scale-105 transition" />
                </div>
                <p className="mt-2 text-[0.6rem] tracking-[0.15em] uppercase text-[#1a2560] leading-tight">
                  {c.short}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Toolbar + product grid */}
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-center justify-between border-y border-[#f7a1a6]/30 py-4">
          <p className="text-xs tracking-[0.18em] uppercase text-[#1a2560]/70">
            {filtered.length} pieces
          </p>
          <label className="text-xs tracking-[0.18em] uppercase text-[#1a2560]/70 flex flex-wrap items-center gap-2 max-w-full">
            Sort
            <select
              value={sort}
              style={{ maxWidth: "11rem" }}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="bg-transparent border-b border-[#f7a1a6]/50 px-2 py-1 text-[#1a2560] outline-none focus:border-[#d9101f]"
            >
              <option value="featured">Featured</option>
              <option value="priceAsc">Price · Low to High</option>
              <option value="priceDesc">Price · High to Low</option>
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-serif text-2xl text-[#1a2560]">Nothing here yet — but soon.</p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Sister categories */}
      {!isShop && (
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="border-t border-[#f7a1a6]/30 pt-12">
            <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f] text-center">
              Wander a little further
            </p>
            <h2 className="font-serif text-center mt-3 text-3xl text-[#1a2560]">
              More cottage corners
            </h2>
            <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
              {categories
                .filter((c) => c.slug !== slug)
                .slice(0, 4)
                .map((c) => (
                  <Link to={{ name: "category", slug: c.slug }}
                    key={c.slug}
                    className="group relative overflow-hidden rounded-[24px] text-left"
                  >
                    <Media src={c.image} alt="" loading="lazy" decoding="async" className="aspect-[4/5] w-full object-cover group-hover:scale-105 transition duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1a2560]/70 via-[#1a2560]/10 to-transparent" />
                    <div className="absolute inset-x-4 bottom-4 text-[#fffaf6]">
                      <p className="font-serif text-lg">{c.short}</p>
                      <p className="text-[0.6rem] tracking-[0.2em] uppercase opacity-80 mt-1">
                        Explore →
                      </p>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        </section>
      )}

      {!isShop && meta?.intro && (
        <section className="mx-auto max-w-4xl px-6 pb-20 pt-4 text-center">
          <h2 className="font-serif text-2xl md:text-3xl text-[#1a2560]">About our handmade {meta.short.toLowerCase()}</h2>
          <p className="mt-4 text-[#1a2560]/75 leading-relaxed">{meta.intro}</p>
          <p className="mt-4 text-sm text-[#1a2560]/60">
            Not sure which one to pick? Send us a message on WhatsApp — we'll help you choose and can make it in your favourite colours.
          </p>
        </section>
      )}
    </div>
  );
}
