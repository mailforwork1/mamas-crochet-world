import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "../store";
import { useRouter } from "../router";
import { useCatalog } from "../catalog";
import { SearchIcon, WhatsAppIcon } from "./Icons";
import { waLink } from "../utils/contact";
import { SUPABASE_URL, supabaseConfigured, sbHeaders } from "../supabase";
import type { Settings } from "../catalog";
import { formatPrice } from "../utils/cn";
import Media from "./Media";

/* ---------- shared shell ---------- */
function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div
      className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#0f1740]/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-label={title}
        className={`absolute right-0 top-0 h-full w-full max-w-[420px] bg-[#fffaf6] shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#fde2e3]/60">
          <h2 className="font-serif text-xl text-[#1a2560]">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full text-[#1a2560]/70 hover:bg-[#fde2e3]/50 hover:text-[#d9101f] transition"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-[#fde2e3]/60 px-6 py-5">{footer}</div>}
      </aside>
    </div>
  );
}

function EmptyState({ text, cta }: { text: string; cta: React.ReactNode }) {
  return (
    <div className="py-20 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fde2e3]/40 text-2xl">
        ✿
      </div>
      <p className="mt-5 font-serif text-lg text-[#1a2560]">{text}</p>
      <div className="mt-6">{cta}</div>
    </div>
  );
}


/* ---------- WHATSAPP ORDER HELPERS ---------- */
type Customer = { name: string; phone: string; email: string; address: string; city: string; notes: string };

function makeRef() {
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `MCW-${Date.now().toString(36).toUpperCase().slice(-5)}${rand}`;
}

function buildWhatsAppOrder(
  settings: Settings,
  ref: string,
  c: Customer,
  lines: { name: string; price: number; qty: number }[],
  subtotal: number,
  delivery: number,
  total: number
) {
  const items = lines
    .map((l, i) => `${i + 1}. ${l.name} x${l.qty} — ${formatPrice(l.price * l.qty)}`)
    .join("\n");
  return (
    `Assalam-o-Alaikum! I'd like to place an order from ${settings.siteName} 🧶\n` +
    `Order ref: ${ref}\n\n` +
    `${items}\n\n` +
    `Subtotal: ${formatPrice(subtotal)}\n` +
    `Delivery: ${delivery === 0 ? "Free" : formatPrice(delivery)}\n` +
    `Total: ${formatPrice(total)} (Cash on delivery)\n\n` +
    `Name: ${c.name}\n` +
    `Phone: ${c.phone}\n` +
    `City: ${c.city}\n` +
    `Address: ${c.address}\n` +
    (c.email ? `Email: ${c.email}\n` : "") +
    (c.notes ? `Note: ${c.notes}\n` : "") +
    `\nPlease confirm availability. JazakAllah!`
  );
}

/** Keep a copy of the order in Supabase so it also shows in the admin panel (best effort). */
function saveOrder(order: {
  ref: string;
  customer: Customer;
  items: { id: string; name: string; price: number; qty: number }[];
  subtotal: number;
  delivery: number;
  total: number;
}) {
  if (!supabaseConfigured) return;
  fetch(`${SUPABASE_URL}/rest/v1/orders`, {
    method: "POST",
    keepalive: true,
    headers: sbHeaders(null, { "content-type": "application/json", prefer: "return=minimal" }),
    body: JSON.stringify({ ...order, status: "new" }),
  }).catch(() => {
    /* the WhatsApp message is the main channel, so a failed copy is not fatal */
  });
}

/* ---------- CHECKOUT FORM ---------- */
type CheckoutLine = { id: string; name: string; price: number; qty: number };

