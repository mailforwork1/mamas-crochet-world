import { HeartIcon, StarIcon } from "./Icons";
import { useRouter } from "../router";
import { useStore } from "../store";
import { formatPrice } from "../utils/cn";

export type Product = {
  id: string;
  name: string;
  price: number;
  image: string;
  badge?: string;
  rating?: number;
  reviews?: number;
};

export default function ProductCard({ product }: { product: Product }) {
  const { navigate } = useRouter();
  const { isWished, toggleWish } = useStore();
  const wished = isWished(product.id);
  const go = () => navigate({ name: "product", id: product.id });

  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <article className="group relative">
      <div
        onClick={go}
        role="link"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && go()}
        aria-label={`View ${product.name}`}
        className="relative cursor-pointer overflow-hidden rounded-[28px] bg-[#fdeee6]/40 ring-1 ring-[#f7a1a6]/20 focus:outline-none focus:ring-2 focus:ring-[#f27c84]"
      >
        <div className="aspect-[4/5] overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </div>

        {product.badge && (
          <span className="absolute top-4 left-4 rounded-full bg-[#fffaf6]/90 px-3 py-1 text-[0.65rem] font-medium tracking-[0.18em] uppercase text-[#d9101f] backdrop-blur-sm">
            {product.badge}
          </span>
        )}

        <button
          type="button"
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          onClick={stop(() => toggleWish(product.id))}
          className={`absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition hover:scale-110 ${
            wished ? "bg-[#d9101f] text-white" : "bg-[#fffaf6]/90 text-[#d9101f] hover:bg-white"
          }`}
        >
          <HeartIcon size={16} />
        </button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={stop(go)}
            className="pointer-events-auto w-full rounded-full bg-[#1a2560] py-2.5 text-xs font-medium tracking-[0.22em] uppercase text-[#fffaf6] hover:bg-[#d9101f]"
          >
            View Product
          </button>
        </div>
      </div>

      <div className="px-1 pt-4 cursor-pointer" onClick={go}>
        <div className="flex items-center gap-1 text-[#f27c84]">
          {Array.from({ length: 5 }).map((_, i) => (
            <StarIcon key={i} className={i < (product.rating ?? 5) ? "" : "opacity-25"} />
          ))}
          <span className="ml-1 text-[0.7rem] text-[#1a2560]/55">
            ({product.reviews ?? 24})
          </span>
        </div>
        <h3 className="font-serif mt-1.5 text-lg leading-snug text-[#1a2560] hover:text-[#d9101f] transition">
          {product.name}
        </h3>
        <p className="mt-0.5 text-sm text-[#d9101f]">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
