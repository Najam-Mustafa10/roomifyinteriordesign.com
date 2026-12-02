import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Sparkles, Star } from 'lucide-react';
import type { Design, Designer, Review } from '../../types/roomify';
import { formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';
import { DesignCard } from '../ui/DesignCard';
import { DesignerAvatar } from '../ui/DesignerAvatar';

export const DesignDetailsPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate, favoriteIds, toggleFavorite } = useRoomify();
  const [design, setDesign] = useState<Design | null>(null);
  const [similarDesigns, setSimilarDesigns] = useState<Design[]>([]);
  const [availableDesigners, setAvailableDesigners] = useState<Designer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/designs/${encodeURIComponent(slug)}`);
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setDesign(data.design);
            setActiveImage(data.design.imageUrl);
            setSimilarDesigns(data.similarDesigns || []);
            setAvailableDesigners(data.availableDesigners || []);
            setReviews(data.reviews || []);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="h-96 rounded-2xl bg-white border border-[#12372A]/10 animate-pulse" />
      </div>
    );
  }

  if (!design) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#12372A]">Design Not Found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'designs' })}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const isFav = favoriteIds.includes(design.id);
  const gallery = design.galleryImages.length > 0 ? design.galleryImages : [design.imageUrl];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'designs' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#436850] hover:text-[#12372A] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Designs
      </button>

      {/* Main Split: Gallery Left + Purchase/Booking Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-4/3 rounded-2xl overflow-hidden border border-[#12372A]/10 bg-white">
            <DesignImage
              src={activeImage || design.imageUrl}
              alt={design.name}
              title={design.name}
              className="w-full h-full object-cover"
            />
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-24 h-18 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImage === img ? 'border-[#12372A]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <DesignImage src={img} alt={`${design.name} view ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#436850]">
            <span>{design.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{design.style}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#12372A] tabular-nums">
              <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" aria-hidden="true" />
              {design.rating.toFixed(1)} ({design.reviewCount} reviews)
            </span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-bold text-[#12372A]">
            {design.name}
          </h1>
          <p className="mt-3 text-sm text-[#222222]/80 leading-relaxed">
            {design.description}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 py-4 border-y border-[#12372A]/10">
            <div>
              <p className="text-xs text-[#222222]/60">Est. Implementation Cost</p>
              <p className="text-xl font-bold text-[#12372A] tabular-nums">
                {formatPKR(design.estimatedCost)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#222222]/60">Designer Consultation Fee</p>
              <p className="text-base font-semibold text-[#436850] tabular-nums">
                {formatPKR(design.designerFee)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#222222]/60">Recommended Room Size</p>
              <p className="text-sm font-medium text-[#12372A]">
                {design.roomSize} ({design.recommendedDimensions})
              </p>
            </div>
            <div>
              <p className="text-xs text-[#222222]/60">Est. Completion Time</p>
              <p className="text-sm font-medium text-[#12372A]">{design.estimatedDuration}</p>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#222222]/60">
            Note: Implementation costs are editable catalog estimates; your hired designer confirms exact site pricing via an itemized quotation.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'booking', designId: design.id })}
              className="w-full py-3 px-5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] transition-colors cursor-pointer"
            >
              Select This Design & Choose Designer
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => toggleFavorite(design.id)}
                className="py-2.5 px-4 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C6A66B] text-[#C6A66B]' : ''}`} aria-hidden="true" />
                {isFav ? 'Saved' : 'Save to Favorites'}
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'ai-assistant' })}
                className="py-2.5 px-4 rounded-lg bg-[#C6A66B]/20 text-xs font-semibold text-[#12372A] hover:bg-[#C6A66B]/35 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Ask AI Assistant
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications & Color Palette */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-[#12372A]/10 p-5">
          <h2 className="font-display text-lg font-semibold text-[#12372A] mb-3">
            Required Materials
          </h2>
          <ul className="space-y-2 text-sm text-[#222222]/80">
            {design.materials.map((m) => (
              <li key={m}>· {m}</li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-[#12372A]/10 p-5">
          <h2 className="font-display text-lg font-semibold text-[#12372A] mb-3">
            Furniture Suggestions
          </h2>
          <ul className="space-y-2 text-sm text-[#222222]/80">
            {design.furnitureSuggestions.map((f) => (
              <li key={f}>· {f}</li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-[#12372A]/10 p-5">
          <h2 className="font-display text-lg font-semibold text-[#12372A] mb-3">
            Lighting Plan
          </h2>
          <ul className="space-y-2 text-sm text-[#222222]/80">
            {design.lightingSuggestions.map((l) => (
              <li key={l}>· {l}</li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-[#12372A]/10 p-5">
          <h2 className="font-display text-lg font-semibold text-[#12372A] mb-3">
            Color Palette
          </h2>
          <div className="space-y-2.5">
            {design.colorPalette.map((swatch) => (
              <div key={swatch.name} className="flex items-center gap-3">
                <span
                  className="w-7 h-7 rounded-md border border-[#12372A]/15 shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="text-xs">
                  <p className="font-medium text-[#12372A]">{swatch.name}</p>
                  <p className="text-[#222222]/55 font-mono">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Matching Designers */}
      <section className="mt-14 pt-10 border-t border-[#12372A]/10">
        <h2 className="font-display text-2xl font-bold text-[#12372A] mb-6">
          Available Designers for {design.categoryName}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {availableDesigners.map((d) => (
            <div key={d.id} className="bg-white rounded-xl border border-[#12372A]/10 p-5">
              <div className="flex items-center gap-3">
                <DesignerAvatar initials={d.initials} name={d.name} color={d.avatarColor} size="sm" />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-[#12372A] truncate">{d.name}</p>
                  <p className="text-xs text-[#436850] tabular-nums">{formatPKR(d.consultationFee)} consult</p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'designer-profile', id: d.id })}
                  className="flex-1 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'booking', designId: design.id, designerId: d.id })}
                  className="flex-1 py-2 rounded-lg bg-[#12372A] text-xs font-semibold text-[#FBF7EF] cursor-pointer"
                >
                  Hire
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#12372A]/10">
          <h2 className="font-display text-2xl font-bold text-[#12372A] mb-5">Customer Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-xl border border-[#12372A]/10 p-5">
                <div className="flex items-center justify-between text-xs text-[#436850]">
                  <span className="font-semibold text-[#12372A]">{rev.customerName}</span>
                  <span>{rev.rating}.0 ★</span>
                </div>
                <p className="mt-2 text-sm text-[#222222]/80">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Similar Designs */}
      {similarDesigns.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#12372A]/10">
          <h2 className="font-display text-2xl font-bold text-[#12372A] mb-6">
            Similar {design.categoryName} Designs
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similarDesigns.map((sim) => (
              <DesignCard key={sim.id} design={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
