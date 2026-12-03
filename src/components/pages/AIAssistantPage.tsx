import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Download,
  Eye,
  ImagePlus,
  Loader2,
  Palette,
  RefreshCw,
  Ruler,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AIGeneratedDesign,
  AIRecommendationResult,
  Design,
  PollinationsRoomAnalysis,
} from '../../types/roomify';
import {
  AI_ROOM_CATEGORIES,
  AI_STYLE_OPTIONS,
  calculateRoomArea,
  formatPKR,
  type RedesignVariationTier,
} from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignImage } from '../ui/DesignImage';
import { ProtectedImage } from '../ui/ProtectedImage';
import { BeforeAfterSlider } from '../ui/BeforeAfterSlider';

const BUDGET_PRESETS: Array<{ label: string; value: number; key: string }> = [
  { key: 'under_25k', label: 'Under PKR 25,000', value: 25000 },
  { key: '25_50k', label: 'PKR 25,000–50,000', value: 50000 },
  { key: '50_100k', label: 'PKR 50,000–100,000', value: 100000 },
  { key: '100_200k', label: 'PKR 100,000–200,000', value: 200000 },
  { key: 'above_200k', label: 'Above PKR 200,000', value: 275000 },
  { key: 'custom', label: 'Custom Budget', value: 0 },
];

const PALETTE_PRESETS: Array<{ label: string; colors: Array<{ name: string; hex: string }> }> = [
  {
    label: 'Emerald & Warm Cream',
    colors: [
      { name: 'Forest Green', hex: '#12372A' },
      { name: 'Warm Cream', hex: '#FBF7EF' },
      { name: 'Gold Accent', hex: '#C6A66B' },
    ],
  },
  {
    label: 'Sage & Walnut',
    colors: [
      { name: 'Sage Mist', hex: '#ADBC9F' },
      { name: 'Olive Leaf', hex: '#436850' },
      { name: 'Sheesham Walnut', hex: '#6B4423' },
    ],
  },
  {
    label: 'Ivory & Terracotta',
    colors: [
      { name: 'Soft Ivory', hex: '#FAF6EE' },
      { name: 'Terracotta Clay', hex: '#A85D44' },
      { name: 'Charcoal Trim', hex: '#222222' },
    ],
  },
];

const VARIATION_CARDS: Array<{
  tier: RedesignVariationTier;
  title: string;
  desc: string;
  multiplierText: string;
}> = [
  {
    tier: 'budget',
    title: 'Budget-Friendly Design',
    desc: 'Affordable decor, repainting, existing furniture reuse, and smart lighting.',
    multiplierText: '~85% of target',
  },
  {
    tier: 'standard',
    title: 'Standard Design',
    desc: 'Balanced modern furniture, wall finishes, warm lighting, and tasteful decor.',
    multiplierText: '~100% of target',
  },
  {
    tier: 'premium',
    title: 'Premium Design',
    desc: 'Luxury furnishings, bespoke paneling, brass accents, and elevated materials.',
    multiplierText: '~125% of target',
  },
];

const PROCESSING_MESSAGES = [
  'Uploading and validating your room photograph...',
  'Analyzing room type, furniture, walls, windows, doors, and lighting with Pollinations AI...',
  'Applying your selected style via Pollinations image-to-image editing while preserving room structure...',
  'Finalizing Before & After room comparison...',
];

