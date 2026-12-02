import React, { useState } from 'react';
import { Home } from 'lucide-react';

interface DesignImageProps {
  src?: string;
  alt: string;
  className?: string;
  title?: string;
}

export const DesignImage: React.FC<DesignImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  title,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#12372A]/10 text-[#12372A] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Home className="w-8 h-8 text-[#436850] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#12372A]/80 line-clamp-2">
          {title || alt}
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
      loading="lazy"
    />
  );
};
