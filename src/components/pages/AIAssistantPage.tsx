import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Sparkles, Trash2 } from 'lucide-react';
import type { AIRecommendationResult } from '../../types/roomify';
import { INTERIOR_STYLES, formatPKR } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';

export const AIAssistantPage: React.FC = () => {
  const { categories, user, workspace, refreshWorkspace, apiFetch, navigate, showToast } =
    useRoomify();

  const [roomCategory, setRoomCategory] = useState('TV Lounge');
  const [budgetPKR, setBudgetPKR] = useState('50000');
  const [roomSize, setRoomSize] = useState('Medium (12 x 14 ft)');
  const [preferredStyle, setPreferredStyle] = useState('Modern');
  const [preferredColors, setPreferredColors] = useState('Warm Cream, Walnut & Olive');
  const [requirements, setRequirements] = useState(
    'I want to redesign my TV lounge within PKR 50,000 with warm lighting and clean storage.'
  );
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string>('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeResult, setActiveResult] = useState<AIRecommendationResult | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      showToast('Please select a JPG, JPEG, PNG, or WebP photograph.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Room photograph must be 5 MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result));
      setImageName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageDataUrl && !consentGiven) {
      showToast('Please confirm consent before sending your room photo to Roomify AI.', 'error');
      return;
    }
    try {
      setLoading(true);
      const data = await apiFetch<{ recommendation: AIRecommendationResult }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({
          roomCategory,
          budgetPKR: Number(budgetPKR) || 50000,
          roomSize,
          preferredStyle,
          preferredColors,
          requirements,
          imageDataUrl,
          consentGiven: imageDataUrl ? consentGiven : true,
        }),
      });
      setActiveResult(data.recommendation);
      if (user) {
        await refreshWorkspace();
      }
      showToast('Roomify AI recommendations ready.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate recommendation.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      await apiFetch(`/api/ai/history/${id}`, { method: 'DELETE' });
      if (activeResult?.id === id) setActiveResult(null);
      await refreshWorkspace();
      showToast('Saved recommendation and uploaded image deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete record.', 'error');
    }
  };

  const clearConversation = () => {
    setActiveResult(null);
    setImageDataUrl(undefined);
    setImageName('');
    setRequirements('');
    setConsentGiven(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#436850]">Intelligent Interior Advisor</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
            Roomify AI Design Assistant
          </h1>
          <p className="mt-2 text-sm text-[#222222]/75 max-w-2xl">
            Upload a photograph of your room, enter your PKR budget, and receive practical color, lighting, furniture, and real Roomify catalog recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={clearConversation}
          className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-white self-start cursor-pointer"
        >
          Clear Conversation
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input Form & Upload */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4"
        >
          {/* Drag-and-drop Upload */}
          <div>
            <span className="block text-xs font-semibold text-[#12372A] mb-1.5">
              Room Photograph (Optional · JPG, PNG, WebP · Max 5 MB)
            </span>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                dragActive
                  ? 'border-[#12372A] bg-[#ADBC9F]/15'
                  : 'border-[#12372A]/20 bg-[#FBF7EF]/60'
              }`}
            >
              {imageDataUrl ? (
                <div className="space-y-3">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded room preview"
                    className="w-full h-44 object-cover rounded-lg border border-[#12372A]/10"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#436850] truncate max-w-[200px]">{imageName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setImageDataUrl(undefined);
                        setImageName('');
                      }}
                      className="text-red-700 font-semibold hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <ImagePlus className="w-7 h-7 text-[#436850] mx-auto mb-2" aria-hidden="true" />
                  <p className="text-xs text-[#222222]/75">
                    Drag and drop your room photograph here, or
                  </p>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="mt-2 px-4 py-1.5 rounded-lg border border-[#12372A]/25 bg-white text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] cursor-pointer"
                  >
                    Choose Room Photo
                  </button>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
            </div>

            {imageDataUrl && (
              <label className="mt-2.5 flex items-start gap-2 text-xs text-[#222222]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 accent-[#12372A]"
                />
                <span>
                  I consent to send this room photograph securely to Roomify AI for interior analysis.
                </span>
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-cat" className="block text-xs font-semibold text-[#12372A] mb-1">
                Room Category
              </label>
              <select
                id="ai-cat"
                value={roomCategory}
                onChange={(e) => setRoomCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ai-budget" className="block text-xs font-semibold text-[#12372A] mb-1">
                Budget (PKR)
              </label>
              <input
                id="ai-budget"
                type="number"
                min={15000}
                step={5000}
                required
                value={budgetPKR}
                onChange={(e) => setBudgetPKR(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-style" className="block text-xs font-semibold text-[#12372A] mb-1">
                Preferred Style
              </label>
              <select
                id="ai-style"
                value={preferredStyle}
                onChange={(e) => setPreferredStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm bg-white"
              >
                {INTERIOR_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ai-size" className="block text-xs font-semibold text-[#12372A] mb-1">
                Room Size
              </label>
              <input
                id="ai-size"
                type="text"
                value={roomSize}
                onChange={(e) => setRoomSize(e.target.value)}
                placeholder="e.g. 12 x 14 ft"
                className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ai-colors" className="block text-xs font-semibold text-[#12372A] mb-1">
              Preferred Colors
            </label>
            <input
              id="ai-colors"
              type="text"
              value={preferredColors}
              onChange={(e) => setPreferredColors(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ai-req" className="block text-xs font-semibold text-[#12372A] mb-1">
              Additional Requirements
            </label>
            <textarea
              id="ai-req"
              rows={3}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Describe how you use the room, seating goals, or storage needs..."
              className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Analyzing Room & Matching Designs...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Generate Recommendation
              </>
            )}
          </button>
        </form>

        {/* Right: Conversational Recommendation Output */}
        <div className="lg:col-span-7 space-y-6">
          {!activeResult ? (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-8">
              <p className="text-xs font-semibold text-[#436850]">Roomify AI Ready</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#12372A]">
                Assalam-o-Alaikum! Tell me about your room.
              </h2>
              <p className="mt-3 text-sm text-[#222222]/80 leading-relaxed">
                For example: “I want to redesign my TV lounge within PKR 50,000.” Submit your room preferences on the left to view tailored wall colors, furniture placement, an approximate PKR breakdown, and clickable designs from our catalog.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Customer Bubble */}
              <div className="bg-[#12372A] text-[#FBF7EF] rounded-2xl p-5">
                <p className="text-xs text-[#C6A66B] font-semibold">Your Request</p>
                <p className="mt-1 text-sm">
                  {activeResult.requirements ||
                    `Redesign ${activeResult.roomCategory} (${activeResult.roomSize}) in ${activeResult.preferredStyle} style within ${formatPKR(activeResult.budgetPKR)}.`}
                </p>
              </div>

              {/* AI Advisory Card */}
              <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#436850] font-semibold">
                    <span>
                      {activeResult.source === 'gemini-ai'
                        ? 'Roomify AI Analysis'
                        : 'Catalog-Based Recommendation'}
                    </span>
                    <span>
                      Est. Duration: {activeResult.estimatedDuration} · Recommended:{' '}
                      {activeResult.recommendedSpecialization}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#12372A]">
                    {activeResult.recommendedStyle} {activeResult.roomCategory} Plan
                  </h2>
                  <p className="mt-2 text-sm text-[#222222]/80 leading-relaxed">
                    {activeResult.summary}
                  </p>
                  <p className="mt-2 text-sm text-[#222222]/75 leading-relaxed">
                    {activeResult.roomAnalysis}
                  </p>
                </div>

                {/* Wall Colors */}
                <div>
                  <h3 className="text-xs font-semibold text-[#12372A] mb-2.5">
                    Recommended Wall & Accent Colors
                  </h3>
                  <div className="flex flex-wrap gap-4">
                    {activeResult.wallColors.map((c) => (
                      <div key={c.name} className="flex items-center gap-2.5">
                        <span
                          className="w-7 h-7 rounded-md border border-[#12372A]/15"
                          style={{ backgroundColor: c.hex }}
                        />
                        <div className="text-xs">
                          <p className="font-medium text-[#12372A]">{c.name}</p>
                          <p className="text-[#222222]/55 font-mono">{c.hex}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Guidance Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#12372A]/10 text-xs">
                  <div>
                    <h3 className="font-semibold text-[#12372A] mb-2">Furniture Placement</h3>
                    <ul className="space-y-1.5 text-[#222222]/80">
                      {activeResult.furnitureSuggestions.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#12372A] mb-2">Lighting Suggestions</h3>
                    <ul className="space-y-1.5 text-[#222222]/80">
                      {activeResult.lightingSuggestions.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#12372A] mb-2">Space-Saving Ideas</h3>
                    <ul className="space-y-1.5 text-[#222222]/80">
                      {activeResult.spaceSavingIdeas.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#12372A] mb-2">Low-Cost Decor Ideas</h3>
                    <ul className="space-y-1.5 text-[#222222]/80">
                      {activeResult.lowCostDecorIdeas.map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* PKR Cost Breakdown Table */}
                <div className="pt-4 border-t border-[#12372A]/10">
                  <h3 className="font-display text-lg font-semibold text-[#12372A] mb-3">
                    Approximate PKR Cost Breakdown
                  </h3>
                  <div className="divide-y divide-[#12372A]/10 text-sm">
                    {activeResult.costBreakdown.map((row) => (
                      <div key={row.item} className="py-2 flex justify-between">
                        <span className="text-[#222222]/80">{row.item}</span>
                        <span className="font-medium text-[#12372A] tabular-nums">
                          {formatPKR(row.estimatedCostPKR)}
                        </span>
                      </div>
                    ))}
                    <div className="py-2.5 flex justify-between font-bold text-[#12372A]">
                      <span>Estimated Total</span>
                      <span className="tabular-nums">{formatPKR(activeResult.totalEstimatedPKR)}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#222222]/60">{activeResult.safetyNotice}</p>
                </div>
              </div>

              {/* Matching Catalog Designs */}
              <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6">
                <h3 className="font-display text-xl font-bold text-[#12372A] mb-4">
                  Matching Designs from Roomify Catalog
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activeResult.matchedDesigns.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-[#12372A]/12 overflow-hidden flex flex-col"
                    >
                      <div className="aspect-4/3">
                        <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[11px] text-[#436850]">{d.categoryName} · {d.style}</p>
                          <h4 className="font-display text-base font-semibold text-[#12372A]">
                            {d.name}
                          </h4>
                          <p className="text-sm font-semibold text-[#12372A] tabular-nums mt-1">
                            {formatPKR(d.estimatedCost)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'booking', designId: d.id })}
                          className="mt-3 w-full py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold hover:bg-[#436850] cursor-pointer"
                        >
                          Select Design
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Saved Recommendation History */}
          {user && workspace.aiHistory.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6">
              <h3 className="font-display text-xl font-bold text-[#12372A] mb-4">
                Saved AI Recommendations
              </h3>
              <div className="space-y-3">
                {workspace.aiHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#FBF7EF] border border-[#12372A]/10"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveResult(item)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[#12372A] truncate">
                        {item.roomCategory} · {item.preferredStyle} · {formatPKR(item.budgetPKR)}
                      </p>
                      <p className="text-xs text-[#436850] truncate">{item.summary}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.id)}
                      aria-label={`Delete recommendation ${item.roomCategory}`}
                      className="p-2 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
