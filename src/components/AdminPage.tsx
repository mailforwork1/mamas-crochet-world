import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth";
import { useCatalog, type Catalog, type Settings, type SocialLink } from "../catalog";
import { SUPABASE_URL, sbHeaders, sbError, storagePublicUrl, supabaseConfigured } from "../supabase";
import { waLink } from "../utils/contact";
import { useRouter } from "../router";
import { formatPrice } from "../utils/cn";
import type { ProductDetail } from "../data";
import Media from "./Media";

/* =================== LOGIN =================== */
function Login() {
  const {
    login, requestPasswordReset, setPassword,
    hasIdentity, ready, pending, clearPending, notAdmin, email: sessionEmail, logout,
  } = useAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const wrap = (title: string, sub: string, body: React.ReactNode) => (
    <section className="mx-auto max-w-md px-6 py-24">
      <div className="rounded-[28px] bg-white/80 p-8 ring-1 ring-[#f7a1a6]/30 shadow-[0_20px_60px_-30px_rgba(217,16,31,0.35)]">
        <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">Private</p>
        <h1 className="font-serif mt-3 text-3xl text-[#1a2560]">{title}</h1>
        <p className="mt-2 text-sm text-[#1a2560]/65">{sub}</p>
        {body}
        <button
          type="button"
          onClick={() => navigate({ name: "home" })}
          className="mt-6 w-full text-[0.7rem] tracking-[0.18em] uppercase text-[#1a2560]/50 hover:text-[#d9101f]"
        >
          ← Back to shop
        </button>
      </div>
    </section>
  );

  const inputBox =
    "rounded-xl bg-white px-4 py-3 text-sm text-[#1a2560] ring-1 ring-[#f7a1a6]/40 outline-none focus:ring-[#d9101f]";
  const primaryBtn =
    "mt-2 rounded-full bg-[#1a2560] py-3.5 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition disabled:opacity-50";

  /* ---- 1. arrived from an invite / reset email ---- */
  if (pending) {
    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      setErr("");
      if (pw.length < 8) return setErr("Password must be at least 8 characters.");
      if (pw !== pw2) return setErr("The two passwords do not match.");
      setBusy(true);
      const r = await setPassword(pw);
      setBusy(false);
      if (!r.ok) setErr(r.error ?? "Could not set the password.");
    };

    return wrap(
      pending.kind === "invite" ? "Welcome — set your password" : "Choose a new password",
      "Pick something you'll remember. At least 8 characters.",
      <form onSubmit={submit} className="mt-7 grid gap-4">
        <label className="grid gap-1.5">
          <span className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/60">New password</span>
          <input type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }}
            placeholder="••••••••" required autoFocus className={inputBox} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/60">Repeat password</span>
          <input type="password" value={pw2} onChange={(e) => { setPw2(e.target.value); setErr(""); }}
            placeholder="••••••••" required className={inputBox} />
        </label>
        {err && <p className="text-sm text-[#d9101f]">{err}</p>}
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "Saving…" : "Save password & sign in"}
        </button>
        <button type="button" onClick={clearPending}
          className="text-[0.7rem] tracking-[0.18em] uppercase text-[#1a2560]/45 hover:text-[#d9101f]">
          Cancel
        </button>
      </form>
    );
  }

  if (!ready) return wrap("Admin Sign In", "Loading…", <div />);

  /* ---- 2. Supabase keys missing in this build ---- */
  if (!hasIdentity) {
    return wrap(
      "Admin is not connected yet",
      "This site was built without the Supabase keys.",
      <p className="mt-6 text-sm leading-relaxed text-[#1a2560]/75">
        Add <code className="rounded bg-[#fde2e3]/50 px-1">VITE_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-[#fde2e3]/50 px-1">VITE_SUPABASE_ANON_KEY</code> in your hosting
        settings (Vercel or Netlify), then redeploy. The steps are in <strong>SETUP.md</strong>.
      </p>
    );
  }

  /* ---- 2b. signed in, but not on the admin list ---- */
  if (notAdmin) {
    return wrap(
      "No admin access",
      `${sessionEmail ?? "This account"} is signed in but is not on the admin list.`,
      <button type="button" onClick={logout} className={primaryBtn + " mt-6 w-full"}>Sign out</button>
    );
  }

  /* ---- 3. forgot password ---- */
  if (mode === "forgot") {
    const submit = async (e: React.FormEvent) => {
      e.preventDefault();
      setErr(""); setNote(""); setBusy(true);
      const r = await requestPasswordReset(email);
      setBusy(false);
      if (r.ok) setNote("✓ Email sent. Open the link to choose a new password.");
      else setErr(r.error ?? "Could not send the email.");
    };
    return wrap(
      "Reset your password",
      "We'll email you a link to choose a new one.",
      <form onSubmit={submit} className="mt-7 grid gap-4">
        <label className="grid gap-1.5">
          <span className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/60">Email</span>
          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }}
            placeholder="you@example.com" required autoFocus className={inputBox} />
        </label>
        {err && <p className="text-sm text-[#d9101f]">{err}</p>}
        {note && <p className="text-sm text-[#3f9b6c]">{note}</p>}
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "Sending…" : "Send reset link"}
        </button>
        <button type="button" onClick={() => { setMode("login"); setErr(""); setNote(""); }}
          className="text-[0.7rem] tracking-[0.18em] uppercase text-[#1a2560]/45 hover:text-[#d9101f]">
          ← Back to sign in
        </button>
      </form>
    );
  }

  /* ---- 4. normal sign in ---- */
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    const r = await login(email, pw);
    setBusy(false);
    if (!r.ok) setErr(r.error ?? "Could not sign in.");
  };

  return wrap(
    "Admin Sign In",
    "Sign in with your shop email to manage products, prices and photos.",
    <form onSubmit={submit} className="mt-7 grid gap-4">
      <label className="grid gap-1.5">
        <span className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/60">Email</span>
        <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }}
          placeholder="you@example.com" required autoFocus className={inputBox} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/60">Password</span>
        <input type="password" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }}
          placeholder="••••••••" required className={inputBox} />
      </label>
      {err && <p className="text-sm text-[#d9101f]">{err}</p>}
      <button type="submit" disabled={busy} className={primaryBtn}>
        {busy ? "Signing in…" : "Sign In"}
      </button>
      <button type="button" onClick={() => { setMode("forgot"); setErr(""); }}
        className="text-[0.7rem] tracking-[0.18em] uppercase text-[#1a2560]/45 hover:text-[#d9101f]">
        Forgot password?
      </button>
    </form>
  );
}

