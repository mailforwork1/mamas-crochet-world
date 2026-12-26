import { useCatalog } from "../catalog";
import Media from "./Media";

type LogoProps = {
  /** Height of the logo in px (the logo is square, so width matches). */
  size?: number;
  /** Kept for backwards compatibility – the logo already contains the name. */
  showText?: boolean;
  variant?: "header" | "footer";
  /** lazy = only download when it scrolls into view (use for the footer) */
  lazy?: boolean;
};

/** The logo comes from Admin → Settings → Logo, so the owner can swap it any time. */
export default function Logo({ size = 72, lazy = false }: LogoProps) {
  const { settings } = useCatalog();
  const custom = settings.logoUrl && settings.logoUrl !== "/logo.webp";
  // the built-in logo has a lighter 200px copy for small spots like the header
  const src = custom ? settings.logoUrl : size <= 100 ? "/logo-sm.webp" : "/logo.webp";

  return (
    <Media
      src={src}
      alt={`${settings.siteName} — Handmade`}
      width={size}
      height={size}
      decoding="async"
      loading={lazy ? "lazy" : "eager"}
      style={{ height: size, width: size }}
      className="block shrink-0 object-contain select-none"
      draggable={false}
    />
  );
}
