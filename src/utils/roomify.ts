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

export type RedesignVariationTier = 'budget' | 'standard' | 'premium';

export const AI_ROOM_CATEGORIES: ReadonlyArray<string> = [
  'Bedroom',
  'Living Room',
  'TV Lounge',
  'Kitchen',
  'Gaming Room',
  'Bathroom',
  'Dining Room',
  'Drawing Room',
  'Home Office',
  'Study Room',
  'Kids Room',
];

export const AI_STYLE_OPTIONS: ReadonlyArray<{
  name: string;
  subtitle: string;
  imageUrl: string;
}> = [
  {
    name: 'Modern',
    subtitle: 'Clean timber lines & warm ambient glow',
    imageUrl: '/src/assets/images/hero_emerald_living_1796233643815.jpg',
  },
  {
    name: 'Luxury',
    subtitle: 'Marble surfaces, brass trims & velvet seating',
    imageUrl: '/src/assets/images/hero_emerald_living_1796233643815.jpg',
  },
  {
    name: 'Minimalist',
    subtitle: 'Calm uncluttered walls & open floor flow',
    imageUrl: '/src/assets/images/design_scandinavian_bedroom_1796233642787.jpg',
  },
  {
    name: 'Scandinavian',
    subtitle: 'Light oak finishes, soft fabrics & daylight',
    imageUrl: '/src/assets/images/design_scandinavian_bedroom_1796233642787.jpg',
  },
  {
    name: 'Bohemian',
    subtitle: 'Woven textiles, greenery, rattan & warm textures',
    imageUrl: '/src/assets/images/design_tv_lounge_1796233645555.jpg',
  },
  {
    name: 'Industrial',
    subtitle: 'Matte black steel, brick warmth & walnut',
    imageUrl: '/src/assets/images/design_home_office_1796233645013.jpg',
  },
  {
    name: 'Traditional',
    subtitle: 'Carved Sheesham wood, warm brass & classic craft',
    imageUrl: '/src/assets/images/design_modular_kitchen_1796233645060.jpg',
  },
  {
    name: 'Classic',
    subtitle: 'Wainscoting panels & timeless symmetry',
    imageUrl: '/src/assets/images/design_modular_kitchen_1796233645060.jpg',
  },
  {
    name: 'Contemporary',
    subtitle: 'Layered textures & tailored neutral tones',
    imageUrl: '/src/assets/images/design_tv_lounge_1796233645555.jpg',
  },
  {
    name: 'AI Recommended',
    subtitle: 'Tailored to your room lighting & budget',
    imageUrl: '/src/assets/images/design_outdoor_bath_1796233645573.jpg',
  },
];

export function calculateRoomArea(
  length: number,
  width: number,
  unit: 'ft' | 'm'
): { area: number; unitLabel: string; sqFt: number } {
  const safeL = Number.isFinite(length) && length > 0 ? length : 0;
  const safeW = Number.isFinite(width) && width > 0 ? width : 0;
  const rawArea = Math.round(safeL * safeW * 100) / 100;
  const sqFt = unit === 'm' ? Math.round(rawArea * 10.7639 * 10) / 10 : Math.round(rawArea * 10) / 10;
  return {
    area: rawArea,
    unitLabel: unit === 'm' ? 'sq. m' : 'sq. ft.',
    sqFt,
  };
}

