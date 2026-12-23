import { useState } from "react";
import { submitReview, averageRating, type Review } from "../reviews";
import { supabaseConfigured } from "../supabase";

const Stars = ({ value, size = "text-lg" }: { value: number; size?: string }) => (
  <span className={`${size} tracking-wider text-[#f2b21c]`} aria-label={`${value.toFixed(1)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <span key={i} className={i <= Math.round(value) ? "" : "text-[#1a2560]/15"}>★</span>
    ))}
  </span>
);

export default function ProductReviews({
  productId,
  productName,
  reviews,
  loaded,
}: {
  productId: string;
  productName: string;
  reviews: Review[];
  loaded: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [trap, setTrap] = useState(""); // hidden field: only robots fill it in
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!supabaseConfigured) return null;
  const avg = averageRating(reviews);
  const key = `mcw_reviewed_${productId}`;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || rating < 1 || comment.trim().length < 3) {
      setMsg({ ok: false, text: "Please add your name, a star rating and a few words." });
      return;
    }
    try {
      const last = Number(localStorage.getItem(key) || 0);
      if (Date.now() - last < 24 * 3600 * 1000) {
        setMsg({ ok: false, text: "You have already sent a review for this product. Thank you!" });
        return;
      }
    } catch {
      /* ignore */
    }
    setBusy(true);
    const res = trap
      ? { ok: true }
      : await submitReview({ product_id: productId, name: name.trim().slice(0, 60), rating, comment: comment.trim().slice(0, 1000) });
    setBusy(false);
    if (res.ok) {
      try {
        localStorage.setItem(key, String(Date.now()));
      } catch {
        /* ignore */
      }
      setMsg({ ok: true, text: "Thank you! Your review will appear on the page after we approve it." });
      setOpen(false);
      setName("");
      setRating(0);
      setComment("");
    } else setMsg({ ok: false, text: ("error" in res && res.error) || "Could not send your review." });
  };

  return (
    <section id="reviews" className="relative mx-auto max-w-7xl px-6 pb-16">
      <div className="rounded-[32px] bg-white/60 p-6 md:p-10 ring-1 ring-[#f7a1a6]/25">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl text-[#1a2560]">
              Customer <em className="font-script not-italic text-[#d9101f]">reviews</em>
            </h2>
            {reviews.length > 0 ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-[#1a2560]/70">
                <Stars value={avg} /> <strong>{avg.toFixed(1)}</strong> · {reviews.length} review{reviews.length === 1 ? "" : "s"}
              </p>
            ) : (
              loaded && <p className="mt-2 text-sm text-[#1a2560]/60">No reviews yet — be the first to share your experience.</p>
            )}
          </div>
          {!open && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                setMsg(null);
              }}
              className="rounded-full bg-[#1a2560] px-6 py-3 text-[0.65rem] font-medium tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
            >
              ✎ Write a review
            </button>
          )}
        </div>

        {msg && (
          <p className={`mt-5 rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-[#cdeedd]/50 text-[#1f7a52]" : "bg-[#fde2e3]/60 text-[#d9101f]"}`} role="status">
            {msg.text}
          </p>
        )}

        {open && (
          <form onSubmit={send} className="mt-6 grid gap-4 rounded-2xl bg-[#fffaf6] p-5 ring-1 ring-[#f7a1a6]/30">
            <p className="font-serif text-xl text-[#1a2560]">Your review of {productName}</p>
            <div>
              <p className="text-[0.65rem] tracking-[0.2em] uppercase text-[#1a2560]/60 mb-1.5">Your rating</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={rating === i}
                    aria-label={`${i} star${i > 1 ? "s" : ""}`}
                    onClick={() => setRating(i)}
                    className={`text-3xl leading-none transition hover:scale-110 ${i <= rating ? "text-[#f2b21c]" : "text-[#1a2560]/20"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <label className="grid gap-1.5">
              <span className="text-[0.65rem] tracking-[0.2em] uppercase text-[#1a2560]/60">Your name</span>
              <input
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-[#f7a1a6]/40 outline-none focus:ring-2 focus:ring-[#d9101f]/40"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[0.65rem] tracking-[0.2em] uppercase text-[#1a2560]/60">Your review</span>
              <textarea
                rows={4}
                value={comment}
                maxLength={1000}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the quality, the colours, the delivery…?"
                className="rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-[#f7a1a6]/40 outline-none focus:ring-2 focus:ring-[#d9101f]/40"
              />
            </label>
            <input
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              name="website"
              value={trap}
              onChange={(e) => setTrap(e.target.value)}
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[#d9101f] px-7 py-3 text-[0.65rem] font-medium tracking-[0.2em] uppercase text-white hover:bg-[#1a2560] transition disabled:opacity-50"
              >
                {busy ? "Sending…" : "Send review"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full px-6 py-3 text-[0.65rem] tracking-[0.2em] uppercase text-[#1a2560]/60 ring-1 ring-[#f7a1a6]/40">
                Cancel
              </button>
            </div>
          </form>
        )}

        {reviews.length > 0 && (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {reviews.map((r, i) => (
              <li key={i} className="rounded-2xl bg-[#fffaf6] p-5 ring-1 ring-[#f7a1a6]/25">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.rating} size="text-base" />
                  <span className="text-[0.65rem] text-[#1a2560]/45">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#1a2560]/85 whitespace-pre-line">{r.comment}</p>
                <p className="mt-3 text-xs font-medium text-[#1a2560]">— {r.name}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
