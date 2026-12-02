import React from 'react';

interface DesignerAvatarProps {
  initials: string;
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const DesignerAvatar: React.FC<DesignerAvatarProps> = ({
  initials,
  name,
  color = '#12372A',
  size = 'md',
}) => {
  const dims =
    size === 'lg'
      ? 'w-24 h-24 text-2xl'
      : size === 'sm'
        ? 'w-10 h-10 text-xs'
        : 'w-14 h-14 text-base';

  return (
    <div
      className={`${dims} rounded-xl shrink-0 flex items-center justify-center font-display font-semibold text-[#FBF7EF] border border-[#C6A66B]/40 shadow-xs select-none`}
      style={{ backgroundColor: color }}
      aria-label={`${name} portrait monogram`}
    >
      {initials}
    </div>
  );
};
