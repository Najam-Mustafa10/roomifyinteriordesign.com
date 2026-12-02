import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import type { AIRecommendationResult, Design } from '../src/types/roomify';
import { formatPKR, matchDesignsForAI } from '../src/utils/roomify';

const aiRateMap = new Map<string, { count: number; resetAt: number }>();
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function checkAiRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = aiRateMap.get(key);
  if (!entry || entry.resetAt < now) {
    aiRateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

export function validateRoomImageDataUrl(dataUrl?: string): {
  valid: boolean;
  mimeType?: string;
  base64Data?: string;
  error?: string;
} {
  if (!dataUrl) return { valid: true };
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    return { valid: false, error: 'Unsupported image format. Please upload JPG, PNG, or WebP.' };
  }
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { valid: false, error: 'Only JPG, JPEG, PNG, and WebP room images are allowed.' };
  }
  const base64Data = match[2];
  const byteLength = Math.floor((base64Data.length * 3) / 4);
  if (byteLength > MAX_IMAGE_BYTES) {
    return { valid: false, error: 'Uploaded room photo exceeds the 5 MB limit.' };
  }
  return { valid: true, mimeType, base64Data };
}

export interface AIAnalyzeInput {
  userId?: string;
  roomCategory: string;
  budgetPKR: number;
  roomSize: string;
  preferredStyle: string;
  preferredColors: string;
  requirements: string;
  imageDataUrl?: string;
  consentGiven: boolean;
  designs: Design[];
}

function buildFallbackCostBreakdown(budget: number, category: string) {
  const safeBudget = Math.max(20000, Math.round(budget || 50000));
  const paint = Math.round(safeBudget * 0.16);
  const feature = Math.round(safeBudget * 0.30);
  const lighting = Math.round(safeBudget * 0.12);
  const furniture = Math.round(safeBudget * 0.24);
  const decor = Math.round(safeBudget * 0.10);
  const consult = safeBudget - (paint + feature + lighting + furniture + decor);
  return [
    { item: 'Wall Paint & Primer', estimatedCostPKR: paint },
    { item: `${category} Feature Wall / Paneling`, estimatedCostPKR: feature },
    { item: 'Warm Lighting & Fixtures', estimatedCostPKR: lighting },
    { item: 'Furniture Refurbishment / Units', estimatedCostPKR: furniture },
    { item: 'Decorative Accessories & Rugs', estimatedCostPKR: decor },
    { item: 'Designer Consultation', estimatedCostPKR: Math.max(2000, consult) },
  ];
}

function buildDatabaseFallbackRecommendation(
  input: AIAnalyzeInput,
  matchedDesigns: Design[],
  reason: string
): AIRecommendationResult {
  const costBreakdown = buildFallbackCostBreakdown(input.budgetPKR, input.roomCategory);
  const totalEstimatedPKR = costBreakdown.reduce((s, item) => s + item.estimatedCostPKR, 0);

  return {
    id: `ai-${crypto.randomUUID().slice(0, 8)}`,
    userId: input.userId,
    roomCategory: input.roomCategory,
    budgetPKR: input.budgetPKR,
    roomSize: input.roomSize || 'Medium',
    preferredStyle: input.preferredStyle || 'Modern',
    preferredColors: input.preferredColors || 'Cream, Forest Green & Warm Wood',
    requirements: input.requirements,
    hasUploadedPhoto: Boolean(input.imageDataUrl),
    uploadedPhotoPreview: input.imageDataUrl,
    source: 'database-fallback',
    summary: `Catalog-matched ${input.preferredStyle || 'Modern'} ${input.roomCategory} plan tailored around ${formatPKR(input.budgetPKR)}. (${reason})`,
    roomAnalysis: `Prepared from the Roomify catalog for a ${input.roomSize || 'Medium'} ${input.roomCategory} in ${input.preferredStyle || 'Modern'} style with preference for ${input.preferredColors || 'warm neutral tones'}.`,
    recommendedStyle: input.preferredStyle || 'Modern',
    wallColors: [
      { name: 'Warm Cream Plaster', hex: '#FBF7EF' },
      { name: 'Muted Sage Accent', hex: '#ADBC9F' },
      { name: 'Forest Depth Trim', hex: '#12372A' },
    ],
    furnitureSuggestions: [
      'Anchor the primary wall with a clean-lined centerpiece unit or sofa leaving 30–36 inches of walkway clearance.',
      'Use elevated timber legs on seating and floating media consoles to keep floor area open.',
    ],
    lightingSuggestions: [
      'Layer warm 2700K–3000K indirect cove or floor lighting with a glare-free ceiling ambient fixture.',
      'Highlight textured wood or artwork using focused warm spot illumination.',
    ],
    spaceSavingIdeas: [
      'Mount floating shelves and wall sconces instead of bulky floor nightstands or cabinets.',
      'Conceal television and workspace wiring inside slim wall channels.',
    ],
    lowCostDecorIdeas: [
      'Refresh an accent wall with matte emulsion paint and add framed botanical prints.',
      'Introduce indoor potted foliage and woven textured cushions for warmth.',
    ],
    costBreakdown,
    totalEstimatedPKR,
    estimatedDuration: input.budgetPKR > 100000 ? '16–22 Days' : '8–12 Days',
    recommendedSpecialization: `${input.roomCategory} & ${input.preferredStyle || 'Modern'} Interiors`,
    safetyNotice:
      'Estimates are approximate and require on-site professional confirmation. Do not attempt structural wall changes, electrical rewiring, or gas line modifications without certified professionals.',
    matchedDesigns,
    createdAt: new Date().toISOString(),
  };
}

