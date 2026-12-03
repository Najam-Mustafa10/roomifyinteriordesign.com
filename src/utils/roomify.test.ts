import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_STYLE_OPTIONS,
  buildInteriorRedesignPrompt,
  calculateQuotationTotal,
  calculateRoomArea,
  estimateRedesignCostBreakdown,
  filterAndSortDesigns,
  formatPKR,
  getMilestoneProgress,
  matchDesignsForAI,
  paginateItems,
} from './roomify';
import type { Design } from '../types/roomify';

const sampleDesigns: Design[] = [
  {
    id: 'des-1',
    slug: 'modern-tv-wall',
    name: 'Modern TV Wall',
    categoryId: 'cat-tv-lounge',
    categoryName: 'TV Lounge',
    style: 'Modern',
    estimatedCost: 45000,
    designerFee: 5000,
    roomSize: 'Medium',
    recommendedDimensions: '12 x 14 ft',
    estimatedDuration: '10 Days',
    rating: 4.8,
    reviewCount: 24,
    popularity: 95,
    featured: true,
    imageUrl: '/src/assets/images/design_tv_lounge_1796233645555.jpg',
    galleryImages: [],
    description: 'Fluted walnut media wall with warm lighting.',
    materials: ['Walnut Veneer', 'Matte Paint'],
    furnitureSuggestions: ['Floating Console'],
    lightingSuggestions: ['Warm LED Strip'],
    colorPalette: [{ name: 'Cream', hex: '#FBF7EF' }],
    createdAt: '2026-10-01T00:00:00Z',
  },
  {
    id: 'des-2',
    slug: 'budget-entertainment-lounge',
    name: 'Budget Entertainment Lounge',
    categoryId: 'cat-tv-lounge',
    categoryName: 'TV Lounge',
    style: 'Minimalist',
    estimatedCost: 35000,
    designerFee: 3500,
    roomSize: 'Small',
    recommendedDimensions: '10 x 12 ft',
    estimatedDuration: '7 Days',
    rating: 4.6,
    reviewCount: 18,
    popularity: 88,
    featured: false,
    imageUrl: '/src/assets/images/design_tv_lounge_1796233645555.jpg',
    galleryImages: [],
    description: 'Compact budget TV lounge setup.',
    materials: ['Laminated MDF'],
    furnitureSuggestions: ['Compact Sofa'],
    lightingSuggestions: ['Floor Lamp'],
    colorPalette: [{ name: 'Sage', hex: '#ADBC9F' }],
    createdAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'des-3',
    slug: 'modern-emerald-living',
    name: 'Modern Emerald Living',
    categoryId: 'cat-living-room',
    categoryName: 'Living Room',
    style: 'Modern',
    estimatedCost: 85000,
    designerFee: 8000,
    roomSize: 'Large',
    recommendedDimensions: '16 x 20 ft',
    estimatedDuration: '18 Days',
    rating: 4.9,
    reviewCount: 41,
    popularity: 99,
    featured: true,
    imageUrl: '/src/assets/images/hero_emerald_living_1796233643815.jpg',
    galleryImages: [],
    description: 'Signature emerald velvet and walnut living space.',
    materials: ['Emerald Velvet', 'Solid Walnut'],
    furnitureSuggestions: ['L-Shaped Sofa'],
    lightingSuggestions: ['Brass Arc Lamp'],
    colorPalette: [{ name: 'Forest', hex: '#12372A' }],
    createdAt: '2026-09-15T00:00:00Z',
  },
];

test('formatPKR formats currency with thousand separators', () => {
  assert.equal(formatPKR(85000), 'PKR 85,000');
  assert.equal(formatPKR(0), 'PKR 0');
});

test('filterAndSortDesigns filters by category, budget tier, and sorts ascending', () => {
  const result = filterAndSortDesigns(sampleDesigns, {
    category: 'TV Lounge',
    budgetTier: '30k_50k',
    sortBy: 'price_asc',
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].name, 'Budget Entertainment Lounge');
  assert.equal(result[1].name, 'Modern TV Wall');
});

test('paginateItems bounds page and computes totalPages accurately', () => {
  const page1 = paginateItems(sampleDesigns, 1, 2);
  assert.equal(page1.items.length, 2);
  assert.equal(page1.totalPages, 2);
  const clamped = paginateItems(sampleDesigns, 99, 2);
  assert.equal(clamped.page, 2);
  assert.equal(clamped.items.length, 1);
});

test('calculateQuotationTotal sums non-negative line items accurately', () => {
  const total = calculateQuotationTotal({
    designFee: 10000,
    materialCost: 25000,
    furnitureCost: 30000,
    laborCost: 15000,
    additionalCharges: 5000,
  });
  assert.equal(total, 85000);
});

