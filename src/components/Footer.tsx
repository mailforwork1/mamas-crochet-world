import { useState } from "react";
import Logo from "./Logo";
import { FacebookIcon, InstagramIcon, PinterestIcon, TikTokIcon, YouTubeIcon, WhatsAppIcon, MailIcon, MapPinIcon, PhoneIcon } from "./Icons";
import { waLink, telHref, socialUrl, handleLabel } from "../utils/contact";
import { useRouter, Link } from "../router";
import { useCatalog } from "../catalog";
import Media from "./Media";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const { navigate } = useRouter();
  const { categories, settings } = useCatalog();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
      setTimeout(() => setSubscribed(false), 4000);
    }
  };

  return (
    <footer className="relative mt-24 bg-gradient-to-b from-[#fffaf6] to-[#fdeee6]/60 pt-20 pb-10">
      {/* Newsletter band */}
      <section className="mx-auto max-w-5xl px-6 -mt-32 mb-16">
        <div className="rounded-[40px] bg-gradient-to-br from-[#fde2e3]/70 via-[#fffaf6] to-[#e4d6f6]/60 p-10 md:p-14 ring-1 ring-white shadow-[0_30px_80px_-40px_rgba(217,16,31,0.35)]">
          <div className="text-center">
            <p className="text-[0.7rem] tracking-[0.32em] uppercase text-[#d9101f]">
              ✿ Join Our Cottage Letter ✿
            </p>
            <h3 className="font-serif mt-3 text-3xl md:text-4xl text-[#1a2560]">
              Stitches of joy in your inbox
            </h3>
            <p className="mt-3 text-sm md:text-base text-[#1a2560]/70 max-w-xl mx-auto">
              Sign up for early access to new collections, behind-the-loop stories,
              and a sweet 10% off your first handmade treasure.
            </p>

            <form onSubmit={submit} className="mt-7 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="flex-1 rounded-full bg-white/80 px-5 py-3 text-sm text-[#1a2560] placeholder:text-[#1a2560]/40 outline-none ring-1 ring-[#f7a1a6]/30 focus:ring-2 focus:ring-[#f27c84]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#1a2560] px-7 py-3 text-xs font-medium tracking-[0.2em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
              >
                Subscribe
              </button>
            </form>
            {subscribed && (
              <p className="mt-4 text-sm text-[#1f7a52]">
                ✿ Welcome to the family — check your inbox for a little gift.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-3">
            <Logo size={150} lazy />
            <p className="mt-5 text-sm leading-relaxed text-[#1a2560]/70 max-w-xs">
              {settings.footerAbout}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {[
                { key: "whatsapp", Icon: WhatsAppIcon, label: "WhatsApp", href: settings.whatsapp ? waLink(settings.whatsapp) : "" },
                { key: "phone", Icon: PhoneIcon, label: "Call us", href: settings.phone ? telHref(settings.phone) : "" },
                { key: "email", Icon: MailIcon, label: "Email", href: settings.email ? `mailto:${settings.email}` : "" },
                { key: "maps", Icon: MapPinIcon, label: "Get directions", href: settings.mapsUrl },
                { key: "instagram", Icon: InstagramIcon, label: "Instagram", href: socialUrl(settings.igHandle, "https://www.instagram.com/") },
                { key: "facebook", Icon: FacebookIcon, label: "Facebook", href: socialUrl(settings.facebook, "https://www.facebook.com/") },
                { key: "pinterest", Icon: PinterestIcon, label: "Pinterest", href: socialUrl(settings.pinterest, "https://www.pinterest.com/") },
                { key: "tiktok", Icon: TikTokIcon, label: "TikTok", href: socialUrl(settings.tiktok, "https://www.tiktok.com/@") },
                { key: "youtube", Icon: YouTubeIcon, label: "YouTube", href: socialUrl(settings.youtube, "https://www.youtube.com/@") },
              ]
                .filter((x) => x.href)
                .map(({ key, Icon, label, href }) => {
                  const own = settings.socialIcons?.[key];
                  return (
                    <a
                      key={key}
                      href={href}
                      target={key === "phone" || key === "email" ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className={`grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-[#f7a1a6]/30 hover:bg-[#fde2e3] hover:scale-110 transition ${own ? "p-2" : "text-[#d9101f]"}`}
                    >
                      {own ? <Media src={own} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" /> : <Icon />}
                    </a>
                  );
                })}
            </div>
            {(settings.customLinks ?? []).filter((l) => l.url.trim()).length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {(settings.customLinks ?? [])
                  .filter((l) => l.url.trim())
                  .map((l) => (
                    <a
                      key={l.id}
                      href={socialUrl(l.url, "https://")}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={l.label || l.url}
                      title={l.label || l.url}
                      className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-white p-2 ring-1 ring-[#f7a1a6]/30 hover:bg-[#fde2e3] hover:scale-110 transition"
                    >
                      {l.icon ? (
                        <Media src={l.icon} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-sm font-medium text-[#d9101f]">{(l.label || "•").slice(0, 1).toUpperCase()}</span>
                      )}
                    </a>
                  ))}
              </div>
            )}
            {settings.igHandle && (
              <a
                href={socialUrl(settings.igHandle, "https://www.instagram.com/")}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block text-sm text-[#d9101f] font-medium hover:text-[#1a2560] transition"
              >
                {handleLabel(settings.igHandle)}
              </a>
            )}
          </div>

          <div className="md:col-span-2">
            <h4 className="font-serif text-base text-[#1a2560]">Shop</h4>
            <ul className="mt-4 space-y-2.5">
              {categories.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link to={{ name: "category", slug: c.slug }}
                    className="text-sm text-[#1a2560]/70 hover:text-[#d9101f] transition text-left"
                  >
                    {c.short}
                  </Link>
                </li>
              ))}
              <li>
                <Link to={{ name: "shop" }}
                  className="text-sm text-[#d9101f] hover:text-[#1a2560] transition text-left"
                >
                  View all →
                </Link>
              </li>
            </ul>
          </div>
          <FooterCol
            title="The Studio"
            links={["Our Handmade Story", "Custom Orders", "Care Guide", "Sustainability", "Press & Features"]}
          />
          <div className="md:col-span-5">
            <h4 className="font-serif text-base text-[#1a2560]">Contact us</h4>
            <ul className="mt-4 space-y-3 text-sm text-[#1a2560]/75">
              {settings.whatsapp && (
                <li>
                  <a href={waLink(settings.whatsapp, `Assalam-o-Alaikum! I have a question about ${settings.siteName}.`)}
                    target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-[#d9101f] transition">
                    <WhatsAppIcon size={16} className="text-[#d9101f]" /> WhatsApp: {settings.whatsapp}
                  </a>
                </li>
              )}
              {settings.phone && (
                <li>
                  <a href={telHref(settings.phone)} className="hover:text-[#d9101f] transition">☎ {settings.phone}</a>
                </li>
              )}
              {settings.email && (
                <li>
                  <a href={`mailto:${settings.email}`} className="hover:text-[#d9101f] transition">✉ {settings.email}</a>
                </li>
              )}
              {settings.address && <li className="whitespace-pre-line">⌂ {settings.address}</li>}
              {settings.hours && <li className="whitespace-pre-line">◷ {settings.hours}</li>}
              {settings.mapsUrl && (
                <li>
                  <a
                    href={settings.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a2560] px-5 py-2.5 text-[0.65rem] font-medium tracking-[0.18em] uppercase text-[#fffaf6] hover:bg-[#d9101f] transition"
                  >
                    <MapPinIcon size={16} /> Get directions
                  </a>
                </li>
              )}
            </ul>
            {/^https:\/\/www\.google\.com\/maps\/embed/.test(settings.mapsEmbed || "") && (
              <iframe
                title={`${settings.siteName} location`}
                src={settings.mapsEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="mt-5 h-52 w-full rounded-2xl ring-1 ring-[#f7a1a6]/30"
              />
            )}
          </div>
        </div>

        <div className="mt-14 border-t border-[#f7a1a6]/30 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#1a2560]/60">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. {settings.copyright}
            <Link to={{ name: "admin" }}
              aria-label="Admin"
              className="ml-2 text-[#1a2560]/25 hover:text-[#d9101f] transition"
              title="Admin"
            >
              ·
            </Link>
          </p>
          <p className="flex items-center gap-4">
            <a href="#" className="hover:text-[#d9101f]">Privacy</a>
            <a href="#" className="hover:text-[#d9101f]">Terms</a>
            <a href="#" className="hover:text-[#d9101f]">Accessibility</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: string[] }) {
  return (
    <div className="md:col-span-2">
      <h4 className="font-serif text-base text-[#1a2560]">{title}</h4>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l}>
            <a href="#" className="text-sm text-[#1a2560]/70 hover:text-[#d9101f] transition">
              {l}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
