import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  allProducts as baseProducts,
  categories as baseCategories,
  subImages as baseSubImages,
  CATALOG_VERSION,
  type ProductDetail,
  type CategoryMeta,
} from "./data";
import { useAuth } from "./auth";
import { isVideo } from "./utils/media";
import { SUPABASE_URL, supabaseConfigured, sbHeaders, sbError, storagePublicUrl, STORAGE_BUCKET } from "./supabase";

/* ------------------------------------------------------------------
   Live catalog: base data from data.ts + any edits saved by the admin.
   Edits live in localStorage so nothing is lost on refresh, and can be
   exported / imported as a single JSON file.
------------------------------------------------------------------- */

/** Any extra social / website link the owner adds (with its own icon). */
export type SocialLink = { id: string; label: string; url: string; icon: string };

/** Everything the owner can change from Admin → Settings (no code needed). */
export type Settings = {
  /* brand */
  siteName: string;
  /** search-engine title & description of the home page */
  seoTitle: string;
  seoDescription: string;
  logoUrl: string;
  announcement: string;

  /* contact — WhatsApp is where orders arrive */
  whatsapp: string;
  phone: string;
  email: string;
  address: string;
  hours: string;

  /** Google Maps link for the "Get directions" button */
  mapsUrl: string;
  /** optional Google "Embed a map" link (https://www.google.com/maps/embed?…) to show a map in the footer */
  mapsEmbed: string;
  /** your own icons for contact / social buttons: whatsapp, phone, email, maps, instagram, facebook, pinterest, tiktok, youtube */
  socialIcons: Record<string, string>;
  /** show the small "Website Designed By …" button at the bottom of the site */
  showCredit: boolean;

  /* social (handle or full link; leave empty to hide) */
  igHandle: string;
  facebook: string;
  pinterest: string;
  tiktok: string;
  youtube: string;
  /** extra links with your own icon (Snapchat, Daraz, Google Maps …) */
  customLinks: SocialLink[];

  /* shipping */
  freeWrapOver: number;
  deliveryFee: number;

  /* home page — hero banner */
  heroEyebrow: string;
  heroLine1: string;
  heroScript: string;
  heroLine2: string;
  heroLine3: string;
  heroText: string;
  heroButton: string;
  heroImage: string;
  heroCardShow: boolean;
  heroCardTitle: string;
  heroCardPrice: string;
  heroCardNote: string;
  heroCardImage: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  stat3Value: string;
  stat3Label: string;

  /* home page — value bar (one line = one item) */
  valueBar: string;

  /* home page — story */
  storyEyebrow: string;
  storyTitle: string;
  storyP1: string;
  storyP2: string;
  storyFeatures: string; // one per line:  Title | Description
  storyImage: string;
  storyImage2: string;
  founderName: string;
  founderRole: string;

  showTestimonials: boolean;

  /* footer */
  footerAbout: string;
  copyright: string;
};

export type Catalog = {
  products: ProductDetail[];
  categories: CategoryMeta[];
  subImages: Record<string, string>;
  settings: Settings;
};

