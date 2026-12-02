import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import type { Designer } from '../../types/roomify';
import { formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignerAvatar } from '../ui/DesignerAvatar';

export const DesignersPage: React.FC = () => {
  const { navigate, categories } = useRoomify();
  const [designers, setDesigners] = useState<Designer[]>([]);
  const [specialization, setSpecialization] = useState('all');
  const [minExperience, setMinExperience] = useState('0');
  const [maxFee, setMaxFee] = useState('20000');
  const [minRating, setMinRating] = useState('0');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [location, setLocation] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const qs = new URLSearchParams({
        specialization,
        minExperience,
        maxFee,
        minRating,
        availableOnly: String(availableOnly),
        location,
      });
      try {
        const res = await fetch(`/api/designers?${qs.toString()}`);
        const data = await res.json();
        if (active && res.ok) setDesigners(data.designers || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [specialization, minExperience, maxFee, minRating, availableOnly, location]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#436850]">
          Demonstration Designer Profiles · Approved by Roomify Admin
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
          Hire an Interior Designer
        </h1>
        <p className="mt-2 text-sm text-[#222222]/75 max-w-2xl">
          Compare qualifications, specializations, consultation fees in PKR, and verified project histories before sending your booking requirements. Note: sample profiles and ratings shown below are demonstration data.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#12372A]/10 p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
        <div>
          <label htmlFor="dg-spec" className="block text-[11px] text-[#436850] font-medium mb-1">
            Specialization
          </label>
          <select
            id="dg-spec"
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
          >
            <option value="all">All Spaces & Styles</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dg-exp" className="block text-[11px] text-[#436850] font-medium mb-1">
            Min Experience
          </label>
          <select
            id="dg-exp"
            value={minExperience}
            onChange={(e) => setMinExperience(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
          >
            <option value="0">Any Experience</option>
            <option value="5">5+ Years</option>
            <option value="8">8+ Years</option>
            <option value="10">10+ Years</option>
          </select>
        </div>

        <div>
          <label htmlFor="dg-fee" className="block text-[11px] text-[#436850] font-medium mb-1">
            Consultation Budget
          </label>
          <select
            id="dg-fee"
            value={maxFee}
            onChange={(e) => setMaxFee(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
          >
            <option value="20000">Up to PKR 15,000+</option>
            <option value="5000">Up to PKR 5,000</option>
            <option value="8000">Up to PKR 8,000</option>
            <option value="12000">Up to PKR 12,000</option>
          </select>
        </div>

        <div>
          <label htmlFor="dg-rating" className="block text-[11px] text-[#436850] font-medium mb-1">
            Min Rating
          </label>
          <select
            id="dg-rating"
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
          >
            <option value="0">All Ratings</option>
            <option value="4.7">4.7★ & up</option>
            <option value="4.9">4.9★ & up</option>
          </select>
        </div>

        <div>
          <label htmlFor="dg-loc" className="block text-[11px] text-[#436850] font-medium mb-1">
            Location
          </label>
          <select
            id="dg-loc"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-xs bg-white"
          >
            <option value="all">All Service Cities</option>
            <option value="Sahiwal">Sahiwal</option>
            <option value="Lahore">Lahore</option>
            <option value="Okara">Okara</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#12372A] pt-4 cursor-pointer">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="rounded border-[#12372A]/30 accent-[#12372A]"
          />
          Available Now Only
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 rounded-2xl bg-white border border-[#12372A]/10 animate-pulse" />
          ))}
        </div>
      ) : designers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#12372A]/10 p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#12372A]">
            No Designers Match Current Filters
          </h2>
          <button
            type="button"
            onClick={() => {
              setSpecialization('all');
              setMinExperience('0');
              setMaxFee('20000');
              setMinRating('0');
              setAvailableOnly(false);
              setLocation('all');
            }}
            className="mt-4 px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
          >
            Reset Designer Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {designers.map((designer) => (
            <article
              key={designer.id}
              className="bg-white rounded-2xl border border-[#12372A]/10 p-6 flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start gap-4">
                  <DesignerAvatar
                    initials={designer.initials}
                    name={designer.name}
                    color={designer.avatarColor}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#12372A] truncate">
                        {designer.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#12372A] tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" aria-hidden="true" />
                        {designer.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#436850] font-medium">{designer.title}</p>
                    <p className="mt-1 text-xs text-[#222222]/65">
                      {designer.location} · {designer.experienceYears} yrs · {designer.completedProjects} projects
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#222222]/75 leading-relaxed line-clamp-2">
                  {designer.bio}
                </p>

                <div className="mt-3 text-xs text-[#436850]">
                  <span className="font-semibold text-[#12372A]">Focus: </span>
                  {designer.specializations.join(' · ')}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#12372A]/10">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className={designer.available ? 'text-[#436850] font-semibold' : 'text-[#222222]/55'}>
                    {designer.available ? 'Available for Booking' : 'Booked Until Late Dec'}
                  </span>
                  <span className="font-semibold text-[#12372A] tabular-nums">
                    {formatPKR(designer.consultationFee)} consult
                  </span>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'designer-profile', id: designer.id })}
                    className="flex-1 py-2.5 px-3 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] cursor-pointer"
                  >
                    View Portfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'booking', designerId: designer.id })}
                    className="flex-1 py-2.5 px-3 rounded-lg bg-[#12372A] text-xs font-semibold text-[#FBF7EF] hover:bg-[#436850] cursor-pointer"
                  >
                    Hire Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
