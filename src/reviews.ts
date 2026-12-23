import { useEffect, useState } from "react";
import { SUPABASE_URL, supabaseConfigured, sbHeaders, sbError } from "./supabase";

/* Customer reviews live in the Supabase table `reviews`.
   Visitors can only ADD a review (it starts as "pending"); you approve it in Admin → Reviews. */

export type Review = { name: string; rating: number; comment: string; created_at: string };

export function useReviews(productId: string) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let off = false;
    setReviews([]);
    setLoaded(false);
    if (!supabaseConfigured || !productId) {
      setLoaded(true);
      return;
    }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/rest/v1/reviews?product_id=eq.${encodeURIComponent(productId)}&status=eq.approved&select=name,rating,comment,created_at&order=created_at.desc&limit=50`,
          { headers: sbHeaders(null, { accept: "application/json" }) }
        );
        if (res.ok && !off) setReviews((await res.json()) as Review[]);
      } catch {
        /* reviews are optional — the page works without them */
      } finally {
        if (!off) setLoaded(true);
      }
    })();
    return () => {
      off = true;
    };
  }, [productId]);

  return { reviews, loaded };
}

export async function submitReview(r: {
  product_id: string;
  name: string;
  rating: number;
  comment: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabaseConfigured) return { ok: false, error: "Reviews are not available right now." };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
      method: "POST",
      headers: sbHeaders(null, { "content-type": "application/json", prefer: "return=minimal" }),
      body: JSON.stringify({ ...r, status: "pending" }),
    });
    if (!res.ok) return { ok: false, error: await sbError(res, "Could not send your review. Please try again.") };
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reach the server. Please try again." };
  }
}

export const averageRating = (list: Review[]) =>
  list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;