export const DEFAULT_SETTINGS: Settings = {
  siteName: "Mama's Crochet World",
  seoTitle: "Handmade Crochet Shop in Pakistan",
  seoDescription:
    "Mama's Crochet World — handmade crochet keychains, baby dresses, bags, pouches, home decor and gifts in Pakistan. Made to order with love. Order easily on WhatsApp.",
  logoUrl: "/logo.webp",
  announcement: "✿ Complimentary Wrapping on Orders Over Rs 5,000 · Nationwide Delivery ✿",

  whatsapp: "0334-9501696",
  phone: "0334-9501696",
  email: "",
  address: "",
  hours: "",

  mapsUrl: "https://maps.app.goo.gl/Z5wsBXfxruHLDBcE8?g_st=ac",
  mapsEmbed: "",
  socialIcons: {},
  showCredit: true,

  igHandle: "mamas_crochet_world",
  facebook: "",
  pinterest: "",
  tiktok: "",
  youtube: "",
  customLinks: [],

  freeWrapOver: 5000,
  deliveryFee: 250,

  heroEyebrow: "Handmade with love",
  heroLine1: "Beautifully",
  heroScript: "Handcrafted",
  heroLine2: "Creations,",
  heroLine3: "Made with Love.",
  heroText:
    "Handmade crochet keychains, baby wear, bags, home decor and gifts — every piece is stitched by hand, made to order and delivered all over Pakistan. Order easily on WhatsApp.",
  heroButton: "Shop the Collection",
  heroImage: "/images/hero.webp",
  heroCardShow: false,
  heroCardTitle: "Rose Crochet Purse",
  heroCardPrice: "",
  heroCardNote: "",
  heroCardImage: "/images/p/rose-purse.webp",
  stat1Value: "190+",
  stat1Label: "Handmade designs",
  stat2Value: "100%",
  stat2Label: "Hand-crocheted",
  stat3Value: "All Pakistan",
  stat3Label: "Delivery",

  valueBar: [
    "Hand-crocheted, made to order",
    "Custom colours on request",
    "Order easily on WhatsApp",
    "Delivery all over Pakistan",
    "Perfect handmade gifts",
  ].join("\n"),

  storyEyebrow: "Our Handmade Story",
  storyTitle: "Slow craft, gentle days, tiny stitches.",
  storyP1:
    "Mama's Crochet World began with a ball of yarn, a crochet hook and a love for making things by hand. What started as a hobby is now a little handmade studio where every keychain, bag, baby dress and gift is stitched with care.",
  storyP2:
    "Everything is made in small batches and to order, so you can ask for your own colours and sizes. Send us a message on WhatsApp and we'll make it just for you.",
  storyFeatures: [
    "Made one stitch at a time | Every piece is crocheted by hand.",
    "Made to order | Choose your colours and sizes.",
    "Gift-ready | Perfect for birthdays, Eid and baby showers.",
    "Delivery across Pakistan | Order easily on WhatsApp.",
  ].join("\n"),
  storyImage: "/images/story.webp",
  storyImage2: "/images/flowers.webp",
  founderName: "Mama",
  founderRole: "Founder & Head Maker",

  showTestimonials: false,

  footerAbout:
    "Handmade crochet keychains, baby wear, bags, home decor and gifts — made to order with love and delivered all over Pakistan.",
  copyright: "Stitched with love.",
};

const STORAGE_KEY = "mcw_catalog_v4"; // bumped so old cached catalogs (old image paths) are ignored

/** Downscale an image and return a data URL (local-dev fallback). */
function fileToDataUrl(file: File, max = 1000): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Shrink + compress a photo before upload so pages load fast.
 * Everything becomes WebP (keeps transparency for logos); GIFs are left alone.
 * `max` = longest side in pixels (logo ≈ 500, banner ≈ 1600, products ≈ 1100).
 */
async function prepareImage(file: File, max: number): Promise<{ blob: Blob; ext: string }> {
  const type = file.type || "image/jpeg";
  const extOf = (t: string) =>
    t === "image/png" ? "png" : t === "image/webp" ? "webp" : t === "image/gif" ? "gif" : "jpg";
  const tooBig = file.size > 15 * 1024 * 1024;
  if (type.startsWith("video/")) {
    if (type !== "video/mp4" && type !== "video/webm")
      throw new Error("Please upload an MP4 (or WebM) video. iPhone .MOV videos don't play on all phones.");
    if (tooBig) throw new Error("This video is bigger than 15 MB. Please make it shorter or smaller.");
    return { blob: file, ext: type === "video/mp4" ? "mp4" : "webm" };
  }
  if (type === "image/gif") {
    if (tooBig) throw new Error("This GIF is bigger than 15 MB. Please use a smaller one.");
    return { blob: file, ext: "gif" };
  }
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    if (scale === 1 && file.size < 200_000 && (type === "image/webp" || type === "image/jpeg")) {
      return { blob: file, ext: extOf(type) }; // already small
    }
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const toBlob = (t: string, q: number) => new Promise<Blob | null>((resolve) => c.toBlob(resolve, t, q));
    let blob = await toBlob("image/webp", 0.8);
    // very old browsers can't encode WebP -> keep PNG (transparent) or use JPEG (photos)
    if (!blob || blob.type !== "image/webp") {
      blob = type === "image/png" ? await toBlob("image/png", 1) : await toBlob("image/jpeg", 0.82);
    }
    if (blob && blob.size < file.size * 1.05) return { blob, ext: extOf(blob.type) };
  } catch {
    /* fall through to the original file */
  }
  return { blob: file, ext: extOf(type) };
}

