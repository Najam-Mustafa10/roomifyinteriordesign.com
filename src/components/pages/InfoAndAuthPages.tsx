import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';
import { DesignCard } from '../ui/DesignCard';

export const CategoriesPage: React.FC = () => {
  const { categories, navigate } = useRoomify();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#436850]">12 Curated Room Spaces</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
          Explore Interior Categories
        </h1>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => navigate({ page: 'designs', category: cat.name })}
            className="group text-left bg-white rounded-2xl border border-[#12372A]/10 overflow-hidden hover:border-[#C6A66B] transition-all cursor-pointer"
          >
            <div className="aspect-4/3 overflow-hidden">
              <DesignImage
                src={cat.imageUrl}
                alt={cat.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#12372A]">{cat.name}</h2>
                <span className="text-xs font-semibold text-[#436850] tabular-nums">
                  {cat.designCount ?? 4} Designs
                </span>
              </div>
              <p className="mt-2 text-xs text-[#222222]/75 leading-relaxed">{cat.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const FavoritesPage: React.FC = () => {
  const { user, openAuthModal, workspace, navigate } = useRoomify();
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-[#12372A]">Your Saved Designs</h1>
        <p className="mt-3 text-sm text-[#222222]/75">
          Sign in to access your saved room inspirations across devices.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 px-6 py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold text-[#436850]">Personal Shortlist</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#12372A]">
            Saved Interior Designs ({workspace.savedDesigns.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'designs' })}
          className="text-sm font-semibold text-[#12372A] hover:underline cursor-pointer"
        >
          Browse More Designs
        </button>
      </div>
      {workspace.savedDesigns.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#12372A]/10 p-12 text-center">
          <p className="text-sm text-[#222222]/70">
            You haven’t saved any designs yet. Tap the heart button on any design card to add it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {workspace.savedDesigns.map((d) => (
            <DesignCard key={d.id} design={d} />
          ))}
        </div>
      )}
    </div>
  );
};

export const AboutPage: React.FC = () => {
  const { designers, navigate } = useRoomify();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold text-[#436850]">About Roomify · Sahiwal, Punjab</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#12372A]">
            Blending Architectural Taste, Local Craft, and AI Guidance
          </h1>
          <p className="mt-4 text-sm text-[#222222]/80 leading-relaxed">
            Roomify is an online interior design and designer hiring platform created for homeowners and businesses in Sahiwal and across Punjab. We combine curated PKR-budgeted designs, vetted local designers, and intelligent room analysis so every homeowner can plan with clarity.
          </p>
        </div>
        <div className="lg:col-span-6 aspect-16/10 rounded-2xl overflow-hidden border border-[#12372A]/10">
          <DesignImage
            src="/src/assets/images/design_home_office_1796233645013.jpg"
            alt="Roomify architectural workspace"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
          <h2 className="font-display text-2xl font-bold text-[#12372A]">Our Mission</h2>
          <p className="mt-2 text-sm text-[#222222]/80 leading-relaxed">
            To make thoughtful, well-proportioned interior design accessible and transparent in Pakistani Rupees—whether renovating a PKR 35,000 TV lounge or commissioning a full family residence.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6">
          <h2 className="font-display text-2xl font-bold text-[#12372A]">Our Vision</h2>
          <p className="mt-2 text-sm text-[#222222]/80 leading-relaxed">
            To set the regional standard for trustworthy digital interior project management—connecting AI-assisted early planning with verified craftsmanship and milestone accountability.
          </p>
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl font-bold text-[#12372A] mb-4">
          Featured Studio Professionals ({designers.length} Approved)
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'designers' })}
            className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
          >
            Explore All Designers
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'ai-assistant' })}
            className="px-5 py-2.5 rounded-lg border border-[#12372A]/20 text-[#12372A] text-sm font-semibold cursor-pointer"
          >
            Try Roomify AI
          </button>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, showToast } = useRoomify();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Submission failed.', 'error');
        return;
      }
      setSubmitted(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Thank you! Your message has been received by Roomify.', 'success');
    } catch {
      showToast('Unable to send message right now.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#436850]">Sahiwal, Punjab, Pakistan</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
          Contact Roomify
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#436850] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12372A]">Service Area</p>
                <p className="text-[#222222]/75">{settings.city} & surrounding areas</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#436850] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12372A]">Phone</p>
                <a href={`tel:${settings.phone}`} className="text-[#436850] hover:underline tabular-nums">
                  {settings.phone}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#436850] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#12372A]">Email</p>
                <a href={`mailto:${settings.email}`} className="text-[#436850] hover:underline">
                  {settings.email}
                </a>
              </div>
            </div>
            <p className="text-xs text-[#222222]/65 pt-2 border-t border-[#12372A]/10">
              Hours: {settings.businessHours}
            </p>
            <div className="flex gap-3 pt-2">
              <a
                href={`tel:${settings.phone}`}
                className="flex-1 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold text-center"
              >
                Call Studio
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 rounded-lg bg-[#436850] text-[#FBF7EF] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#12372A]/12 p-5">
            <p className="text-xs font-semibold text-[#12372A] mb-2">
              Sahiwal Service Coverage Map
            </p>
            <div className="rounded-xl overflow-hidden border border-[#12372A]/10 h-48 bg-[#FBF7EF] flex flex-col items-center justify-center text-center p-4">
              <MapPin className="w-7 h-7 text-[#12372A] mb-2" aria-hidden="true" />
              <p className="font-display font-semibold text-[#12372A]">Sahiwal, Punjab, Pakistan</p>
              <p className="text-xs text-[#436850] mt-1">
                Serving Farid Town, Shadman Colony, Civil Lines, Canal Colony & nearby Okara
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-2xl font-bold text-[#12372A]">Send Us a Message</h2>
          {submitted && (
            <div className="p-3 rounded-lg bg-[#ADBC9F]/25 text-xs font-semibold text-[#12372A]">
              Your inquiry was saved. Our Sahiwal team will respond shortly.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cnt-name" className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                id="cnt-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cnt-email" className="block text-xs font-semibold mb-1">Email *</label>
              <input
                id="cnt-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cnt-phone" className="block text-xs font-semibold mb-1">Phone Number</label>
              <input
                id="cnt-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cnt-sub" className="block text-xs font-semibold mb-1">Subject *</label>
              <input
                id="cnt-sub"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cnt-msg" className="block text-xs font-semibold mb-1">Message *</label>
            <textarea
              id="cnt-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] cursor-pointer"
          >
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
};

export const LegalPage: React.FC<{ kind: 'privacy' | 'terms' }> = ({ kind }) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#12372A]">
      {kind === 'privacy' ? 'Privacy Policy' : 'Terms, Conditions & Refund Policy'}
    </h1>
    <div className="bg-white rounded-2xl border border-[#12372A]/10 p-6 sm:p-8 space-y-4 text-sm text-[#222222]/80 leading-relaxed">
      {kind === 'privacy' ? (
        <>
          <p>
            Roomify respects your privacy. Uploaded room photographs are processed only with your explicit consent and can be deleted at any time from your Roomify AI history.
          </p>
          <p>
            Payment receipts and project addresses are accessible only to you, your assigned designer, and authorized Roomify administrators. Roomify never stores card numbers or CVV codes.
          </p>
        </>
      ) : (
        <>
          <p>
            Catalog prices displayed on Roomify are starting implementation estimates in Pakistani Rupees (PKR). Binding project totals are established once you approve your designer’s itemized quotation.
          </p>
          <p>
            Cancellations requested prior to Initial Consultation (20% milestone) qualify for administrative review and partial or full advance refund via Admin verification.
          </p>
        </>
      )}
    </div>
  </div>
);

export const AuthModal: React.FC = () => {
  const { authModalOpen, authModalMode, closeAuthModal, login, register, showToast } = useRoomify();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(authModalMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Sahiwal');
  const [role, setRole] = useState<'customer' | 'designer'>('customer');
  const [title, setTitle] = useState('Interior Designer');
  const [fee, setFee] = useState('5000');
  const [resetCode, setResetCode] = useState('');
  const [demoTokenHint, setDemoTokenHint] = useState('');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    setMode(authModalMode);
  }, [authModalMode, authModalOpen]);

  if (!authModalOpen) return null;

  const handleDemoFill = async (demoEmail: string) => {
    setBusy(true);
    await login(demoEmail, 'RoomifyDemo#2026');
    setBusy(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === 'login') {
      await login(email, password);
    } else if (mode === 'register') {
      await register({
        name,
        email,
        password,
        phone,
        city,
        role,
        title,
        consultationFee: Number(fee) || 5000,
      });
    } else {
      if (!demoTokenHint) {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        showToast(data.message || 'Check your code.', 'info');
        if (data.demoResetToken) setDemoTokenHint(data.demoResetToken);
      } else {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, token: resetCode, newPassword: password }),
        });
        const data = await res.json();
        if (res.ok) {
          showToast('Password updated! Please sign in.', 'success');
          setDemoTokenHint('');
          setMode('login');
        } else {
          showToast(data.error || 'Reset failed.', 'error');
        }
      }
    }
    setBusy(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Roomify Authentication"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 border border-[#12372A]/15 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#222222]/60 hover:bg-[#FBF7EF] cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <h2 className="font-display text-2xl font-bold text-[#12372A]">
          {mode === 'login'
            ? 'Welcome to Roomify'
            : mode === 'register'
              ? 'Create Roomify Account'
              : 'Reset Password'}
        </h2>

        <div className="mt-4 flex gap-2 p-1 rounded-xl bg-[#FBF7EF]">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'login' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'register' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setMode('forgot')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'forgot' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
            }`}
          >
            Reset
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-sm">
          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    role === 'customer'
                      ? 'border-[#12372A] bg-[#12372A]/8 text-[#12372A]'
                      : 'border-[#12372A]/15'
                  }`}
                >
                  Customer Account
                </button>
                <button
                  type="button"
                  onClick={() => setRole('designer')}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    role === 'designer'
                      ? 'border-[#12372A] bg-[#12372A]/8 text-[#12372A]'
                      : 'border-[#12372A]/15'
                  }`}
                >
                  Interior Designer
                </button>
              </div>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
                />
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
                />
              </div>
              {role === 'designer' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Professional Title"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
                  />
                  <input
                    type="number"
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    placeholder="Consult Fee (PKR)"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
                  />
                </div>
              )}
            </>
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
          />

          {mode !== 'forgot' || demoTokenHint ? (
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'forgot' ? 'New Password' : 'Password'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
            />
          ) : null}

          {mode === 'forgot' && demoTokenHint && (
            <div className="space-y-2">
              <p className="text-xs text-[#436850]">
                Demo Reset Code: <strong className="font-mono">{demoTokenHint}</strong>
              </p>
              <input
                type="text"
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="Enter Reset Code"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] font-semibold hover:bg-[#436850] cursor-pointer disabled:opacity-60"
          >
            {mode === 'login'
              ? 'Sign In'
              : mode === 'register'
                ? 'Create Account'
                : demoTokenHint
                  ? 'Confirm New Password'
                  : 'Request Reset Code'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-5 pt-4 border-t border-[#12372A]/10">
            <p className="text-[11px] font-semibold text-[#436850] mb-2">
              One-Click Demonstration Access
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemoFill('ayesha.customer@roomify.pk')}
                className="py-2 px-2 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[11px] font-semibold text-[#12372A] hover:border-[#C6A66B] cursor-pointer"
              >
                Customer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemoFill('hamza.designer@roomify.pk')}
                className="py-2 px-2 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[11px] font-semibold text-[#12372A] hover:border-[#C6A66B] cursor-pointer"
              >
                Designer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemoFill('admin@roomify.pk')}
                className="py-2 px-2 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[11px] font-semibold text-[#12372A] hover:border-[#C6A66B] cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