/* =================== SHARED BITS =================== */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55">{label}</span>
      {children}
    </label>
  );
}

const inputCls =
  "rounded-xl bg-white px-3.5 py-2.5 text-sm text-[#1a2560] ring-1 ring-[#f7a1a6]/40 outline-none focus:ring-[#d9101f] w-full";

/* Image picker: file upload (stored as data URL) or a path/URL */
function ImagePicker({
  value,
  onChange,
  maxSize,
}: {
  value: string;
  onChange: (v: string) => void;
  /** longest side in px the photo is shrunk to before upload (smaller = faster site) */
  maxSize?: number;
}) {
  const { uploadImage } = useCatalog();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = async (f: File) => {
    setBusy(true);
    setErr("");
    try {
      onChange(await uploadImage(f, { maxSize }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex gap-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#fdeee6]/60 ring-1 ring-[#f7a1a6]/30">
        {value ? (
          <Media src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-[#1a2560]/30 text-xs">No file</div>
        )}
      </div>
      <div className="min-w-0 flex-1 grid gap-2">
        <input
          value={value.startsWith("data:") ? "(uploaded file)" : value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={value.startsWith("data:")}
          placeholder="/images/your-photo.webp  or  https://…"
          className={inputCls}
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-full bg-[#1a2560] px-4 py-1.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
          >
              {busy ? "Uploading…" : "Upload photo / video"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-full px-3 py-1.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/55 hover:text-[#d9101f]"
            >
              Clear
            </button>
          )}
        </div>
        {err && <p className="text-[0.65rem] text-[#d9101f]">{err}</p>}
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          hidden
          onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
        />
      </div>
    </div>
  );
}

/* Extra photos for a product */
function GalleryPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const { uploadImages } = useCatalog();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");

  const add = async (files: File[]) => {
    setBusy(true);
    setErr("");
    try {
      const urls = await uploadImages(files);
      onChange([...value, ...urls]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    if (value.includes(url)) {
      setErr("That photo is already in the gallery.");
      return;
    }
    onChange([...value, url]);
    setLink("");
    setErr("");
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {value.map((src, i) => (
          <div
            key={src + i}
            className="group relative h-20 w-20 overflow-hidden rounded-xl bg-[#fdeee6]/60 ring-1 ring-[#f7a1a6]/30"
          >
            <Media src={src} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, k) => k !== i))}
              className="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[11px] text-[#d9101f] opacity-0 group-hover:opacity-100 transition"
              aria-label="Remove photo"
            >
              ✕
            </button>
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/35 py-0.5 opacity-0 group-hover:opacity-100 transition">
              <button type="button" onClick={() => move(i, -1)} className="text-white text-[10px] px-1">←</button>
              <button type="button" onClick={() => move(i, 1)} className="text-white text-[10px] px-1">→</button>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="grid h-20 w-20 place-items-center rounded-xl bg-white text-center text-[0.6rem] leading-tight text-[#1a2560]/55 ring-1 ring-dashed ring-[#f7a1a6]/60 hover:text-[#d9101f] hover:ring-[#d9101f] transition"
        >
          {busy ? "Uploading…" : "+ Add\nphoto/video"}
        </button>
      </div>

      {/* paste an image link */}
      <div className="flex gap-2">
        <input
          value={link}
          onChange={(e) => { setLink(e.target.value); setErr(""); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addLink();
            }
          }}
          placeholder="…or paste an image link and press Add"
          className={inputCls}
        />
        <button
          type="button"
          onClick={addLink}
          disabled={!link.trim()}
          className="shrink-0 rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition disabled:opacity-40"
        >
          Add
        </button>
      </div>

      {err && <p className="text-[0.65rem] text-[#d9101f]">{err}</p>}
      <p className="text-[0.62rem] text-[#1a2560]/45">
        Upload several photos, GIFs or short MP4 videos (max 15 MB each), or paste a link. The main photo above is shown first.
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/mp4,video/webm"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) add(files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/* =================== PRODUCT EDITOR =================== */
function ProductEditor({
  draft,
  onChange,
  onSave,
  onCancel,
}: {
  draft: ProductDetail;
  onChange: (p: ProductDetail) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { categories, products } = useCatalog();
  const set = (k: keyof ProductDetail, v: unknown) => onChange({ ...draft, [k]: v });

  const subOptions = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .filter((p) => p.categorySlug === draft.categorySlug && p.subcategory)
            .map((p) => p.subcategory!)
        )
      ),
    [products, draft.categorySlug]
  );

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#0f1740]/45 backdrop-blur-sm p-4 md:p-8">
      <div className="mx-auto max-w-2xl rounded-[28px] bg-[#fffaf6] p-6 md:p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl text-[#1a2560]">
            {products.some((p) => p.id === draft.id) ? "Edit product" : "New product"}
          </h3>
          <button onClick={onCancel} className="text-[#1a2560]/50 hover:text-[#d9101f]">✕</button>
        </div>

        <div className="mt-6 grid gap-4">
          <Field label="Main photo">
            <ImagePicker value={draft.image} onChange={(v) => set("image", v)} />
          </Field>

          <Field label="More photos (gallery)">
            <GalleryPicker
              value={draft.gallery ?? []}
              onChange={(v) => set("gallery", v)}
            />
          </Field>

          <Field label="Product name">
            <input value={draft.name} onChange={(e) => set("name", e.target.value)} className={inputCls} />
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Price (Rs)">
              <input
                type="number"
                min={0}
                value={draft.price}
                onChange={(e) => set("price", Number(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="Badge">
              <select
                value={draft.badge ?? ""}
                onChange={(e) => set("badge", e.target.value || undefined)}
                className={inputCls}
              >
                <option value="">None</option>
                <option value="New">New</option>
                <option value="Bestseller">Bestseller</option>
                <option value="Limited">Limited</option>
              </select>
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select
                value={draft.categorySlug}
                onChange={(e) => {
                  const c = categories.find((x) => x.slug === e.target.value)!;
                  onChange({ ...draft, categorySlug: c.slug, category: c.name });
                }}
                className={inputCls}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Sub-category">
              <input
                list="sub-options"
                value={draft.subcategory ?? ""}
                onChange={(e) => set("subcategory", e.target.value)}
                placeholder="e.g. Cartoon & Anime Characters"
                className={inputCls}
              />
              <datalist id="sub-options">
                {subOptions.map((s) => <option key={s} value={s} />)}
              </datalist>
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={3}
              value={draft.description ?? ""}
              onChange={(e) => set("description", e.target.value)}
              className={inputCls}
            />
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Materials">
              <input value={draft.materials ?? ""} onChange={(e) => set("materials", e.target.value)} className={inputCls} />
            </Field>
            <Field label="Dimensions">
              <input value={draft.dimensions ?? ""} onChange={(e) => set("dimensions", e.target.value)} className={inputCls} />
            </Field>
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <button
            onClick={onSave}
            disabled={!draft.name.trim()}
            className="flex-1 rounded-full bg-[#1a2560] py-3 text-xs tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition disabled:opacity-40"
          >
            Save product
          </button>
          <button
            onClick={onCancel}
            className="rounded-full px-6 py-3 text-xs tracking-[0.22em] uppercase text-[#1a2560]/60 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* =================== TABS =================== */
function ProductsTab() {
  const { products, categories, saveProduct, deleteProduct } = useCatalog();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [draft, setDraft] = useState<ProductDetail | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (cat === "all" || p.categorySlug === cat) &&
        (!term || p.name.toLowerCase().includes(term))
    );
  }, [products, q, cat]);

  const blank = (): ProductDetail => ({
    id: "new-" + Date.now().toString(36),
    name: "",
    price: 500,
    image: "",
    category: categories[0]?.name ?? "",
    categorySlug: categories[0]?.slug ?? "",
    subcategory: "",
    rating: 5,
    reviews: 12,
    description: "",
  });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products…"
          className={inputCls + " max-w-xs"}
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls + " max-w-[220px]"}>
          <option value="all">All categories ({products.length})</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <button
          onClick={() => setDraft(blank())}
          className="ml-auto rounded-full bg-[#1a2560] px-5 py-2.5 text-xs tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
        >
          + Add product
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-[#f7a1a6]/30 bg-white/60">
        {list.length === 0 && (
          <p className="p-8 text-center text-sm text-[#1a2560]/55">No products found.</p>
        )}
        {list.map((p) => (
          <div
            key={p.id}
            className="flex items-center gap-4 border-b border-[#fde2e3]/50 p-3 last:border-0 hover:bg-[#fde2e3]/15"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#fdeee6]/60">
              {p.image && <Media src={p.image} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#1a2560]">{p.name}</p>
              <p className="truncate text-[0.68rem] text-[#1a2560]/55">
                {p.category}
                {p.subcategory ? ` · ${p.subcategory}` : ""}
                {p.badge ? ` · ${p.badge}` : ""}
              </p>
            </div>
            <span className="shrink-0 text-sm text-[#d9101f]">{formatPrice(p.price)}</span>
            <button
              onClick={() => setDraft({ ...p })}
              className="shrink-0 rounded-full px-3 py-1.5 text-[0.6rem] tracking-[0.16em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
            >
              Edit
            </button>
            <button
              onClick={() => confirm(`Delete "${p.name}"?`) && deleteProduct(p.id)}
              className="shrink-0 rounded-full px-3 py-1.5 text-[0.6rem] tracking-[0.16em] uppercase text-[#1a2560]/40 hover:text-[#d9101f]"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {draft && (
        <ProductEditor
          draft={draft}
          onChange={setDraft}
          onSave={() => { saveProduct(draft); setDraft(null); }}
          onCancel={() => setDraft(null)}
        />
      )}
    </>
  );
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);

function SubRow({
  catSlug,
  name,
  count,
  image,
}: {
  catSlug: string;
  name: string;
  count: number;
  image: string;
}) {
  const { renameSubcategory, deleteSubcategory, setSubImage } = useCatalog();
  const [val, setVal] = useState(name);
  useEffect(() => setVal(name), [name]);
  const changed = val.trim() !== name;
  return (
    <div className="grid gap-3 rounded-xl bg-[#fdeee6]/40 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[10rem] flex-1">
          <p className="text-[0.62rem] tracking-[0.18em] uppercase text-[#1a2560]/55 mb-1.5">
            Sub-category name <span className="text-[#1a2560]/40">({count} products)</span>
          </p>
          <input value={val} onChange={(e) => setVal(e.target.value)} className={inputCls} />
        </div>
        <button
          type="button"
          disabled={!changed || !val.trim()}
          onClick={() => renameSubcategory(catSlug, name, val.trim())}
          className="rounded-full bg-[#1a2560] px-5 py-3 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition disabled:opacity-30"
        >
          Rename
        </button>
        <button
          type="button"
          onClick={() =>
            confirm(`Delete the sub-category “${name}”?\n\nIts ${count} products stay in this category, they just won't be grouped under this name.`) &&
            deleteSubcategory(catSlug, name)
          }
          className="rounded-full px-5 py-3 text-[0.6rem] tracking-[0.18em] uppercase text-[#d9101f] ring-1 ring-[#d9101f]/30 hover:bg-[#fde2e3]/60"
        >
          Delete
        </button>
      </div>
      <Field label="Picture shown for this sub-category">
        <ImagePicker value={image} maxSize={900} onChange={(v) => setSubImage(name, v)} />
      </Field>
    </div>
  );
}

function NewSubForm({ catSlug }: { catSlug: string }) {
  const { products, moveToSubcategory } = useCatalog();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const items = products.filter((p) => p.categorySlug === catSlug);
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="justify-self-start rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
      >
        + Add a sub-category
      </button>
    );
  return (
    <div className="grid gap-3 rounded-xl bg-white p-4 ring-1 ring-[#f7a1a6]/40">
      <Field label="New sub-category name">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Eid Specials" className={inputCls} />
      </Field>
      <p className="text-[0.62rem] tracking-[0.18em] uppercase text-[#1a2560]/55">Tick the products that belong in it</p>
      <div className="max-h-64 overflow-y-auto rounded-xl ring-1 ring-[#f7a1a6]/30 divide-y divide-[#fde2e3]/60 bg-[#fffaf6]">
        {items.map((p) => (
          <label key={p.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm text-[#1a2560]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#d9101f]"
              checked={picked.includes(p.id)}
              onChange={(e) => setPicked(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id))}
            />
            <Media src={p.image} alt="" className="h-9 w-7 rounded object-cover" />
            <span className="truncate">{p.name}</span>
            <span className="ml-auto text-[0.62rem] text-[#1a2560]/45 truncate max-w-[9rem]">{p.subcategory ?? ""}</span>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!name.trim() || picked.length === 0}
          onClick={() => {
            moveToSubcategory(catSlug, name.trim(), picked);
            setOpen(false);
            setName("");
            setPicked([]);
          }}
          className="rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition disabled:opacity-30"
        >
          Create ({picked.length} selected)
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/60 ring-1 ring-[#f7a1a6]/40">
          Cancel
        </button>
      </div>
    </div>
  );
}

function CategoriesTab() {
  const { categories, saveCategory, deleteCategory, deleteProduct, products, productsByCategory, productsBySubcategory } =
    useCatalog();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");

  const create = () => {
    const name = newName.trim();
    if (!name) return;
    let slug = slugify(name) || "category";
    let n = 2;
    while (categories.some((c) => c.slug === slug)) slug = `${slugify(name)}-${n++}`;
    saveCategory({ slug, name, short: name, tagline: "", image: "" });
    setNewName("");
    setAdding(false);
    setOpen(slug);
  };

  const remove = (slug: string, name: string) => {
    const items = products.filter((p) => p.categorySlug === slug);
    const msg = items.length
      ? `Delete the category “${name}” AND its ${items.length} products?\n\nThis cannot be undone after you press Publish.`
      : `Delete the empty category “${name}”?`;
    if (!confirm(msg)) return;
    items.forEach((p) => deleteProduct(p.id));
    deleteCategory(slug);
    setOpen(null);
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#1a2560]/60 max-w-md">
          Add, edit or delete categories and sub-categories. Press <strong>Publish changes</strong> afterwards.
        </p>
        {!adding ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="rounded-full bg-[#1a2560] px-6 py-2.5 text-[0.62rem] tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
          >
            + Add category
          </button>
        ) : (
          <div className="flex w-full flex-wrap items-center gap-2 rounded-2xl bg-white/70 p-3 ring-1 ring-[#f7a1a6]/40">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && create()}
              placeholder="Category name, e.g. Eid Gifts"
              className={inputCls + " flex-1 min-w-[12rem]"}
            />
            <button type="button" onClick={create} disabled={!newName.trim()} className="rounded-full bg-[#d9101f] px-5 py-3 text-[0.6rem] tracking-[0.18em] uppercase text-white disabled:opacity-30">
              Create
            </button>
            <button type="button" onClick={() => setAdding(false)} className="rounded-full px-5 py-3 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/60 ring-1 ring-[#f7a1a6]/40">
              Cancel
            </button>
          </div>
        )}
      </div>

      {categories.map((c) => {
        const expanded = open === c.slug;
        const subs = productsBySubcategory(c.slug);
        return (
          <div key={c.slug} className="rounded-2xl bg-white/60 ring-1 ring-[#f7a1a6]/30 overflow-hidden">
            <div className="flex items-center gap-4 p-3">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#fdeee6]/60">
                {c.image && <Media src={c.image} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#1a2560]">{c.name}</p>
                <p className="text-[0.68rem] text-[#1a2560]/55">
                  {productsByCategory(c.slug).length} products · {subs.length} sub-categories
                </p>
              </div>
              <button
                onClick={() => setOpen(expanded ? null : c.slug)}
                className="rounded-full px-4 py-1.5 text-[0.6rem] tracking-[0.16em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
              >
                {expanded ? "Close" : "Edit"}
              </button>
            </div>

            {expanded && (
              <div className="border-t border-[#fde2e3]/50 p-5 grid gap-5">
                <Field label="Category cover image">
                  <ImagePicker value={c.image} maxSize={1000} onChange={(v) => saveCategory({ ...c, image: v })} />
                </Field>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Name">
                    <input value={c.name} onChange={(e) => saveCategory({ ...c, name: e.target.value, short: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Tagline">
                    <input value={c.tagline} onChange={(e) => saveCategory({ ...c, tagline: e.target.value })} className={inputCls} />
                  </Field>
                </div>
                <details className="rounded-xl bg-[#fdeee6]/30 px-4 py-3">
                  <summary className="cursor-pointer text-[0.65rem] tracking-[0.18em] uppercase text-[#1a2560]/70">Google search text (SEO)</summary>
                  <div className="mt-4 grid gap-4">
                    <Field label="Page title (about 60 characters)">
                      <input value={c.seoTitle ?? ""} onChange={(e) => saveCategory({ ...c, seoTitle: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Short description for Google (about 150 characters)">
                      <textarea rows={2} value={c.seoDescription ?? ""} onChange={(e) => saveCategory({ ...c, seoDescription: e.target.value })} className={inputCls} />
                    </Field>
                    <Field label="Text shown at the bottom of the category page">
                      <textarea rows={4} value={c.intro ?? ""} onChange={(e) => saveCategory({ ...c, intro: e.target.value })} className={inputCls} />
                    </Field>
                  </div>
                </details>

                <div className="grid gap-3">
                  <p className="text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55">Sub-categories</p>
                  {subs.length === 0 && <p className="text-xs text-[#1a2560]/50">No sub-categories yet.</p>}
                  {subs
                    .filter((s) => s.name !== "Everything")
                    .map((s) => (
                      <SubRow key={s.name} catSlug={c.slug} name={s.name} count={s.items.length} image={s.image} />
                    ))}
                  <NewSubForm catSlug={c.slug} />
                </div>

                <div className="border-t border-[#fde2e3]/60 pt-4">
                  <button
                    type="button"
                    onClick={() => remove(c.slug, c.name)}
                    className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#d9101f] ring-1 ring-[#d9101f]/30 hover:bg-[#fde2e3]/60"
                  >
                    Delete this category
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type StrKey = { [K in keyof Settings]: Settings[K] extends string ? K : never }[keyof Settings];

function SettingsTab() {
  const { settings, updateSettings, catalog, importCatalog, resetAll, refreshShareImage } = useCatalog();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [shareMsg, setShareMsg] = useState("");
  const [shareBust, setShareBust] = useState(() => Date.now());

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mamas-crochet-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        importCatalog(JSON.parse(String(r.result)) as Catalog);
        setMsg("✓ Catalog imported successfully.");
      } catch {
        setMsg("✕ That file could not be read.");
      }
      setTimeout(() => setMsg(""), 4000);
    };
    r.readAsText(f);
  };

  /* ---- small form helpers ---- */
  const text = (k: StrKey, label: string, placeholder = "") => (
    <Field label={label}>
      <input
        value={settings[k]}
        placeholder={placeholder}
        onChange={(e) => updateSettings({ [k]: e.target.value } as Partial<Settings>)}
        className={inputCls}
      />
    </Field>
  );
  const area = (k: StrKey, label: string, rows = 3, placeholder = "") => (
    <Field label={label}>
      <textarea
        rows={rows}
        value={settings[k]}
        placeholder={placeholder}
        onChange={(e) => updateSettings({ [k]: e.target.value } as Partial<Settings>)}
        className={inputCls}
      />
    </Field>
  );
  const image = (k: StrKey, label: string, maxSize = 1400) => (
    <Field label={label}>
      <ImagePicker
        value={settings[k]}
        maxSize={maxSize}
        onChange={(v) => updateSettings({ [k]: v } as Partial<Settings>)}
      />
    </Field>
  );
  const links = settings.customLinks ?? [];
  const setLinks = (next: SocialLink[]) => updateSettings({ customLinks: next });
  const patchLink = (id: string, change: Partial<SocialLink>) =>
    setLinks(links.map((l) => (l.id === id ? { ...l, ...change } : l)));
  const toggle = (k: "heroCardShow" | "showTestimonials" | "showCredit", label: string) => (
    <label className="flex items-center gap-3 text-sm text-[#1a2560]">
      <input
        type="checkbox"
        checked={settings[k]}
        onChange={(e) => updateSettings({ [k]: e.target.checked } as Partial<Settings>)}
        className="h-4 w-4 accent-[#d9101f]"
      />
      {label}
    </label>
  );
  const card = (title: string, hint: string, children: React.ReactNode) => (
    <div className="grid gap-4 rounded-2xl bg-white/60 p-5 ring-1 ring-[#f7a1a6]/30">
      <div>
        <p className="font-serif text-lg text-[#1a2560]">{title}</p>
        {hint && <p className="mt-1 text-xs leading-relaxed text-[#1a2560]/60">{hint}</p>}
      </div>
      {children}
    </div>
  );

  return (
    <div className="grid gap-6 max-w-2xl">
      <p className="rounded-xl bg-[#fde2e3]/40 px-4 py-3 text-xs leading-relaxed text-[#1a2560]/75">
        Change anything below, then press <strong>Publish changes</strong> (top right) to make it live for your customers.
      </p>

      {card(
        "Brand & logo",
        "Your logo shows in the top bar, footer and browser tab. Use a PNG/WebP with a transparent background.",
        <>
          {text("siteName", "Shop name")}
          {image("logoUrl", "Logo (transparent PNG/WebP works best)", 500)}
          {text("announcement", "Top announcement bar")}
        </>
      )}

      {card(
        "Contact & WhatsApp orders",
        "Customers' orders open in WhatsApp on this number. You can write it like 0334-9501696.",
        <>
          {text("whatsapp", "WhatsApp number (orders)", "0334-9501696")}
          {text("phone", "Phone number (shown in footer)", "0334-9501696")}
          {text("email", "Email address", "hello@yourshop.com")}
          {area("address", "Address", 2, "Shop / studio address")}
          {area("hours", "Opening hours (optional)", 2, "Mon–Sat, 10am – 8pm")}
          {text("mapsUrl", "Google Maps link (shows a “Get directions” button)", "https://maps.app.goo.gl/…")}
          {text("mapsEmbed", "Optional: map to show inside the website (Google Maps → Share → Embed a map → copy the src=… link)", "https://www.google.com/maps/embed?pb=…")}
        </>
      )}

      {card(
        "Social accounts",
        "Paste a username or the full link. Leave a box empty to hide that icon.",
        <>
          {text("igHandle", "Instagram", "mamas_crochet_world")}
          {text("facebook", "Facebook page", "https://facebook.com/yourpage")}
          {text("pinterest", "Pinterest", "https://pinterest.com/yourname")}
          {text("tiktok", "TikTok", "yourname")}
          {text("youtube", "YouTube", "yourchannel")}
        </>
      )}

      {card(
        "Your own icons (optional)",
        "Upload your own small icon (square PNG/WebP) for any button in the footer — e.g. the Gmail logo for email. Leave empty to keep the default icon.",
        <div className="grid gap-4 sm:grid-cols-2">
          {([
            ["whatsapp", "WhatsApp"],
            ["phone", "Phone call"],
            ["email", "Email"],
            ["maps", "Get directions"],
            ["instagram", "Instagram"],
            ["facebook", "Facebook"],
            ["pinterest", "Pinterest"],
            ["tiktok", "TikTok"],
            ["youtube", "YouTube"],
          ] as [string, string][]).map(([k, label]) => (
            <Field key={k} label={label}>
              <ImagePicker
                value={settings.socialIcons?.[k] ?? ""}
                maxSize={160}
                onChange={(v) => {
                  const next = { ...(settings.socialIcons ?? {}) };
                  if (v) next[k] = v;
                  else delete next[k];
                  updateSettings({ socialIcons: next });
                }}
              />
            </Field>
          ))}
        </div>
      )}

      {card(
        "More social links & icons",
        "Add any other link — Snapchat, Daraz, Google Maps, your own website… — and upload its own small icon (a square PNG/WebP works best).",
        <div className="grid gap-4">
          {links.map((l) => (
            <div key={l.id} className="grid gap-3 rounded-xl bg-[#fdeee6]/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name (shown on hover)">
                  <input value={l.label} placeholder="Snapchat" onChange={(e) => patchLink(l.id, { label: e.target.value })} className={inputCls} />
                </Field>
                <Field label="Link">
                  <input value={l.url} placeholder="https://…" onChange={(e) => patchLink(l.id, { url: e.target.value })} className={inputCls} />
                </Field>
              </div>
              <Field label="Icon">
                <ImagePicker value={l.icon} maxSize={160} onChange={(v) => patchLink(l.id, { icon: v })} />
              </Field>
              <button
                type="button"
                onClick={() => setLinks(links.filter((x) => x.id !== l.id))}
                className="justify-self-start text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/50 hover:text-[#d9101f]"
              >
                ✕ Remove this link
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setLinks([...links, { id: `l${Date.now().toString(36)}`, label: "", url: "", icon: "" }])}
            className="justify-self-start rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
          >
            + Add a link
          </button>
        </div>
      )}

      {supabaseConfigured && card(
        "Link preview (WhatsApp, Facebook, Google)",
        "When you send your website link to someone, this banner picture appears with it. It is made from the Banner photo above and refreshes every time you press Publish. WhatsApp remembers old previews for a while, so a changed picture can take some time to show for links already shared.",
        <div className="grid gap-3">
          <Media
            src={`${storagePublicUrl("og/share.jpg")}?v=${shareBust}`}
            alt=""
            className="w-full max-w-md rounded-xl ring-1 ring-[#f7a1a6]/30 bg-[#fdeee6]/40 aspect-[1200/630] object-cover"
            onError={(e) => ((e.currentTarget as HTMLImageElement).style.opacity = "0.25")}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                setShareMsg("Updating…");
                const r = await refreshShareImage();
                setShareBust(Date.now());
                setShareMsg(
                  r.ok
                    ? "✓ Link preview picture updated."
                    : `✕ ${r.error ?? "Could not update."} (If this mentions permissions, run the latest SQL from SETUP.md → "Update SQL".)`
                );
              }}
              className="rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
            >
              Update link preview picture now
            </button>
            {shareMsg && <span className="text-xs text-[#d9101f]">{shareMsg}</span>}
          </div>
        </div>
      )}

      {card(
        "Delivery",
        "",
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Free wrapping & delivery over (Rs)">
            <input type="number" value={settings.freeWrapOver}
              onChange={(e) => updateSettings({ freeWrapOver: Number(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Delivery charge below that (Rs)">
            <input type="number" value={settings.deliveryFee}
              onChange={(e) => updateSettings({ deliveryFee: Number(e.target.value) })} className={inputCls} />
          </Field>
        </div>
      )}

      {card(
        "Home page banner",
        "The big headline and photo at the top of your home page.",
        <>
          {text("heroEyebrow", "Small line above the headline")}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("heroLine1", "Headline – first word(s)")}
            {text("heroScript", "Headline – fancy red word")}
            {text("heroLine2", "Headline – second line")}
            {text("heroLine3", "Headline – green last line")}
          </div>
          {area("heroText", "Paragraph under the headline", 3)}
          {text("heroButton", "Button text")}
          {image("heroImage", "Banner photo (also used for the WhatsApp / Facebook link preview)", 1600)}
          <div className="grid gap-4 sm:grid-cols-3">
            {text("stat1Value", "Number 1")}{text("stat2Value", "Number 2")}{text("stat3Value", "Number 3")}
            {text("stat1Label", "Label 1")}{text("stat2Label", "Label 2")}{text("stat3Label", "Label 3")}
          </div>
          {toggle("heroCardShow", "Show the small product card on the banner")}
          {settings.heroCardShow && (
            <div className="grid gap-4 rounded-xl bg-[#fdeee6]/40 p-4">
              {text("heroCardTitle", "Card title")}
              <div className="grid gap-4 sm:grid-cols-2">
                {text("heroCardPrice", "Card price")}
                {text("heroCardNote", "Small text (e.g. 312 reviews — clear it to hide)")}
              </div>
              {image("heroCardImage", "Card photo", 300)}
            </div>
          )}
        </>
      )}

      {card(
        "Highlights bar",
        "The strip under the banner. One highlight per line (up to 6).",
        area("valueBar", "Highlights", 5)
      )}

      {card(
        "Our story section",
        "",
        <>
          {text("storyEyebrow", "Small heading")}
          {text("storyTitle", "Title")}
          {area("storyP1", "First paragraph", 4)}
          {area("storyP2", "Second paragraph", 3)}
          {area("storyFeatures", "Four boxes — one per line, written as  Title | Description", 5)}
          {image("storyImage", "Main photo", 1200)}
          {image("storyImage2", "Small second photo", 900)}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("founderName", "Name under the story")}
            {text("founderRole", "Role")}
          </div>
          {toggle("showTestimonials", "Show the customer reviews section on the home page")}
        </>
      )}

      {card(
        "Footer",
        "",
        <>
          {area("footerAbout", "Short text under the logo", 3)}
          {text("copyright", "Text after © (e.g. Stitched with love.)")}
          {toggle("showCredit", "Show the small floating “Website Designed By Digital Dynamo” button")}
        </>
      )}

      <div className="rounded-2xl bg-white/60 p-5 ring-1 ring-[#f7a1a6]/30">
        <p className="font-serif text-lg text-[#1a2560]">Backup & restore</p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#1a2560]/60">
          Download a backup file of your products, categories and settings, or restore one.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={exportJson}
            className="rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
          >
            ↓ Download backup
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
          >
            ↑ Restore backup
          </button>
          <button
            onClick={() =>
              confirm("Discard ALL your unpublished changes and go back to the original catalog?") && resetAll()
            }
            className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/40 hover:text-[#d9101f]"
          >
            Reset everything
          </button>
        </div>
        {msg && <p className="mt-3 text-xs text-[#d9101f]">{msg}</p>}
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
        />
      </div>
    </div>
  );
}

/* =================== REVIEWS =================== */
type AdminReview = { id: string; product_id: string; name: string; rating: number; comment: string; status: "pending" | "approved" | "rejected"; created_at: string };

function ReviewsTab() {
  const { getToken } = useAuth();
  const { products } = useCatalog();
  const [rows, setRows] = useState<AdminReview[] | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");

  const load = async () => {
    setErr("");
    try {
      const token = await getToken();
      const res = await fetch(`${SUPABASE_URL}/rest/v1/reviews?select=*&order=created_at.desc&limit=300`, { headers: sbHeaders(token) });
      if (!res.ok) {
        setErr((await sbError(res, "Could not load reviews.")) + " — run the latest SQL from SETUP.md (Update SQL) if you haven't yet.");
        setRows([]);
        return;
      }
      setRows((await res.json()) as AdminReview[]);
    } catch {
      setErr("Could not reach the server.");
      setRows([]);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = async (id: string, change: { status: AdminReview["status"] } | { delete: true }) => {
    const token = await getToken();
    const url = `${SUPABASE_URL}/rest/v1/reviews?id=eq.${encodeURIComponent(id)}`;
    if ("delete" in change) await fetch(url, { method: "DELETE", headers: sbHeaders(token) });
    else await fetch(url, { method: "PATCH", headers: sbHeaders(token, { "content-type": "application/json" }), body: JSON.stringify(change) });
    load();
  };

  if (rows === null) return <p className="text-sm text-[#1a2560]/60">Loading reviews…</p>;
  const list = rows.filter((r) => (filter === "all" ? true : filter === "pending" ? r.status === "pending" : r.status === "approved"));
  return (
    <div className="grid gap-4">
      {err && <p className="rounded-xl bg-[#fde2e3]/50 px-4 py-3 text-sm text-[#d9101f]">{err}</p>}
      <div className="flex flex-wrap gap-2">
        {(["pending", "approved", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-[0.6rem] tracking-[0.18em] uppercase ${filter === f ? "bg-[#1a2560] text-[#fffaf6]" : "text-[#1a2560]/65 ring-1 ring-[#f7a1a6]/40"}`}
          >
            {f === "pending" ? `Waiting (${rows.filter((r) => r.status === "pending").length})` : f}
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="text-sm text-[#1a2560]/55">Nothing here yet.</p>}
      {list.map((r) => {
        const p = products.find((x) => x.id === r.product_id);
        return (
          <div key={r.id} className="rounded-2xl bg-white/70 p-5 ring-1 ring-[#f7a1a6]/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#1a2560]">
                <span className="text-[#f2b21c] tracking-wider">{"★".repeat(r.rating)}<span className="text-[#1a2560]/15">{"★".repeat(5 - r.rating)}</span></span>{" "}
                · {r.name}
              </p>
              <span className={`rounded-full px-3 py-1 text-[0.6rem] tracking-[0.16em] uppercase ${r.status === "approved" ? "bg-[#cdeedd]/60 text-[#1f7a52]" : r.status === "pending" ? "bg-[#fde2e3] text-[#d9101f]" : "bg-[#1a2560]/10 text-[#1a2560]/60"}`}>
                {r.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#1a2560]/55">
              {p ? p.name : r.product_id} · {new Date(r.created_at).toLocaleString("en-PK")}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#1a2560]/85 whitespace-pre-line">{r.comment}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {r.status !== "approved" && (
                <button onClick={() => act(r.id, { status: "approved" })} className="rounded-full bg-[#1f7a52] px-5 py-2 text-[0.6rem] tracking-[0.18em] uppercase text-white">Approve</button>
              )}
              {r.status === "approved" && (
                <button onClick={() => act(r.id, { status: "rejected" })} className="rounded-full px-5 py-2 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40">Hide</button>
              )}
              <button onClick={() => confirm("Delete this review for good?") && act(r.id, { delete: true })} className="rounded-full px-5 py-2 text-[0.6rem] tracking-[0.18em] uppercase text-[#d9101f] ring-1 ring-[#d9101f]/30">Delete</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* =================== ORDERS =================== */
type OrderLine = { id: string; name: string; price: number; qty: number };
type Order = {
  id: string;
  ref: string;
  createdAt: string;
  status: "new" | "confirmed" | "shipped" | "completed" | "cancelled";
  customer: { name: string; phone: string; email?: string; address: string; city: string; notes?: string };
  items: OrderLine[];
  subtotal: number;
  delivery: number;
  total: number;
};

const STATUS_LABEL: Record<Order["status"], string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_STYLE: Record<Order["status"], string> = {
  new: "bg-[#d9101f] text-white",
  confirmed: "bg-[#f7a1a6]/50 text-[#8f0f1b]",
  shipped: "bg-[#e4d6f6]/70 text-[#3c2a78]",
  completed: "bg-[#d8f0e3] text-[#1d5a3f]",
  cancelled: "bg-[#e6e3ee] text-[#4b5380]",
};

function OrdersTab() {
  const { getToken } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<"all" | Order["status"]>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = async () => {
    setErr("");
    try {
      const token = await getToken();
      const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=*&order=created_at.desc&limit=500`, {
        headers: sbHeaders(token),
      });
      if (!res.ok) {
        setErr(await sbError(res, "Could not load orders."));
        setOrders([]);
        return;
      }
      const rows = (await res.json()) as {
        id: string; ref: string; created_at: string; status: Order["status"];
        customer: Order["customer"]; items: OrderLine[]; subtotal: number; delivery: number; total: number;
      }[];
      setOrders(
        rows.map((r) => ({
          id: r.id, ref: r.ref, createdAt: r.created_at, status: r.status,
          customer: r.customer, items: r.items, subtotal: r.subtotal, delivery: r.delivery, total: r.total,
        }))
      );
    } catch {
      setErr("Could not reach the server.");
      setOrders([]);
    }
  };

  useEffect(() => { load(); }, []);

  const patch = async (body: { id: string; status?: Order["status"]; delete?: boolean }) => {
    const token = await getToken();
    const url = `${SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(body.id)}`;
    if (body.delete) {
      await fetch(url, { method: "DELETE", headers: sbHeaders(token) });
    } else {
      await fetch(url, {
        method: "PATCH",
        headers: sbHeaders(token, { "content-type": "application/json" }),
        body: JSON.stringify({ status: body.status }),
      });
    }
    load();
  };

  if (orders === null) return <p className="text-sm text-[#1a2560]/55">Loading orders…</p>;

  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const newCount = orders.filter((o) => o.status === "new").length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "new", "confirmed", "shipped", "completed", "cancelled"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-[0.6rem] tracking-[0.18em] uppercase transition ${
              filter === f ? "bg-[#1a2560] text-[#fffaf6]" : "text-[#1a2560]/65 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
            }`}
          >
            {f === "all" ? `All (${orders.length})` : `${STATUS_LABEL[f]} (${orders.filter((o) => o.status === f).length})`}
          </button>
        ))}
        <button onClick={load} className="ml-auto rounded-full px-4 py-2 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/65 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]">
          ↻ Refresh
        </button>
      </div>

      {newCount > 0 && (
        <p className="mt-4 rounded-xl bg-[#fde2e3]/50 px-4 py-3 text-sm text-[#d9101f]">
          🔔 You have {newCount} new order{newCount > 1 ? "s" : ""} waiting.
        </p>
      )}
      {err && <p className="mt-4 rounded-xl bg-[#fde2e3]/50 px-4 py-3 text-sm text-[#d9101f]">{err}</p>}

      <div className="mt-6 grid gap-3">
        {shown.length === 0 && (
          <p className="rounded-2xl bg-white/60 p-8 text-center text-sm text-[#1a2560]/55 ring-1 ring-[#f7a1a6]/30">
            No orders here yet.
          </p>
        )}

        {shown.map((o) => {
          const expanded = openId === o.id;
          return (
            <div key={o.id} className="rounded-2xl bg-white/60 ring-1 ring-[#f7a1a6]/30 overflow-hidden">
              <button
                onClick={() => setOpenId(expanded ? null : o.id)}
                className="flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-[#fde2e3]/15"
              >
                <span className={`rounded-full px-2.5 py-1 text-[0.55rem] font-semibold tracking-[0.14em] uppercase ${STATUS_STYLE[o.status]}`}>
                  {STATUS_LABEL[o.status]}
                </span>
                <span className="font-serif text-[#1a2560]">{o.customer.name}</span>
                <span className="text-xs text-[#1a2560]/55">{o.customer.city}</span>
                <span className="text-[0.65rem] text-[#1a2560]/40">{o.ref}</span>
                <span className="ml-auto text-sm text-[#d9101f]">{formatPrice(o.total)}</span>
                <span className="text-[0.65rem] text-[#1a2560]/45">
                  {new Date(o.createdAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </button>

              {expanded && (
                <div className="border-t border-[#fde2e3]/50 p-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55 mb-2">Customer</p>
                    <p className="text-sm text-[#1a2560]">{o.customer.name}</p>
                    <p className="text-sm text-[#1a2560]/75">
                      <a href={`tel:${o.customer.phone}`} className="hover:text-[#d9101f]">{o.customer.phone}</a>
                      {" · "}
                      <a
                        href={waLink(o.customer.phone)}
                        target="_blank" rel="noopener noreferrer"
                        className="text-[#d9101f] hover:underline"
                      >
                        WhatsApp
                      </a>
                    </p>
                    {o.customer.email && <p className="text-sm text-[#1a2560]/75">{o.customer.email}</p>}
                    <p className="mt-2 text-sm leading-relaxed text-[#1a2560]/75">
                      {o.customer.address}<br />{o.customer.city}
                    </p>
                    {o.customer.notes && (
                      <p className="mt-2 rounded-xl bg-[#fde2e3]/30 p-3 text-xs italic text-[#1a2560]/75">
                        “{o.customer.notes}”
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55 mb-2">Items</p>
                    {o.items.map((i) => (
                      <div key={i.id} className="flex justify-between gap-3 text-sm text-[#1a2560]/80">
                        <span className="min-w-0 truncate">{i.name} × {i.qty}</span>
                        <span className="shrink-0">{formatPrice(i.price * i.qty)}</span>
                      </div>
                    ))}
                    <div className="mt-2 border-t border-[#f7a1a6]/30 pt-2 text-sm">
                      <div className="flex justify-between text-[#1a2560]/65">
                        <span>Delivery</span><span>{o.delivery === 0 ? "Free" : formatPrice(o.delivery)}</span>
                      </div>
                      <div className="flex justify-between font-serif text-lg text-[#1a2560]">
                        <span>Total</span><span>{formatPrice(o.total)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2 flex flex-wrap items-center gap-2 border-t border-[#fde2e3]/50 pt-4">
                    <span className="text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55">Mark as</span>
                    {(["new", "confirmed", "shipped", "completed", "cancelled"] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => patch({ id: o.id, status: st })}
                        disabled={o.status === st}
                        className={`rounded-full px-3.5 py-1.5 text-[0.58rem] tracking-[0.16em] uppercase transition ${
                          o.status === st ? STATUS_STYLE[st] + " opacity-100" : "text-[#1a2560]/60 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
                        }`}
                      >
                        {STATUS_LABEL[st]}
                      </button>
                    ))}
                    <button
                      onClick={() => confirm(`Delete order ${o.ref}?`) && patch({ id: o.id, delete: true })}
                      className="ml-auto rounded-full px-3.5 py-1.5 text-[0.58rem] tracking-[0.16em] uppercase text-[#1a2560]/40 hover:text-[#d9101f]"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* =================== SHELL =================== */
export default function AdminPage() {
  const { isAdmin, email, logout, hasIdentity } = useAuth();
  const { navigate } = useRouter();
  const {
    products, categories, isDirty,
    publish, publishing, lastPublished, publishError,
  } = useCatalog();
  const [tab, setTab] = useState<"orders" | "products" | "categories" | "reviews" | "settings">("orders");
  const [done, setDone] = useState(false);

  if (!isAdmin) return <Login />;

  const doPublish = async () => {
    const ok = await publish();
    if (ok) {
      setDone(true);
      setTimeout(() => setDone(false), 4000);
    }
  };

  const tabs = [
    { id: "orders", label: "Orders" },
    { id: "products", label: `Products (${products.length})` },
    { id: "categories", label: `Categories (${categories.length})` },
    { id: "reviews", label: "Reviews" },
    { id: "settings", label: "Settings" },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">Admin Panel</p>
          <h1 className="font-serif mt-2 text-4xl text-[#1a2560]">Manage your shop</h1>
          <p className="mt-1.5 text-xs text-[#1a2560]/55">
            Signed in as {email}
            {lastPublished && (
              <span className="ml-2">
                · last published {new Date(lastPublished).toLocaleString("en-PK")}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasIdentity && (
            <button
              onClick={doPublish}
              disabled={publishing || (!isDirty && !done)}
              className={`rounded-full px-6 py-2.5 text-[0.62rem] font-medium tracking-[0.2em] uppercase transition disabled:opacity-40 ${
                done
                  ? "bg-[#3f9b6c] text-white"
                  : isDirty
                  ? "bg-[#d9101f] text-white hover:bg-[#1a2560] animate-pulse"
                  : "bg-[#1a2560] text-[#fffaf6]"
              }`}
            >
              {publishing ? "Publishing…" : done ? "✓ Live on your site" : isDirty ? "● Publish changes" : "Published"}
            </button>
          )}
          <button
            onClick={() => navigate({ name: "home" })}
            className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
          >
            View shop
          </button>
          <button
            onClick={logout}
            className="rounded-full px-5 py-2.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
          >
            Sign out
          </button>
        </div>
      </div>

      {publishError && (
        <p className="mt-4 rounded-xl bg-[#fde2e3]/50 px-4 py-3 text-sm text-[#d9101f]">
          {publishError}
        </p>
      )}
      {!hasIdentity && (
        <p className="mt-4 rounded-xl bg-[#fde2e3]/40 px-4 py-3 text-xs leading-relaxed text-[#1a2560]/70">
          <strong>Preview mode.</strong> Supabase is not connected, so changes stay in this browser only.
          Add your Supabase keys (see SETUP.md) to publish changes live for your customers.
        </p>
      )}
      {isDirty && hasIdentity && (
        <p className="mt-4 rounded-xl bg-[#fde2e3]/40 px-4 py-3 text-xs text-[#1a2560]/70">
          You have unpublished changes — press <strong>Publish changes</strong> when you're ready
          for customers to see them.
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#f7a1a6]/30 pb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-5 py-2.5 text-[0.62rem] tracking-[0.2em] uppercase transition ${
              tab === t.id
                ? "bg-[#1a2560] text-[#fffaf6]"
                : "text-[#1a2560]/65 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "orders" && <OrdersTab />}
        {tab === "products" && <ProductsTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "reviews" && <ReviewsTab />}
        {tab === "settings" && <SettingsTab />}
      </div>
    </div>
  );
}
