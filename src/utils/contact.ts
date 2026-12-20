/** Turn "0334-9501696" / "+92 334 9501696" into WhatsApp's international format "923349501696". */
export function waNumber(raw: string): string {
  let d = (raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "92" + d.slice(1);
  return d;
}

/** wa.me link, optionally with a ready-written message. */
export function waLink(raw: string, text?: string): string {
  const n = waNumber(raw);
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telHref(raw: string): string {
  const n = waNumber(raw);
  return n ? `tel:+${n}` : "";
}

/** Accepts "@handle", "handle" or a full URL and returns a full URL. */
export function socialUrl(value: string, base: string): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return base + v.replace(/^@/, "").replace(/^\/+/, "");
}

/** "@handle" style label for a social value (used for Instagram / TikTok). */
export function handleLabel(value: string): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) {
    const last = v.replace(/\/+$/, "").split("/").pop() ?? v;
    return "@" + last.replace(/^@/, "");
  }
  return "@" + v.replace(/^@/, "");
}