export async function generateRoomifyAIRecommendation(
  input: AIAnalyzeInput
): Promise<AIRecommendationResult> {
  const matchedDesigns = matchDesignsForAI(input.designs, {
    category: input.roomCategory,
    budgetPKR: input.budgetPKR,
    style: input.preferredStyle,
    limit: 3,
  });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return buildDatabaseFallbackRecommendation(
      input,
      matchedDesigns,
      'Database-based matching active'
    );
  }

  const parsedImage = validateRoomImageDataUrl(input.imageDataUrl);
  if (!parsedImage.valid) {
    throw new Error(parsedImage.error);
  }

  if (parsedImage.base64Data && !input.consentGiven) {
    throw new Error('Customer consent is required before sending room photographs to Roomify AI.');
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const catalogSnippet = matchedDesigns
      .map(
        (d) =>
          `- ${d.name} (${d.categoryName}, ${d.style}, Estimated Cost: ${formatPKR(d.estimatedCost)}, Duration: ${d.estimatedDuration})`
      )
      .join('\n');

    const promptText = `You are Roomify AI, an interior design advisor serving homeowners in Sahiwal, Punjab, Pakistan.
Analyze the customer's room request${parsedImage.base64Data ? ' and uploaded room photograph' : ''} and provide practical, attractive, budget-aware interior recommendations in Pakistani Rupees (PKR).

Customer Inputs:
- Room Category: ${input.roomCategory}
- Target Budget: ${formatPKR(input.budgetPKR)}
- Room Size: ${input.roomSize || 'Medium'}
- Preferred Style: ${input.preferredStyle || 'Modern'}
- Preferred Colors: ${input.preferredColors || 'Flexible'}
- Additional Requirements: ${input.requirements || 'None specified'}

Real matching designs from the Roomify catalog (reference ONLY these real names when mentioning catalog options):
${catalogSnippet}

Important Safety & Honesty Rules:
- Never suggest unsafe structural wall demolitions, electrical rewiring, or gas modifications; state that qualified professionals must evaluate those.
- Keep the cost breakdown realistic and close to the customer's target budget in PKR.
- Make recommendations practical for Sahiwal climate, dust control, and local craftsmanship.`;

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (parsedImage.base64Data && parsedImage.mimeType) {
      parts.push({
        inlineData: {
          mimeType: parsedImage.mimeType,
          data: parsedImage.base64Data,
        },
      });
    }
    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'You are Roomify AI, an expert residential interior designer in Pakistan. Return clean structured JSON matching the schema. Keep estimates approximate and constructive.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            roomAnalysis: { type: Type.STRING },
            recommendedStyle: { type: Type.STRING },
            wallColors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  hex: { type: Type.STRING },
                },
                required: ['name', 'hex'],
              },
            },
            furnitureSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            lightingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            spaceSavingIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
            lowCostDecorIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
            costBreakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  item: { type: Type.STRING },
                  estimatedCostPKR: { type: Type.NUMBER },
                },
                required: ['item', 'estimatedCostPKR'],
              },
            },
            estimatedDuration: { type: Type.STRING },
            recommendedSpecialization: { type: Type.STRING },
          },
          required: [
            'summary',
            'roomAnalysis',
            'recommendedStyle',
            'wallColors',
            'furnitureSuggestions',
            'lightingSuggestions',
            'spaceSavingIdeas',
            'lowCostDecorIdeas',
            'costBreakdown',
            'estimatedDuration',
            'recommendedSpecialization',
          ],
        },
      },
    });

    const rawJson = (response.text ?? '').trim();
    const parsed = JSON.parse(rawJson) as {
      summary: string;
      roomAnalysis: string;
      recommendedStyle: string;
      wallColors: { name: string; hex: string }[];
      furnitureSuggestions: string[];
      lightingSuggestions: string[];
      spaceSavingIdeas: string[];
      lowCostDecorIdeas: string[];
      costBreakdown: { item: string; estimatedCostPKR: number }[];
      estimatedDuration: string;
      recommendedSpecialization: string;
    };

    const safeBreakdown =
      Array.isArray(parsed.costBreakdown) && parsed.costBreakdown.length > 0
        ? parsed.costBreakdown.map((c) => ({
            item: String(c.item || 'Design Item'),
            estimatedCostPKR: Math.max(0, Math.round(Number(c.estimatedCostPKR) || 0)),
          }))
        : buildFallbackCostBreakdown(input.budgetPKR, input.roomCategory);

    const totalEstimatedPKR = safeBreakdown.reduce((s, item) => s + item.estimatedCostPKR, 0);

    return {
      id: `ai-${crypto.randomUUID().slice(0, 8)}`,
      userId: input.userId,
      roomCategory: input.roomCategory,
      budgetPKR: input.budgetPKR,
      roomSize: input.roomSize || 'Medium',
      preferredStyle: input.preferredStyle || 'Modern',
      preferredColors: input.preferredColors || 'Balanced Neutrals',
      requirements: input.requirements,
      hasUploadedPhoto: Boolean(input.imageDataUrl),
      uploadedPhotoPreview: input.imageDataUrl,
      source: 'gemini-ai',
      summary: parsed.summary || 'Personalized Roomify AI design recommendation.',
      roomAnalysis: parsed.roomAnalysis || 'Analyzed room dimensions, light balance, and layout potential.',
      recommendedStyle: parsed.recommendedStyle || input.preferredStyle || 'Modern',
      wallColors:
        Array.isArray(parsed.wallColors) && parsed.wallColors.length > 0
          ? parsed.wallColors.slice(0, 4)
          : [
              { name: 'Cream Plaster', hex: '#FBF7EF' },
              { name: 'Sage Mist', hex: '#ADBC9F' },
              { name: 'Forest Green', hex: '#12372A' },
            ],
      furnitureSuggestions: parsed.furnitureSuggestions ?? [],
      lightingSuggestions: parsed.lightingSuggestions ?? [],
      spaceSavingIdeas: parsed.spaceSavingIdeas ?? [],
      lowCostDecorIdeas: parsed.lowCostDecorIdeas ?? [],
      costBreakdown: safeBreakdown,
      totalEstimatedPKR,
      estimatedDuration: parsed.estimatedDuration || '10–14 Days',
      recommendedSpecialization:
        parsed.recommendedSpecialization || `${input.roomCategory} Interior Design`,
      safetyNotice:
        'AI estimates are approximate and require on-site designer verification. Structural, electrical, and gas modifications must only be evaluated by qualified licensed engineers.',
      matchedDesigns,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Gemini AI fallback triggered:', err instanceof Error ? err.message : err);
    return buildDatabaseFallbackRecommendation(
      input,
      matchedDesigns,
      'AI service unavailable — showing database catalog match'
    );
  }
}
