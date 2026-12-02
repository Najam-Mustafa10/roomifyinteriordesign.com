import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Sparkles, Star } from 'lucide-react';
import { useRoomify } from '../../context/RoomifyContext';
import { formatPKR } from '../../utils/roomify';
import { DesignCard } from '../ui/DesignCard';
import { DesignImage } from '../ui/DesignImage';
import { DesignerAvatar } from '../ui/DesignerAvatar';

const FAQS = [
  {
    q: 'Are the prices shown on Roomify final project costs?',
    a: 'Catalog prices are realistic starting implementation estimates in Pakistani Rupees (PKR). Once you hire a designer and share your room dimensions, your designer prepares an itemized quotation covering materials, labor, and furnishings for your approval.',
  },
  {
    q: 'How does the Roomify AI Assistant work with my budget?',
    a: 'Upload a photograph of your room, choose your room type and PKR budget, and Roomify AI analyzes lighting, layout, and proportions to suggest practical paint colors, furniture placement, a PKR breakdown, and matching designs directly from our verified catalog.',
  },
  {
    q: 'Which payment methods can I use in Sahiwal?',
    a: 'Roomify supports Easypaisa, JazzCash, Bank Transfer, Debit/Credit Card payments, and Pay on Consultation where applicable, with downloadable PKR invoices and milestone-based verification.',
  },
  {
    q: 'How are interior designers vetted on Roomify?',
    a: 'Every designer registration undergoes administrator review of qualifications, portfolio samples, and service pricing before appearing publicly in the marketplace.',
  },
];

