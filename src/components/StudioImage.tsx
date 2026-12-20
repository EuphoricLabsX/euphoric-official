import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function StudioImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-light-surface-container-high to-light-surface-container dark:from-dark-surface-container-high dark:to-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant p-6 text-center ${className}`}
      >
        <ImageOff className="w-7 h-7 opacity-60" strokeWidth={1.5} />
        <span className="font-label text-xs uppercase tracking-wider">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