/** Upload one image to the Supabase "media" bucket and return its public URL. */
async function uploadToSupabase(file: File, token: string, max: number): Promise<string> {
  const { blob, ext } = await prepareImage(file, max);
  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${path}`, {
    method: "POST",
    headers: sbHeaders(token, {
      "content-type": blob.type || "application/octet-stream",
      "cache-control": "max-age=31536000", // browsers keep uploaded images for a year
    }),
    body: blob,
  });
  if (!res.ok) throw new Error(await sbError(res, "Upload failed. Did you run the SQL setup (storage bucket)?"));
  return storagePublicUrl(path);
}

/**
 * The picture WhatsApp / Facebook / Google show when someone shares the website link.
 * It is made from the banner photo (1200×630) and saved to a fixed address,
 * which index.html points to, so changing the banner changes the link preview.
 */
async function loadDrawable(src: string): Promise<CanvasImageSource & { width: number; height: number }> {
  const fail = () => new Error("The banner could not be read.");
  if (isVideo(src)) {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.preload = "auto";
    await new Promise<void>((resolve, reject) => {
      v.onloadeddata = () => resolve();
      v.onerror = () => reject(fail());
      v.src = src;
      v.load();
    });
    await new Promise<void>((resolve) => {
      v.onseeked = () => resolve();
      v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
      window.setTimeout(resolve, 2000);
    });
    v.width = v.videoWidth;
    v.height = v.videoHeight;
    return v;
  }
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => resolve(i);
    i.onerror = () => reject(fail());
    i.src = src;
  });
}

async function uploadShareImage(src: string, token: string): Promise<{ ok: boolean; error?: string }> {
  try {
    // a video banner: use one of its first frames as the preview picture
    const img = await loadDrawable(src);
    const W = 1200, H = 630;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    if (img.width / img.height >= 1.3) {
      const sc = Math.max(W / img.width, H / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) * 0.35, dw, dh);
    } else {
      // portrait banner: blurred backdrop + the whole photo in the middle
      const sc = Math.max(W / img.width, H / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.filter = "blur(28px)";
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.filter = "none";
      const fw = (img.width * H) / img.height;
      ctx.drawImage(img, (W - fw) / 2, 0, fw, H);
    }
    const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) return { ok: false, error: "Could not create the picture in this browser." };
    const url = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/og/share.jpg`;
    const headers = sbHeaders(token, { "content-type": "image/jpeg", "cache-control": "max-age=600" });
    // 1) create-or-replace, 2) replace an existing file, 3) delete the old one and create again
    let res = await fetch(url, { method: "POST", headers: { ...headers, "x-upsert": "true" }, body: blob });
    if (res.ok) return { ok: true };
    const firstError = await sbError(res, `Upload failed (${res.status}).`);
    res = await fetch(url, { method: "PUT", headers, body: blob });
    if (res.ok) return { ok: true };
    await fetch(url, { method: "DELETE", headers: sbHeaders(token) }).catch(() => undefined);
    res = await fetch(url, { method: "POST", headers, body: blob });
    if (res.ok) return { ok: true };
    return { ok: false, error: firstError };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error." };
  }
}

