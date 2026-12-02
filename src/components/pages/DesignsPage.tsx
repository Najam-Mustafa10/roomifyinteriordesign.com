import React, { useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { BudgetRangeKey, Design } from '../../types/roomify';
import { BUDGET_RANGES, INTERIOR_STYLES } from '../../utils/roomify';
import { useRoomify } from '../../context/RoomifyContext';
import { DesignCard } from '../ui/DesignCard';

export const DesignsPage: React.FC = () => {
  const { route, categories } = useRoomify();
  const initialCategory = route.page === 'designs' && route.category ? route.category : 'all';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [style, setStyle] = useState('all');
  const [roomSize, setRoomSize] = useState('all');
  const [budgetTier, setBudgetTier] = useState<BudgetRangeKey>('all');
  const [minRating, setMinRating] = useState('0');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price_asc' | 'price_desc'>('popular');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Design[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (route.page === 'designs' && route.category) {
      setCategory(route.category);
      setPage(1);
    }
  }, [route]);

  useEffect(() => {
    let active = true;
    const loadDesigns = async () => {
      setLoading(true);
      const qs = new URLSearchParams({
        search,
        category,
        style,
        roomSize,
        budgetTier,
        minRating,
        sortBy,
        page: String(page),
        perPage: '12',
      });
      try {
        const res = await fetch(`/api/designs?${qs.toString()}`);
        const data = await res.json();
        if (active && res.ok) {
          setItems(data.items || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = window.setTimeout(loadDesigns, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, category, style, roomSize, budgetTier, minRating, sortBy, page]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStyle('all');
    setRoomSize('all');
    setBudgetTier('all');
    setMinRating('0');
    setSortBy('popular');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#436850]">Roomify Design Catalog</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#12372A]">
            {category === 'all' ? 'All Interior Designs' : `${category} Designs`}
          </h1>
          <p className="mt-2 text-sm text-[#222222]/70">
            Showing {items.length} of {total} curated designs. Listed PKR prices are editable starting estimates.
          </p>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#12372A]/20 text-xs font-semibold text-[#12372A] hover:bg-white self-start cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Filters
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#12372A]/10 p-5 mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <label htmlFor="design-search" className="sr-only">
              Search designs
            </label>
            <Search
              className="w-4 h-4 text-[#436850] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="design-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by design name, style, or material..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#12372A]/15 text-sm focus:outline-none focus:border-[#12372A]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-category" className="sr-only">
              Room Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white focus:outline-none focus:border-[#12372A]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-style" className="sr-only">
              Interior Style
            </label>
            <select
              id="filter-style"
              value={style}
              onChange={(e) => {
                setStyle(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white focus:outline-none focus:border-[#12372A]"
            >
              <option value="all">All Styles</option>
              {INTERIOR_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-size" className="sr-only">
              Room Size
            </label>
            <select
              id="filter-size"
              value={roomSize}
              onChange={(e) => {
                setRoomSize(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white focus:outline-none focus:border-[#12372A]"
            >
              <option value="all">All Room Sizes</option>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
              <option value="Spacious">Spacious</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-sort" className="sr-only">
              Sort Designs
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#12372A]/15 text-sm bg-white focus:outline-none focus:border-[#12372A]"
            >
              <option value="popular">Sort: Popularity</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Budget Segmented Tabs & Rating Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#12372A]/8">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Budget filters">
            {BUDGET_RANGES.map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() => {
                  setBudgetTier(b.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  budgetTier === b.key
                    ? 'bg-[#12372A] text-[#FBF7EF]'
                    : 'bg-[#FBF7EF] text-[#12372A] hover:bg-[#ADBC9F]/30'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="filter-rating" className="text-[#436850] font-medium">
              Min Rating:
            </label>
            <select
              id="filter-rating"
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#12372A]/15 bg-white text-xs"
            >
              <option value="0">Any</option>
              <option value="4.5">4.5★ & up</option>
              <option value="4.8">4.8★ & up</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 rounded-2xl bg-white border border-[#12372A]/10 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#12372A]/10 p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#12372A]">
            No Matching Designs Found
          </h2>
          <p className="mt-2 text-sm text-[#222222]/70 max-w-md mx-auto">
            Try widening your PKR budget range or resetting filters to view all 48 interior concepts.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-semibold cursor-pointer"
          >
            Show All Designs
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((design) => (
              <DesignCard key={design.id} design={design} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-lg border border-[#12372A]/20 bg-white text-xs font-semibold text-[#12372A] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                      page === p
                        ? 'bg-[#12372A] text-[#FBF7EF]'
                        : 'bg-white border border-[#12372A]/15 text-[#12372A]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-lg border border-[#12372A]/20 bg-white text-xs font-semibold text-[#12372A] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
