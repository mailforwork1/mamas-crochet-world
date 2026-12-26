import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "../router";
import { useStore } from "../store";
import { useCatalog } from "../catalog";
import { useSeo, productLd, organizationLd } from "../seo";
import { waLink } from "../utils/contact";
import { stillOf } from "../utils/media";
import ProductCard from "./ProductCard";
import ProductReviews from "./ProductReviews";
import { useReviews } from "../reviews";
import { HeartIcon, HookIcon, LeafIcon, SparkleIcon, WhatsAppIcon } from "./Icons";
import { formatPrice } from "../utils/cn";
import Media from "./Media";

const Chevron = ({ dir }: { dir: "l" | "r" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d={dir === "l" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function ProductPage({ id }: { id: string }) {
  const { getProduct, products: allProducts, settings } = useCatalog();
  const { addToCart, isWished, toggleWish, setCartOpen } = useStore();
  const product = getProduct(id);
  const { reviews, loaded: reviewsLoaded } = useReviews(id);

  const gallery = useMemo(
    () => Array.from(new Set([product?.image, ...(product?.gallery ?? [])].filter(Boolean) as string[])),
    [product]
  );
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  // new product → back to its first photo
  useEffect(() => {
    setActive(0);
    setQty(1);
    setZoom(false);
  }, [id]);

  const related = useMemo(() => {
    if (!product) return [];
    const same = allProducts.filter((p) => p.id !== product.id && p.subcategory === product.subcategory);
    const rest = allProducts.filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug && p.subcategory !== product.subcategory);
    return [...same, ...rest].slice(0, 4);
  }, [product, allProducts]);

  const type = product?.type ?? "Crochet";
  const shortDesc = (product?.description ?? "").slice(0, 155).replace(/\s+\S*$/, "") + "…";
  useSeo({
    title: product ? `${product.name} | Handmade Crochet ${type} in Pakistan | ${settings.siteName}` : `Product not found | ${settings.siteName}`,
    description: product ? shortDesc : settings.seoDescription,
    path: `/product/${id}`,
    image: stillOf([product?.image, ...(product?.gallery ?? [])]) ?? "/og-image.jpg",
    type: "product",
    noindex: !product,
    jsonLd: product ? [...productLd(product, settings, reviews), organizationLd(settings)] : [],
  });

  if (!product) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-32 text-center">
        <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">Little Oops</p>
        <h1 className="font-serif mt-4 text-4xl text-[#1a2560]">We couldn't find that piece.</h1>
        <p className="mt-4 text-[#1a2560]/70">It may have found a new home, or we may still be stitching it.</p>
        <Link
          to={{ name: "shop" }}
          className="mt-8 inline-block rounded-full bg-[#1a2560] px-8 py-3 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
        >
          Browse the shop
        </Link>
      </section>
    );
  }

  const total = product.price * qty;
  const url = typeof window !== "undefined" ? `${window.location.origin}/product/${product.id}` : "";
  const waText =
    `Assalam-o-Alaikum! I'd like to order from ${settings.siteName} 🧶\n\n` +
    `${product.name} x${qty} — ${formatPrice(total)}\n${url}\n\n` +
    `Please confirm availability, colour options and delivery.`;
  const wished = isWished(product.id);

  const go = (i: number) => setActive((i + gallery.length) % gallery.length);
  const handleAdd = () => {
    addToCart(product.id, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelled */
    }
  };

  const specs: { k: string; v?: string }[] = [
    { k: "Type", v: product.type },
    { k: "Materials", v: product.materials },
    { k: "Size", v: product.dimensions },
  ].filter((x) => x.v);

  return (
    <div className="relative overflow-x-clip pb-28 lg:pb-0">
      <div className="pointer-events-none absolute top-0 -left-24 h-96 w-96 rounded-full bg-[#fde2e3]/40 blur-3xl" />
      <div className="pointer-events-none absolute top-60 -right-24 h-96 w-96 rounded-full bg-[#e4d6f6]/40 blur-3xl" />

      {/* breadcrumb */}
      <nav aria-label="Breadcrumb" className="relative mx-auto max-w-7xl px-6 pt-7 text-[0.7rem] tracking-[0.16em] uppercase text-[#1a2560]/60">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li><Link to={{ name: "home" }} className="hover:text-[#d9101f]">Home</Link></li>
          <li aria-hidden>›</li>
          <li><Link to={{ name: "category", slug: product.categorySlug }} className="hover:text-[#d9101f]">{product.category}</Link></li>
          <li aria-hidden>›</li>
          <li className="text-[#1a2560] normal-case tracking-normal text-xs">{product.name}</li>
        </ol>
      </nav>

      <section className="relative mx-auto max-w-7xl px-6 pt-6 pb-12 grid lg:grid-cols-12 gap-8 lg:gap-14">
        {/* ---------- gallery ---------- */}
        <div className="lg:col-span-7 lg:sticky lg:top-28 lg:self-start">
          <div className="relative overflow-hidden rounded-[32px] bg-[#fdeee6]/50 ring-1 ring-white shadow-[0_30px_80px_-40px_rgba(217,16,31,0.35)]">
            <button type="button" onClick={() => setZoom(true)} aria-label="Enlarge photo" className="block w-full cursor-zoom-in">
              <Media
                key={gallery[active]}
                src={gallery[active]}
                alt={`${product.name} — handmade crochet, photo ${active + 1}`}
                width={640}
                height={800}
                fetchPriority="high"
                decoding="async"
                className="aspect-[4/5] w-full object-cover"
              />
            </button>
            {product.badge && (
              <span className="absolute top-4 left-4 rounded-full bg-[#fffaf6]/95 px-4 py-1.5 text-[0.65rem] font-medium tracking-[0.22em] uppercase text-[#d9101f] backdrop-blur-sm">
                {product.badge}
              </span>
            )}
            {gallery.length > 1 && (
              <>
                <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-[#fffaf6]/90 text-[#1a2560] shadow hover:bg-white transition">
                  <Chevron dir="l" />
                </button>
                <button type="button" onClick={() => go(active + 1)} aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full bg-[#fffaf6]/90 text-[#1a2560] shadow hover:bg-white transition">
                  <Chevron dir="r" />
                </button>
                <span className="absolute bottom-4 right-4 rounded-full bg-[#1a2560]/70 px-3 py-1 text-[0.65rem] tracking-[0.15em] text-white backdrop-blur-sm">
                  {active + 1} / {gallery.length}
                </span>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div ref={strip} className="mt-4 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
              {gallery.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === active}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-2xl transition ${
                    i === active ? "ring-2 ring-[#d9101f] ring-offset-2 ring-offset-[#fffaf6]" : "ring-1 ring-[#f7a1a6]/40 opacity-80 hover:opacity-100"
                  }`}
                >
                  <Media src={g} alt="" loading="lazy" decoding="async" width={64} height={80} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- buy box ---------- */}
        <div className="lg:col-span-5">
          <p className="inline-flex items-center gap-2 text-[0.68rem] tracking-[0.28em] uppercase text-[#d9101f]">
            <SparkleIcon size={12} />
            <Link to={{ name: "category", slug: product.categorySlug }} className="hover:text-[#1a2560]">{product.category}</Link>
          </p>
          <h1 className="font-serif mt-3 text-4xl md:text-[2.9rem] leading-[1.08] text-[#1a2560]">{product.name}</h1>
          {product.tagline && <p className="font-script text-2xl text-[#d9101f] mt-2">{product.tagline}</p>}

          <div className="mt-6 flex items-end gap-3">
            <span className="font-serif text-4xl text-[#1a2560]">{formatPrice(product.price)}</span>
            <span className="mb-1.5 rounded-full bg-[#cdeedd]/60 px-3 py-1 text-[0.65rem] tracking-[0.12em] uppercase text-[#1f7a52]">In stock · made to order</span>
          </div>
          <p className="mt-1 text-xs text-[#1a2560]/55">Price for one piece · Cash on delivery</p>

          {product.description && <p className="mt-6 text-[#1a2560]/80 leading-relaxed">{product.description}</p>}

          {product.details && product.details.length > 0 && (
            <ul className="mt-5 grid gap-2 text-sm text-[#1a2560]/80">
              {product.details.map((d) => (
                <li key={d} className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d9101f]" />{d}</li>
              ))}
            </ul>
          )}

          {/* quantity + actions */}
          <div className="mt-8 rounded-3xl bg-white/70 p-5 ring-1 ring-[#f7a1a6]/30 shadow-[0_20px_60px_-40px_rgba(26,37,96,0.4)]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[0.7rem] tracking-[0.2em] uppercase text-[#1a2560]/70">Quantity</span>
              <div className="inline-flex items-center rounded-full bg-[#fffaf6] ring-1 ring-[#f7a1a6]/40">
                <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity" className="h-11 w-11 grid place-items-center text-[#1a2560]/70 hover:text-[#d9101f]">−</button>
                <span className="w-9 text-center font-serif text-lg" aria-live="polite">{qty}</span>
                <button type="button" onClick={() => setQty(qty + 1)} aria-label="Increase quantity" className="h-11 w-11 grid place-items-center text-[#1a2560]/70 hover:text-[#d9101f]">+</button>
              </div>
              <span className="font-serif text-xl text-[#1a2560]">{formatPrice(total)}</span>
            </div>

            <a
              href={waLink(settings.whatsapp, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-center gap-2.5 rounded-full bg-[#128c4a] px-6 py-4 text-xs font-medium tracking-[0.2em] uppercase text-white shadow-[0_18px_40px_-20px_rgba(18,140,74,0.8)] hover:bg-[#0e7a40] transition"
            >
              <WhatsAppIcon size={18} /> Order on WhatsApp
            </a>

            <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="rounded-full bg-[#1a2560] px-5 py-3.5 text-xs font-medium tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
              >
                {added ? "✿ Added to basket" : "Add to Basket"}
              </button>
              <button
                type="button"
                aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={wished}
                onClick={() => toggleWish(product.id)}
                className={`grid h-12 w-12 place-items-center rounded-full ring-1 ring-[#f7a1a6]/40 transition ${wished ? "bg-[#d9101f] text-white" : "bg-white text-[#d9101f] hover:bg-[#fde2e3]"}`}
              >
                <HeartIcon />
              </button>
              <button
                type="button"
                aria-label="Share this product"
                onClick={share}
                className="grid h-12 min-w-12 place-items-center rounded-full bg-white px-3 text-[#1a2560] ring-1 ring-[#f7a1a6]/40 hover:bg-[#fde2e3] transition text-xs"
              >
                {copied ? "Copied" : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M12 3v12M8 7l4-4 4 4M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </div>
            {added && (
              <button type="button" onClick={() => setCartOpen(true)} className="mt-3 w-full text-center text-xs text-[#d9101f] underline underline-offset-4">
                View basket & checkout
              </button>
            )}
          </div>

          {/* trust strip */}
          <ul className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              { Icon: HookIcon, t: "Handmade", s: "made to order" },
              { Icon: LeafIcon, t: "Your colours", s: "ask on WhatsApp" },
              { Icon: SparkleIcon, t: "Pakistan-wide", s: "cash on delivery" },
            ].map(({ Icon, t, s }) => (
              <li key={t} className="rounded-2xl bg-white/70 p-3.5 ring-1 ring-[#f7a1a6]/25">
                <Icon className="mx-auto text-[#d9101f]" size={20} />
                <p className="mt-2 text-[0.66rem] tracking-[0.16em] uppercase text-[#1a2560]">{t}</p>
                <p className="text-[0.62rem] text-[#1a2560]/60 mt-0.5">{s}</p>
              </li>
            ))}
          </ul>

          {/* details accordion */}
          <div className="mt-8 divide-y divide-[#f7a1a6]/30 rounded-3xl bg-white/60 ring-1 ring-[#f7a1a6]/25">
            {[
              specs.length > 0 && {
                t: "Materials & size",
                body: (
                  <dl className="grid gap-2 text-sm">
                    {specs.map((s) => (
                      <div key={s.k} className="grid grid-cols-[6.5rem_1fr] gap-3"><dt className="text-[#1a2560]/55">{s.k}</dt><dd className="text-[#1a2560]/85">{s.v}</dd></div>
                    ))}
                  </dl>
                ),
              },
              product.care && product.care.length > 0 && {
                t: "Care instructions",
                body: <ul className="grid gap-1.5 text-sm text-[#1a2560]/80 list-disc pl-5">{product.care.map((c) => <li key={c}>{c}</li>)}</ul>,
              },
              {
                t: "Ordering & delivery",
                body: (
                  <p className="text-sm leading-relaxed text-[#1a2560]/80">
                    Tap <strong>Order on WhatsApp</strong> and your message is ready to send. Every piece is made to order, so please tell us the colour and size you would like.
                    We deliver all over Pakistan with cash on delivery
                    {settings.freeWrapOver ? ` — free gift wrapping on orders over ${formatPrice(settings.freeWrapOver)}` : ""}.
                  </p>
                ),
              },
            ]
              .filter(Boolean)
              .map((s, i) => {
                const sec = s as { t: string; body: React.ReactNode };
                return (
                  <details key={sec.t} open={i === 0} className="group px-5 py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between text-[0.72rem] tracking-[0.2em] uppercase text-[#1a2560]">
                      {sec.t}
                      <span className="text-[#d9101f] transition group-open:rotate-45 text-lg leading-none">+</span>
                    </summary>
                    <div className="pt-3">{sec.body}</div>
                  </details>
                );
              })}
          </div>
        </div>
      </section>

      <ProductReviews productId={product.id} productName={product.name} reviews={reviews} loaded={reviewsLoaded} />

      {/* related products */}
      {related.length > 0 && (
        <section className="relative mx-auto max-w-7xl px-6 pb-20">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-3xl md:text-4xl text-[#1a2560]">You may also <em className="font-script text-[#d9101f] not-italic">love</em></h2>
            <Link to={{ name: "category", slug: product.categorySlug }} className="text-xs tracking-[0.2em] uppercase text-[#d9101f] hover:text-[#1a2560]">
              See all {product.category} →
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-9">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* mobile order bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#f7a1a6]/30 bg-[#fffaf6]/95 px-4 pt-3 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs text-[#1a2560]/60">{product.name}</p>
            <p className="font-serif text-xl text-[#1a2560] leading-none">{formatPrice(total)}</p>
          </div>
          <a
            href={waLink(settings.whatsapp, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex items-center gap-2 rounded-full bg-[#128c4a] px-5 py-3 text-[0.68rem] font-medium tracking-[0.16em] uppercase text-white"
          >
            <WhatsAppIcon size={16} /> Order
          </a>
          <button type="button" onClick={handleAdd} className="rounded-full bg-[#1a2560] px-4 py-3 text-[0.68rem] tracking-[0.16em] uppercase text-[#fffaf6]">
            {added ? "Added" : "Add"}
          </button>
        </div>
      </div>

      {/* photo viewer */}
      {zoom && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-[#0f1740]/90 p-4" role="dialog" aria-modal="true" aria-label="Product photo" onClick={() => setZoom(false)}>
          <button type="button" aria-label="Close" className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/25" onClick={() => setZoom(false)}>×</button>
          {gallery.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); go(active - 1); }} className="absolute left-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><Chevron dir="l" /></button>
              <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); go(active + 1); }} className="absolute right-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><Chevron dir="r" /></button>
            </>
          )}
          <Media src={gallery[active]} alt={product.name} className="max-h-[90vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
