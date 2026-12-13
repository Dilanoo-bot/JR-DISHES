"use client";

import { useState } from "react";

/** Food image with graceful fallback if a photo fails to load. */
export default function FoodImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [err, setErr] = useState(false);
  const fallback =
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80&auto=format&fit=crop";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={err ? fallback : src}
      alt={alt}
      loading="lazy"
      onError={() => setErr(true)}
      className={className}
    />
  );
}