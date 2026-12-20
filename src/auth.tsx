import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SUPABASE_URL, supabaseConfigured, sbHeaders, sbError } from "./supabase";

/* ------------------------------------------------------------------
   Admin authentication — Supabase Auth (email + password).

   Only emails listed in the `admins` table (see supabase/schema.sql)
   get admin rights; the database enforces this too (RLS), so even a
   hacked front-end cannot change products or read orders.
------------------------------------------------------------------- */

const AUTH = `${SUPABASE_URL}/auth/v1`;
const SESSION_KEY = "mcw_admin_session_v1";

type Tokens = {
  access_token: string;
  refresh_token?: string;
  expires_at: number; // ms epoch
};

/** Pending action from an invite / password-reset email link. */
export type PendingToken = {
  kind: "invite" | "recovery";
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
} | null;

type Result = { ok: boolean; error?: string };

type AuthCtx = {
  email: string | null;
  isAdmin: boolean;
  /** signed in with Supabase but the email is not in the admins table */
  notAdmin: boolean;
  /** true when the Supabase keys are configured for this build */
  hasIdentity: boolean;
  ready: boolean;

  pending: PendingToken;
  clearPending: () => void;

  login: (email: string, password: string) => Promise<Result>;
  requestPasswordReset: (email: string) => Promise<Result>;
  setPassword: (password: string) => Promise<Result>;
  logout: () => void;
  getToken: () => Promise<string | null>;
};

const Ctx = createContext<AuthCtx | null>(null);

/* ---------- helpers ---------- */

function decodeEmail(jwt: string): string | null {
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.email ?? null;
  } catch {
    return null;
  }
}

function readTokens(): Tokens | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