function CheckoutForm({
  open,
  onClose,
  lines,
  subtotal,
  onPlaced,
}: {
  open: boolean;
  onClose: () => void;
  lines: CheckoutLine[];
  subtotal: number;
  onPlaced: (ref: string, waUrl: string) => void;
}) {
  const { settings } = useCatalog();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", city: "", notes: "" });
  const [err, setErr] = useState("");

  const delivery = subtotal >= (settings.freeWrapOver ?? 5000) ? 0 : settings.deliveryFee ?? 250;
  const total = subtotal + delivery;

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    setErr("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim() || !f.address.trim() || !f.city.trim()) {
      setErr("Please fill in your name, phone, address and city.");
      return;
    }
    const ref = makeRef();
    const text = buildWhatsAppOrder(settings, ref, f, lines, subtotal, delivery, total);
    const url = waLink(settings.whatsapp, text);

    // 1. open WhatsApp right away (inside the tap, so phones don't block it)
    window.open(url, "_blank", "noopener,noreferrer");
    // 2. keep a copy for the admin panel
    saveOrder({ ref, customer: f, items: lines, subtotal, delivery, total });
    onPlaced(ref, url);
  };

  if (!open) return null;

  const inp =
    "w-full rounded-xl bg-white px-3.5 py-2.5 text-sm text-[#1a2560] ring-1 ring-[#f7a1a6]/40 outline-none focus:ring-[#d9101f]";
  const lbl = "text-[0.62rem] tracking-[0.2em] uppercase text-[#1a2560]/55";

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#0f1740]/45 backdrop-blur-sm p-4 md:p-8">
      <div className="mx-auto max-w-lg rounded-[28px] bg-[#fffaf6] p-6 md:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">Almost there</p>
            <h2 className="font-serif mt-2 text-2xl text-[#1a2560]">Delivery details</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-[#1a2560]/50 hover:text-[#d9101f]">✕</button>
        </div>

        <form onSubmit={submit} className="mt-6 grid gap-4">
          <label className="grid gap-1.5">
            <span className={lbl}>Full name *</span>
            <input value={f.name} onChange={set("name")} required placeholder="Ayesha Khan" className={inp} />
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5">
              <span className={lbl}>Phone / WhatsApp *</span>
              <input value={f.phone} onChange={set("phone")} required placeholder="03XX-XXXXXXX" className={inp} />
            </label>
            <label className="grid gap-1.5">
              <span className={lbl}>City *</span>
              <input value={f.city} onChange={set("city")} required placeholder="Peshawar" className={inp} />
            </label>
          </div>

          <label className="grid gap-1.5">
            <span className={lbl}>Full address *</span>
            <textarea value={f.address} onChange={set("address")} required rows={2}
              placeholder="House / street / area" className={inp} />
          </label>

          <label className="grid gap-1.5">
            <span className={lbl}>Email (optional)</span>
            <input type="email" value={f.email} onChange={set("email")} placeholder="you@example.com" className={inp} />
          </label>

          <label className="grid gap-1.5">
            <span className={lbl}>Note for us (optional)</span>
            <textarea value={f.notes} onChange={set("notes")} rows={2}
              placeholder="Gift wrap, colour preference, delivery timing…" className={inp} />
          </label>

          {/* summary */}
          <div className="rounded-2xl bg-white/70 p-4 ring-1 ring-[#f7a1a6]/25 text-sm">
            {lines.map((l) => (
              <div key={l.id} className="flex justify-between gap-3 text-[#1a2560]/75">
                <span className="min-w-0 truncate">{l.name} × {l.qty}</span>
                <span className="shrink-0">{formatPrice(l.price * l.qty)}</span>
              </div>
            ))}
            <div className="mt-3 border-t border-[#f7a1a6]/30 pt-3 grid gap-1">
              <div className="flex justify-between text-[#1a2560]/70">
                <span>Subtotal</span><span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#1a2560]/70">
                <span>Delivery</span>
                <span>{delivery === 0 ? "Free" : formatPrice(delivery)}</span>
              </div>
              <div className="flex justify-between font-serif text-lg text-[#1a2560] mt-1">
                <span>Total</span><span>{formatPrice(total)}</span>
              </div>
            </div>
            <p className="mt-2 text-[0.65rem] text-[#1a2560]/55">
              Cash on delivery. Your order opens in WhatsApp — just press Send and we'll confirm with you.
            </p>
          </div>

          {err && <p className="text-sm text-[#d9101f]">{err}</p>}

          <button type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a2560] py-3.5 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition">
            <WhatsAppIcon size={16} /> Order on WhatsApp · {formatPrice(total)}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ---------- ORDER PLACED ---------- */
