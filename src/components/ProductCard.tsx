import { HeartIcon } from "./Icons";
import { Link } from "../router";
import { useStore } from "../store";
import { formatPrice } from "../utils/cn";
import Media from "./Media";

export type Product = {
  id: string;
  name: string;
  price: number;
  image: string;
  badge?: string;
  rating?: number;
  reviews?: number;
};

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { isWished, toggleWish } = useStore();
  const wished = isWished(product.id);
  const to = { name: "product", id: product.id } as const;

  return (
    <article className="group relative">
      <div className="relative overflow-hidden rounded-[28px] bg-[#fdeee6]/40 ring-1 ring-[#f7a1a6]/20">
        <Link to={to} aria-label={`View ${product.name}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f27c84]">
          <div className="aspect-[4/5] overflow-hidden">
            <Media
              src={product.image}
              alt={`${product.name} — handmade crochet`}
              width={640}
              height={800}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </div>
        </Link>

        {product.badge && (
          <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-[#fffaf6]/90 px-3 py-1 text-[0.65rem] font-medium tracking-[0.18em] uppercase text-[#d9101f] backdrop-blur-sm">
            {product.badge}
          </span>
        )}

        <button
          type="button"
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          onClick={() => toggleWish(product.id)}
          className={`absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition hover:scale-110 ${
            wished ? "bg-[#d9101f] text-white" : "bg-[#fffaf6]/90 text-[#d9101f] hover:bg-white"
          }`}
        >
          <HeartIcon size={16} />
        </button>
      </div>

      <Link to={to} className="block px-1 pt-3.5">
        <h3 className="font-serif text-lg leading-snug text-[#1a2560] group-hover:text-[#d9101f] transition">
          {product.name}
        </h3>
        <p className="mt-0.5 text-sm font-medium text-[#d9101f]">{formatPrice(product.price)}</p>
      </Link>
    </article>
  );
}