test('getMilestoneProgress returns mapped milestone percentage', () => {
  assert.equal(getMilestoneProgress('Booking Confirmed'), 10);
  assert.equal(getMilestoneProgress('Final Design Approval'), 50);
  assert.equal(getMilestoneProgress('Project Completed'), 100);
});

test('matchDesignsForAI prioritizes category, style, and within-budget catalog designs', () => {
  const matched = matchDesignsForAI(sampleDesigns, {
    category: 'TV Lounge',
    budgetPKR: 50000,
    style: 'Modern',
    limit: 2,
  });
  assert.equal(matched.length, 2);
  assert.equal(matched[0].id, 'des-1');
  assert.equal(matched[1].id, 'des-2');
});

test('matchDesignsForAI keeps same-category results ahead of out-of-category designs', () => {
  const matched = matchDesignsForAI(sampleDesigns, {
    category: 'Living Room',
    budgetPKR: 50000,
    style: 'Modern',
    limit: 2,
  });
  assert.equal(matched[0].categoryName, 'Living Room');
});

test('calculateRoomArea computes feet and meter area accurately', () => {
  const ftResult = calculateRoomArea(15, 12, 'ft');
  assert.equal(ftResult.area, 180);
  assert.equal(ftResult.unitLabel, 'sq. ft.');
  assert.equal(ftResult.sqFt, 180);

  const mResult = calculateRoomArea(5, 4, 'm');
  assert.equal(mResult.area, 20);
  assert.equal(mResult.unitLabel, 'sq. m');
  assert.ok(Math.abs(mResult.sqFt - 215.3) < 0.2);

  const invalidResult = calculateRoomArea(-5, 0, 'ft');
  assert.equal(invalidResult.area, 0);
  assert.equal(invalidResult.sqFt, 0);
});

test('AI_STYLE_OPTIONS includes all required interior styles', () => {
  const names = AI_STYLE_OPTIONS.map((s) => s.name);
  for (const required of ['Modern', 'Luxury', 'Minimalist', 'Scandinavian', 'Bohemian', 'Industrial', 'Traditional']) {
    assert.ok(names.includes(required), `Missing required style: ${required}`);
  }
});

test('buildInteriorRedesignPrompt preserves structural layout and blocks new doors/windows/mirrors', () => {
  const prompt = buildInteriorRedesignPrompt({
    roomCategory: 'TV Lounge',
    selectedStyle: 'Traditional',
    customerBudget: 85000,
    roomDimensions: '15 ft x 12 ft (180 sq. ft.), ceiling 10 ft',
    selectedColors: 'Deep Forest Green, Warm Cream, Gold',
    customRequirements: 'Keep wooden window frame and add cozy corner rug',
    preserveFurniture: true,
    variationTier: 'budget',
    architecturalLock: '- Windows/Doors/Ceiling observed: 1 left wooden door, 1 rear window, flat plaster ceiling',
    visionDecorHighlights: 'Sheer linen curtains on ceiling track; warm 2700K cove strip lighting',
  });

  assert.match(prompt, /Room Type: TV Lounge/);
  assert.match(prompt, /Interior Style To Apply Through Decor: Traditional/);
  assert.match(prompt, /PKR 85,000/);
  assert.match(prompt, /Keep existing main furniture pieces in place/);
  assert.match(prompt, /Budget-Friendly Decoration/);
  assert.match(prompt, /1 left wooden door, 1 rear window/);
  assert.match(prompt, /Sheer linen curtains on ceiling track/);
  assert.match(prompt, /preserve all existing walls, wall angles, corners, ceiling structure/i);
  assert.match(prompt, /NEVER add new doors, new windows, mirrors/i);
  assert.match(prompt, /Decorate the existing empty spaces and walls/i);
  assert.match(prompt, /no text overlays or watermarks/i);
});

test('estimateRedesignCostBreakdown sums 9 cost items and flags budget overages', () => {
  const budgetRun = estimateRedesignCostBreakdown({
    budgetPKR: 100000,
    roomCategory: 'Bedroom',
    variationTier: 'budget',
    matchedDesigns: sampleDesigns,
  });
  assert.equal(budgetRun.breakdown.length, 9);
  const budgetSum = budgetRun.breakdown.reduce((acc, row) => acc + row.estimatedCostPKR, 0);
  assert.equal(budgetRun.totalEstimatedPKR, budgetSum);
  assert.equal(budgetRun.exceedsBudget, false);

  const premiumRun = estimateRedesignCostBreakdown({
    budgetPKR: 100000,
    roomCategory: 'Living Room',
    variationTier: 'premium',
    matchedDesigns: sampleDesigns,
  });
  assert.equal(premiumRun.breakdown.length, 9);
  const premiumSum = premiumRun.breakdown.reduce((acc, row) => acc + row.estimatedCostPKR, 0);
  assert.equal(premiumRun.totalEstimatedPKR, premiumSum);
  assert.equal(premiumRun.exceedsBudget, true);
});


