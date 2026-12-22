import {
  createContext,
  useContext,
  useEffect,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

/* ------------------------------------------------------------------
   Real URLs (so Google can index every product and category):
     /                  home
     /shop              all categories
     /category/<slug>   a category
     /product/<id>      a product
     /admin             owner login & dashboard
   Old "#/product/..." links still work and are turned into real URLs.
------------------------------------------------------------------- */

export type Route =
  | { name: "home" }
  | { name: "product"; id: string }
  | { name: "category"; slug: string }
  | { name: "shop" }
  | { name: "admin" };

type RouterCtx = {
  route: Route;
  navigate: (r: Route) => void;
};

const RouterContext = createContext<RouterCtx | null>(null);

export function pathFor(r: Route): string {
  switch (r.name) {
    case "home":
      return "/";
    case "shop":
      return "/shop";
    case "admin":
      return "/admin";
    case "product":
      return `/product/${r.id}`;
    case "category":
      return `/category/${r.slug}`;
  }
}

/** Supabase puts its email-link tokens in the hash — leave those alone. */
function isIdentityHash(h: string) {
  return /(invite_token|recovery_token|confirmation_token|email_change_token|access_token|error_description)=/.test(h);
}

function parseLocation(): Route {
  const { pathname, hash } = window.location;
  // an invite / password-reset link: show the admin screen so it can finish
  if (isIdentityHash(hash)) return { name: "admin" };

  let path = pathname.replace(/\/+$/, "") || "/";
  // old style  /#/product/xyz  ->  /product/xyz
  if (path === "/" && /^#\/./.test(hash)) path = hash.slice(1).replace(/\/+$/, "");

  if (path.startsWith("/product/")) return { name: "product", id: decodeURIComponent(path.slice("/product/".length)) };
  if (path.startsWith("/category/")) return { name: "category", slug: decodeURIComponent(path.slice("/category/".length)) };
  if (path === "/shop") return { name: "shop" };
  if (path === "/admin") return { name: "admin" };
  return { name: "home" };
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() =>
    typeof window !== "undefined" ? parseLocation() : { name: "home" }
  );

  useEffect(() => {
    // tidy up an old "#/…" address bar
    const r = parseLocation();
    if (!isIdentityHash(window.location.hash) && /^#\/./.test(window.location.hash)) {
      window.history.replaceState(null, "", pathFor(r));
    }
    const sync = () => setRoute(parseLocation());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const navigate = (r: Route) => {
    const path = pathFor(r);
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState(null, "", path);
    }
    setRoute(r);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter must be used within RouterProvider");
  return ctx;
}

/** A real <a href> (crawlable, right-click → open in new tab) that navigates without reloading. */
export function Link({
  to,
  onClick,
  children,
  ...rest
}: { to: Route; children?: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const { navigate } = useRouter();
  return (
    <a
      href={pathFor(to)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
