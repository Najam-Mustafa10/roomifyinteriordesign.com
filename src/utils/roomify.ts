import type {
  BudgetRangeKey,
  Design,
  InteriorStyle,
  ProjectStage,
  QuotationCostBreakdown,
  RoomSize,
} from '../types/roomify';

export const PROJECT_MILESTONES: ReadonlyArray<{ stage: ProjectStage; progress: number }> = [
  { stage: 'Booking Confirmed', progress: 10 },
  { stage: 'Initial Consultation', progress: 20 },
  { stage: 'Design Planning', progress: 35 },
  { stage: 'Final Design Approval', progress: 50 },
  { stage: 'Material Selection', progress: 65 },
  { stage: 'Interior Work Started', progress: 75 },
  { stage: 'Final Finishing', progress: 90 },
  { stage: 'Project Completed', progress: 100 },
];

export const INTERIOR_STYLES: ReadonlyArray<InteriorStyle> = [
  'Modern',
  'Minimalist',
  'Luxury',
  'Classic',
  'Scandinavian',
  'Contemporary',
  'Traditional',
  'Industrial',
];

export const BUDGET_RANGES: ReadonlyArray<{
  key: BudgetRangeKey;
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'all', label: 'All Budgets', min: 0, max: Number.MAX_SAFE_INTEGER },
  { key: 'under_30k', label: 'Under PKR 30,000', min: 0, max: 29999 },
  { key: '30k_50k', label: 'PKR 30,000–50,000', min: 30000, max: 50000 },
  { key: '50k_100k', label: 'PKR 50,000–100,000', min: 50001, max: 100000 },
  { key: '100k_200k', label: 'PKR 100,000–200,000', min: 100001, max: 200000 },
  { key: 'above_200k', label: 'Above PKR 200,000', min: 200001, max: Number.MAX_SAFE_INTEGER },
];

export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-US')}`;
}

export function getMilestoneProgress(stage: ProjectStage): number {
  const found = PROJECT_MILESTONES.find((m) => m.stage === stage);
  return found ? found.progress : 10;
}

export function calculateQuotationTotal(breakdown: QuotationCostBreakdown): number {
  const values = [
    breakdown.designFee,
    breakdown.materialCost,
    breakdown.furnitureCost,
    breakdown.laborCost,
    breakdown.additionalCharges,
  ];
  return values.reduce((sum, val) => sum + (Number.isFinite(val) && val > 0 ? Math.round(val) : 0), 0);
}

export interface DesignFilterCriteria {
  search?: string;
  category?: string;
  style?: string;
  roomSize?: RoomSize | 'all';
  budgetTier?: BudgetRangeKey;
  minBudget?: number;
  maxBudget?: number;
  minRating?: number;
  sortBy?: 'popular' | 'newest' | 'price_asc' | 'price_desc';
}

export function filterAndSortDesigns(
  designs: ReadonlyArray<Design>,
  criteria: DesignFilterCriteria
): Design[] {
  const query = (criteria.search ?? '').trim().toLowerCase();
  const tier = BUDGET_RANGES.find((b) => b.key === (criteria.budgetTier ?? 'all'));

  const minPrice =
    typeof criteria.minBudget === 'number' && criteria.minBudget > 0
      ? criteria.minBudget
      : tier?.min ?? 0;
  const maxPrice =
    typeof criteria.maxBudget === 'number' && criteria.maxBudget > 0
      ? criteria.maxBudget
      : tier?.max ?? Number.MAX_SAFE_INTEGER;

  const filtered = designs.filter((design) => {
    if (query) {
      const hay = `${design.name} ${design.categoryName} ${design.style} ${design.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (criteria.category && criteria.category !== 'all') {
      const target = criteria.category.toLowerCase();
      if (
        design.categoryId.toLowerCase() !== target &&
        design.categoryName.toLowerCase() !== target
      ) {
        return false;
      }
    }
    if (criteria.style && criteria.style !== 'all') {
      if (design.style.toLowerCase() !== criteria.style.toLowerCase()) return false;
    }
    if (criteria.roomSize && criteria.roomSize !== 'all') {
      if (design.roomSize !== criteria.roomSize) return false;
    }
    if (design.estimatedCost < minPrice || design.estimatedCost > maxPrice) {
      return false;
    }
    if (typeof criteria.minRating === 'number' && criteria.minRating > 0) {
      if (design.rating < criteria.minRating) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (criteria.sortBy) {
    case 'price_asc':
      sorted.sort((a, b) => a.estimatedCost - b.estimatedCost);
      break;
    case 'price_desc':
      sorted.sort((a, b) => b.estimatedCost - a.estimatedCost);
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'popular':
    default:
      sorted.sort((a, b) => b.popularity - a.popularity || b.rating - a.rating);
      break;
  }
  return sorted;
}

export function paginateItems<T>(
  items: ReadonlyArray<T>,
  page: number,
  perPage: number
): { items: T[]; page: number; totalPages: number; total: number } {
  const safePerPage = Math.max(1, perPage);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safePerPage));
  const safePage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const start = (safePage - 1) * safePerPage;
  return {
    items: items.slice(start, start + safePerPage),
    page: safePage,
    totalPages,
    total,
  };
}

export function matchDesignsForAI(
  designs: ReadonlyArray<Design>,
  params: { category: string; budgetPKR: number; style?: string; limit?: number }
): Design[] {
  const limit = params.limit ?? 3;
  const targetCategory = params.category.trim().toLowerCase();
  const targetStyle = (params.style ?? '').trim().toLowerCase();
  const budget = Math.max(10000, params.budgetPKR || 50000);

  const scored = designs.map((d) => {
    let score = 0;
    const catMatch =
      d.categoryName.toLowerCase() === targetCategory ||
      d.categoryId.toLowerCase() === targetCategory;
    if (catMatch) score += 200;
    if (targetStyle && d.style.toLowerCase() === targetStyle) score += 30;
    if (d.estimatedCost <= budget) {
      score += 45;
      const proximity = 1 - Math.abs(budget - d.estimatedCost) / budget;
      score += Math.max(0, Math.round(proximity * 25));
    } else {
      const overageRatio = (d.estimatedCost - budget) / budget;
      score -= Math.min(40, Math.round(overageRatio * 40));
    }
    score += Math.round(d.rating * 3);
    return { design: d, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.design);
}
