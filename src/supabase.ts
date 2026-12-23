/* ------------------------------------------------------------------
   Tiny Supabase client (no extra npm package needed).
   Talks to Supabase's REST endpoints with plain fetch:
     /auth/v1     – admin login
     /rest/v1     – database (catalog + orders)
     /storage/v1  – image uploads
   Keys come from environment variables (see .env.example):
     VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
------------------------------------------------------------------- */

/** Keep only "https://<project>.supabase.co" even if extra text (/rest/v1, spaces, quotes) was pasted. */
function cleanOrigin(raw: string): string {
  const v = raw.trim().replace(/^["']|["']$/g, "");
  if (!v) return "";
  try {
    return new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`).origin;
  } catch {
    return v.replace(/\/+$/, "");
  }
}

export const SUPABASE_URL = cleanOrigin((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "");
export const SUPABASE_ANON_KEY = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "").trim();

/** true when both env variables are set */
export const supabaseConfigured = SUPABASE_URL !== "" && SUPABASE_ANON_KEY !== "";

export const STORAGE_BUCKET = "media";

export function sbHeaders(token?: string | null, extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
    ...extra,
  };
}

export const storagePublicUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${path}`;

/** Pull a readable message out of a failed Supabase response. */
export async function sbError(res: Response, fallback: string): Promise<string> {
  try {
    const j = await res.json();
    return j.error_description || j.msg || j.message || j.error || fallback;
  } catch {
    return fallback;
  }
}
