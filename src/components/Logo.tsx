import { useCatalog } from "../catalog";

type LogoProps = {
  /** Height of the logo in px (the logo is square, so width matches). */
  size?: number;
  /** Kept for backwards compatibility – the logo already contains the name. */
  showText?: boolean;
  variant?: "header" | "footer";
};

/** The logo comes from Admin → Settings → Logo, so the owner can swap it any time. */
export default function Logo({ size = 72 }: LogoProps) {
  const { settings } = useCatalog();
  return (
    <img
      src={settings.logoUrl || "/logo.webp"}
      alt={`${settings.siteName} — Handmade`}
      style={{ height: size, width: size }}
      className="block shrink-0 object-contain select-none"
      draggable={false}
    />
  );
}
