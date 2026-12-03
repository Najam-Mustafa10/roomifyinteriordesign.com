import React, { useState } from 'react';
import { Columns2, Maximize2, MoveHorizontal, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ProtectedImage } from './ProtectedImage';

interface BeforeAfterSliderProps {
  originalSrc: string;
  redesignedSrc: string;
  title?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  originalSrc,
  redesignedSrc,
  title = 'Room Redesign Comparison',
}) => {
  const [viewMode, setViewMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [sliderPos, setSliderPos] = useState(50);
  const [fullscreen, setFullscreen] = useState<'none' | 'original' | 'redesigned'>('none');
  const [zoom, setZoom] = useState(1);

  const openModal = (target: 'original' | 'redesigned') => {
    setZoom(1);
    setFullscreen(target);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#FBF7EF] border border-[#12372A]/10">
          <button
            type="button"
            onClick={() => setViewMode('side-by-side')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'side-by-side' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            Side by Side
          </button>
          <button
            type="button"
            onClick={() => setViewMode('slider')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'slider' ? 'bg-[#12372A] text-[#FBF7EF]' : 'text-[#12372A]'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Before / After Slider
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openModal('redesigned')}
            className="px-3 py-1.5 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-[#FBF7EF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            Full Screen & Zoom
          </button>
        </div>
      </div>

      {viewMode === 'slider' ? (
        <div className="space-y-2">
          <div className="relative w-full aspect-4/3 sm:aspect-16/10 rounded-xl overflow-hidden border border-[#12372A]/15 bg-[#12372A]/5 select-none">
            <div className="absolute inset-0">
              <ProtectedImage
                src={redesignedSrc}
                alt={`${title} redesigned by Roomify AI`}
                className="w-full h-full object-cover"
              />
            </div>

            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <ProtectedImage
                src={originalSrc}
                alt={`${title} original room`}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Divider line */}
            <div
              className="absolute inset-y-0 w-0.5 bg-[#FBF7EF] shadow-md pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#12372A] text-[#FBF7EF] border-2 border-[#C6A66B] flex items-center justify-center shadow">
                <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>

            <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#12372A]/85 text-[#FBF7EF] text-xs font-medium">
              Original Room
            </span>
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#C6A66B] text-[#12372A] text-xs font-semibold">
              AI Redesigned
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="compare-slider" className="text-xs font-medium text-[#436850] shrink-0">
              Drag to Compare
            </label>
            <input
              id="compare-slider"
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Before and after comparison position"
              className="w-full accent-[#12372A] cursor-pointer"
            />
            <span className="text-xs font-mono text-[#12372A] tabular-nums w-10 text-right">
              {sliderPos}%
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#12372A]">
              <span>Original Photograph</span>
              <button
                type="button"
                onClick={() => openModal('original')}
                className="text-[#436850] hover:underline cursor-pointer"
              >
                Zoom
              </button>
            </div>
            <div className="aspect-4/3 rounded-xl overflow-hidden border border-[#12372A]/12">
              <ProtectedImage
                src={originalSrc}
                alt="Original room photograph"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#12372A]">
              <span>AI Redesigned Concept</span>
              <button
                type="button"
                onClick={() => openModal('redesigned')}
                className="text-[#436850] hover:underline cursor-pointer"
              >
                Zoom
              </button>
            </div>
            <div className="aspect-4/3 rounded-xl overflow-hidden border border-[#C6A66B]">
              <ProtectedImage
                src={redesignedSrc}
                alt="AI redesigned room concept"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox + Zoom Modal */}
      {fullscreen !== 'none' && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Full Screen Room Preview"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 text-[#FBF7EF] mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreen('original')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  fullscreen === 'original' ? 'bg-[#C6A66B] text-[#12372A]' : 'bg-white/15'
                }`}
              >
                Original
              </button>
              <button
                type="button"
                onClick={() => setFullscreen('redesigned')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  fullscreen === 'redesigned' ? 'bg-[#C6A66B] text-[#12372A]' : 'bg-white/15'
                }`}
              >
                AI Redesigned
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                aria-label="Zoom out"
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-mono tabular-nums min-w-[46px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                aria-label="Zoom in"
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setFullscreen('none')}
                aria-label="Close full-screen preview"
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center">
            <div
              className="transition-transform duration-150 max-w-5xl max-h-full"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              <ProtectedImage
                src={fullscreen === 'original' ? originalSrc : redesignedSrc}
                alt={fullscreen === 'original' ? 'Original Room Full Preview' : 'AI Redesigned Full Preview'}
                className="max-h-[80vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