/** Older published copies point at .jpg pictures / removed demo pictures: map them to today's files. */
function fixLegacySettings(st: Partial<Settings>): Partial<Settings> {
  const out: Record<string, unknown> = { ...st };
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === "string" && v.startsWith("/images/")) out[k] = v.replace(/\.jpg$/i, ".webp");
  }
  if (typeof out.heroCardImage === "string" && /cardigan/.test(out.heroCardImage)) {
    out.heroCardShow = false;
    out.heroCardImage = DEFAULT_SETTINGS.heroCardImage;
  }
  return out as Partial<Settings>;
}

function baseCatalog(): Catalog {
  return {
    products: JSON.parse(JSON.stringify(baseProducts)),
    categories: JSON.parse(JSON.stringify(baseCategories)),
    subImages: { ...baseSubImages },
    settings: { ...DEFAULT_SETTINGS },
  };
}

function loadCatalog(): Catalog {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return baseCatalog();
    const saved = JSON.parse(raw) as Partial<Catalog>;
    const b = baseCatalog();
    return {
      products: saved.products?.length ? saved.products : b.products,
      categories: saved.categories?.length ? saved.categories : b.categories,
      subImages: saved.subImages ?? b.subImages,
      settings: { ...b.settings, ...(saved.settings ?? {}) },
    };
  } catch {
    return baseCatalog();
  }
}

type CatalogCtx = {
  catalog: Catalog;
  products: ProductDetail[];
  categories: CategoryMeta[];
  settings: Settings;

  getProduct: (id: string) => ProductDetail | undefined;
  productsByCategory: (slug: string) => ProductDetail[];
  productsBySubcategory: (
    slug: string
  ) => { name: string; items: ProductDetail[]; image: string }[];
  newArrivals: ProductDetail[];
  favorites: ProductDetail[];

  /* admin actions */
  saveProduct: (p: ProductDetail) => void;
  deleteProduct: (id: string) => void;
  saveCategory: (c: CategoryMeta) => void;
  deleteCategory: (slug: string) => void;
  setSubImage: (name: string, image: string) => void;
  /** rename a sub-category everywhere (all its products move with it) */
  renameSubcategory: (categorySlug: string, from: string, to: string) => void;
  /** remove a sub-category name; its products stay in the category */
  deleteSubcategory: (categorySlug: string, name: string) => void;
  /** put the chosen products into a (new or existing) sub-category */
  moveToSubcategory: (categorySlug: string, name: string, productIds: string[]) => void;
  updateSettings: (s: Partial<Settings>) => void;
  resetAll: () => void;
  importCatalog: (c: Catalog) => void;
  isDirty: boolean;

  /* server sync (Supabase) */
  loading: boolean;
  publishing: boolean;
  lastPublished: string | null;
  publishError: string | null;
  publish: () => Promise<boolean>;
  /** `maxSize` = longest side in px (logo 500, banner 1600, default 1100) */
  uploadImage: (file: File, opts?: { maxSize?: number }) => Promise<string>;
  uploadImages: (files: File[]) => Promise<string[]>;
  /** rebuild the WhatsApp/Facebook link-preview picture from the current banner */
  refreshShareImage: () => Promise<{ ok: boolean; error?: string }>;
  /** false only while a first-time visitor is still waiting for the shop settings */
  settingsReady: boolean;
};

