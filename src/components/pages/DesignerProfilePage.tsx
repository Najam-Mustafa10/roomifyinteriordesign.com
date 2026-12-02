import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Star } from 'lucide-react';
import type { Designer, Review } from '../../types/roomify';
import { formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignerAvatar } from '../ui/DesignerAvatar';
import { DesignImage } from '../ui/DesignImage';

export const DesignerProfilePage: React.FC<{ id: string }> = ({ id }) => {
  const { navigate } = useRoomify();
  const [designer, setDesigner] = useState<Designer | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/designers/${encodeURIComponent(id)}`);
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setDesigner(data.designer);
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
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-72 rounded-2xl bg-white border border-[#12372A]/10 animate-pulse" />
      </div>
    );
  }

  if (!designer) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#12372A]">Designer Not Found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'designers' })}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
        >
          All Designers
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'designers' })}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#436850] hover:text-[#12372A] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Designers
      </button>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <DesignerAvatar
            initials={designer.initials}
            name={designer.name}
            color={designer.avatarColor}
            size="lg"
          />
          <div>
            <p className="text-xs font-semibold text-[#436850]">
              {designer.isDemoProfile ? 'Demonstration Designer Profile' : 'Verified Roomify Designer'} · {designer.location}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#12372A]">{designer.name}</h1>
            <p className="text-sm text-[#222222]/75">{designer.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#222222]/75 tabular-nums">
              <span>{designer.qualifications}</span>
              <span aria-hidden="true">·</span>
              <span>{designer.experienceYears} Years Experience</span>
              <span aria-hidden="true">·</span>
              <span>{designer.completedProjects} Completed Projects</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#12372A]">
                <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" aria-hidden="true" />
                {designer.rating.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="text-xs text-[#222222]/60">Consultation Fee</div>
          <div className="font-display text-2xl font-bold text-[#12372A] tabular-nums">
            {formatPKR(designer.consultationFee)}
          </div>
          <div className="mt-2 flex gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ page: 'booking', designerId: designer.id })}
              className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] cursor-pointer"
            >
              Hire Designer
            </button>
          </div>
        </div>
      </div>

      {/* Bio, Service Charges & Availability */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#12372A]/10 p-6">
          <h2 className="font-display text-xl font-bold text-[#12372A]">Biography & Specializations</h2>
          <p className="mt-3 text-sm text-[#222222]/80 leading-relaxed">{designer.bio}</p>
          <p className="mt-4 text-xs text-[#436850] font-semibold">
            Specializations: {designer.specializations.join(' · ')}
          </p>

          <h3 className="mt-6 font-display text-lg font-semibold text-[#12372A]">Service Charges</h3>
          <div className="mt-3 divide-y divide-[#12372A]/10 text-sm">
            {designer.serviceCharges.map((sc) => (
              <div key={sc.service} className="py-2.5 flex justify-between gap-4">
                <span className="text-[#222222]/80">{sc.service}</span>
                <span className="font-semibold text-[#12372A] tabular-nums">{formatPKR(sc.ratePKR)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#12372A]/10 p-6">
          <h2 className="font-display text-xl font-bold text-[#12372A] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#436850]" aria-hidden="true" />
            Available Consultation Dates
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {designer.availableDates.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() => navigate({ page: 'booking', designerId: designer.id })}
                className="py-2.5 px-3 rounded-lg bg-[#FBF7EF] border border-[#12372A]/12 text-xs font-medium text-[#12372A] hover:border-[#C6A66B] tabular-nums cursor-pointer"
              >
                {date}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Portfolio Gallery */}
      {designer.portfolio.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-[#12372A] mb-5">
            Portfolio & Previous Projects
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {designer.portfolio.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#12372A]/10 overflow-hidden"
              >
                <div className="aspect-4/3">
                  <DesignImage src={item.imageUrl} alt={item.title} title={item.title} />
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#436850]">
                    {item.category} · {item.location} · {formatPKR(item.budgetPKR)}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[#12372A]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#222222]/75">{item.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-[#12372A] mb-5">Client Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-xl border border-[#12372A]/10 p-5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#12372A]">{rev.customerName}</span>
                  <span className="text-[#C6A66B] font-semibold">{rev.rating}.0 ★</span>
                </div>
                <p className="mt-2 text-sm text-[#222222]/80">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
