import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
// SINGLEFILE=1 npm run build  -> one self-contained index.html (offline preview)
// npm run build                -> normal build for Vercel / Netlify
const singleFile = process.env.SINGLEFILE === "1";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const supabase = (env.VITE_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const siteUrl = (
    env.VITE_SITE_URL ||
    process.env.URL || // Netlify
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
  ).replace(/\/+$/, "");

  // The link-preview picture. With Supabase it is created from your banner every time
  // you press "Publish" in the admin panel; without Supabase a ready-made copy is used.
  const ogImage = supabase
    ? `${supabase}/storage/v1/object/public/media/og/share.jpg`
    : `${siteUrl}/og-image.jpg`;

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(singleFile ? [viteSingleFile()] : []),
      {
        name: "link-preview-image",
        transformIndexHtml: (html: string) => html.replaceAll("__OG_IMAGE__", ogImage),
      },
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
});
