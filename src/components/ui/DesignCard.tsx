import React from 'react';
import { Heart, Star } from 'lucide-react';
import type { Design } from '../../types/roomify';
import { formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from './DesignImage';

interface DesignCardProps {
  design: Design;
}

export const DesignCard: React.FC<DesignCardProps> = ({ design }) => {
  const { navigate, favoriteIds, toggleFavorite } = useRoomify();
  const isFav = favoriteIds.includes(design.id);

  return (
    <article className="group bg-white rounded-2xl border border-[#12372A]/10 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      <div className="relative aspect-4/3 bg-[#12372A]/5 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate({ page: 'design-details', slug: design.slug })}
          className="w-full h-full block cursor-pointer text-left"
          aria-label={`View ${design.name} details`}
        >
          <DesignImage
            src={design.imageUrl}
            alt={`${design.name} — ${design.categoryName} interior design`}
            title={design.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(design.id)}
          aria-label={isFav ? `Remove ${design.name} from favorites` : `Save ${design.name} to favorites`}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
            isFav
              ? 'bg-[#12372A] text-[#C6A66B] border-[#12372A]'
              : 'bg-white/92 text-[#12372A] border-[#12372A]/15 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-xs text-[#436850] font-medium">
          <span>{design.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span>{design.style}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#222222]/80 tabular-nums">
            <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" aria-hidden="true" />
            {design.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-lg font-semibold text-[#12372A] leading-snug">
          <button
            type="button"
            onClick={() => navigate({ page: 'design-details', slug: design.slug })}
            className="text-left hover:text-[#436850] transition-colors cursor-pointer"
          >
            {design.name}
          </button>
        </h3>

        <div className="mt-3 pt-3 border-t border-[#12372A]/8 flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] text-[#222222]/55">Est. Implementation</p>
            <p className="text-base font-semibold text-[#12372A] tabular-nums">
              {formatPKR(design.estimatedCost)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#222222]/55">Designer Fee</p>
            <p className="text-xs font-medium text-[#436850] tabular-nums">
              {formatPKR(design.designerFee)}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate({ page: 'design-details', slug: design.slug })}
            className="flex-1 py-2 px-3 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] transition-colors whitespace-nowrap cursor-pointer"
          >
            View Details
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'booking', designId: design.id })}
            className="flex-1 py-2 px-3 rounded-lg bg-[#12372A] text-xs font-semibold text-[#FBF7EF] hover:bg-[#436850] transition-colors whitespace-nowrap cursor-pointer"
          >
            Select Design
          </button>
        </div>
      </div>
    </article>
  );
};
