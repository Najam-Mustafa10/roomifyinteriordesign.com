import React, { useEffect, useState } from 'react';
import { Check, CreditCard, FileText } from 'lucide-react';
import type { Design, InteriorStyle, Payment, PaymentMethod } from '../../types/roomify';
import { INTERIOR_STYLES, formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';
import { DesignerAvatar } from '../ui/DesignerAvatar';
import { ProtectedImage } from '../ui/ProtectedImage';

export const BookingFlowPage: React.FC<{
  initialDesignId?: string;
  initialDesignerId?: string;
}> = ({ initialDesignId, initialDesignerId }) => {
  const {
    user,
    openAuthModal,
    designers,
    categories,
    featuredDesigns,
    apiFetch,
    refreshWorkspace,
    navigate,
    showToast,
    pendingAiHandoff,
    setPendingAiHandoff,
  } = useRoomify();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(pendingAiHandoff ? 2 : 1);
  const [allDesigns, setAllDesigns] = useState<Design[]>(featuredDesigns);
  const [selectedDesignId, setSelectedDesignId] = useState<string>(initialDesignId || '');
  const [selectedDesignerId, setSelectedDesignerId] = useState<string>(
    initialDesignerId || designers[0]?.id || ''
  );

  // Project requirements
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [contactNumber, setContactNumber] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [projectAddress, setProjectAddress] = useState('');
  const [city, setCity] = useState(user?.city || 'Sahiwal');
  const [roomType, setRoomType] = useState('Living Room');
  const [roomDimensions, setRoomDimensions] = useState('14 x 16 ft');
  const [interiorStyle, setInteriorStyle] = useState<InteriorStyle>('Modern');
  const [budgetPKR, setBudgetPKR] = useState('85000');
  const [preferredStartDate, setPreferredStartDate] = useState('2026-12-10');
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('2026-12-28');
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  // Submitted Booking & Consultation Advance Payment
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
  const [createdBookingCode, setCreatedBookingCode] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Easypaisa');
  const [transactionRef, setTransactionRef] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [paymentRecord, setPaymentRecord] = useState<Payment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/designs?perPage=48')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items)) setAllDesigns(d.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!contactNumber) setContactNumber(user.phone);
      if (!email) setEmail(user.email);
    }
  }, [user, customerName, contactNumber, email]);

  const selectedDesign = allDesigns.find((d) => d.id === selectedDesignId);
  const selectedDesigner = designers.find((d) => d.id === selectedDesignerId);

  useEffect(() => {
    if (!selectedDesignerId && designers.length > 0) {
      setSelectedDesignerId(designers[0].id);
    }
  }, [designers, selectedDesignerId]);

  useEffect(() => {
    if (selectedDesign) {
      setRoomType(selectedDesign.categoryName);
      setInteriorStyle(selectedDesign.style);
      setBudgetPKR(String(selectedDesign.estimatedCost));
    }
  }, [selectedDesign]);

  useEffect(() => {
    if (pendingAiHandoff) {
      setRoomType(pendingAiHandoff.roomCategory || 'TV Lounge');
      const allowedStyle = INTERIOR_STYLES.includes(pendingAiHandoff.interiorStyle as InteriorStyle)
        ? (pendingAiHandoff.interiorStyle as InteriorStyle)
        : 'Modern';
      setInteriorStyle(allowedStyle);
      setBudgetPKR(String(pendingAiHandoff.budgetPKR || 50000));
      setRoomDimensions(pendingAiHandoff.roomDimensions || '12 x 14 ft');
      setAdditionalRequirements(pendingAiHandoff.additionalRequirements || '');
    }
  }, [pendingAiHandoff]);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in first to submit your booking.', 'info');
      openAuthModal('login');
      return;
    }
    if (!selectedDesignerId) {
      showToast('Please select an interior designer.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      const data = await apiFetch<{ booking: { id: string; bookingCode: string } }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          contactNumber,
          email,
          projectAddress,
          city,
          designId: selectedDesignId || undefined,
          designerId: selectedDesignerId,
          roomType,
          roomDimensions,
          interiorStyle,
          budgetPKR: Number(budgetPKR) || 50000,
          preferredStartDate,
          expectedCompletionDate,
          additionalRequirements,
          ...(pendingAiHandoff
            ? {
                aiDesignId: pendingAiHandoff.aiDesignId,
                aiOriginalPhotoUrl: pendingAiHandoff.originalPhotoUrl,
                aiRedesignedPhotoUrl: pendingAiHandoff.redesignedPhotoUrl,
                aiEstimatedCostBreakdown: pendingAiHandoff.costBreakdown,
              }
            : {}),
        }),
      });
      setCreatedBookingId(data.booking.id);
      setCreatedBookingCode(data.booking.bookingCode);
      setPendingAiHandoff(null);
      await refreshWorkspace();
      setStep(4);
      showToast(`Booking ${data.booking.bookingCode} submitted!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Booking failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConsultationPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBookingId || !selectedDesigner) return;
    try {
      setSubmitting(true);
      const data = await apiFetch<{ payment: Payment }>('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: createdBookingId,
          amountPKR: selectedDesigner.consultationFee,
          paymentType: 'Advance Payment',
          method: paymentMethod,
          transactionRef: transactionRef || `RMF-${Date.now().toString().slice(-6)}`,
          receiptNote,
        }),
      });
      setPaymentRecord(data.payment);
      await refreshWorkspace();
      showToast(`Payment recorded (${data.payment.invoiceNumber}).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Payment error.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold text-[#436850]">Roomify Booking System</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
          Book Your Interior Design Project
        </h1>
      </div>

      {pendingAiHandoff && step !== 4 && (
        <div className="mb-6 bg-white rounded-2xl border border-[#C6A66B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#12372A]/15">
                <ProtectedImage
                  src={pendingAiHandoff.originalPhotoUrl}
                  alt="Original Room Concept"
                />
              </div>
              <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#C6A66B]">
                <ProtectedImage
                  src={pendingAiHandoff.redesignedPhotoUrl}
                  alt="AI Redesigned Concept"
                />
              </div>
            </div>
            <div className="text-xs">
              <p className="font-semibold text-[#436850]">AI Redesign Concept Attached</p>
              <p className="font-display text-base font-bold text-[#12372A]">
                {pendingAiHandoff.interiorStyle} {pendingAiHandoff.roomCategory} ·{' '}
                {formatPKR(pendingAiHandoff.budgetPKR)}
              </p>
              <p className="text-[#222222]/70">
                Both original & AI-redesigned photos will be shared directly with your selected designer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingAiHandoff(null)}
            className="text-xs font-semibold text-red-700 hover:underline self-start sm:self-center shrink-0 cursor-pointer"
          >
            Detach AI Concept
          </button>
        </div>
      )}

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { num: 1, label: '1. Select Design' },
          { num: 2, label: '2. Select Designer' },
          { num: 3, label: '3. Project Details' },
          { num: 4, label: '4. Confirmation & Pay' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            disabled={item.num === 4 && !createdBookingId}
            onClick={() => setStep(item.num as any)}
            className={`py-3 px-4 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer disabled:opacity-45 ${
              step === item.num
                ? 'bg-[#12372A] text-[#FBF7EF] border-[#12372A]'
                : 'bg-white text-[#12372A] border-[#12372A]/12'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Step 1: Select Design */}
      {step === 1 && (
        <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                Step 1: Choose a Reference Design (Optional)
              </h2>
              <p className="text-xs text-[#222222]/70 mt-1">
                Pick a catalog concept or continue with a custom room briefing.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedDesignId('');
                  setStep(2);
                }}
                className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
              >
                Skip (Custom Room)
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
              >
                Continue to Designer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-h-[520px] overflow-y-auto pr-1">
            {[...allDesigns]
              .sort((a, b) => (a.id === selectedDesignId ? -1 : b.id === selectedDesignId ? 1 : 0))
              .map((d) => {
              const active = d.id === selectedDesignId;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDesignId(d.id)}
                  className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                    active
                      ? 'border-[#12372A] ring-2 ring-[#C6A66B] bg-[#FBF7EF]'
                      : 'border-[#12372A]/12 hover:border-[#436850]'
                  }`}
                >
                  <div className="aspect-4/3 rounded-lg overflow-hidden mb-2.5">
                    <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                  </div>
                  <p className="text-[11px] text-[#436850]">{d.categoryName} · {d.style}</p>
                  <p className="font-display text-sm font-bold text-[#12372A] truncate">{d.name}</p>
                  <p className="text-xs font-semibold text-[#12372A] tabular-nums mt-0.5">
                    {formatPKR(d.estimatedCost)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Select Designer */}
      {step === 2 && (
        <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                Step 2: Select an Approved Interior Designer
              </h2>
              <p className="text-xs text-[#222222]/70 mt-1">
                Selected designer will review your room brief and issue an itemized PKR quotation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
            >
              Continue to Project Details
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {designers.filter((d) => d.available).map((d) => {
              const active = d.id === selectedDesignerId;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDesignerId(d.id)}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    active
                      ? 'border-[#12372A] ring-2 ring-[#C6A66B] bg-[#FBF7EF]'
                      : 'border-[#12372A]/12 hover:border-[#436850]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <DesignerAvatar initials={d.initials} name={d.name} color={d.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-[#12372A] truncate">{d.name}</p>
                      <p className="text-xs text-[#436850] truncate">{d.title}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-between text-xs text-[#222222]/75 tabular-nums">
                    <span>{d.location}</span>
                    <span className="font-semibold text-[#12372A]">{formatPKR(d.consultationFee)} consult</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Project Requirements */}
      {step === 3 && (
        <form
          onSubmit={handleSubmitBooking}
          className="bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8 space-y-6"
        >
          <div className="border-b border-[#12372A]/10 pb-4 flex flex-wrap justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                Step 3: Enter Project Requirements
              </h2>
              <p className="text-xs text-[#436850] mt-1">
                Design: {selectedDesign ? selectedDesign.name : 'Custom Interior'} · Designer:{' '}
                {selectedDesigner?.name}
              </p>
            </div>
            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="px-4 py-2 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-semibold cursor-pointer"
              >
                Sign In to Submit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bk-name" className="block text-xs font-semibold text-[#12372A] mb-1">
                Customer Full Name *
              </label>
              <input
                id="bk-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-phone" className="block text-xs font-semibold text-[#12372A] mb-1">
                Contact Number *
              </label>
              <input
                id="bk-phone"
                type="tel"
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                placeholder="03001234567"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-email" className="block text-xs font-semibold text-[#12372A] mb-1">
                Email Address *
              </label>
              <input
                id="bk-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-city" className="block text-xs font-semibold text-[#12372A] mb-1">
                City *
              </label>
              <input
                id="bk-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="bk-addr" className="block text-xs font-semibold text-[#12372A] mb-1">
                Project Address (Sector / Colony / House No.) *
              </label>
              <input
                id="bk-addr"
                type="text"
                required
                value={projectAddress}
                onChange={(e) => setProjectAddress(e.target.value)}
                placeholder="e.g. House 14, Block B, Farid Town, Sahiwal"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>

            <div>
              <label htmlFor="bk-room" className="block text-xs font-semibold text-[#12372A] mb-1">
                Room Type *
              </label>
              <select
                id="bk-room"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-dim" className="block text-xs font-semibold text-[#12372A] mb-1">
                Room Dimensions
              </label>
              <input
                id="bk-dim"
                type="text"
                value={roomDimensions}
                onChange={(e) => setRoomDimensions(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-style" className="block text-xs font-semibold text-[#12372A] mb-1">
                Interior Style
              </label>
              <select
                id="bk-style"
                value={interiorStyle}
                onChange={(e) => setInteriorStyle(e.target.value as InteriorStyle)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white"
              >
                {INTERIOR_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bk-budget" className="block text-xs font-semibold text-[#12372A] mb-1">
                Target Total Budget (PKR)
              </label>
              <input
                id="bk-budget"
                type="number"
                min={15000}
                value={budgetPKR}
                onChange={(e) => setBudgetPKR(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="bk-start" className="block text-xs font-semibold text-[#12372A] mb-1">
                Preferred Starting Date
              </label>
              <input
                id="bk-start"
                type="date"
                value={preferredStartDate}
                onChange={(e) => setPreferredStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bk-end" className="block text-xs font-semibold text-[#12372A] mb-1">
                Expected Completion Date
              </label>
              <input
                id="bk-end"
                type="date"
                value={expectedCompletionDate}
                onChange={(e) => setExpectedCompletionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="bk-notes" className="block text-xs font-semibold text-[#12372A] mb-1">
                Additional Requirements
              </label>
              <textarea
                id="bk-notes"
                rows={3}
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                placeholder="Mention existing furniture to retain, lighting preferences, or timing constraints..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting Booking...' : 'Submit Booking Request'}
            </button>
          </div>
        </form>
      )}

      {/* Step 4: Booking Confirmed + Optional Consultation Payment */}
      {step === 4 && createdBookingId && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#12372A] text-[#C6A66B] flex items-center justify-center">
              <Check className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#12372A]">
              Booking Request Sent ({createdBookingCode})
            </h2>
            <p className="text-sm text-[#222222]/80 leading-relaxed">
              {selectedDesigner?.name} has received your project brief for {roomType} in {city}. Once the designer reviews your requirements and submits an itemized PKR quotation, you can accept it and track progress from your dashboard.
            </p>
            <div className="pt-3 border-t border-[#12372A]/10 text-xs space-y-1.5">
              <p><strong>Design Concept:</strong> {selectedDesign?.name || `${roomType} Custom`}</p>
              <p><strong>Target Budget:</strong> {formatPKR(Number(budgetPKR) || 50000)}</p>
              <p><strong>Address:</strong> {projectAddress}, {city}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'dashboard', tab: 'bookings' })}
              className="w-full py-3 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
            >
              Go to Customer Dashboard
            </button>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8">
            <h3 className="font-display text-xl font-bold text-[#12372A] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#436850]" aria-hidden="true" />
              Pay Consultation Deposit Now (Optional)
            </h3>
            <p className="mt-1 text-xs text-[#222222]/70">
              Consultation Fee: <strong className="tabular-nums">{formatPKR(selectedDesigner?.consultationFee || 5000)}</strong>
            </p>

            {paymentRecord ? (
              <div className="mt-5 p-5 rounded-xl bg-[#FBF7EF] border border-[#12372A]/12 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#12372A]">
                  <FileText className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                  Invoice {paymentRecord.invoiceNumber}
                </div>
                <p>Method: {paymentRecord.method}</p>
                <p>Amount: <strong className="tabular-nums">{formatPKR(paymentRecord.amountPKR)}</strong></p>
                <p>Reference: {paymentRecord.transactionRef}</p>
                <p>Status: <strong>{paymentRecord.status}</strong></p>
              </div>
            ) : (
              <form onSubmit={handleConsultationPayment} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="pay-method" className="block text-xs font-semibold text-[#12372A] mb-1">
                    Payment Method
                  </label>
                  <select
                    id="pay-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white"
                  >
                    <option value="Easypaisa">Easypaisa</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Debit/Credit Card">Debit/Credit Card (Authorized Gateway)</option>
                    <option value="Pay on Consultation">Pay on Consultation</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-ref" className="block text-xs font-semibold text-[#12372A] mb-1">
                    Transaction Reference / Transfer ID
                  </label>
                  <input
                    id="pay-ref"
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="e.g. EP-77892104"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="pay-note" className="block text-xs font-semibold text-[#12372A] mb-1">
                    Receipt Reference Note
                  </label>
                  <input
                    id="pay-note"
                    type="text"
                    value={receiptNote}
                    onChange={(e) => setReceiptNote(e.target.value)}
                    placeholder="Sender mobile or bank branch note"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#C6A66B] text-[#12372A] text-sm font-semibold hover:bg-[#d5b77e] cursor-pointer"
                >
                  Record PKR Consultation Payment
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