export function buildInteriorRedesignPrompt(params: {
  roomCategory: string;
  selectedStyle: string;
  customerBudget: number;
  roomDimensions: string;
  selectedColors: string;
  customRequirements: string;
  preserveFurniture: boolean;
  variationTier?: RedesignVariationTier;
  visionDecorHighlights?: string;
  architecturalLock?: string;
}): string {
  const tierGuidance =
    params.variationTier === 'budget'
      ? 'Variation Tier: Budget-Friendly Decoration — focus on tasteful wall paint refresh, cushion/throw updates, affordable rugs, warm lamps, framed wall art, and plants while reusing existing primary furniture.'
      : params.variationTier === 'premium'
        ? 'Variation Tier: Premium Decoration — apply curated designer furniture in empty spaces, bespoke decorative wall panels on existing flat walls, layered warm lighting, plush rugs, and refined drapery on existing windows only.'
        : 'Variation Tier: Standard Decoration — apply balanced furniture additions, subtle wall art/paneling, warm lighting, rugs, cushions, and indoor plants tailored to the existing space.';

  const archLockBlock = params.architecturalLock
    ? `\nExact Original Room Geometry & Openings To Keep Identical:\n${params.architecturalLock}\n`
    : '';

  const visionLine = params.visionDecorHighlights
    ? `\nDecor Additions Tailored To Empty Spaces In This Photo:\n${params.visionDecorHighlights}\n`
    : '';

  const furnitureRule = params.preserveFurniture
    ? 'Keep existing main furniture pieces in place and refresh/complement them with matching cushions, throws, rugs, side tables, plants, and artwork in surrounding open spaces.'
    : 'You may update or place sofas, chairs, coffee/side tables, rugs, and movable furniture neatly within the existing floor area without blocking any door, window, or walkway.';

  return `EDIT THIS EXACT ORIGINAL ROOM PHOTOGRAPH IN PLACE. Use the uploaded room photo as the strict visual and structural reference. Do NOT regenerate a different room.

CRITICAL PRESERVATION RULES (MUST NOT VIOLATE):
1. Keep the exact original room 100% intact: preserve all existing walls, wall angles, corners, ceiling structure, floor layout, room proportions, and exact camera angle/perspective.
2. Preserve every existing door, window, archway, beam, and architectural opening in its exact original position, shape, and count.
3. NEVER add new doors, new windows, mirrors, skylights, glass partitions, alcoves, staircases, or extra architectural features that do not exist in the original photo.
4. NEVER remove, move, replace, or break existing walls or alter the room layout.
5. Decorate the existing empty spaces and walls — do NOT rebuild or remodel the architecture of the room.
${archLockBlock}
ALLOWED INTERIOR DECORATION IMPROVEMENTS ONLY:
- Room Type: ${params.roomCategory}
- Interior Style To Apply Through Decor: ${params.selectedStyle}
- Budget Guidance: PKR ${Math.round(params.customerBudget).toLocaleString('en-US')} (keep elements practical and realistic for Pakistan)
- Room Scale Reference: ${params.roomDimensions || 'Match exact scale visible in the uploaded photo'}
- Palette Accents: ${params.selectedColors || 'Balanced warm neutral tones'}
- Furniture Rule: ${furnitureRule}
- Allowed Additions & Updates:
  * Sofa, accent chairs, coffee/side tables, rugs, and movable furniture fitted into existing open floor zones.
  * Wall decoration, framed artwork, decorative wall molding/panels, or slatted wood accents applied cleanly onto existing blank wall surfaces (without changing wall positions).
  * Suitable wall color/paint refresh on existing walls while preserving trim, doors, and window frames.
  * Curtains or blinds ONLY over windows that already exist in the original photo (never place curtains over blank walls), plus cushions, indoor plants, lamps, warm lighting, and tasteful accessories.
- Customer Decor Notes: ${params.customRequirements || 'Tasteful, cohesive decoration of empty spaces and walls'}
- ${tierGuidance}
${visionLine}
PHOTOREALISTIC CONSISTENCY:
The final image must unmistakably look like a realistic interior decoration of the SAME original room photographed from the exact same spot, matching original daylight direction and natural shadows. No mirrors, no added windows or doors, no architectural remodeling, no distorted furniture, no text overlays or watermarks.`;
}

export function estimateRedesignCostBreakdown(params: {
  budgetPKR: number;
  roomCategory: string;
  variationTier: RedesignVariationTier;
  matchedDesigns?: ReadonlyArray<Design>;
}): {
  breakdown: { item: string; estimatedCostPKR: number }[];
  totalEstimatedPKR: number;
  exceedsBudget: boolean;
} {
  const targetBudget = Math.max(15000, Math.round(params.budgetPKR || 50000));
  const multiplier =
    params.variationTier === 'budget' ? 0.85 : params.variationTier === 'premium' ? 1.25 : 1.0;

  const avgCatalogFee =
    params.matchedDesigns && params.matchedDesigns.length > 0
      ? Math.round(
          params.matchedDesigns.reduce((s, d) => s + (d.designerFee || 5000), 0) /
            params.matchedDesigns.length
        )
      : Math.round(Math.min(18000, Math.max(3500, targetBudget * 0.1)));

  const base = Math.round(targetBudget * multiplier);
  const paint = Math.round(base * 0.12);
  const furniture = Math.round(base * 0.28);
  const lighting = Math.round(base * 0.1);
  const curtains = Math.round(base * 0.08);
  const flooring = Math.round(base * 0.11);
  const decor = Math.round(base * 0.08);
  const materials = Math.round(base * 0.1);
  const labor = Math.round(base * 0.08);
  const consultation = Math.max(3000, Math.min(25000, Math.round(avgCatalogFee * multiplier)));

  const breakdown = [
    { item: 'Wall Paint Cost', estimatedCostPKR: paint },
    { item: `${params.roomCategory} Furniture Cost`, estimatedCostPKR: furniture },
    { item: 'Lighting Cost', estimatedCostPKR: lighting },
    { item: 'Curtains & Blinds Cost', estimatedCostPKR: curtains },
    { item: 'Flooring & Rugs Cost', estimatedCostPKR: flooring },
    { item: 'Decorative Accessories', estimatedCostPKR: decor },
    { item: 'Materials & Wall Panels', estimatedCostPKR: materials },
    { item: 'Labor & Installation Cost', estimatedCostPKR: labor },
    { item: 'Designer Consultation Charges', estimatedCostPKR: consultation },
  ];

  const totalEstimatedPKR = breakdown.reduce((sum, r) => sum + r.estimatedCostPKR, 0);
  return {
    breakdown,
    totalEstimatedPKR,
    exceedsBudget: totalEstimatedPKR > targetBudget,
  };
}