function writeTokens(t: Tokens | null) {
  try {
    if (t) localStorage.setItem(SESSION_KEY, JSON.stringify(t));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Supabase puts #access_token=…&refresh_token=…&type=recovery in the URL after an email link. */
function grabEmailLinkToken(): PendingToken {
  const sources: string[] = [];
  try {
    const stashed = sessionStorage.getItem("mcw_identity_hash");
    if (stashed) {
      sources.push(stashed);
      sessionStorage.removeItem("mcw_identity_hash");
    }
  } catch {
    /* ignore */
  }
  sources.push(window.location.hash);

  for (const src of sources) {
    if (!src || !/access_token=/.test(src)) continue;
    const get = (k: string) => {
      const m = src.match(new RegExp(`[#&?]${k}=([^&]+)`));
      return m ? decodeURIComponent(m[1]) : undefined;
    };
    const type = get("type");
    const accessToken = get("access_token");
    if (!accessToken || (type !== "recovery" && type !== "invite")) continue;
    return {
      kind: type,
      accessToken,
      refreshToken: get("refresh_token"),
      expiresIn: Number(get("expires_in")) || undefined,
    };
  }
  return null;
}

/* ---------- provider ---------- */

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<Tokens | null>(() => (supabaseConfigured ? readTokens() : null));
  const [pending, setPending] = useState<PendingToken>(null);
  const [adminOk, setAdminOk] = useState(false);
  const [ready, setReady] = useState(!supabaseConfigured);
  const tokensRef = useRef<Tokens | null>(tokens);
  tokensRef.current = tokens;

  /* email-link token: grab it right away, then send the user to /#/admin */
  useEffect(() => {
    const found = grabEmailLinkToken();
    if (found) {
      setPending(found);
      window.history.replaceState(null, "", window.location.pathname + "#/admin");
      try {
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      } catch {
        window.dispatchEvent(new Event("hashchange"));
      }
    }
  }, []);

  useEffect(() => writeTokens(tokens), [tokens]);

  const saveSession = useCallback(
    (data: { access_token: string; refresh_token?: string; expires_in?: number }) => {
      setTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: Date.now() + (data.expires_in ?? 3600) * 1000,
      });
    },
    []
  );

  /** returns a valid access token, refreshing it when it is about to expire */
  const getToken = useCallback(async (): Promise<string | null> => {
    const t = tokensRef.current;
    if (!t) return null;
    if (Date.now() < t.expires_at - 60_000) return t.access_token;
    if (!t.refresh_token) return t.access_token;
    try {
      const res = await fetch(`${AUTH}/token?grant_type=refresh_token`, {
        method: "POST",
        headers: sbHeaders(null, { "content-type": "application/json" }),
        body: JSON.stringify({ refresh_token: t.refresh_token }),
      });
      if (!res.ok) {
        setTokens(null); // session expired – ask the owner to sign in again
        return null;
      }
      const data = await res.json();
      saveSession(data);
      return data.access_token as string;
    } catch {
      return t.access_token;
    }
  }, [saveSession]);

  /* whenever we have a session, ask the database whether this email is an admin */
  useEffect(() => {
    if (!supabaseConfigured) return;
    if (!tokens) {
      setAdminOk(false);
      setReady(true);
      return;
    }
    let cancelled = false;
    setReady(false);
    (async () => {
      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) setAdminOk(false);
          return;
        }
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
          method: "POST",
          headers: sbHeaders(token, { "content-type": "application/json" }),
          body: "{}",
        });
        const ok = res.ok && (await res.json()) === true;
        if (!cancelled) setAdminOk(ok);
      } catch {
        if (!cancelled) setAdminOk(false);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens?.access_token]);

  const value = useMemo<AuthCtx>(() => {
    const email = tokens ? decodeEmail(tokens.access_token) : null;
    return {
      email,
      isAdmin: supabaseConfigured && !!tokens && adminOk,
      notAdmin: supabaseConfigured && !!tokens && ready && !adminOk,
      hasIdentity: supabaseConfigured,
      ready,
      pending,
      clearPending: () => setPending(null),

      login: async (e, password) => {
        if (!supabaseConfigured) return { ok: false, error: "Supabase is not configured yet." };
        try {
          const res = await fetch(`${AUTH}/token?grant_type=password`, {
            method: "POST",
            headers: sbHeaders(null, { "content-type": "application/json" }),
            body: JSON.stringify({ email: e.trim(), password }),
          });
          if (!res.ok) return { ok: false, error: await sbError(res, "Wrong email or password.") };
          saveSession(await res.json());
          return { ok: true };
        } catch {
          return { ok: false, error: "Could not reach the server." };
        }
      },

      requestPasswordReset: async (e) => {
        if (!supabaseConfigured) return { ok: false, error: "Supabase is not configured yet." };
        try {
          const redirect = encodeURIComponent(window.location.origin + "/");
          const res = await fetch(`${AUTH}/recover?redirect_to=${redirect}`, {
            method: "POST",
            headers: sbHeaders(null, { "content-type": "application/json" }),
            body: JSON.stringify({ email: e.trim() }),
          });
          if (!res.ok) return { ok: false, error: await sbError(res, "Could not send the email.") };
          return { ok: true };
        } catch {
          return { ok: false, error: "Could not reach the server." };
        }
      },

      setPassword: async (password) => {
        if (!pending) return { ok: false, error: "This link is no longer valid." };
        try {
          const res = await fetch(`${AUTH}/user`, {
            method: "PUT",
            headers: sbHeaders(pending.accessToken, { "content-type": "application/json" }),
            body: JSON.stringify({ password }),
          });
          if (!res.ok) {
            return { ok: false, error: await sbError(res, "This link has expired — please request a new one.") };
          }
          saveSession({
            access_token: pending.accessToken,
            refresh_token: pending.refreshToken,
            expires_in: pending.expiresIn,
          });
          setPending(null);
          return { ok: true };
        } catch {
          return { ok: false, error: "Could not reach the server." };
        }
      },

      logout: () => setTokens(null),
      getToken,
    };
  }, [tokens, adminOk, ready, pending, getToken, saveSession]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