const Ctx = createContext<CatalogCtx | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const [catalog, setCatalog] = useState<Catalog>(() => loadCatalog());
  const [isDirty, setDirty] = useState(
    () => typeof localStorage !== "undefined" && !!localStorage.getItem(STORAGE_KEY)
  );
  const [loading, setLoading] = useState(true);
  // returning visitors already have the shop settings cached; first-timers wait a moment
  // so we don't download the default banner/logo and then replace it right away.
  const [settingsReady, setSettingsReady] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [lastPublished, setLastPublished] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  /* Load the live catalog published by the admin (everyone sees this) */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!supabaseConfigured) return; // no backend yet -> bundled data is fine
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), 7000); // never wait forever
        let res: Response;
        try {
          res = await fetch(`${SUPABASE_URL}/rest/v1/catalog?id=eq.current&select=data,updated_at`, {
            headers: sbHeaders(null, { accept: "application/json" }),
            signal: ctrl.signal,
          });
        } finally {
          window.clearTimeout(timer);
        }
        if (!res.ok) return;
        const rows = (await res.json()) as { data?: Partial<Catalog>; updated_at?: string }[];
        if (!rows.length || !rows[0].data) return; // nothing published yet -> use bundled data
        const remote = { ...rows[0].data, updatedAt: rows[0].updated_at } as Partial<Catalog> & { updatedAt?: string };
        if (cancelled || !remote?.products?.length) return;
        const b = baseCatalog();
        // A copy published from an older version of the website: keep the owner's SETTINGS
        // (logo, numbers, links…) but use the current built-in products and photos.
        const current = (remote as { version?: number }).version === CATALOG_VERSION;
        setCatalog({
          products: current ? remote.products : b.products,
          categories: current && remote.categories?.length ? remote.categories : b.categories,
          subImages: current ? remote.subImages ?? b.subImages : b.subImages,
          settings: { ...b.settings, ...fixLegacySettings(remote.settings ?? {}) },
        });
        setLastPublished(remote.updatedAt ?? null);
        setDirty(!current); // tell the admin there is something to publish
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch { /* ignore */ }
      } catch {
        /* offline or local dev — bundled data is fine */
      } finally {
        if (!cancelled) {
          setLoading(false);
          setSettingsReady(true);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
    } catch {
      /* quota — ignore */
    }
  }, [catalog]);

  const value = useMemo<CatalogCtx>(() => {
    const products = catalog.products;

    const productsByCategory = (slug: string) =>
      products.filter((p) => p.categorySlug === slug);

    return {
      catalog,
      products,
      categories: catalog.categories,
      settings: catalog.settings,

      getProduct: (id) => products.find((p) => p.id === id),
      productsByCategory,
      productsBySubcategory: (slug) => {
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
          image: catalog.subImages[name] ?? items[0]?.image ?? "",
        }));
      },
      newArrivals: products.filter((p) => p.badge === "New").slice(0, 5),
      favorites: products.filter((p) => p.badge === "Bestseller").slice(0, 8),

      saveProduct: (p) => {
        setDirty(true);
        setCatalog((c) => {
          const i = c.products.findIndex((x) => x.id === p.id);
          const products = [...c.products];
          if (i >= 0) products[i] = p;
          else products.unshift(p);
          return { ...c, products };
        });
      },
      deleteProduct: (id) => {
        setDirty(true);
        setCatalog((c) => ({ ...c, products: c.products.filter((p) => p.id !== id) }));
      },
      saveCategory: (cat) => {
        setDirty(true);
        setCatalog((c) => {
          const i = c.categories.findIndex((x) => x.slug === cat.slug);
          const categories = [...c.categories];
          if (i >= 0) categories[i] = cat;
          else categories.push(cat);
          return { ...c, categories };
        });
      },
      deleteCategory: (slug) => {
        setDirty(true);
        setCatalog((c) => ({
          ...c,
          categories: c.categories.filter((x) => x.slug !== slug),
        }));
      },
      renameSubcategory: (slug, from, to) => {
        setDirty(true);
        const next = to.trim();
        setCatalog((c) => {
          const subImages = { ...c.subImages };
          if (subImages[from] !== undefined) {
            if (next) subImages[next] = subImages[from];
            delete subImages[from];
          }
          return {
            ...c,
            subImages,
            products: c.products.map((p) =>
              p.categorySlug === slug && p.subcategory === from ? { ...p, subcategory: next || undefined } : p
            ),
          };
        });
      },
      deleteSubcategory: (slug, name) => {
        setDirty(true);
        setCatalog((c) => ({
          ...c,
          products: c.products.map((p) =>
            p.categorySlug === slug && p.subcategory === name ? { ...p, subcategory: undefined } : p
          ),
        }));
      },
      moveToSubcategory: (slug, name, ids) => {
        setDirty(true);
        const set = new Set(ids);
        setCatalog((c) => ({
          ...c,
          products: c.products.map((p) =>
            p.categorySlug === slug && set.has(p.id) ? { ...p, subcategory: name.trim() || undefined } : p
          ),
        }));
      },
      setSubImage: (name, image) => {
        setDirty(true);
        setCatalog((c) => ({ ...c, subImages: { ...c.subImages, [name]: image } }));
      },
      updateSettings: (s) => {
        setDirty(true);
        setCatalog((c) => ({ ...c, settings: { ...c.settings, ...s } }));
      },
      resetAll: () => {
        localStorage.removeItem(STORAGE_KEY);
        setCatalog(baseCatalog());
        setDirty(false);
      },
      publish: async () => {
        setPublishing(true);
        setPublishError(null);
        try {
          if (!supabaseConfigured) {
            setPublishError("Supabase is not connected yet — add the keys in your hosting settings (see SETUP.md).");
            return false;
          }
          const token = await getToken();
          if (!token) {
            setPublishError("Your session has expired — please sign in again.");
            return false;
          }
          const updatedAt = new Date().toISOString();
          const res = await fetch(`${SUPABASE_URL}/rest/v1/catalog?on_conflict=id`, {
            method: "POST",
            headers: sbHeaders(token, {
              "content-type": "application/json",
              prefer: "resolution=merge-duplicates,return=minimal",
            }),
            body: JSON.stringify({ id: "current", data: { ...catalog, version: CATALOG_VERSION }, updated_at: updatedAt }),
          });
          if (!res.ok) {
            setPublishError(await sbError(res, `Could not publish (${res.status}).`));
            return false;
          }
          const out = { updatedAt };
          // keep the WhatsApp / Facebook link preview in sync with the banner (best effort)
          void uploadShareImage(catalog.settings.heroImage, token);
          setLastPublished(out.updatedAt ?? new Date().toISOString());
          setDirty(false);
          return true;
        } catch {
          setPublishError("Network error — could not reach the server.");
          return false;
        } finally {
          setPublishing(false);
        }
      },

      uploadImages: async (files: File[]) => {
        if (files.length === 0) return [];
        const token = await getToken();
        // No Supabase yet (local preview): fall back to inline data URLs.
        if (!supabaseConfigured || !token) {
          return await Promise.all(files.map((f) => fileToDataUrl(f)));
        }
        return await Promise.all(files.map((f) => uploadToSupabase(f, token, 1100)));
      },

      uploadImage: async (file: File, opts?: { maxSize?: number }) => {
        const max = opts?.maxSize ?? 1100;
        const token = await getToken();
        if (!supabaseConfigured || !token) return await fileToDataUrl(file, max);
        return await uploadToSupabase(file, token, max);
      },

      refreshShareImage: async () => {
        const token = await getToken();
        if (!supabaseConfigured || !token) return { ok: false, error: "Please sign in again." };
        return await uploadShareImage(catalog.settings.heroImage, token);
      },

      loading,
      settingsReady,
      publishing,
      lastPublished,
      publishError,

      importCatalog: (c) => {
        setDirty(true);
        setCatalog({
          products: c.products ?? [],
          categories: c.categories ?? [],
          subImages: c.subImages ?? {},
          settings: { ...DEFAULT_SETTINGS, ...(c.settings ?? {}) },
        });
      },
      isDirty,
    };
  }, [catalog, isDirty, loading, settingsReady, publishing, lastPublished, publishError, getToken]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCatalog must be used within CatalogProvider");
  return ctx;
}
