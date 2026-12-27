import React, { useState } from 'react';

const FALLBACK_SRC = '/images/fitness-fallback.svg';

type ResilientImageProps = React.ImgHTMLAttributes<HTMLImageElement>;

/**
 * Image with a local fitness-themed fallback so a blocked remote photo never
 * leaves an empty or broken image box. Alt text, sizing and layout are owned by
 * the caller.
 */
export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  loading = 'lazy',
  onError,
  ...props
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const requestedSrc = String(src || '').trim();
  const effectiveSrc = !requestedSrc || failedSrc === requestedSrc ? FALLBACK_SRC : requestedSrc;

  return (
    <img
      {...props}
      src={effectiveSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={(event) => {
        if (effectiveSrc !== FALLBACK_SRC) {
          setFailedSrc(requestedSrc);
        }
        onError?.(event);
      }}
    />
  );
};

export default ResilientImage;
