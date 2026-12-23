import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { RouterProvider } from "./router";
import { StoreProvider } from "./store";
import { CatalogProvider } from "./catalog";
import { AuthProvider } from "./auth";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider>
      <AuthProvider>
        <CatalogProvider>
          <StoreProvider>
            <App />
          </StoreProvider>
        </CatalogProvider>
      </AuthProvider>
    </RouterProvider>
  </StrictMode>
);

/* Hide the logo + yarn-ball loading screen (see #boot in index.html) once the site is on screen. */
const boot = document.getElementById("boot");
if (boot) {
  const MIN_SHOWN_MS = 900; // let the little animation be seen, even on fast connections
  const hide = () => {
    boot.classList.add("hide");
    window.setTimeout(() => boot.remove(), 700);
  };
  const wait = Math.max(0, MIN_SHOWN_MS - performance.now());
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.setTimeout(hide, wait)));
}
