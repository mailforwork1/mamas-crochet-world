import { useEffect } from "react";
import type { ProductDetail } from "./data";
import type { Settings } from "./catalog";
import { waNumber } from "./utils/contact";
import { isVideo, stillOf } from "./utils/media";

/* ------------------------------------------------------------------
   Search-engine & link-preview tags for the page being viewed.
   (The same tags are also written into the HTML at build time by
   scripts/prerender.mjs, so Google & WhatsApp see them without running JS.)
------------------------------------------------------------------- */

export type Seo = {
  title: string;
  description: string;
  /** path such as /product/rose-purse */
  path: string;
  /** absolute or site-relative image address */
  image?: string;
  type?: "website" | "product";
  noindex?: boolean;
  jsonLd?: object[];
};

const origin = () => (typeof window !== "undefined" ? window.location.origin : "");
const abs = (u: string) => (/^https?:\/\//i.test(u) ? u : origin() + (u.startsWith("/") ? u : "/" + u));

function setMeta(attr: "name" | "property", key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

export function useSeo(seo: Seo) {
  const json = JSON.stringify(seo.jsonLd ?? []);
  useEffect(() => {
    document.title = seo.title;
    setMeta("name", "description", seo.description);
    setMeta("name", "robots", seo.noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large");
    const url = origin() + (seo.path === "/" ? "/" : seo.path);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
    const img = seo.image ? abs(isVideo(seo.image) ? "/og-image.jpg" : seo.image) : "";
    setMeta("property", "og:type", seo.type ?? "website");
    setMeta("property", "og:title", seo.title);
    setMeta("property", "og:description", seo.description);
    setMeta("property", "og:url", url);
    if (img) {
      setMeta("property", "og:image", img);
      setMeta("name", "twitter:image", img);
    }
    setMeta("name", "twitter:title", seo.title);
    setMeta("name", "twitter:description", seo.description);

    // structured data (JSON-LD)
    document.head.querySelectorAll('script[data-seo="1"]').forEach((n) => n.remove());
    (JSON.parse(json) as object[]).forEach((obj) => {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.dataset.seo = "1";
      s.text = JSON.stringify(obj);
      document.head.appendChild(s);
    });
  }, [seo.title, seo.description, seo.path, seo.image, seo.noindex, seo.type, json]);
}

/* ---------- builders (shared logic is mirrored in scripts/prerender.mjs) ---------- */

export function organizationLd(settings: Settings): object {
  const sameAs = [
    settings.igHandle && (/^https?:/i.test(settings.igHandle) ? settings.igHandle : `https://www.instagram.com/${settings.igHandle.replace(/^@/, "")}`),
    settings.facebook,
    settings.pinterest,
    settings.tiktok && (/^https?:/i.test(settings.tiktok) ? settings.tiktok : `https://www.tiktok.com/@${settings.tiktok.replace(/^@/, "")}`),
    settings.youtube && (/^https?:/i.test(settings.youtube) ? settings.youtube : `https://www.youtube.com/@${settings.youtube.replace(/^@/, "")}`),
  ].filter(Boolean);
  const tel = settings.phone ? `+${waNumber(settings.phone)}` : "";
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    name: settings.siteName,
    url: origin() + "/",
    logo: abs(stillOf([settings.logoUrl]) || "/logo.webp"),
    image: abs(stillOf([settings.heroImage]) || "/og-image.jpg"),
    description: settings.seoDescription,
    ...(tel ? { telephone: tel } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.address ? { address: { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "PK" } } : {}),
    ...(settings.mapsUrl ? { hasMap: settings.mapsUrl } : {}),
    areaServed: { "@type": "Country", name: "Pakistan" },
    currenciesAccepted: "PKR",
    paymentAccepted: "Cash on delivery",
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function productLd(p: ProductDetail, settings: Settings, reviews: { name: string; rating: number; comment: string }[] = []): object[] {
  const url = origin() + `/product/${p.id}`;
  const images = Array.from(new Set([p.image, ...(p.gallery ?? [])])).filter((x) => !isVideo(x)).map(abs);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: p.description,
      image: images,
      sku: p.id,
      category: p.category,
      brand: { "@type": "Brand", name: settings.siteName },
      // only REAL, approved customer reviews are ever included
      ...(reviews.length
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1),
              reviewCount: String(reviews.length),
            },
            review: reviews.slice(0, 5).map((r) => ({
              "@type": "Review",
              author: { "@type": "Person", name: r.name },
              reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5" },
              reviewBody: r.comment,
            })),
          }
        : {}),
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: "PKR",
        price: String(p.price),
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@type": "Organization", name: settings.siteName },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin() + "/" },
        { "@type": "ListItem", position: 2, name: p.category, item: origin() + `/category/${p.categorySlug}` },
        { "@type": "ListItem", position: 3, name: p.name, item: url },
      ],
    },
  ];
}
