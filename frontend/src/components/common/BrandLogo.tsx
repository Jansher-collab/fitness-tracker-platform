import React, { useState } from 'react';
import { Activity } from 'lucide-react';

const LOGO_CANDIDATES = [
  '/brand/logo.png',
  '/brand/logo.svg',
  '/brand/logo.webp',
  '/brand/logo.jpg',
  '/brand/logo.jpeg',
];

interface BrandLogoProps {
  /** Tailwind classes for the logo image box, e.g. "w-10 h-10". */
  imageClassName?: string;
  /** Wrapper classes (flex/gap etc.). */
  className?: string;
  title?: string;
  subtitle?: string;
  showText?: boolean;
  titleClassName?: string;
  subtitleClassName?: string;
  textClassName?: string;
}

/**
 * Single source of truth for brand imagery. Place your original logo file in
 * `frontend/public/brand/` using any of the supported names above; the image is
 * object-contain so its proportions are never distorted. Until a file exists,
 * the existing Activity mark is shown instead of a broken image.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  imageClassName = 'w-10 h-10',
  className = 'flex items-center gap-2.5 group',
  title = 'FitnessTracker',
  subtitle,
  showText = true,
  titleClassName = 'text-lg font-bold tracking-tight text-[#26332D] leading-none',
  subtitleClassName = 'text-[9px] tracking-widest uppercase font-semibold text-[#159B65] mt-0.5',
  textClassName = 'flex flex-col min-w-0',
}) => {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  return (
    <div className={className}>
      {failed ? (
        <div
          className={`${imageClassName} rounded-xl bg-[#159B65] flex items-center justify-center text-white shadow-sm`}
          aria-hidden="true"
        >
          <Activity className="w-1/2 h-1/2 stroke-[2.5]" />
        </div>
      ) : (
        <img
          src={LOGO_CANDIDATES[candidateIndex]}
          alt=""
          aria-hidden="true"
          className={`${imageClassName} object-contain shrink-0`}
          onError={() => {
            if (candidateIndex + 1 < LOGO_CANDIDATES.length) {
              setCandidateIndex(candidateIndex + 1);
            } else {
              setFailed(true);
            }
          }}
        />
      )}
      {showText && (
        <div className={textClassName}>
          <span className={titleClassName}>{title}</span>
          {subtitle && <span className={subtitleClassName}>{subtitle}</span>}
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
