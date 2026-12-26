import { lazy, Suspense } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ProductPage from "./components/ProductPage";
import CategoryPage from "./components/CategoryPage";
import { HookIcon, LeafIcon, SparkleIcon, StarIcon } from "./components/Icons";
import { useRouter, Link } from "./router";
import Panels from "./components/Panels";
import { useCatalog } from "./catalog";
import { formatPrice } from "./utils/cn";
import { testimonials } from "./data";
import { useSeo, organizationLd } from "./seo";
import Media from "./components/Media";

// the admin panel is only downloaded when the owner opens /#/admin
const AdminPage = lazy(() => import("./components/AdminPage"));

export default function App() {
  const { route } = useRouter();

  return (
    <div className="min-h-screen bg-[#fffaf6] text-[#1a2560] overflow-x-clip">
      <Header />
      {route.name === "admin" ? (
        <Suspense fallback={<div className="min-h-[60vh] grid place-items-center text-sm text-[#1a2560]/50">Loading…</div>}>
          <AdminMeta />
          <AdminPage />
        </Suspense>
      ) : route.name === "product" ? (
        <ProductPage id={route.id} />
      ) : route.name === "category" ? (
        <CategoryPage slug={route.slug} />
      ) : route.name === "shop" ? (
        <CategoryPage />
      ) : (
        <>
          <HomeMeta />
          <Hero />
          <Marquee />
          <Categories />
          <NewArrivals />
          <HandmadeStory />
          <Testimonials />
          <HomeSeoText />
        </>
      )}
      <Footer />
      <CreditBadge />
      <Panels />
    </div>
  );
}

/* ---------- SEO ---------- */
/** Small floating credit button — can be switched off in Admin → Settings */
function CreditBadge() {
  const { settings } = useCatalog();
  const { route } = useRouter();
  if (!settings.showCredit || route.name === "admin") return null;
  return (
    <a
      href="https://digital-dynamo-marketing.netlify.app"
      target="_blank"
      rel="noopener noreferrer"
      className={`fixed left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/90 px-3.5 py-1.5 text-[0.62rem] tracking-[0.08em] text-[#1a2560]/80 shadow-lg ring-1 ring-[#f7a1a6]/40 backdrop-blur hover:text-[#d9101f] hover:bg-white transition ${
        route.name === "product" ? "bottom-24 lg:bottom-4" : "bottom-4"
      }`}
    >
      <span aria-hidden className="text-[#d9101f]">✦</span> Website Designed By <strong className="font-semibold">Digital Dynamo</strong>
    </a>
  );
}

function AdminMeta() {
  useSeo({ title: "Admin", description: "Shop admin", path: "/admin", noindex: true });
  return null;
}

function HomeMeta() {
  const { settings } = useCatalog();
  useSeo({
    title: `${settings.seoTitle} | ${settings.siteName}`,
    description: settings.seoDescription,
    path: "/",
    image: settings.heroImage,
    jsonLd: [
      organizationLd(settings),
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: settings.siteName,
        url: typeof window !== "undefined" ? window.location.origin + "/" : "",
      },
    ],
  });
  return null;
}

const FAQ: { q: string; a: string }[] = [
  { q: "How do I place an order?", a: "Open any product and tap “Order on WhatsApp”. Your order message opens in WhatsApp — just press Send and we will confirm the details with you." },
  { q: "Can I choose my own colours and size?", a: "Yes. Everything is crocheted by hand and made to order, so tell us the colours and size you would like and we will make it for you." },
  { q: "Do you deliver all over Pakistan?", a: "Yes, we deliver across Pakistan with cash on delivery. Delivery time depends on the item and your city — we confirm it on WhatsApp." },
  { q: "Do you take custom crochet orders?", a: "Absolutely. Send us a photo or an idea on WhatsApp — keychains, baby sets, bags, gifts and more can be made to order." },
];