export const AIAssistantPage: React.FC = () => {
  const {
    user,
    token,
    workspace,
    refreshWorkspace,
    apiFetch,
    navigate,
    openAuthModal,
    setPendingAiHandoff,
    showToast,
  } = useRoomify();

  // Form & Room Inputs
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageName, setImageName] = useState<string>('');
  const [imageDims, setImageDims] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [consentGiven, setConsentGiven] = useState(true);
  const [consentHighlight, setConsentHighlight] = useState(false);
  const consentRef = useRef<HTMLLabelElement>(null);

  const [roomCategory, setRoomCategory] = useState<string>('TV Lounge');
  const [interiorStyle, setInteriorStyle] = useState<string>('Modern');
  const [budgetPreset, setBudgetPreset] = useState<string>('25_50k');
  const [budgetPKR, setBudgetPKR] = useState<string>('50000');

  const [roomLength, setRoomLength] = useState<string>('14');
  const [roomWidth, setRoomWidth] = useState<string>('12');
  const [ceilingHeight, setCeilingHeight] = useState<string>('10');
  const [measurementUnit, setMeasurementUnit] = useState<'ft' | 'm'>('ft');

  const [pickerHex, setPickerHex] = useState<string>('#12372A');
  const [selectedSwatches, setSelectedSwatches] = useState<Array<{ name: string; hex: string }>>(
    PALETTE_PRESETS[0].colors
  );
  const [colorNotes, setColorNotes] = useState<string>('Forest Green, Warm Cream, Walnut Wood');
  const [preserveFurniture, setPreserveFurniture] = useState<boolean>(true);
  const [customRequirements, setCustomRequirements] = useState<string>('');
  const [variationTier, setVariationTier] = useState<RedesignVariationTier>('standard');
  const [useLatestAsReference, setUseLatestAsReference] = useState<boolean>(false);

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const styleSectionRef = useRef<HTMLDivElement>(null);
  const budgetSectionRef = useRef<HTMLDivElement>(null);
  const colorSectionRef = useRef<HTMLDivElement>(null);
  const inFlightRef = useRef<boolean>(false);

  // Result & Loading States
  const [generating, setGenerating] = useState(false);
  const [analyzingRoom, setAnalyzingRoom] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [redesignError, setRedesignError] = useState<{ message: string; code?: string } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [roomAnalysis, setRoomAnalysis] = useState<PollinationsRoomAnalysis | null>(null);
  const [activeRedesign, setActiveRedesign] = useState<{
    record: AIGeneratedDesign;
    originalUrl: string;
    generatedUrl: string;
    saved: boolean;
  } | null>(null);

  // Secondary Catalog Advisor state (preserved)
  const [advising, setAdvising] = useState(false);
  const [advisorResult, setAdvisorResult] = useState<AIRecommendationResult | null>(null);

  const areaStats = useMemo(() => {
    const l = Number(roomLength) || 0;
    const w = Number(roomWidth) || 0;
    return calculateRoomArea(l, w, measurementUnit);
  }, [roomLength, roomWidth, measurementUnit]);

  const colorPreferencesText = useMemo(() => {
    const swatchText = selectedSwatches.map((s) => `${s.name} (${s.hex})`).join(', ');
    return [swatchText, colorNotes.trim()].filter(Boolean).join(' · ');
  }, [selectedSwatches, colorNotes]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Live camera capture is unavailable here. Use file upload instead.', 'info');
      fileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      showToast('Camera permission denied or unavailable. Choose an image file instead.', 'error');
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setImageDataUrl(dataUrl);
    setImageName(`camera-room-${Date.now().toString().slice(-4)}.jpg`);
    setImageDims(`${canvas.width} × ${canvas.height}px`);
    stopCamera();
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      showToast('Unsupported format. Please upload JPG, JPEG, PNG, or WebP.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image exceeds 5 MB limit. Please compress or choose a smaller photo.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const img = new Image();
      img.onload = () => {
        setImageDims(`${img.naturalWidth} × ${img.naturalHeight}px`);
      };
      img.src = url;
      setImageDataUrl(url);
      setImageName(file.name);
      setRedesignError(null);
    };
    reader.readAsDataURL(file);
  };

  const addColorSwatch = () => {
    const cleanHex = pickerHex.toUpperCase();
    if (selectedSwatches.some((s) => s.hex.toUpperCase() === cleanHex)) return;
    setSelectedSwatches((prev) => [...prev, { name: `Custom ${cleanHex}`, hex: cleanHex }]);
  };

  const promptForConsent = () => {
    setConsentHighlight(true);
    consentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(
      'Please confirm permission to process your uploaded room photograph with Pollinations AI.',
      'error'
    );
    window.setTimeout(() => setConsentHighlight(false), 2600);
  };

  const runPollinationsRoomAnalysis = async () => {
    if (inFlightRef.current) return;
    const sourceImage =
      useLatestAsReference && activeRedesign?.generatedUrl.startsWith('data:')
        ? activeRedesign.generatedUrl
        : imageDataUrl;

    if (!sourceImage) {
      showToast('Please upload or capture a photograph of your room first.', 'error');
      return;
    }
    if (!consentGiven) {
      promptForConsent();
      return;
    }

    inFlightRef.current = true;
    setAnalysisError(null);
    setAnalyzingRoom(true);
    try {
      const dimText =
        roomLength && roomWidth
          ? `${roomLength} × ${roomWidth} ${measurementUnit} (${areaStats.area} ${areaStats.unitLabel})`
          : undefined;

      const res = await fetch('/api/ai/analyze-room', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          imageDataUrl: sourceImage,
          consentGiven,
          roomCategory,
          interiorStyle,
          budgetPKR: Number(budgetPKR) || 50000,
          colorPreferences: colorPreferencesText,
          customRequirements,
          roomDimensions: dimText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || `Pollinations analysis failed (${res.status}).`;
        setAnalysisError(msg);
        showToast(msg, 'error');
        return;
      }
      setRoomAnalysis(data.analysis);
      showToast('Pollinations room analysis and decor suggestions ready.', 'success');
    } catch {
      setAnalysisError('Network error during Pollinations room analysis. Please retry.');
    } finally {
      inFlightRef.current = false;
      setAnalyzingRoom(false);
    }
  };

  const runImageRedesign = async (overrideTier?: RedesignVariationTier) => {
    if (inFlightRef.current) return;
    const targetTier = overrideTier ?? variationTier;
    const sourceImage =
      useLatestAsReference && activeRedesign?.generatedUrl.startsWith('data:')
        ? activeRedesign.generatedUrl
        : imageDataUrl;

    if (!sourceImage) {
      showToast('Please upload or capture a photograph of your room first.', 'error');
      return;
    }
    if (!consentGiven) {
      promptForConsent();
      return;
    }

    inFlightRef.current = true;
    setRedesignError(null);
    setAnalysisError(null);
    setGenerating(true);
    setProcessingStep(0);
    const timer = window.setInterval(() => {
      setProcessingStep((s) => (s + 1) % PROCESSING_MESSAGES.length);
    }, 2800);

    try {
      const res = await fetch('/api/ai/redesign', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          imageDataUrl: sourceImage,
          consentGiven,
          roomCategory,
          interiorStyle,
          budgetPKR: Number(budgetPKR) || 50000,
          roomLength: Number(roomLength) || undefined,
          roomWidth: Number(roomWidth) || undefined,
          ceilingHeight: Number(ceilingHeight) || undefined,
          measurementUnit,
          colorPreferences: colorPreferencesText,
          customRequirements,
          preserveFurniture,
          variationTier: targetTier,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRedesignError({
          message: data.error || `AI generation failed (${res.status}).`,
          code: data.code,
        });
        showToast(data.error || 'AI redesign failed.', 'error');
        return;
      }

      setVariationTier(targetTier);
      if (data.roomAnalysis || data.design?.roomAnalysis) {
        setRoomAnalysis(data.roomAnalysis || data.design.roomAnalysis);
      }
      setActiveRedesign({
        record: data.design,
        originalUrl: data.originalDataUrl || data.design.originalImage,
        generatedUrl: data.generatedDataUrl || data.design.generatedImage,
        saved: Boolean(user),
      });
      if (user) {
        await refreshWorkspace();
      }
      showToast('Your AI room redesign is ready!', 'success');
    } catch {
      setRedesignError({
        message: 'Network error while generating AI design. Please check connection and retry.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      window.clearInterval(timer);
      inFlightRef.current = false;
      setGenerating(false);
    }
  };

  const handleSaveRedesign = async () => {
    if (!activeRedesign) return;
    if (!user) {
      showToast('Please sign in to save this AI design to your account.', 'info');
      openAuthModal('login');
      return;
    }
    if (activeRedesign.saved) {
      showToast('This AI design is already saved in My AI Designs.', 'info');
      return;
    }
    try {
      const data = await apiFetch<{ design: AIGeneratedDesign }>('/api/ai/redesign/save', {
        method: 'POST',
        body: JSON.stringify({
          record: activeRedesign.record,
          originalDataUrl: activeRedesign.originalUrl,
          generatedDataUrl: activeRedesign.generatedUrl,
        }),
      });
      setActiveRedesign((prev) =>
        prev ? { ...prev, record: data.design, saved: true } : null
      );
      await refreshWorkspace();
      showToast('Saved to My AI Designs in your dashboard.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save AI design.', 'error');
    }
  };

  const handleDownloadImage = async (src: string, filename: string) => {
    try {
      let href = src;
      let revoke = false;
      if (src.startsWith('/api/')) {
        const res = await fetch(src, {
          credentials: 'same-origin',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Unable to download image');
        const blob = await res.blob();
        href = URL.createObjectURL(blob);
        revoke = true;
      }
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) URL.revokeObjectURL(href);
    } catch {
      showToast('Could not download the generated design image.', 'error');
    }
  };

  const handleHireDesignerFromAI = (
    design: AIGeneratedDesign,
    origUrl: string,
    genUrl: string
  ) => {
    const dimText =
      design.roomLength && design.roomWidth
        ? `${design.roomLength} × ${design.roomWidth} ${design.measurementUnit}${design.roomAreaLabel ? ` (${design.roomAreaLabel})` : ''}`
        : '12 × 14 ft';

    setPendingAiHandoff({
      aiDesignId: design.id,
      originalPhotoUrl: origUrl,
      redesignedPhotoUrl: genUrl,
      roomCategory: design.roomCategory,
      interiorStyle: design.interiorStyle,
      budgetPKR: design.budget,
      roomDimensions: dimText,
      additionalRequirements: design.customRequirements,
      costBreakdown: design.costBreakdown,
    });
    navigate({ page: 'booking' });
  };

  const handleSecondaryCatalogAdvisor = async () => {
    try {
      setAdvising(true);
      const data = await apiFetch<{ recommendation: AIRecommendationResult }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({
          roomCategory,
          budgetPKR: Number(budgetPKR) || 50000,
          roomSize:
            roomLength && roomWidth ? `${roomLength} x ${roomWidth} ${measurementUnit}` : 'Medium',
          preferredStyle: interiorStyle === 'AI Recommended' ? 'Modern' : interiorStyle,
          preferredColors: colorPreferencesText,
          requirements: customRequirements,
          imageDataUrl: undefined,
          consentGiven: true,
        }),
      });
      setAdvisorResult(data.recommendation);
      showToast('Catalog recommendations updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Catalog advisor failed.', 'error');
    } finally {
      setAdvising(false);
    }
  };

  const handleDeleteSavedDesign = async (id: string) => {
    try {
      await apiFetch(`/api/ai/redesign/${id}`, { method: 'DELETE' });
      if (activeRedesign?.record.id === id) setActiveRedesign(null);
      await refreshWorkspace();
      showToast('AI design and uploaded photographs deleted permanently.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete AI design.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#12372A]/10 pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#436850]">Roomify AI Image Redesign Studio</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A] text-balance">
            Transform Your Room with Roomify AI
          </h1>
          <p className="mt-2 text-sm text-[#222222]/80 leading-relaxed">
            Upload a photograph of your room to decorate its empty spaces and walls while preserving your exact walls, doors, windows, ceiling, and camera angle.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSecondaryCatalogAdvisor}
            disabled={advising}
            className="px-4 py-2 rounded-lg border border-[#12372A]/20 bg-white text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {advising ? 'Matching Catalog...' : 'Match Catalog Designs Only'}
          </button>
          {user && (
            <button
              type="button"
              onClick={() => navigate({ page: 'dashboard', tab: 'ai' })}
              className="px-4 py-2 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-xs font-semibold text-[#12372A] hover:border-[#C6A66B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              My AI Designs ({workspace.aiGeneratedDesigns.length})
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: ROOM PHOTO + DESIGN PREFERENCES */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Room Photo Uploader & Camera */}
          <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#12372A]">1. Room Photo</h2>
              <span className="text-xs text-[#436850]">JPG, PNG, WebP · Max 5 MB</span>
            </div>

            {cameraOpen ? (
              <div className="space-y-3">
                <div className="rounded-xl overflow-hidden bg-black aspect-4/3">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={captureCameraFrame}
                    className="flex-1 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                  >
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 rounded-lg border border-[#12372A]/20 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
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
                    ? 'border-[#12372A] bg-[#ADBC9F]/20'
                    : 'border-[#12372A]/20 bg-[#FBF7EF]/60'
                }`}
              >
                {imageDataUrl ? (
                  <div className="space-y-3 text-left">
                    <div className="aspect-4/3 rounded-lg overflow-hidden border border-[#12372A]/12">
                      <img
                        src={imageDataUrl}
                        alt="Uploaded original room"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#436850] truncate max-w-[200px]">
                        {imageName} {imageDims ? `· ${imageDims}` : ''}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="font-semibold text-[#12372A] hover:underline cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setImageDataUrl('');
                            setImageName('');
                            setImageDims('');
                          }}
                          className="font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 space-y-3">
                    <ImagePlus className="w-8 h-8 text-[#436850] mx-auto" aria-hidden="true" />
                    <p className="text-xs text-[#222222]/75">
                      Drag and drop a clear photograph of your room, or choose an option below.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold hover:bg-[#436850] cursor-pointer"
                      >
                        Upload from Device
                      </button>
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-4 py-2 rounded-lg border border-[#12372A]/20 bg-white text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        Use Camera
                      </button>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                  className="hidden"
                />
              </div>
            )}

            <p className="text-[11px] text-[#436850]">
              Privacy tip: Avoid personal documents, family portraits, or sensitive details in uploaded room photographs.
            </p>

            <label
              ref={consentRef}
              className={`flex items-start gap-2 text-xs text-[#12372A] cursor-pointer rounded-lg p-2 -mx-2 transition-colors ${
                consentHighlight ? 'bg-red-50 ring-2 ring-red-400' : ''
              }`}
            >
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 accent-[#12372A]"
              />
              <span>
                I confirm permission to process my uploaded room photograph with Pollinations AI for room analysis and interior redesign.
              </span>
            </label>
          </div>

          {/* 2. Category & Budget */}
          <div
            ref={budgetSectionRef}
            className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-5"
          >
            <h2 className="font-display text-xl font-bold text-[#12372A]">
              2. Room Category & PKR Budget
            </h2>

            <div>
              <label htmlFor="ai-room-cat" className="block text-xs font-semibold text-[#12372A] mb-1">
                Room Category
              </label>
              <select
                id="ai-room-cat"
                value={roomCategory}
                onChange={(e) => setRoomCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white"
              >
                {AI_ROOM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-semibold text-[#12372A]">
                Maximum Budget (PKR)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setBudgetPreset(preset.key);
                      if (preset.value > 0) setBudgetPKR(String(preset.value));
                    }}
                    className={`py-2 px-3 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                      budgetPreset === preset.key
                        ? 'bg-[#12372A] text-[#FBF7EF] border-[#12372A]'
                        : 'bg-[#FBF7EF]/70 text-[#12372A] border-[#12372A]/12 hover:border-[#436850]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div>
                <label htmlFor="ai-custom-budget" className="block text-[11px] text-[#436850] mb-1">
                  Exact Budget Amount (PKR)
                </label>
                <input
                  id="ai-custom-budget"
                  type="number"
                  min={15000}
                  step={5000}
                  value={budgetPKR}
                  onChange={(e) => {
                    setBudgetPreset('custom');
                    setBudgetPKR(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* 3. Room Measurements */}
          <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#12372A] inline-flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                3. Room Measurements (Optional)
              </h2>
              <div className="flex gap-1 p-0.5 rounded-md bg-[#FBF7EF] border border-[#12372A]/10 text-xs">
                <button
                  type="button"
                  onClick={() => setMeasurementUnit('ft')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    measurementUnit === 'ft' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
                  }`}
                >
                  Feet
                </button>
                <button
                  type="button"
                  onClick={() => setMeasurementUnit('m')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    measurementUnit === 'm' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
                  }`}
                >
                  Meters
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="ai-len" className="block font-semibold mb-1">
                  Length ({measurementUnit})
                </label>
                <input
                  id="ai-len"
                  type="number"
                  min={1}
                  step="0.5"
                  value={roomLength}
                  onChange={(e) => setRoomLength(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ai-wid" className="block font-semibold mb-1">
                  Width ({measurementUnit})
                </label>
                <input
                  id="ai-wid"
                  type="number"
                  min={1}
                  step="0.5"
                  value={roomWidth}
                  onChange={(e) => setRoomWidth(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ai-ceil" className="block font-semibold mb-1">
                  Ceiling ({measurementUnit})
                </label>
                <input
                  id="ai-ceil"
                  type="number"
                  min={1}
                  step="0.5"
                  value={ceilingHeight}
                  onChange={(e) => setCeilingHeight(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#12372A]/15 text-sm tabular-nums"
                />
              </div>
            </div>

            <p className="text-xs text-[#436850] font-medium tabular-nums">
              Calculated Floor Area: <strong className="text-[#12372A]">{areaStats.area} {areaStats.unitLabel}</strong>
              {measurementUnit === 'm' ? ` (${areaStats.sqFt} sq. ft.)` : ''}
            </p>
          </div>

          {/* 4. Color Preferences & Additional Instructions */}
          <div
            ref={colorSectionRef}
            className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#12372A] inline-flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#436850]" aria-hidden="true" />
              4. Color Preferences & Instructions
            </h2>

            <div className="flex flex-wrap gap-2">
              {PALETTE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSelectedSwatches(preset.colors)}
                  className="px-3 py-1.5 rounded-lg border border-[#12372A]/15 bg-[#FBF7EF] text-xs font-medium text-[#12372A] hover:border-[#C6A66B] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="ai-color-pick" className="text-xs font-semibold text-[#12372A]">
                Pick Color:
              </label>
              <input
                id="ai-color-pick"
                type="color"
                value={pickerHex}
                onChange={(e) => setPickerHex(e.target.value)}
                className="w-9 h-9 rounded border border-[#12372A]/15 cursor-pointer"
              />
              <span className="text-xs font-mono text-[#436850]">{pickerHex.toUpperCase()}</span>
              <button
                type="button"
                onClick={addColorSwatch}
                className="px-3 py-1.5 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
              >
                Add Color
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedSwatches.map((sw) => (
                <div
                  key={sw.hex}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-lg border border-[#12372A]/12 bg-[#FBF7EF] text-xs"
                >
                  <span
                    className="w-4 h-4 rounded border border-black/10"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="font-medium text-[#12372A]">{sw.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${sw.name}`}
                    onClick={() =>
                      setSelectedSwatches((prev) => prev.filter((item) => item.hex !== sw.hex))
                    }
                    className="text-[#222222]/60 hover:text-red-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="ai-color-notes" className="block text-xs font-semibold mb-1">
                Additional Color Notes
              </label>
              <input
                id="ai-color-notes"
                type="text"
                value={colorNotes}
                onChange={(e) => setColorNotes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-[#12372A] cursor-pointer">
              <input
                type="checkbox"
                checked={preserveFurniture}
                onChange={(e) => setPreserveFurniture(e.target.checked)}
                className="accent-[#12372A]"
              />
              Preserve existing primary furniture where possible
            </label>

            <div>
              <label htmlFor="ai-custom-req" className="block text-xs font-semibold mb-1">
                Additional Requirements
              </label>
              <textarea
                id="ai-custom-req"
                rows={3}
                value={customRequirements}
                onChange={(e) => setCustomRequirements(e.target.value)}
                placeholder="Add a warm textured sofa, neutral area rug, framed artwork and subtle wall panels on the blank wall, indoor plant, and warm floor lamp while keeping the existing room untouched..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#12372A]/15 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={generating || analyzingRoom}
                onClick={() => runImageRedesign(variationTier)}
                className="w-full py-3.5 px-6 rounded-xl bg-[#12372A] text-[#FBF7EF] text-sm font-semibold hover:bg-[#436850] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Generating Redesign...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-[#C6A66B]" aria-hidden="true" />
                    Generate My Room Design
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={analyzingRoom || generating}
                onClick={runPollinationsRoomAnalysis}
                className="w-full py-2.5 px-5 rounded-xl border border-[#12372A]/20 bg-[#FBF7EF] text-[#12372A] text-xs font-semibold hover:border-[#436850] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {analyzingRoom ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Analyzing Room with Pollinations AI...
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-[#436850]" aria-hidden="true" />
                    Analyze Room Photo with Pollinations AI
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: STYLE SELECTOR, TIERS, OUTPUT COMPARISON, COST & HISTORY */}
        <div className="lg:col-span-7 space-y-6">
          {/* Style Image Cards */}
          <div
            ref={styleSectionRef}
            className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Select Interior Design Style
              </h2>
              <span className="text-xs font-semibold text-[#436850]">
                Active: {interiorStyle}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {AI_STYLE_OPTIONS.map((opt) => {
                const selected = interiorStyle === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setInteriorStyle(opt.name)}
                    className={`rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#12372A] ring-2 ring-[#C6A66B] bg-[#FBF7EF]'
                        : 'border-[#12372A]/12 hover:border-[#436850]'
                    }`}
                  >
                    <div className="aspect-4/3">
                      <DesignImage src={opt.imageUrl} alt={opt.name} title={opt.name} />
                    </div>
                    <div className="p-2.5 min-h-[2.75rem] flex items-center">
                      <p className="text-[11px] leading-snug font-semibold text-[#12372A]">
                        {opt.name}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Variation Tier Selector */}
          <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#12372A]">
                Design Variation Tier
              </h2>
              {activeRedesign && (
                <label className="flex items-center gap-2 text-xs text-[#436850] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useLatestAsReference}
                    onChange={(e) => setUseLatestAsReference(e.target.checked)}
                    className="accent-[#12372A]"
                  />
                  Edit latest generated image instead of original
                </label>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {VARIATION_CARDS.map((card) => {
                const active = variationTier === card.tier;
                return (
                  <button
                    key={card.tier}
                    type="button"
                    onClick={() => setVariationTier(card.tier)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#12372A] bg-[#12372A] text-[#FBF7EF]'
                        : 'border-[#12372A]/12 bg-[#FBF7EF]/60 text-[#12372A] hover:border-[#436850]'
                    }`}
                  >
                    <p className="text-xs font-bold">{card.title}</p>
                    <p
                      className={`mt-1 text-[11px] leading-snug ${
                        active ? 'text-[#FBF7EF]/85' : 'text-[#222222]/70'
                      }`}
                    >
                      {card.desc}
                    </p>
                    <p
                      className={`mt-2 text-[11px] font-semibold ${
                        active ? 'text-[#C6A66B]' : 'text-[#436850]'
                      }`}
                    >
                      {card.multiplierText}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading State */}
          {generating && (
            <div className="bg-white rounded-2xl border border-[#12372A]/15 p-8 text-center space-y-4">
              <Loader2 className="w-9 h-9 text-[#12372A] animate-spin mx-auto" aria-hidden="true" />
              <div>
                <p className="font-display text-xl font-bold text-[#12372A]">
                  Transforming Your {roomCategory}
                </p>
                <p className="mt-1 text-sm text-[#436850]">
                  {PROCESSING_MESSAGES[processingStep]}
                </p>
              </div>
            </div>
          )}

          {/* Honest Error Card (Never substitutes catalog images) */}
          {redesignError && !generating && (
            <div
              role="alert"
              className="bg-white rounded-2xl border border-red-300 p-6 space-y-3"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-red-900">
                    Unable to Generate Redesigned Room Image
                  </p>
                  <p className="text-red-800/90 text-xs leading-relaxed">
                    {redesignError.message}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => runImageRedesign(variationTier)}
                  className="px-4 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry AI Redesign
                </button>
                <button
                  type="button"
                  onClick={handleSecondaryCatalogAdvisor}
                  className="px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
                >
                  Show Roomify Catalog Matches Instead
                </button>
              </div>
            </div>
          )}

          {/* Redesigned Comparison Result */}
          {activeRedesign && !generating && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#436850]">
                      {activeRedesign.record.variationTier.toUpperCase()} VARIATION ·{' '}
                      {activeRedesign.record.interiorStyle} {activeRedesign.record.roomCategory}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#12372A]">
                      Before & After Room Transformation
                    </h2>
                  </div>
                  <p className="text-sm font-bold text-[#12372A] tabular-nums">
                    Est. {formatPKR(activeRedesign.record.estimatedCost)}
                  </p>
                </div>

                <BeforeAfterSlider
                  originalSrc={activeRedesign.originalUrl}
                  redesignedSrc={activeRedesign.generatedUrl}
                  title={`${activeRedesign.record.interiorStyle} ${activeRedesign.record.roomCategory}`}
                />

                {/* Required Action Buttons */}
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#12372A]/10">
                  <button
                    type="button"
                    onClick={() => runImageRedesign(variationTier)}
                    className="px-3.5 py-2 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Regenerate Design
                  </button>
                  <button
                    type="button"
                    onClick={() => styleSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    Change Interior Style
                  </button>
                  <button
                    type="button"
                    onClick={() => budgetSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
                  >
                    Adjust Budget
                  </button>
                  <button
                    type="button"
                    onClick={() => colorSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] cursor-pointer"
                  >
                    Modify Colors
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRedesign}
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeRedesign.saved ? 'Saved' : 'Save Design'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadImage(
                        activeRedesign.generatedUrl,
                        `roomify-ai-${activeRedesign.record.roomCategory.toLowerCase().replace(/\s+/g, '-')}.png`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download Design
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleHireDesignerFromAI(
                        activeRedesign.record,
                        activeRedesign.originalUrl,
                        activeRedesign.generatedUrl
                      )
                    }
                    className="px-4 py-2 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Hire Interior Designer
                  </button>
                </div>

                {/* Quick Variation Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                  <span className="text-[#436850] font-semibold">Generate Variation:</span>
                  <button
                    type="button"
                    onClick={() => runImageRedesign('budget')}
                    className="px-3 py-1.5 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[#12372A] font-medium hover:border-[#C6A66B] cursor-pointer"
                  >
                    Budget-Friendly
                  </button>
                  <button
                    type="button"
                    onClick={() => runImageRedesign('standard')}
                    className="px-3 py-1.5 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[#12372A] font-medium hover:border-[#C6A66B] cursor-pointer"
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => runImageRedesign('premium')}
                    className="px-3 py-1.5 rounded-lg bg-[#FBF7EF] border border-[#12372A]/15 text-[#12372A] font-medium hover:border-[#C6A66B] cursor-pointer"
                  >
                    Premium
                  </button>
                </div>
              </div>

              {/* AI Cost Estimation Breakdown */}
              <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[#12372A]">
                    Estimated PKR Cost Breakdown
                  </h3>
                  <span className="text-xs text-[#436850] tabular-nums">
                    Target Budget: {formatPKR(activeRedesign.record.budget)}
                  </span>
                </div>

                {activeRedesign.record.exceedsBudget && (
                  <div className="p-3.5 rounded-xl bg-[#FBF7EF] border border-[#C6A66B] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-[#12372A]">
                      This variation estimate exceeds your target budget of{' '}
                      <strong>{formatPKR(activeRedesign.record.budget)}</strong>. Try a Budget-Friendly variation or reduce scope with a designer.
                    </span>
                    <button
                      type="button"
                      onClick={() => runImageRedesign('budget')}
                      className="px-3 py-1.5 rounded-lg bg-[#12372A] text-[#FBF7EF] font-semibold cursor-pointer"
                    >
                      Generate Budget-Friendly
                    </button>
                  </div>
                )}

                <div className="divide-y divide-[#12372A]/10 text-sm">
                  {activeRedesign.record.costBreakdown.map((row) => (
                    <div key={row.item} className="py-2.5 flex justify-between">
                      <span className="text-[#222222]/80">{row.item}</span>
                      <span className="font-medium text-[#12372A] tabular-nums">
                        {formatPKR(row.estimatedCostPKR)}
                      </span>
                    </div>
                  ))}
                  <div className="py-3 flex justify-between font-bold text-[#12372A]">
                    <span>Total Estimated Cost</span>
                    <span className="tabular-nums">
                      {formatPKR(activeRedesign.record.estimatedCost)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#222222]/65">
                  AI-generated redesign images and cost breakdowns are design concepts only. Actual implementation feasibility and final PKR pricing require on-site designer verification and quotation approval.
                </p>
              </div>

              {/* Matched Catalog Concepts */}
              {activeRedesign.record.matchedDesigns.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#12372A]">
                    Related Designs in Roomify Catalog
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {activeRedesign.record.matchedDesigns.map((d: Design) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => navigate({ page: 'design-details', slug: d.slug })}
                        className="text-left rounded-xl border border-[#12372A]/12 overflow-hidden hover:border-[#436850] cursor-pointer"
                      >
                        <div className="aspect-4/3">
                          <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                        </div>
                        <div className="p-3">
                          <p className="text-[11px] text-[#436850]">
                            {d.categoryName} · {d.style}
                          </p>
                          <p className="font-display text-sm font-semibold text-[#12372A] truncate">
                            {d.name}
                          </p>
                          <p className="text-xs font-semibold text-[#12372A] tabular-nums mt-0.5">
                            {formatPKR(d.estimatedCost)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Standalone Pollinations Vision Error Card */}
          {analysisError && !analyzingRoom && (
            <div role="alert" className="bg-white rounded-2xl border border-red-300 p-5 flex items-start gap-3 text-xs text-red-900">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Pollinations Room Analysis Unavailable</p>
                <p className="text-red-800/90">{analysisError}</p>
              </div>
            </div>
          )}

          {/* Pollinations Vision Room Analysis & Decor Suggestions */}
          {roomAnalysis && !analyzingRoom && (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#12372A]/10 pb-3">
                <div>
                  <p className="text-xs font-semibold text-[#436850]">
                    Pollinations Vision Room Analysis
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#12372A]">
                    Detected Room Details & Decor Suggestions
                  </h3>
                </div>
                <span className="text-xs font-semibold text-[#12372A]">
                  {roomAnalysis.identifiedRoomType} · {roomAnalysis.recommendedStyle}
                </span>
              </div>

              <div className="space-y-2.5 text-sm text-[#222222]/85">
                <p className="font-medium text-[#12372A]">{roomAnalysis.summary}</p>
                <p className="text-xs leading-relaxed text-[#222222]/75">
                  <strong className="text-[#12372A]">Observed Structure & Space:</strong>{' '}
                  {roomAnalysis.roomAnalysis}
                </p>
              </div>

              {/* Observed Physical Elements Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {roomAnalysis.observedFurniture.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-[#12372A]/10 bg-white space-y-1">
                    <p className="font-semibold text-[#12372A]">Observed Furniture & Fixtures</p>
                    <p className="text-[#222222]/75">{roomAnalysis.observedFurniture.join(', ')}</p>
                  </div>
                )}
                {roomAnalysis.observedWallColors.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-[#12372A]/10 bg-white space-y-1">
                    <p className="font-semibold text-[#12372A]">Current Wall & Surface Tones</p>
                    <p className="text-[#222222]/75">{roomAnalysis.observedWallColors.join(', ')}</p>
                  </div>
                )}
                {roomAnalysis.observedWindowsAndDoors && (
                  <div className="p-3.5 rounded-xl border border-[#12372A]/10 bg-white space-y-1">
                    <p className="font-semibold text-[#12372A]">Windows & Doors</p>
                    <p className="text-[#222222]/75">{roomAnalysis.observedWindowsAndDoors}</p>
                  </div>
                )}
                {(roomAnalysis.observedLighting || roomAnalysis.availableSpaceSummary) && (
                  <div className="p-3.5 rounded-xl border border-[#12372A]/10 bg-white space-y-1">
                    <p className="font-semibold text-[#12372A]">Lighting & Available Space</p>
                    <p className="text-[#222222]/75">
                      {[roomAnalysis.observedLighting, roomAnalysis.availableSpaceSummary]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {roomAnalysis.wallColors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#12372A]">
                    Recommended Wall Color Palette
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {roomAnalysis.wallColors.map((swatch) => (
                      <div
                        key={`${swatch.name}-${swatch.hex}`}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FBF7EF] border border-[#12372A]/10 text-xs"
                      >
                        <span
                          className="w-4 h-4 rounded border border-black/15"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <span className="font-medium text-[#12372A]">{swatch.name}</span>
                        <span className="font-mono text-[11px] text-[#436850]">{swatch.hex}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FBF7EF] space-y-1.5">
                  <p className="font-bold text-[#12372A]">Furniture Suggestions</p>
                  <ul className="space-y-1 text-[#222222]/80 list-disc pl-4">
                    {roomAnalysis.furnitureSuggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF7EF] space-y-1.5">
                  <p className="font-bold text-[#12372A]">Lighting Suggestions</p>
                  <ul className="space-y-1 text-[#222222]/80 list-disc pl-4">
                    {roomAnalysis.lightingSuggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF7EF] space-y-1.5">
                  <p className="font-bold text-[#12372A]">Curtains & Window Treatments</p>
                  <ul className="space-y-1 text-[#222222]/80 list-disc pl-4">
                    {roomAnalysis.curtainsSuggestions.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF7EF] space-y-1.5">
                  <p className="font-bold text-[#12372A]">Decorations & Improvements</p>
                  <ul className="space-y-1 text-[#222222]/80 list-disc pl-4">
                    {[...roomAnalysis.decorSuggestions, ...roomAnalysis.improvements].map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Initial Guide Card (When no AI redesign or catalog advice active yet) */}
          {!activeRedesign && !generating && !redesignError && !advisorResult && !roomAnalysis && (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 sm:p-8 space-y-4">
              <p className="text-xs font-semibold text-[#436850]">
                Pollinations Vision + Image-to-Image Studio
              </p>
              <h2 className="font-display text-2xl font-bold text-[#12372A]">
                How Roomify AI Redesign Works
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#222222]/80">
                <div className="p-4 rounded-xl bg-[#FBF7EF]">
                  <p className="font-semibold text-[#12372A] mb-1">1. Pollinations Photo Analysis</p>
                  <p>
                    Inspects your uploaded room’s type, furniture, wall colors, windows, doors, lighting, and open space.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF7EF]">
                  <p className="font-semibold text-[#12372A] mb-1">2. Structure-Preserving Edit</p>
                  <p>
                    Pollinations image-to-image editing transforms decor while preserving walls, doors, windows, and camera perspective.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF7EF]">
                  <p className="font-semibold text-[#12372A] mb-1">3. Compare, Save & Hire</p>
                  <p>
                    Compare side by side or with the slider, download or save concepts to your history, and book a designer.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Optional Secondary Catalog Advisor Output */}
          {advisorResult && (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#436850]">Catalog Advisor Summary</p>
                  <h3 className="font-display text-xl font-bold text-[#12372A]">
                    {advisorResult.recommendedStyle} {advisorResult.roomCategory}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAdvisorResult(null)}
                  className="text-xs text-[#436850] hover:underline cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="text-sm text-[#222222]/80">{advisorResult.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {advisorResult.matchedDesigns.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[#12372A]/12 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-4/3">
                      <DesignImage src={d.imageUrl} alt={d.name} title={d.name} />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-[#436850]">
                          {d.categoryName} · {d.style}
                        </p>
                        <h4 className="font-display text-sm font-semibold text-[#12372A]">
                          {d.name}
                        </h4>
                        <p className="text-xs font-semibold text-[#12372A] tabular-nums mt-0.5">
                          {formatPKR(d.estimatedCost)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'booking', designId: d.id })}
                        className="mt-2.5 w-full py-1.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-xs font-semibold cursor-pointer"
                      >
                        Select Design
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Saved AI Designs History */}
          {user && workspace.aiGeneratedDesigns.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#12372A]/12 p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-[#12372A]">
                My Saved AI Room Redesigns
              </h3>
              <div className="space-y-3">
                {workspace.aiGeneratedDesigns.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#FBF7EF] border border-[#12372A]/10 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#12372A]/15 shrink-0">
                        <ProtectedImage
                          src={item.generatedImage}
                          alt={`${item.interiorStyle} ${item.roomCategory}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#12372A] truncate">
                          {item.interiorStyle} {item.roomCategory} · {item.variationTier}
                        </p>
                        <p className="text-xs text-[#436850] tabular-nums">
                          Est. {formatPKR(item.estimatedCost)} ·{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setRoomAnalysis(item.roomAnalysis ?? null);
                          setActiveRedesign({
                            record: item,
                            originalUrl: item.originalImage,
                            generatedUrl: item.generatedImage,
                            saved: true,
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#12372A]/15 text-xs font-semibold text-[#12372A] cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleHireDesignerFromAI(item, item.originalImage, item.generatedImage)
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#C6A66B] text-[#12372A] text-xs font-semibold cursor-pointer"
                      >
                        Hire Designer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedDesign(item.id)}
                        aria-label={`Delete ${item.interiorStyle} ${item.roomCategory}`}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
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
