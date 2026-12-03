import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useRoomify } from '../../context/RoomifyContext';

interface ProtectedImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const ProtectedImage: React.FC<ProtectedImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}) => {
  const { token, user } = useRoomify();
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolvedUrl('');
      return;
    }

    if (!src.startsWith('/api/')) {
      setResolvedUrl(src);
      return;
    }

    let revokedUrl: string | null = null;
    let active = true;

    fetch(src, {
      credentials: 'same-origin',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error('Image access denied');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        revokedUrl = URL.createObjectURL(blob);
        setResolvedUrl(revokedUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [src, token, user?.id]);

  if (!src || failed || !resolvedUrl) {
    return (
      <div className="w-full h-full bg-[#FBF7EF] border border-[#12372A]/10 flex flex-col items-center justify-center p-4 text-center text-[#436850]">
        <ImageOff className="w-6 h-6 mb-1.5 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium text-[#12372A]/70">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
