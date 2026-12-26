#!/usr/bin/env node
/* ------------------------------------------------------------------
   Runs after `vite build` (see package.json). It turns the one-page app
   into a real website for search engines and link previews:

     dist/index.html                      home page
     dist/shop/index.html                 all products
     dist/category/<slug>/index.html      one page per category
     dist/product/<id>/index.html         one page per product
     dist/sitemap.xml  dist/robots.txt
     dist/app.html                        plain app shell for every other address (/admin …)

   Each page gets its own <title>, description, canonical address,
   WhatsApp/Facebook preview (Open Graph), structured data (Google
   rich results) and readable HTML content. The React app then takes over.

   If VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set the script also
   reads the catalog you PUBLISHED in the admin panel, so new products
   and your settings are included whenever the site is (re)deployed.
------------------------------------------------------------------- */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.log("[prerender] dist/index.html not found — run `vite build` first. Skipping.");
  process.exit(0);
}

/* ---------- environment (also reads a local .env file) ---------- */
const env = { ...process.env };
for (const f of [".env", ".env.local", ".env.production"]) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "").replace(/\s+#.*$/, "");
  }
}
const siteUrl = (
  env.VITE_SITE_URL ||
  env.URL || // Netlify
  (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
).trim().replace(/\/+$/, "");
const supa = (() => { const v = (env.VITE_SUPABASE_URL || "").trim().replace(/^["']|["']$/g, ""); if (!v) return ""; try { return new URL(/^https?:\/\//i.test(v) ? v : "https://" + v).origin; } catch { return v.replace(/\/+$/, ""); } })();
const anon = (env.VITE_SUPABASE_ANON_KEY || "").trim();
if (!siteUrl) console.warn("[prerender] ⚠ No site address known (set VITE_SITE_URL). Canonical links and the sitemap need it.");

/* ---------- data ---------- */
const bundled = JSON.parse(fs.readFileSync(path.join(root, "src/catalog.json"), "utf8"));
const DEFAULTS = {
  siteName: "Mama's Crochet World",
  seoTitle: "Handmade Crochet Shop in Pakistan",
  seoDescription:
    "Mama's Crochet World — handmade crochet keychains, baby dresses, bags, pouches, home decor and gifts in Pakistan. Made to order with love. Order easily on WhatsApp.",
  logoUrl: "/logo.webp", heroImage: "/images/hero.webp",
  whatsapp: "0334-9501696", phone: "0334-9501696", email: "", address: "",
  igHandle: "mamas_crochet_world", facebook: "", pinterest: "", tiktok: "", youtube: "", mapsUrl: "https://maps.app.goo.gl/Z5wsBXfxruHLDBcE8?g_st=ac",
  customLinks: [], freeWrapOver: 5000,
};
let products = bundled.products;
let categories = bundled.categories;
let settings = { ...DEFAULTS };

if (supa && anon) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(`${supa}/rest/v1/catalog?id=eq.current&select=data`, {
      headers: { apikey: anon, authorization: `Bearer ${anon}` }, signal: ctrl.signal,
    });
    clearTimeout(t);
    const rows = res.ok ? await res.json() : [];
    const d = rows[0]?.data;
    if (d) {
      settings = { ...DEFAULTS, ...(d.settings || {}) };
      for (const [k, v] of Object.entries(settings)) if (typeof v === "string") settings[k] = v.replace(/^(\/images\/.*)\.jpg$/i, "$1.webp");
      if (d.version === bundled.version && d.products?.length) {
        products = d.products;
        if (d.categories?.length) categories = d.categories;
      }
      console.log(`[prerender] using the catalog published in Supabase (${products.length} products).`);
    } else console.log("[prerender] nothing published in Supabase yet — using the built-in catalog.");
  } catch (e) {
    console.warn("[prerender] could not read Supabase (" + (e.name || e.message) + ") — using the built-in catalog.");
  }
}

/* ---------- videos: search engines and link previews need a picture ---------- */
const isVideo = (u) => /\.(mp4|webm)(\?|#|$)/i.test(u || "");
products = products.map((p) => {
  const stills = [p.image, ...(p.gallery || [])].filter((x) => x && !isVideo(x));
  return { ...p, image: stills[0] || "/og-image.jpg", gallery: stills };
});
categories = categories.map((c) => (isVideo(c.image) ? { ...c, image: "" } : c));
if (isVideo(settings.logoUrl)) settings.logoUrl = "/logo.webp";
if (isVideo(settings.heroImage)) settings.heroImage = "/og-image.jpg";

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = (u) => (/^https?:\/\//i.test(u || "") ? u : siteUrl + (String(u || "").startsWith("/") ? u : "/" + u));
const money = (n) => "Rs " + Number(n).toLocaleString("en-US");
const trim = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
const waNumber = (raw) => { let d = String(raw || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.startsWith("0")) d = "92" + d.slice(1); return d; };
const social = (v, base) => { v = String(v || "").trim(); if (!v) return ""; return /^https?:\/\//i.test(v) ? v : base + v.replace(/^@/, ""); };

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const homeOgImage = (template.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/) || [])[1] || abs("/og-image.jpg");

const orgLd = () => {
  const sameAs = [social(settings.igHandle, "https://www.instagram.com/"), settings.facebook, settings.pinterest,
    social(settings.tiktok, "https://www.tiktok.com/@"), social(settings.youtube, "https://www.youtube.com/@"),
    ...(settings.customLinks || []).map((l) => l.url)].filter(Boolean);
  const tel = settings.phone ? "+" + waNumber(settings.phone) : "";
  return {
    "@context": "https://schema.org", "@type": "Store", name: settings.siteName, url: siteUrl + "/",
    logo: abs(settings.logoUrl || "/logo.webp"), image: abs(settings.heroImage || "/og-image.jpg"),
    description: settings.seoDescription,
    ...(tel ? { telephone: tel } : {}), ...(settings.email ? { email: settings.email } : {}),
    ...(settings.address ? { address: { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "PK" } } : {}),
    ...(settings.mapsUrl ? { hasMap: settings.mapsUrl } : {}),
    areaServed: { "@type": "Country", name: "Pakistan" }, currenciesAccepted: "PKR", paymentAccepted: "Cash on delivery",
    ...(sameAs.length ? { sameAs } : {}),
  };
};

/* ---------- page builders ---------- */
const nav = () =>
  `<nav aria-label="Main"><a href="/">Home</a> · <a href="/shop">Shop</a>` +
  categories.map((c) => ` · <a href="/category/${esc(c.slug)}">${esc(c.short || c.name)}</a>`).join("") + `</nav>`;

const footerHtml = () => {
  const wa = settings.whatsapp ? `https://wa.me/${waNumber(settings.whatsapp)}` : "";
  return `<footer><p><strong>${esc(settings.siteName)}</strong> — handmade crochet, made to order in Pakistan.` +
    (wa ? ` Order on <a href="${wa}" rel="noopener">WhatsApp ${esc(settings.whatsapp)}</a>.` : "") +
    (settings.email ? ` Email: <a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>.` : "") +
    (settings.address ? ` ${esc(settings.address)}` : "") +
    (settings.mapsUrl ? ` <a href="${esc(settings.mapsUrl)}" rel="noopener">Get directions</a>.` : "") + `</p></footer>`;
};

function homePage() {
  const featured = products.filter((p) => p.badge).concat(products).filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 24);
  return {
    path: "/", file: "index.html",
    title: `${settings.seoTitle} | ${settings.siteName}`,
    description: settings.seoDescription,
    image: homeOgImage, type: "website",
    jsonLd: [orgLd(), { "@context": "https://schema.org", "@type": "WebSite", name: settings.siteName, url: siteUrl + "/" }],
    body: `<header><a href="/"><img src="${esc(settings.logoUrl || "/logo.webp")}" alt="${esc(settings.siteName)}" width="96" height="96"></a>${nav()}</header>
<main><h1>${esc(settings.siteName)} — ${esc(settings.seoTitle)}</h1><p>${esc(settings.seoDescription)}</p>
<h2>Shop by category</h2><ul>${categories.map((c) => `<li><a href="/category/${esc(c.slug)}">${esc(c.name)}</a> — ${esc(c.tagline)}</li>`).join("")}</ul>
<h2>Popular handmade crochet products</h2><ul>${featured.map((p) => `<li><a href="/product/${esc(p.id)}">${esc(p.name)}</a> — ${money(p.price)}</li>`).join("")}</ul></main>${footerHtml()}`,
  };
}

function shopPage() {
  return {
    path: "/shop", file: "shop/index.html",
    title: `Shop Handmade Crochet in Pakistan | Keychains, Baby Wear, Bags | ${settings.siteName}`,
    description: "Browse every handmade crochet product: keychains, pouches, baby dresses, bags, home decor, cards and more. Made to order in Pakistan. Order on WhatsApp.",
    image: products[0] ? abs(products[0].image) : homeOgImage, type: "website",
    jsonLd: [orgLd()],
    body: `<header><a href="/"><img src="${esc(settings.logoUrl || "/logo.webp")}" alt="${esc(settings.siteName)}" width="96" height="96"></a>${nav()}</header>
<main><h1>Shop all handmade crochet products</h1>${categories.map((c) => `<h2><a href="/category/${esc(c.slug)}">${esc(c.name)}</a></h2><ul>${products.filter((p) => p.categorySlug === c.slug).map((p) => `<li><a href="/product/${esc(p.id)}">${esc(p.name)}</a> — ${money(p.price)}</li>`).join("")}</ul>`).join("")}</main>${footerHtml()}`,
  };
}

function categoryPage(c) {
  const items = products.filter((p) => p.categorySlug === c.slug);
  const subs = [...new Set(items.map((p) => p.subcategory).filter(Boolean))];
  return {
    path: `/category/${c.slug}`, file: `category/${c.slug}/index.html`,
    title: c.seoTitle || `${c.name} | ${settings.siteName}`,
    description: c.seoDescription || c.tagline || settings.seoDescription,
    image: items[0] ? abs(items[0].image) : homeOgImage, type: "website",
    jsonLd: [orgLd(),
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl + "/" },
        { "@type": "ListItem", position: 2, name: c.name, item: `${siteUrl}/category/${c.slug}` }] },
      { "@context": "https://schema.org", "@type": "CollectionPage", name: c.name, url: `${siteUrl}/category/${c.slug}`,
        hasPart: items.slice(0, 24).map((p) => ({ "@type": "Product", name: p.name, image: abs(p.image), url: `${siteUrl}/product/${p.id}`,
          offers: { "@type": "Offer", priceCurrency: "PKR", price: String(p.price), availability: "https://schema.org/InStock" } })) }],
    body: `<header><a href="/"><img src="${esc(settings.logoUrl || "/logo.webp")}" alt="${esc(settings.siteName)}" width="96" height="96"></a>${nav()}</header>
<main><p><a href="/">Home</a> › ${esc(c.name)}</p><h1>${esc(c.name)}</h1><p>${esc(c.tagline)}</p>${c.intro ? `<p>${esc(c.intro)}</p>` : ""}
${subs.length ? `<h2>Browse</h2><p>${subs.map(esc).join(" · ")}</p>` : ""}
<ul>${items.map((p) => `<li><a href="/product/${esc(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)} — handmade crochet" width="160" height="200" loading="lazy"><br>${esc(p.name)}</a> — ${money(p.price)}</li>`).join("")}</ul></main>${footerHtml()}`,
  };
}

function productPage(p) {
  const cat = categories.find((c) => c.slug === p.categorySlug) || { name: p.category, slug: p.categorySlug };
  const type = p.type || "Crochet";
  const url = `${siteUrl}/product/${p.id}`;
  const imgs = [...new Set([p.image, ...(p.gallery || [])])];
  const related = products.filter((x) => x.id !== p.id && x.categorySlug === p.categorySlug).slice(0, 6);
  return {
    path: `/product/${p.id}`, file: `product/${p.id}/index.html`,
    title: `${p.name} | Handmade Crochet ${type} in Pakistan | ${settings.siteName}`,
    description: trim(p.description, 158), image: abs(p.image), type: "product",
    jsonLd: [
      { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: imgs.map(abs), sku: p.id,
        category: p.category, brand: { "@type": "Brand", name: settings.siteName },
        offers: { "@type": "Offer", url, priceCurrency: "PKR", price: String(p.price), availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: settings.siteName } } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl + "/" },
        { "@type": "ListItem", position: 2, name: cat.name, item: `${siteUrl}/category/${cat.slug}` },
        { "@type": "ListItem", position: 3, name: p.name, item: url }] },
      orgLd()],
    body: `<header><a href="/"><img src="${esc(settings.logoUrl || "/logo.webp")}" alt="${esc(settings.siteName)}" width="96" height="96"></a>${nav()}</header>
<main><p><a href="/">Home</a> › <a href="/category/${esc(cat.slug)}">${esc(cat.name)}</a> › ${esc(p.name)}</p>
<h1>${esc(p.name)}</h1>${p.tagline ? `<p><em>${esc(p.tagline)}</em></p>` : ""}
<img src="${esc(p.image)}" alt="${esc(p.name)} — handmade crochet ${esc(type.toLowerCase())}" width="480" height="600">
<p><strong>${money(p.price)}</strong> · Made to order · Cash on delivery across Pakistan</p>
<p>${esc(p.description)}</p>
${p.details?.length ? `<ul>${p.details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
${p.materials ? `<p><strong>Materials:</strong> ${esc(p.materials)}</p>` : ""}${p.dimensions ? `<p><strong>Size:</strong> ${esc(p.dimensions)}</p>` : ""}
${settings.whatsapp ? `<p><a href="https://wa.me/${waNumber(settings.whatsapp)}?text=${encodeURIComponent(`Assalam-o-Alaikum! I'd like to order: ${p.name} — ${siteUrl}/product/${p.id}`)}" rel="noopener">Order ${esc(p.name)} on WhatsApp</a></p>` : ""}
${related.length ? `<h2>More ${esc(cat.name)}</h2><ul>${related.map((r) => `<li><a href="/product/${esc(r.id)}">${esc(r.name)}</a> — ${money(r.price)}</li>`).join("")}</ul>` : ""}</main>${footerHtml()}`,
  };
}

/* ---------- write pages ---------- */
const STYLE = `<style>body{background:#fffaf6;margin:0}#root>.pre{max-width:980px;margin:0 auto;padding:20px 20px 60px;font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif;color:#1a2560}#root>.pre img{max-width:100%;height:auto;border-radius:18px}#root>.pre a{color:#d9101f}#root>.pre h1{font:600 2rem/1.15 Georgia,serif;margin:.5em 0}#root>.pre nav{font-size:.85rem;margin:6px 0 14px}#root>.pre ul{padding-left:1.1em}</style>`;

function render(page) {
  let html = template;
  // drop the generic tags of the template, then write this page's own
  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta[^>]+(?:name|property)="(?:description|og:[^"]*|twitter:[^"]*)"[^>]*>\s*/gi, "")
    .replace(/<link[^>]+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<meta[^>]+name="robots"[^>]*>\s*/gi, "")
    .replace(/<!--\s*Link preview[\s\S]*?-->\s*/i, "");
  const url = siteUrl ? siteUrl + (page.path === "/" ? "/" : page.path) : "";
  const head = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="index,follow,max-image-preview:large" />`,
    url && `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${page.type}" />`,
    `<meta property="og:site_name" content="${esc(settings.siteName)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    url && `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:locale" content="en_PK" />`,
    `<meta property="og:image" content="${esc(page.image)}" />`,
    `<meta property="og:image:width" content="${page.path === "/" ? 1200 : 640}" />`,
    `<meta property="og:image:height" content="${page.path === "/" ? 630 : 800}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${esc(page.image)}" />`,
    ...page.jsonLd.map((o) => `<script type="application/ld+json" data-seo="1">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`),
    STYLE,
  ].filter(Boolean).join("\n    ");
  html = html.replace("</head>", `    ${head}\n  </head>`);
  html = html.replace(/<div id="root"><\/div>/, `<div id="root"><div class="pre">${page.body}</div></div>`);
  const out = path.join(dist, page.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

// 0) the plain app shell used for every address that has no page of its own (/admin, brand-new products …)
fs.writeFileSync(path.join(dist, "app.html"), template);

const pages = [homePage(), shopPage(), ...categories.map(categoryPage), ...products.map(productPage)];
for (const p of pages) render(p);

/* ---------- sitemap + robots ---------- */
const today = new Date().toISOString().slice(0, 10);
if (siteUrl) {
  const urls = pages.map((p) => {
    const pri = p.path === "/" ? "1.0" : p.path === "/shop" ? "0.9" : p.path.startsWith("/category/") ? "0.8" : "0.7";
    const prod = p.path.startsWith("/product/") ? products.find((x) => "/product/" + x.id === p.path) : null;
    const imgs = prod ? [...new Set([prod.image, ...(prod.gallery || [])])].slice(0, 5)
      .map((i) => `<image:image><image:loc>${esc(abs(i))}</image:loc><image:title>${esc(prod.name)} — handmade crochet</image:title></image:image>`).join("") : "";
    return `<url><loc>${esc(siteUrl + (p.path === "/" ? "/" : p.path))}</loc><lastmod>${today}</lastmod><priority>${pri}</priority>${imgs}</url>`;
  });
  fs.writeFileSync(path.join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>\n`);
}
fs.writeFileSync(path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /admin\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`);

console.log(`[prerender] ✓ ${pages.length} pages written` + (siteUrl ? ` + sitemap.xml for ${siteUrl}` : " (no sitemap: site address unknown)"));