export const HomePage: React.FC = () => {
  const {
    navigate,
    categories,
    featuredDesigns,
    budgetDesigns,
    recentDesigns,
    designers,
    reviews,
    totalDesignCount,
    loadingBootstrap,
  } = useRoomify();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const designerDisplayCount = designers.length > 0 ? designers.length : loadingBootstrap ? 12 : 0;

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <p className="text-xs font-semibold tracking-wide text-[#436850] mb-3">
              Sahiwal, Punjab · Curated Interior Architecture & AI Studio
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#12372A] leading-[1.12]">
              Design Your Dream Space with Roomify
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#222222]/80 leading-relaxed max-w-xl">
              Discover beautiful interior designs, hire professional designers, and transform your space with intelligent AI-powered recommendations.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate({ page: 'designs' })}
                className="px-6 py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Explore Designs
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'designers' })}
                className="px-6 py-3 rounded-lg border border-[#12372A]/25 bg-white text-[#12372A] text-sm font-semibold hover:border-[#12372A] transition-colors whitespace-nowrap cursor-pointer"
              >
                Hire a Designer
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'ai-assistant' })}
                className="px-5 py-3 rounded-lg bg-[#C6A66B]/20 text-[#12372A] text-sm font-semibold hover:bg-[#C6A66B]/35 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#12372A]" aria-hidden="true" />
                Try AI Assistant
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[380px] rounded-2xl overflow-hidden border border-[#12372A]/12 shadow-sm">
              <DesignImage
                src="/src/assets/images/hero_emerald_living_1796233643815.jpg"
                alt="Modern emerald and walnut living room curated by Roomify"
                title="Modern Emerald Living"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12372A]/75 via-[#12372A]/15 to-transparent flex items-end p-6">
                <div className="text-[#FBF7EF]">
                  <p className="text-xs font-medium text-[#C6A66B]">
                    Featured Concept · Living Room
                  </p>
                  <p className="font-display text-xl font-semibold">
                    Modern Emerald Living — Starting from PKR 85,000
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Key Strip below Hero */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-[#12372A]/10">
          {[
            { label: 'Curated Room Designs', value: `${totalDesignCount}+ Concepts` },
            { label: 'Verified Studio Profiles', value: `${designerDisplayCount} Designers` },
            { label: 'Budget Transparency', value: 'PKR 25k – 250k+' },
            { label: 'Service Region', value: 'Sahiwal & Punjab' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-[#12372A]/10 px-5 py-4">
              <p className="text-xs text-[#436850] font-medium">{stat.label}</p>
              <p className="mt-1 font-display text-xl font-semibold text-[#12372A] tabular-nums">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Popular Categories (12 spaces) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#436850]">Browse by Room Type</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
              Popular Interior Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'categories' })}
            className="text-sm font-semibold text-[#12372A] hover:text-[#436850] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            View All 12 Categories
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate({ page: 'designs', category: cat.name })}
              className="group text-left bg-white rounded-xl border border-[#12372A]/10 overflow-hidden hover:border-[#C6A66B] transition-all cursor-pointer"
            >
              <div className="aspect-4/3 overflow-hidden bg-[#12372A]/5">
                <DesignImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  title={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold text-[#12372A] truncate">{cat.name}</p>
                <p className="text-xs text-[#436850] tabular-nums">{cat.designCount ?? 4} Designs</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Featured Interior Designs (8+) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#436850]">Curated Collection</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
              Featured Interior Designs
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'designs' })}
            className="text-sm font-semibold text-[#12372A] hover:text-[#436850] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            Explore All Designs
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredDesigns.map((design) => (
            <DesignCard key={design.id} design={design} />
          ))}
        </div>
      </section>

      {/* 4. AI Assistant Promotion */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-2xl bg-[#12372A] text-[#FBF7EF] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#C6A66B]">Roomify AI Studio</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#FBF7EF]">
              Your Room, Reimagined with AI
            </h2>
            <p className="mt-4 text-base text-[#FBF7EF]/80 leading-relaxed max-w-2xl">
              Upload a photograph of your room, enter your budget in PKR, and receive personalized wall palette suggestions, furniture placement advice, an itemized cost estimate, and matching designs straight from our catalog.
            </p>
            <div className="mt-6 flex flex-wrap gap-6 text-sm text-[#ADBC9F]">
              <span>Photo & Lighting Analysis</span>
              <span aria-hidden="true">·</span>
              <span>PKR Cost Breakdown</span>
              <span aria-hidden="true">·</span>
              <span>Real Catalog Matching</span>
            </div>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate({ page: 'ai-assistant' })}
                className="px-6 py-3 rounded-lg bg-[#C6A66B] text-[#12372A] text-sm font-semibold hover:bg-[#d6b77d] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Try AI Assistant
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white/8 border border-white/15 rounded-xl p-6 space-y-4">
            <div className="text-xs text-[#C6A66B] font-semibold">Sample PKR 50,000 Breakdown</div>
            <div className="space-y-2.5 text-sm">
              {[
                ['Wall Paint', 'PKR 8,000'],
                ['TV Wall Decoration', 'PKR 15,000'],
                ['Warm Lighting', 'PKR 5,000'],
                ['Furniture Improvements', 'PKR 12,000'],
                ['Decorative Accessories', 'PKR 5,000'],
                ['Designer Consultation', 'PKR 5,000'],
              ].map(([item, cost]) => (
                <div key={item} className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#FBF7EF]/85">{item}</span>
                  <span className="font-semibold text-[#FBF7EF] tabular-nums">{cost}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1 text-[#C6A66B] font-semibold">
                <span>Estimated Total</span>
                <span className="tabular-nums">PKR 50,000</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Professional Designers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#436850]">Demonstration Designer Profiles</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
              Hire Approved Interior Designers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'designers' })}
            className="text-sm font-semibold text-[#12372A] hover:text-[#436850] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            Browse All {designerDisplayCount} Designers
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {designers.slice(0, 4).map((designer) => (
            <article
              key={designer.id}
              className="bg-white rounded-2xl border border-[#12372A]/10 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <DesignerAvatar
                    initials={designer.initials}
                    name={designer.name}
                    color={designer.avatarColor}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-[#12372A] truncate">
                      {designer.name}
                    </h3>
                    <p className="text-xs text-[#436850] line-clamp-2">{designer.title}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-[#222222]/75 tabular-nums">
                  <span>{designer.experienceYears} yrs exp</span>
                  <span aria-hidden="true">·</span>
                  <span>{designer.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#12372A]">
                    <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" aria-hidden="true" />
                    {designer.rating.toFixed(1)}
                  </span>
                </div>

                <p className="mt-3 text-xs text-[#222222]/70">
                  Specializes in {designer.specializations.slice(0, 3).join(', ')}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#12372A]/8">
                <div className="flex items-baseline justify-between mb-3">
                  <span className="text-xs text-[#222222]/60">Consultation</span>
                  <span className="text-sm font-semibold text-[#12372A] tabular-nums">
                    {formatPKR(designer.consultationFee)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'designer-profile', id: designer.id })}
                    className="flex-1 py-2 px-3 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] cursor-pointer"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'booking', designerId: designer.id })}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#12372A] text-xs font-semibold text-[#FBF7EF] hover:bg-[#436850] cursor-pointer"
                  >
                    Hire Now
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. How Roomify Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#436850]">End-to-End Process</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
            How Roomify Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            ['01.', 'Explore or Use AI Recommendations', 'Browse 48+ curated room designs or upload a photo to Roomify AI for tailored PKR suggestions.'],
            ['02.', 'Select Your Favorite Design', 'Review materials, furniture lists, color swatches, and starting cost estimates.'],
            ['03.', 'Hire a Professional Designer', 'Choose an approved Sahiwal or Punjab designer matching your style and consultation budget.'],
            ['04.', 'Confirm Requirements & Quotation', 'Submit room dimensions and review your designer’s itemized quotation before work begins.'],
            ['05.', 'Complete Secure PKR Payment', 'Pay advance or full amount via Easypaisa, JazzCash, Bank Transfer, or Card with invoices.'],
            ['06.', 'Track Your Room Transformation', 'Follow live milestone progress from 10% Booking Confirmed to 100% Project Completed.'],
          ].map(([num, title, desc]) => (
            <div key={num} className="bg-white rounded-xl border border-[#12372A]/10 p-6">
              <span className="font-display text-2xl font-bold text-[#C6A66B]">{num}</span>
              <h3 className="mt-2 font-display text-lg font-semibold text-[#12372A]">{title}</h3>
              <p className="mt-2 text-sm text-[#222222]/75 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Budget-Friendly & Recently Added */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                Budget-Friendly Picks
              </h2>
              <button
                type="button"
                onClick={() => navigate({ page: 'designs' })}
                className="text-xs font-semibold text-[#436850] hover:text-[#12372A] cursor-pointer"
              >
                Under PKR 55,000
              </button>
            </div>
            <div className="space-y-4">
              {budgetDesigns.map((d) => (
                <div
                  key={d.id}
                  className="bg-white rounded-xl border border-[#12372A]/10 p-4 flex items-center gap-4"
                >
                  <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0">
                    <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#436850]">{d.categoryName} · {d.style}</p>
                    <h3 className="font-display text-base font-semibold text-[#12372A] truncate">
                      {d.name}
                    </h3>
                    <p className="text-sm font-semibold text-[#12372A] tabular-nums mt-0.5">
                      {formatPKR(d.estimatedCost)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'design-details', slug: d.slug })}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] whitespace-nowrap cursor-pointer"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                Recently Added Designs
              </h2>
              <button
                type="button"
                onClick={() => navigate({ page: 'designs' })}
                className="text-xs font-semibold text-[#436850] hover:text-[#12372A] cursor-pointer"
              >
                View Catalog
              </button>
            </div>
            <div className="space-y-4">
              {recentDesigns.map((d) => (
                <div
                  key={d.id}
                  className="bg-white rounded-xl border border-[#12372A]/10 p-4 flex items-center gap-4"
                >
                  <div className="w-24 h-20 rounded-lg overflow-hidden shrink-0">
                    <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#436850]">{d.categoryName} · {d.estimatedDuration}</p>
                    <h3 className="font-display text-base font-semibold text-[#12372A] truncate">
                      {d.name}
                    </h3>
                    <p className="text-sm font-semibold text-[#12372A] tabular-nums mt-0.5">
                      {formatPKR(d.estimatedCost)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'design-details', slug: d.slug })}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] whitespace-nowrap cursor-pointer"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Why Choose Roomify & Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#436850]">Why Choose Roomify</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
              Built for Transparent Local Execution
            </h2>
            <ul className="mt-6 space-y-3.5 text-sm text-[#222222]/80">
              {[
                'Localized PKR estimates suited to Sahiwal carpentry & paint rates',
                'Admin-approved interior designers with clear consultation fees',
                'Itemized quotations before a single rupee is committed',
                'Milestone progress tracking with work-in-progress photos',
                'Direct customer-designer messaging and downloadable invoices',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#436850] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-4">
            {reviews.slice(0, 3).map((rev) => (
              <blockquote
                key={rev.id}
                className="bg-white rounded-xl border border-[#12372A]/10 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#C6A66B]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-[#222222]/80 leading-relaxed">
                    “{rev.comment}”
                  </p>
                </div>
                <footer className="mt-4 pt-3 border-t border-[#12372A]/8">
                  <p className="text-xs font-semibold text-[#12372A]">{rev.customerName}</p>
                  <p className="text-[11px] text-[#436850]">Verified Project Review</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ & Final CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 border-t border-[#12372A]/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-bold text-[#12372A] mb-6">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="bg-white rounded-xl border border-[#12372A]/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-medium text-sm text-[#12372A] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[#222222]/75 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#12372A]/12 p-8">
            <p className="text-xs font-semibold text-[#436850]">Start Your Project</p>
            <h3 className="mt-2 font-display text-2xl font-bold text-[#12372A]">
              Ready to Redesign Your Home in Sahiwal?
            </h3>
            <p className="mt-3 text-sm text-[#222222]/75 leading-relaxed">
              Book a design consultation online, compare itemized quotations, and watch your space come together milestone by milestone.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'booking' })}
                className="flex-1 py-3 px-4 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] transition-colors cursor-pointer"
              >
                Start a Booking
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'contact' })}
                className="flex-1 py-3 px-4 rounded-lg border border-[#12372A]/20 text-[#12372A] text-sm font-semibold hover:bg-[#FBF7EF] transition-colors cursor-pointer"
              >
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
