"use client";

import React from "react";
import Image from "next/image";

type SmartImageProps = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Use fill layout (parent must be relative with a set size). */
  fill?: boolean;
  className?: string;
  /** LCP image: preload + eager. Default is lazy for below-the-fold. */
  priority?: boolean;
  sizes?: string;
};

/**
 * Product photos in the live DB are data-URI JPEGs and some placeholders
 * are SVGs — neither can go through Next's image optimizer, so they are
 * rendered as plain <img> (lazy, async decode). Local files (WebP/JPG)
 * go through next/image and are served as AVIF/WebP at the right size.
 */
export function SmartImage({
  src,
  alt,
  width,
  height,
  fill,
  className,
  priority,
  sizes,
}: SmartImageProps) {
  const isUnoptimizable =
    src.startsWith("data:") || src.endsWith(".svg") || src.startsWith("http");

  if (isUnoptimizable) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={className}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        {...(priority ? { fetchPriority: "high" } : {})}
        {...(width ? { width } : {})}
        {...(height ? { height } : {})}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={className}
        priority={priority}
        sizes={sizes || "100vw"}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width || 600}
      height={height || 800}
      className={className}
      priority={priority}
      loading={priority ? undefined : "lazy"}
      sizes={sizes || "(max-width: 768px) 50vw, 33vw"}
    />
  );
}
