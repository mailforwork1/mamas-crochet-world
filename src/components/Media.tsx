import { useEffect, useRef, useState, type ImgHTMLAttributes, type MouseEvent } from "react";
import { isVideo } from "../utils/media";

/**
 * Use instead of <img>: shows a photo/GIF normally, and plays videos silently on a loop.
 * A lazy video is only downloaded when it scrolls near the screen, to save mobile data.
 */
export default function Media(props: ImgHTMLAttributes<HTMLImageElement>) {
  const src = typeof props.src === "string" ? props.src : "";
  if (!isVideo(src)) return <img {...props} />;
  return <AutoVideo {...props} src={src} />;
}

function AutoVideo({ src, alt, loading, className, style, width, height, onClick }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(loading !== "lazy");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          el.play().catch(() => undefined);
        } else el.pause();
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !near) return;
    el.muted = true; // phones only autoplay muted videos
    el.play().catch(() => undefined);
  }, [near, src]);

  return (
    <video
      ref={ref}
      src={near ? src : undefined}
      aria-label={alt || undefined}
      className={className}
      style={style}
      width={width}
      height={height}
      onClick={onClick as unknown as (e: MouseEvent<HTMLVideoElement>) => void}
      muted
      loop
      autoPlay
      playsInline
      preload="metadata"
    />
  );
}