function HomeSeoText() {
  const { categories, settings } = useCatalog();
  return (
    <section className="mx-auto max-w-5xl px-6 pb-24 pt-6">
      <div className="rounded-[32px] bg-white/60 p-8 md:p-12 ring-1 ring-[#f7a1a6]/25">
        <h2 className="font-serif text-3xl md:text-4xl text-[#1a2560]">
          Handmade crochet in Pakistan, <em className="font-script not-italic text-[#d9101f]">made with love</em>
        </h2>
        <p className="mt-5 text-[#1a2560]/75 leading-relaxed">
          {settings.siteName} is a handmade crochet shop in Pakistan. We crochet keychains and bag charms, cute pouches, baby dresses and baby boy sets,
          baby shoes, sweaters, crochet bags and purses, earrings, hair pins, coasters, baskets, gift boxes, home decor and greeting cards —
          every piece stitched by hand and made to order in your favourite colours. They make perfect gifts for birthdays, Eid, weddings and baby showers.
        </p>
        <p className="mt-4 text-[#1a2560]/75 leading-relaxed">
          Browse by category:{" "}
          {categories.map((c, i) => (
            <span key={c.slug}>
              <Link to={{ name: "category", slug: c.slug }} className="text-[#d9101f] underline underline-offset-4 hover:text-[#1a2560]">{c.short}</Link>
              {i < categories.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>

        <h3 className="font-serif text-2xl text-[#1a2560] mt-10">Frequently asked questions</h3>
        <div className="mt-4 divide-y divide-[#f7a1a6]/30 rounded-2xl bg-[#fffaf6]/70 ring-1 ring-[#f7a1a6]/25">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-serif text-lg text-[#1a2560]">
                {f.q}
                <span className="text-[#d9101f] text-xl transition group-open:rotate-45">+</span>
              </summary>
              <p className="pt-3 text-sm leading-relaxed text-[#1a2560]/75">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- HERO ---------- */
function Hero() {
  const { settings } = useCatalog();
  return (
    <section className="relative overflow-hidden">
      {/* Decorative botanical blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#fde2e3]/40 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -right-24 h-96 w-96 rounded-full bg-[#e4d6f6]/40 blur-3xl" />

      <div className="mx-auto max-w-7xl px-6 pt-10 lg:pt-16 pb-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="min-w-0 lg:col-span-5 relative z-10 float-up">
          <p className="inline-flex items-center gap-2 text-[0.7rem] tracking-[0.3em] uppercase text-[#d9101f]">
            <SparkleIcon size={14} /> {settings.heroEyebrow}
          </p>
          <h1 className="font-serif mt-5 text-5xl md:text-6xl lg:text-[4.6rem] leading-[1.02] text-[#1a2560]">
            {settings.heroLine1}{" "}
            <span className="font-script text-[#d9101f] italic font-normal">{settings.heroScript}</span>
            <br />
            {settings.heroLine2}
            <br />
            <span className="text-[#48a878]">{settings.heroLine3}</span>
          </h1>
          <p className="mt-7 max-w-md text-base md:text-lg leading-relaxed text-[#1a2560]/75">
            {settings.heroText}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#home-decor"
              className="rounded-full bg-[#1a2560] px-8 py-4 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition shadow-[0_18px_40px_-20px_rgba(26,37,96,0.55)]"
            >
              {settings.heroButton}
            </a>
            <a
              href="#story"
              className="group inline-flex items-center gap-3 text-sm text-[#1a2560] hover:text-[#d9101f] transition"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-white ring-1 ring-[#f7a1a6]/30">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              </span>
              <span className="tracking-[0.2em] uppercase text-[0.72rem]">Our story</span>
            </a>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-3 sm:flex sm:items-center sm:gap-8">
            <Stat number={settings.stat1Value} label={settings.stat1Label} />
            <span className="hidden sm:block h-8 w-px bg-[#f7a1a6]/50" />
            <Stat number={settings.stat2Value} label={settings.stat2Label} />
            <span className="hidden sm:block h-8 w-px bg-[#f7a1a6]/50" />
            <Stat number={settings.stat3Value} label={settings.stat3Label} />
          </div>
        </div>

        {/* Hero image */}
        <div className="min-w-0 lg:col-span-7 relative">
          <div className="relative">
            <div className="absolute -inset-4 rounded-[44px] bg-gradient-to-br from-[#fde2e3] via-[#fffaf6] to-[#cdeedd]/60 blur-xl opacity-70" />
            <div className="relative overflow-hidden rounded-[40px] ring-1 ring-white/60 shadow-[0_40px_120px_-40px_rgba(217,16,31,0.45)]">
              <Media
                src={settings.heroImage}
                alt="Handmade crochet by Mama's Crochet World"
                width={864}
                height={1296}
                fetchPriority="high"
                decoding="async"
                className="h-[520px] md:h-[640px] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a2560]/30 via-transparent to-transparent" />

              {/* Floating product card (can be switched off in Admin → Settings) */}
              {settings.heroCardShow && (
                <div className="absolute bottom-6 left-6 right-6 md:right-auto md:max-w-xs rounded-2xl bg-[#fffaf6]/95 backdrop-blur-md p-4 ring-1 ring-white shadow-xl">
                  <div className="flex items-center gap-3">
                    {settings.heroCardImage && (
                      <Media src={settings.heroCardImage} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 rounded-xl object-cover" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-base text-[#1a2560] truncate">{settings.heroCardTitle}</p>
                      <div className="flex items-center gap-1 text-[#f27c84] mt-0.5">
                        {Array.from({ length: 5 }).map((_, i) => <StarIcon key={i} size={11} />)}
                        {settings.heroCardNote && (
                          <span className="ml-1 text-[0.65rem] text-[#1a2560]/55">{settings.heroCardNote}</span>
                        )}
                      </div>
                    </div>
                    <span className="text-sm text-[#d9101f] font-medium">{settings.heroCardPrice}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Decorative badge */}
            <div className="hidden md:flex absolute -top-6 -left-6 h-28 w-28 rounded-full bg-[#fffaf6] ring-1 ring-[#f7a1a6]/30 items-center justify-center text-center text-[0.55rem] tracking-[0.25em] uppercase text-[#d9101f] shadow-lg rotate-[-10deg]">
              <span>Made<br />with<br />♥ Love</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ number, label }: { number: string; label: string }) {
  return (
    <div className="min-w-0">
      <div className="font-serif text-xl sm:text-2xl text-[#1a2560] break-words leading-tight">{number}</div>
      <div className="text-[0.58rem] sm:text-[0.65rem] tracking-[0.14em] sm:tracking-[0.22em] uppercase text-[#1a2560]/55 mt-1 break-words">{label}</div>
    </div>
  );
}

/* ---------- MARQUEE / VALUE BAR ---------- */
function Marquee() {
  const { settings } = useCatalog();
  const icons = [<HookIcon />, <LeafIcon />, <SparkleIcon />];
  const items = settings.valueBar
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6)
    .map((text, i) => ({ icon: icons[i % icons.length], text }));
  if (items.length === 0) return null;
  return (
    <section className="border-y border-[#fde2e3]/60 bg-[#fffaf6]">
      <div className="mx-auto max-w-7xl px-6 py-5 grid grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-6 text-[#1a2560]/80">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-3 text-xs tracking-[0.16em] uppercase">
            <span className="text-[#d9101f]">{it.icon}</span>
            <span className="leading-tight">{it.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- CATEGORIES ---------- */
function Categories() {
  const { navigate } = useRouter();
  const { categories, productsByCategory } = useCatalog();
  const sizes = ["normal", "wide", "normal", "wide", "normal", "normal", "normal", "wide", "normal"] as const;

  return (
    <section id="categories" className="mx-auto max-w-7xl px-6 pt-24">
      <div className="text-center mb-10 md:mb-14">
        <p className="text-[0.7rem] md:text-xs font-medium uppercase tracking-[0.28em] text-[#d9101f] mb-3">
          ✦ Explore Our Collection
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#1a2560]">
          Shop by <span className="italic text-[#d9101f]">Category</span>
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {categories.map((c, i) => {
          const size = sizes[i] ?? "normal";
          const count = productsByCategory(c.slug).length;
          return (
            <Link to={{ name: "category", slug: c.slug }}
              key={c.slug}
              className={`group relative overflow-hidden rounded-3xl text-left shadow-sm hover:shadow-xl transition-all duration-500 ${
                size === "wide" ? "aspect-[16/9] md:col-span-2" : "aspect-[4/3]"
              }`}
            >
              <Media
                src={c.image || productsByCategory(c.slug)[0]?.image || "/og-image.jpg"}
                alt={c.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f1740]/85 via-[#0f1740]/20 to-[#0f1740]/5" />
              <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                {count > 0 && (
                  <span className="inline-block px-2.5 py-0.5 text-[10px] font-semibold bg-white/20 backdrop-blur-sm text-white rounded-full mb-2">
                    {count} Products
                  </span>
                )}
                <h3 className="font-serif text-lg md:text-xl font-semibold text-white mb-1 leading-tight">
                  {c.name}
                </h3>
                <span className="text-[0.65rem] font-medium text-white/80 uppercase tracking-[0.18em] flex items-center gap-1 group-hover:gap-2 transition-all">
                  Shop Now
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-10 text-center">
        <Link to={{ name: "shop" }}
          className="rounded-full bg-[#1a2560] px-8 py-3 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
        >
          Shop the full collection →
        </Link>
      </div>
    </section>
  );
}

function SectionTitle({
  eyebrow,
  title,
  subtitle,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={align === "center" ? "text-center max-w-2xl mx-auto" : "max-w-xl"}>
      <p className="inline-flex items-center gap-3 text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">
        <span className="h-px w-6 bg-[#f27c84]" />
        {eyebrow}
        <span className="h-px w-6 bg-[#f27c84]" />
      </p>
      <h2 className="font-serif mt-4 text-4xl md:text-5xl text-[#1a2560] leading-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-base text-[#1a2560]/70 leading-relaxed">{subtitle}</p>
      )}
    </div>
  );
}

/* ---------- NEW ARRIVALS ---------- */
function NewArrivals() {
  const { navigate } = useRouter();
  const { newArrivals } = useCatalog();
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <div className="flex items-end justify-between flex-wrap gap-6">
        <SectionTitle
          eyebrow="Fresh off the hook"
          title="New Arrivals"
          subtitle="Tiny new wonders just stitched and wrapped in tissue."
          align="left"
        />
        <Link to={{ name: "shop" }}
          className="text-xs tracking-[0.22em] uppercase text-[#d9101f] hover:text-[#1a2560] transition"
        >
          View all →
        </Link>
      </div>

      {/* Bento grid — first piece large, four beside it */}
      <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 auto-rows-[190px] md:auto-rows-[215px]">
        {newArrivals.map((p, i) => (
          <Link to={{ name: "product", id: p.id }}
            key={p.id}
            className={`group relative overflow-hidden rounded-3xl text-left shadow-sm hover:shadow-xl transition-all duration-500 ring-1 ring-[#f7a1a6]/20 ${
              i === 0 ? "col-span-2 row-span-2" : ""
            }`}
          >
            <Media
              src={p.image}
              alt={p.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1740]/85 via-[#0f1740]/20 to-[#0f1740]/5" />

            {p.badge && (
              <span className="absolute top-4 left-4 rounded-full bg-[#fffaf6]/90 px-3 py-1 text-[0.6rem] font-medium tracking-[0.18em] uppercase text-[#d9101f] backdrop-blur-sm">
                {p.badge}
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
              <h3
                className={`font-serif font-semibold text-white leading-tight ${
                  i === 0 ? "text-xl md:text-2xl" : "text-sm md:text-base"
                }`}
              >
                {p.name}
              </h3>
              <div className="mt-1 flex items-center gap-3">
                <span className={`text-white/90 ${i === 0 ? "text-base" : "text-xs"}`}>
                  {formatPrice(p.price)}
                </span>
                <span className="text-[0.6rem] font-medium text-white/75 uppercase tracking-[0.18em] flex items-center gap-1 group-hover:gap-2 transition-all">
                  View
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function HandmadeStory() {
  const { settings } = useCatalog();
  const features = settings.storyFeatures
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [t, ...d] = l.split("|");
      return { t: t.trim(), d: d.join("|").trim() };
    });
  return (
    <section id="story" className="relative mt-32">
      <div className="absolute inset-0 bg-gradient-to-b from-[#fffaf6] via-[#fdeee6]/40 to-[#fffaf6]" />
      <div className="relative mx-auto max-w-7xl px-6 py-24 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 relative">
          <div className="relative overflow-hidden rounded-[40px] ring-1 ring-white shadow-[0_30px_80px_-30px_rgba(217,16,31,0.4)]">
            <Media src={settings.storyImage} alt="Hands crocheting in a sunlit studio" loading="lazy" decoding="async" className="h-[560px] w-full object-cover" />
          </div>
          <div className="block absolute -bottom-6 right-2 w-32 sm:w-40 md:-bottom-10 md:-right-6 md:w-56 rounded-[22px] md:rounded-[28px] overflow-hidden ring-1 ring-white shadow-2xl rotate-[6deg]">
            <Media src={settings.storyImage2} alt="Crochet roses" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover" />
          </div>
        </div>

        <div className="lg:col-span-6 lg:pl-10">
          <SectionTitle
            eyebrow={settings.storyEyebrow}
            title={settings.storyTitle}
            align="left"
          />
          <p className="mt-6 text-[#1a2560]/75 leading-relaxed">
            {settings.storyP1}
          </p>
          <p className="mt-4 text-[#1a2560]/75 leading-relaxed">
            {settings.storyP2}
          </p>

          <ul className="mt-8 grid sm:grid-cols-2 gap-4">
            {features.map((f) => (
              <li key={f.t} className="rounded-2xl bg-white/70 ring-1 ring-[#f7a1a6]/30 p-5">
                <p className="font-serif text-lg text-[#1a2560]">{f.t}</p>
                <p className="mt-1 text-sm text-[#1a2560]/65">{f.d}</p>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center gap-4">
            <Media src={settings.storyImage} alt="" loading="lazy" decoding="async" className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow" />
            <div>
              <p className="font-script text-2xl text-[#d9101f] leading-none">{settings.founderName}</p>
              <p className="text-[0.7rem] tracking-[0.22em] uppercase text-[#1a2560]/60 mt-1">
                {settings.founderRole}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- TESTIMONIALS ---------- */
function Testimonials() {
  const { settings } = useCatalog();
  const reviews = testimonials;
  if (!settings.showTestimonials) return null;
  return (
    <section className="mx-auto max-w-7xl px-6 pt-28">
      <SectionTitle eyebrow="Sweet Words" title="Loved by gentle homes" />
      <div className="mt-12 grid md:grid-cols-3 gap-6">
        {reviews.map((r, i) => (
          <figure
            key={i}
            className="rounded-[28px] bg-gradient-to-br from-white to-[#fdeee6]/50 p-8 ring-1 ring-[#f7a1a6]/25 shadow-[0_20px_50px_-30px_rgba(217,16,31,0.3)]"
          >
            <div className="flex items-center gap-1 text-[#f27c84]">
              {Array.from({ length: 5 }).map((_, j) => <StarIcon key={j} size={14} />)}
            </div>
            <blockquote className="font-serif italic mt-5 text-lg leading-relaxed text-[#1a2560]">
              "{r.quote}"
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#fde2e3] text-[#d9101f] font-serif">
                {r.name.charAt(0)}
              </span>
              <div>
                <div className="text-sm font-medium text-[#1a2560]">{r.name}</div>
                <div className="text-xs text-[#1a2560]/55">{r.role}</div>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