function OrderPlaced({ refCode, waUrl, onClose }: { refCode: string; waUrl: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-[#0f1740]/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-[28px] bg-[#fffaf6] p-8 text-center shadow-2xl">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fde2e3]/50 text-3xl">✿</div>
        <h2 className="font-serif mt-5 text-2xl text-[#1a2560]">Thank you!</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#1a2560]/70">
          Your order message is ready in WhatsApp — press <strong>Send</strong> there so we receive it.
          If WhatsApp didn't open, tap the button below.
        </p>
        <p className="mt-4 rounded-xl bg-white/70 py-3 text-sm text-[#1a2560] ring-1 ring-[#f7a1a6]/25">
          Order reference<br />
          <strong className="font-serif text-lg tracking-wide">{refCode}</strong>
        </p>
        <div className="mt-6 grid gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a2560] py-3 text-xs tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
          >
            <WhatsAppIcon size={16} /> Open WhatsApp
          </a>
          <button onClick={onClose}
            className="rounded-full py-3 text-xs tracking-[0.2em] uppercase text-[#1a2560]/60 hover:text-[#d9101f]">
            Continue shopping
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- CART ---------- */

function buildOrderText(
  settings: Settings,
  lines: { line: { id: string; qty: number }; product: { name: string; price: number } | undefined }[],
  subtotal: number
) {
  const items = lines
    .map((x, i) => `${i + 1}. ${x.product!.name} x${x.line.qty} — ${formatPrice(x.product!.price * x.line.qty)}`)
    .join("\n");
  return (
    `Assalam-o-Alaikum! I'd like to place an order from ${settings.siteName} 🧶\n\n` +
    `${items}\n\n` +
    `Total: ${formatPrice(subtotal)}\n\n` +
    `Please confirm availability and share the delivery details. JazakAllah!`
  );
}

function CartPanel() {
  const { cart, cartOpen, setCartOpen, setQty, removeFromCart, clearCart } = useStore();
  const { getProduct, settings } = useCatalog();
  const { navigate } = useRouter();
  const [checkout, setCheckout] = useState(false);
  const [placed, setPlaced] = useState<{ ref: string; url: string } | null>(null);

  const lines = cart
    .map((l) => ({ line: l, product: getProduct(l.id) }))
    .filter((x) => x.product);

  const subtotal = lines.reduce((s, x) => s + x.product!.price * x.line.qty, 0);

  /** quick order: opens WhatsApp with the basket already typed in */
  const handleQuickOrder = () => {
    window.open(waLink(settings.whatsapp, buildOrderText(settings, lines, subtotal)), "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <Drawer
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Your Basket"
      footer={
        lines.length > 0 ? (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="tracking-[0.18em] uppercase text-[#1a2560]/70 text-xs">Subtotal</span>
              <span className="font-serif text-xl text-[#1a2560]">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1 text-[0.7rem] text-[#1a2560]/60">
              {subtotal >= settings.freeWrapOver ? "✿ Complimentary wrapping unlocked!" : `Add ${formatPrice(settings.freeWrapOver - subtotal)} more for free wrapping.`}
            </p>
            <button
              onClick={() => { setCartOpen(false); setCheckout(true); }}
              className="mt-4 w-full rounded-full bg-[#1a2560] py-3.5 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
            >
              Proceed to Checkout
            </button>
            <button
              onClick={handleQuickOrder}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-full py-3 text-[0.65rem] font-medium tracking-[0.2em] uppercase text-[#1a2560]/70 ring-1 ring-[#f7a1a6]/40 hover:text-[#d9101f] transition"
            >
              <WhatsAppIcon size={14} />
              Or message us this basket on WhatsApp
            </button>
            <button
              onClick={clearCart}
              className="mt-2 w-full rounded-full py-2 text-[0.7rem] tracking-[0.18em] uppercase text-[#1a2560]/60 hover:text-[#d9101f] transition"
            >
              Clear basket
            </button>
          </>
        ) : undefined
      }
    >
      {lines.length === 0 ? (
        <EmptyState
          text="Your basket is still empty."
          cta={
            <button
              onClick={() => {
                setCartOpen(false);
                navigate({ name: "shop" });
              }}
              className="rounded-full bg-[#1a2560] px-7 py-3 text-xs tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
            >
              Start shopping
            </button>
          }
        />
      ) : (
        <ul className="grid gap-5">
          {lines.map(({ line, product }) => (
            <li key={line.id} className="flex gap-4">
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate({ name: "product", id: line.id });
                }}
                className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#fdeee6]/50"
              >
                <Media src={product!.image} alt="" className="h-full w-full object-cover" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-sm text-[#1a2560] leading-snug">{product!.name}</p>
                <p className="mt-1 text-sm text-[#d9101f]">{formatPrice(product!.price)}</p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-full bg-white ring-1 ring-[#f7a1a6]/40">
                    <button
                      onClick={() => setQty(line.id, line.qty - 1)}
                      aria-label="Decrease"
                      className="h-8 w-8 grid place-items-center text-[#1a2560]/70 hover:text-[#d9101f]"
                    >
                      −
                    </button>
                    <span className="w-7 text-center text-sm">{line.qty}</span>
                    <button
                      onClick={() => setQty(line.id, line.qty + 1)}
                      aria-label="Increase"
                      className="h-8 w-8 grid place-items-center text-[#1a2560]/70 hover:text-[#d9101f]"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(line.id)}
                    className="text-[0.65rem] tracking-[0.18em] uppercase text-[#1a2560]/50 hover:text-[#d9101f]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      </Drawer>

      <CheckoutForm
        open={checkout}
        onClose={() => setCheckout(false)}
        lines={lines.map((x) => ({
          id: x.line.id,
          name: x.product!.name,
          price: x.product!.price,
          qty: x.line.qty,
        }))}
        subtotal={subtotal}
        onPlaced={(ref, url) => {
          setCheckout(false);
          setPlaced({ ref, url });
          clearCart();
        }}
      />

      {placed && (
        <OrderPlaced refCode={placed.ref} waUrl={placed.url} onClose={() => setPlaced(null)} />
      )}
    </>
  );
}

/* ---------- WISHLIST ---------- */
function WishPanel() {
  const { wishlist, wishOpen, setWishOpen, toggleWish, addToCart } = useStore();
  const { getProduct } = useCatalog();
  const { navigate } = useRouter();
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const items = wishlist.map((id) => getProduct(id)).filter(Boolean);

  return (
    <Drawer open={wishOpen} onClose={() => setWishOpen(false)} title="Your Wishlist">
      {items.length === 0 ? (
        <EmptyState
          text="No little treasures saved yet."
          cta={
            <button
              onClick={() => {
                setWishOpen(false);
                navigate({ name: "shop" });
              }}
              className="rounded-full bg-[#1a2560] px-7 py-3 text-xs tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
            >
              Browse the collection
            </button>
          }
        />
      ) : (
        <ul className="grid gap-5">
          {items.map((p) => (
            <li key={p!.id} className="flex gap-4">
              <button
                onClick={() => {
                  setWishOpen(false);
                  navigate({ name: "product", id: p!.id });
                }}
                className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#fdeee6]/50"
              >
                <Media src={p!.image} alt="" className="h-full w-full object-cover" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-sm text-[#1a2560] leading-snug">{p!.name}</p>
                <p className="mt-1 text-sm text-[#d9101f]">{formatPrice(p!.price)}</p>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    onClick={() => {
                      addToCart(p!.id, 1);
                      setJustAdded(p!.id);
                      setTimeout(() => setJustAdded(null), 1800);
                    }}
                    className={`rounded-full px-4 py-1.5 text-[0.6rem] tracking-[0.18em] uppercase text-[#fffaf6] transition ${
                      justAdded === p!.id ? "bg-[#d9101f]" : "bg-[#1a2560] hover:bg-[#d9101f]"
                    }`}
                  >
                    {justAdded === p!.id ? "✿ Added" : "Add to basket"}
                  </button>
                  <button
                    onClick={() => toggleWish(p!.id)}
                    className="text-[0.65rem] tracking-[0.18em] uppercase text-[#1a2560]/50 hover:text-[#d9101f]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}

/* ---------- SEARCH ---------- */
function SearchPanel() {
  const { searchOpen, setSearchOpen } = useStore();
  const { products: allProducts, categories } = useCatalog();
  const { navigate } = useRouter();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQ("");
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term) ||
          (p.subcategory ?? "").toLowerCase().includes(term)
      )
      .slice(0, 8);
  }, [q]);

  const catHits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return categories.filter((c) => c.name.toLowerCase().includes(term)).slice(0, 3);
  }, [q]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-[70]">
      <div
        onClick={() => setSearchOpen(false)}
        className="absolute inset-0 bg-[#0f1740]/40 backdrop-blur-sm"
      />
      <div className="relative mx-auto mt-20 w-[92%] max-w-2xl rounded-3xl bg-[#fffaf6] shadow-2xl ring-1 ring-[#f7a1a6]/30 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#fde2e3]/60">
          <span className="text-[#d9101f]">
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search for keychains, cardigans, baskets…"
            className="flex-1 bg-transparent text-[#1a2560] placeholder:text-[#1a2560]/40 outline-none"
          />
          <button
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="grid h-8 w-8 place-items-center rounded-full text-[#1a2560]/60 hover:bg-[#fde2e3]/50 hover:text-[#d9101f]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {!q.trim() ? (
            <div className="px-2 py-3">
              <p className="text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/50">
                Popular searches
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Keychain", "Cardigan", "Basket", "Bouquet", "Booties", "Clock"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setQ(t)}
                    className="rounded-full bg-white px-4 py-2 text-xs text-[#1a2560]/80 ring-1 ring-[#f7a1a6]/40 hover:ring-[#f27c84] hover:text-[#d9101f] transition"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 && catHits.length === 0 ? (
            <p className="px-2 py-10 text-center text-sm text-[#1a2560]/60">
              Nothing matched “{q}” — try another word.
            </p>
          ) : (
            <>
              {catHits.length > 0 && (
                <div className="mb-3">
                  <p className="px-2 text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/50">
                    Categories
                  </p>
                  {catHits.map((c) => (
                    <button
                      key={c.slug}
                      onClick={() => {
                        setSearchOpen(false);
                        navigate({ name: "category", slug: c.slug });
                      }}
                      className="mt-1 flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#fde2e3]/30"
                    >
                      <Media src={c.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <span className="font-serif text-sm text-[#1a2560]">{c.name}</span>
                    </button>
                  ))}
                </div>
              )}
              {results.length > 0 && (
                <>
                  <p className="px-2 text-[0.65rem] tracking-[0.22em] uppercase text-[#1a2560]/50">
                    Products
                  </p>
                  {results.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSearchOpen(false);
                        navigate({ name: "product", id: p.id });
                      }}
                      className="mt-1 flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#fde2e3]/30"
                    >
                      <Media src={p.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-serif text-sm text-[#1a2560]">{p.name}</span>
                        <span className="block text-[0.65rem] text-[#1a2560]/55">{p.category}</span>
                      </span>
                      <span className="text-sm text-[#d9101f]">{formatPrice(p.price)}</span>
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Panels() {
  return (
    <>
      <SearchPanel />
      <WishPanel />
      <CartPanel />
    </>
  );
}
