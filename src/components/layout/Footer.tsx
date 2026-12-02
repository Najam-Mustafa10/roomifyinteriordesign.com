import React, { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useRoomify } from '../../context/RoomifyContext';

export const Footer: React.FC = () => {
  const { navigate, categories, settings, showToast } = useRoomify();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      setSubmitting(true);
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Subscription failed.', 'error');
      } else {
        setEmail('');
        showToast('Subscribed to Roomify design notes.', 'success');
      }
    } catch {
      showToast('Could not subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#12372A] text-[#FBF7EF] border-t border-[#C6A66B]/20 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Column 1: Brand */}
        <div>
          <span className="font-display text-2xl font-bold text-[#FBF7EF] tracking-tight">
            Roomify
          </span>
          <p className="mt-3 text-sm text-[#FBF7EF]/75 leading-relaxed">
            {settings.tagline}. Sahiwal’s interior design studio marketplace connecting homeowners with vetted designers and AI-guided room planning in PKR.
          </p>
          <div className="mt-5 space-y-2 text-sm text-[#FBF7EF]/85">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#C6A66B] shrink-0" aria-hidden="true" />
              <span>{settings.city}</span>
            </div>
            <a
              href={`tel:${settings.phone}`}
              className="flex items-center gap-2.5 hover:text-[#C6A66B] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#C6A66B] shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{settings.phone}</span>
            </a>
            <a
              href={`mailto:${settings.email}`}
              className="flex items-center gap-2.5 hover:text-[#C6A66B] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#C6A66B] shrink-0" aria-hidden="true" />
              <span>{settings.email}</span>
            </a>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h3 className="font-sans text-sm font-semibold text-[#C6A66B] mb-4">Quick Links</h3>
          <ul className="space-y-2.5 text-sm text-[#FBF7EF]/80">
            {[
              { label: 'Home', target: { page: 'home' } as const },
              { label: 'Interior Designs', target: { page: 'designs' } as const },
              { label: 'Hire a Designer', target: { page: 'designers' } as const },
              { label: 'Roomify AI Assistant', target: { page: 'ai-assistant' } as const },
              { label: 'About Us', target: { page: 'about' } as const },
              { label: 'Contact Us', target: { page: 'contact' } as const },
            ].map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => navigate(item.target)}
                  className="hover:text-[#C6A66B] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Room Categories */}
        <div>
          <h3 className="font-sans text-sm font-semibold text-[#C6A66B] mb-4">Popular Spaces</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-[#FBF7EF]/80">
            {categories.slice(0, 8).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'designs', category: cat.name })}
                  className="hover:text-[#C6A66B] transition-colors text-left cursor-pointer"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Newsletter & Policies */}
        <div>
          <h3 className="font-sans text-sm font-semibold text-[#C6A66B] mb-4">Design Notes</h3>
          <p className="text-sm text-[#FBF7EF]/75 mb-3">
            Receive seasonal PKR budget guides and new Sahiwal interior showcases.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.pk"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-sm text-[#FBF7EF] placeholder:text-[#FBF7EF]/50 focus:outline-none focus:border-[#C6A66B]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#C6A66B] text-[#12372A] text-sm font-semibold hover:bg-[#d4b67c] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              Join
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#FBF7EF]/70">
            <button
              type="button"
              onClick={() => navigate({ page: 'privacy' })}
              className="hover:text-[#C6A66B] cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'terms' })}
              className="hover:text-[#C6A66B] cursor-pointer"
            >
              Terms & Refund Policy
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FBF7EF]/65">
          <p>© {currentYear} Roomify. All Rights Reserved.</p>
          <p>{settings.businessHours}</p>
        </div>
      </div>
    </footer>
  );
};
