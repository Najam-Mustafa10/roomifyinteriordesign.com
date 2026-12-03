import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AIGeneratedDesign,
  AIRecommendationResult,
  Design,
  PollinationsRoomAnalysis,
} from '../src/types/roomify';
import {
  buildInteriorRedesignPrompt,
  calculateRoomArea,
  estimateRedesignCostBreakdown,
  formatPKR,
  matchDesignsForAI,
  type RedesignVariationTier,
} from '../src/utils/roomify';

const aiRateMap = new Map<string, { count: number; resetAt: number }>();
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const AI_STORAGE_DIR = path.resolve(process.cwd(), 'storage', 'ai_designs');
const POLLINATIONS_CHAT_URL = 'https://gen.pollinations.ai/v1/chat/completions';
const POLLINATIONS_IMAGE_EDIT_URL = 'https://gen.pollinations.ai/v1/images/edits';

const POLLINATIONS_VISION_MODELS = [
  'openai/gpt-6-luna',
  'x-ai/grok-4.20',
  'openai/gpt-5.4-nano',
] as const;

const POLLINATIONS_EDIT_MODELS: Array<{
  model: string;
  provider: AIGeneratedDesign['provider'];
}> = [
  { model: 'black-forest-labs/flux.1-kontext-pro', provider: 'pollinations-kontext' },
  { model: 'microsoft/mai-image-2.7-flash', provider: 'pollinations-mai' },
  { model: 'microsoft/mai-image-2.7', provider: 'pollinations-mai' },
  { model: 'black-forest-labs/flux.2-klein-4b', provider: 'pollinations-klein' },
];

export class AiProviderError extends Error {
  statusCode: number;
  code: string;
  constructor(message: string, statusCode = 500, code = 'AI_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getSafeAiRecordDir(designId: string): string {
  if (!/^aigen-[a-zA-Z0-9-]+$/.test(designId)) {
    throw new AiProviderError('Invalid AI design identifier.', 400, 'INVALID_ID');
  }
  const resolved = path.resolve(AI_STORAGE_DIR, designId);
  if (!resolved.startsWith(AI_STORAGE_DIR + path.sep)) {
    throw new AiProviderError('Invalid storage path.', 400, 'INVALID_PATH');
  }
  return resolved;
}

export function saveProtectedAiImage(
  designId: string,
  kind: 'original' | 'generated',
  mimeType: string,
  buffer: Buffer
): void {
  const dir = getSafeAiRecordDir(designId);
  fs.mkdirSync(dir, { recursive: true });
  const ext =
    mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png';
  const filePath = path.resolve(dir, `${kind}.${ext}`);
  if (!filePath.startsWith(dir + path.sep)) {
    throw new AiProviderError('Invalid image filename.', 400, 'INVALID_PATH');
  }
  fs.writeFileSync(filePath, buffer);
}

export function readProtectedAiImage(
  designId: string,
  kind: 'original' | 'generated'
): { buffer: Buffer; mimeType: string } | null {
  let dir: string;
  try {
    dir = getSafeAiRecordDir(designId);
  } catch {
    return null;
  }
  if (!fs.existsSync(dir)) return null;
  const candidates: Array<{ ext: string; mimeType: string }> = [
    { ext: 'png', mimeType: 'image/png' },
    { ext: 'jpg', mimeType: 'image/jpeg' },
    { ext: 'webp', mimeType: 'image/webp' },
  ];
  for (const c of candidates) {
    const filePath = path.resolve(dir, `${kind}.${c.ext}`);
    if (filePath.startsWith(dir + path.sep) && fs.existsSync(filePath)) {
      return { buffer: fs.readFileSync(filePath), mimeType: c.mimeType };
    }
  }
  return null;
}

export function deleteProtectedAiImages(designId: string): void {
  try {
    const dir = getSafeAiRecordDir(designId);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  } catch {
    // ignore cleanup failures
  }
}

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

function getPollinationsApiKey(): string | null {
  const key = process.env.POLLINATIONS_API_KEY?.trim();
  if (!key || key === 'MY_POLLINATIONS_API_KEY' || key === 'YOUR_NEW_SECRET_KEY') {
    return null;
  }
  return key;
}

function extractJsonObject<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Malformed JSON response from Pollinations model.');
  }
}

function parsePollinationsHttpError(
  status: number,
  rawBody: string,
  contextLabel: string
): AiProviderError {
  let errMsg = '';
  let errCode = '';
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { message?: string; code?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === 'string') {
      errMsg = parsed.error;
    } else if (parsed.error) {
      errMsg = parsed.error.message || '';
      errCode = parsed.error.code || '';
    } else if (parsed.message) {
      errMsg = parsed.message;
    }
  } catch {
    errMsg = '';
  }

  if (status === 401) {
    return new AiProviderError(
      'Pollinations API key was rejected (invalid key). Please verify POLLINATIONS_API_KEY in Settings > Secrets or your backend .env file.',
      401,
      'INVALID_API_KEY'
    );
  }
  if (status === 402) {
    return new AiProviderError(
      errMsg ||
        'Pollinations API key has insufficient Pollen balance or budget exhausted. Please check enter.pollinations.ai.',
      402,
      'INSUFFICIENT_CREDITS'
    );
  }
  if (status === 403) {
    return new AiProviderError(
      errMsg || 'This Pollinations API key does not have permission for the requested model.',
      403,
      'FORBIDDEN'
    );
  }
  if (status === 429) {
    return new AiProviderError(
      'Pollinations rate limit reached. Please wait a moment and try again.',
      429,
      'RATE_LIMIT'
    );
  }
  if (status === 400) {
    return new AiProviderError(
      errMsg
        ? `Pollinations rejected the ${contextLabel} request: ${errMsg}`
        : `Pollinations could not process this room photo for ${contextLabel}. Please try a clear JPG, PNG, or WebP photograph.`,
      400,
      errCode || 'INVALID_REQUEST'
    );
  }
  return new AiProviderError(
    errMsg || `Pollinations ${contextLabel} failed (${status}). Please try again shortly.`,
    502,
    errCode || 'PROVIDER_FAILURE'
  );
}

async function callPollinationsVisionJson<T>(params: {
  apiKey: string;
  systemPrompt: string;
  userPrompt: string;
  imageDataUrl?: string;
}): Promise<{ data: T; model: string }> {
  let lastError: AiProviderError | null = null;

  for (let i = 0; i < POLLINATIONS_VISION_MODELS.length; i += 1) {
    const model = POLLINATIONS_VISION_MODELS[i];
    const userContent: Array<
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string; detail: 'high' | 'auto' } }
    > = [];

    if (params.imageDataUrl) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: params.imageDataUrl,
          detail: 'high',
        },
      });
    }
    userContent.push({ type: 'text', text: params.userPrompt });

    let response: globalThis.Response;
    try {
      response = await fetch(POLLINATIONS_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.25,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
        lastError = new AiProviderError(
          'Pollinations room analysis timed out. Please retry with a smaller room photo.',
          504,
          'API_TIMEOUT'
        );
      } else {
        lastError = new AiProviderError(
          'Unable to connect to Pollinations AI service. Please check your internet connection and retry.',
          502,
          'NETWORK_ERROR'
        );
      }
      if (i < POLLINATIONS_VISION_MODELS.length - 1) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw lastError;
    }

    const rawBody = await response.text();
    if (!response.ok) {
      const mapped = parsePollinationsHttpError(response.status, rawBody, 'room analysis');
      lastError = mapped;
      // Do not retry auth or credit errors; retry only model/transient errors
      if (
        (response.status === 403 || response.status === 404 || response.status === 429 || response.status >= 500) &&
        i < POLLINATIONS_VISION_MODELS.length - 1
      ) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw mapped;
    }

    try {
      const payload = JSON.parse(rawBody) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = payload.choices?.[0]?.message?.content;
      if (!text || !text.trim()) {
        throw new Error('Empty vision response');
      }
      const parsed = extractJsonObject<T>(text);
      return { data: parsed, model };
    } catch {
      lastError = new AiProviderError(
        'Pollinations returned an unreadable analysis format. Please try again.',
        502,
        'MALFORMED_ANALYSIS'
      );
      if (i < POLLINATIONS_VISION_MODELS.length - 1) {
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new AiProviderError('Pollinations room analysis failed.', 502, 'AI_ERROR');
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

  const pollinationsKey = getPollinationsApiKey();
  if (!pollinationsKey) {
    return buildDatabaseFallbackRecommendation(
      input,
      matchedDesigns,
      'Catalog matching mode — add POLLINATIONS_API_KEY for live Pollinations AI advice'
    );
  }

  const parsedImage = validateRoomImageDataUrl(input.imageDataUrl);
  if (!parsedImage.valid) {
    throw new AiProviderError(parsedImage.error || 'Invalid room photograph.', 400, 'INVALID_IMAGE');
  }

  if (parsedImage.base64Data && !input.consentGiven) {
    throw new AiProviderError(
      'Please confirm permission to process your uploaded room photograph with Pollinations AI.',
      400,
      'CONSENT_REQUIRED'
    );
  }

  try {
    const catalogSnippet = matchedDesigns
      .map(
        (d) =>
          `- ${d.name} (${d.categoryName}, ${d.style}, Estimated Cost: ${formatPKR(d.estimatedCost)}, Duration: ${d.estimatedDuration})`
      )
      .join('\n');

    const userPrompt = `You are Roomify AI, an interior design advisor serving homeowners in Sahiwal, Punjab, Pakistan.
Analyze the customer's room request${parsedImage.base64Data ? ' and uploaded room photograph' : ''} and return ONLY a JSON object with these exact keys:
{
  "summary": "concise executive summary string",
  "roomAnalysis": "layout, light, and space analysis string",
  "recommendedStyle": "style string",
  "wallColors": [{"name": "string", "hex": "#RRGGBB"}],
  "furnitureSuggestions": ["string"],
  "lightingSuggestions": ["string"],
  "spaceSavingIdeas": ["string"],
  "lowCostDecorIdeas": ["string"],
  "costBreakdown": [{"item": "string", "estimatedCostPKR": number}],
  "estimatedDuration": "string",
  "recommendedSpecialization": "string"
}

Customer Inputs:
- Room Category: ${input.roomCategory}
- Target Budget: ${formatPKR(input.budgetPKR)}
- Room Size: ${input.roomSize || 'Medium'}
- Preferred Style: ${input.preferredStyle || 'Modern'}
- Preferred Colors: ${input.preferredColors || 'Flexible'}
- Additional Requirements: ${input.requirements || 'None specified'}

Real matching designs from the Roomify catalog (reference ONLY these real names when mentioning catalog options):
${catalogSnippet}

Rules:
- Never suggest unsafe structural wall demolitions, electrical rewiring, or gas modifications; state qualified professionals must evaluate those.
- Keep costBreakdown realistic and close to ${formatPKR(input.budgetPKR)}.`;

    const { data: parsed } = await callPollinationsVisionJson<{
      summary?: string;
      roomAnalysis?: string;
      recommendedStyle?: string;
      wallColors?: { name: string; hex: string }[];
      furnitureSuggestions?: string[];
      lightingSuggestions?: string[];
      spaceSavingIdeas?: string[];
      lowCostDecorIdeas?: string[];
      costBreakdown?: { item: string; estimatedCostPKR: number }[];
      estimatedDuration?: string;
      recommendedSpecialization?: string;
    }>({
      apiKey: pollinationsKey,
      systemPrompt:
        'You are Roomify AI, an expert residential interior designer in Pakistan. Output strictly valid JSON matching the requested schema.',
      userPrompt,
      imageDataUrl: parsedImage.base64Data ? input.imageDataUrl : undefined,
    });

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
      source: 'pollinations-ai',
      summary: parsed.summary || 'Personalized Roomify Pollinations AI design recommendation.',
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
      furnitureSuggestions: Array.isArray(parsed.furnitureSuggestions) ? parsed.furnitureSuggestions : [],
      lightingSuggestions: Array.isArray(parsed.lightingSuggestions) ? parsed.lightingSuggestions : [],
      spaceSavingIdeas: Array.isArray(parsed.spaceSavingIdeas) ? parsed.spaceSavingIdeas : [],
      lowCostDecorIdeas: Array.isArray(parsed.lowCostDecorIdeas) ? parsed.lowCostDecorIdeas : [],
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
    console.warn('Pollinations catalog recommendation fallback:', err instanceof Error ? err.message : err);
    return buildDatabaseFallbackRecommendation(
      input,
      matchedDesigns,
      'Catalog matching active — Pollinations AI advisor unavailable'
    );
  }
}

export interface RoomRedesignInput {
  userId?: string;
  imageDataUrl: string;
  consentGiven: boolean;
  roomCategory: string;
  interiorStyle: string;
  budgetPKR: number;
  roomLength?: number;
  roomWidth?: number;
  ceilingHeight?: number;
  measurementUnit: 'ft' | 'm';
  colorPreferences: string;
  customRequirements: string;
  preserveFurniture: boolean;
  variationTier: RedesignVariationTier;
  designs: Design[];
}

export interface RoomRedesignOutput {
  record: AIGeneratedDesign;
  originalDataUrl: string;
  generatedDataUrl: string;
  roomAnalysis?: PollinationsRoomAnalysis;
}

export interface PollinationsRoomAnalysisInput {
  imageDataUrl: string;
  consentGiven: boolean;
  roomCategory: string;
  interiorStyle: string;
  budgetPKR: number;
  colorPreferences: string;
  customRequirements: string;
  roomDimensions?: string;
}

function isSafePollinationsMediaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'pollinations.ai' || host.endsWith('.pollinations.ai');
  } catch {
    return false;
  }
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((item) => String(item || '').trim()).filter(Boolean);
}

export async function analyzeUploadedRoomWithPollinations(
  input: PollinationsRoomAnalysisInput
): Promise<PollinationsRoomAnalysis> {
  if (!input.imageDataUrl) {
    throw new AiProviderError(
      'Please upload a room photograph before running AI room analysis.',
      400,
      'MISSING_IMAGE'
    );
  }
  if (!input.consentGiven) {
    throw new AiProviderError(
      'Please confirm permission to process your uploaded room photograph with Pollinations AI.',
      400,
      'CONSENT_REQUIRED'
    );
  }

  const parsedImage = validateRoomImageDataUrl(input.imageDataUrl);
  if (!parsedImage.valid || !parsedImage.base64Data || !parsedImage.mimeType) {
    throw new AiProviderError(
      parsedImage.error || 'Unsupported or invalid room image.',
      400,
      'INVALID_IMAGE'
    );
  }

  const pollinationsKey = getPollinationsApiKey();
  if (!pollinationsKey) {
    throw new AiProviderError(
      'Pollinations API key is not configured yet. Please add POLLINATIONS_API_KEY in Settings > Secrets or your backend .env file.',
      503,
      'MISSING_API_KEY'
    );
  }

  const analysisPrompt = `Inspect the attached room photograph carefully and describe ONLY what is actually visible in the photograph, followed by realistic interior decor improvements tailored to this exact space.

Customer Preferences:
- Selected Room Category: ${input.roomCategory}
- Preferred Interior Style: ${input.interiorStyle}
- Estimated Budget: ${formatPKR(input.budgetPKR)}
- Dimensions Note: ${input.roomDimensions || 'As seen in photograph'}
- Preferred Colors: ${input.colorPreferences || 'Balanced natural tones'}
- Custom Instructions: ${input.customRequirements || 'None specified'}

Return ONLY a valid JSON object with these exact keys:
{
  "identifiedRoomType": "What room type is visibly shown in the uploaded photo (e.g., Bedroom, Living Room, TV Lounge, Kitchen)",
  "observedFurniture": ["List specific furniture pieces and fixtures actually visible in the uploaded photo"],
  "observedWallColors": ["Describe the actual existing wall, ceiling, and floor colors/finishes visible in the photo"],
  "observedLighting": "Describe the existing daylight, windows glow, and artificial light fixtures visible in the photo",
  "observedWindowsAndDoors": "Describe exact positions and appearance of windows, doors, openings, and ceiling structure visible in the photo",
  "availableSpaceSummary": "Describe floor space, layout flow, clutter/open zones, and camera angle",
  "summary": "2-sentence summary grounded in what was observed in the photo and how the redesign will elevate it",
  "roomAnalysis": "Concise architectural overview of wall positions, windows, doors, floor, ceiling, and perspective to preserve",
  "recommendedStyle": "Recommended style name fitting this room and user goal",
  "wallColors": [{"name": "Color Name", "hex": "#RRGGBB"}],
  "furnitureSuggestions": ["3-4 sofa, table, rug, or movable furniture additions sized for existing empty floor zones without blocking doors or windows"],
  "lightingSuggestions": ["3 warm lighting or lamp upgrades suited to the visible ceiling and corners without architectural demolition"],
  "curtainsSuggestions": ["2-3 curtain/blind fabric recommendations ONLY for existing visible windows (say 'No visible windows requiring curtains' if none appear in the photo)"],
  "decorSuggestions": ["3-4 framed wall artworks, decorative wall panels, cushions, indoor plants, or tabletop accessories for existing blank walls/surfaces (NEVER suggest mirrors, new windows, or new doors)"],
  "spaceSavingIdeas": ["2-3 practical furniture/decor placement improvements keeping the exact room layout"],
  "lowCostDecorIdeas": ["2-3 budget-friendly decor refreshes within PKR ${Math.round(input.budgetPKR)}"],
  "improvements": ["3 high-impact decor & color improvements for empty spaces and walls while keeping architecture identical"]
}

Critical Accuracy Rules:
- Base every observation strictly on what is visible in this photograph. Do NOT invent windows, doors, mirrors, or architectural openings that are not present.
- Identify empty floor zones and blank wall surfaces that can be decorated without changing walls, ceiling, doors, windows, or camera angle.`;

  const { data: parsed } = await callPollinationsVisionJson<Record<string, unknown>>({
    apiKey: pollinationsKey,
    systemPrompt:
      'You are an expert interior architect and computer-vision design analyst. Inspect the uploaded photograph directly and return strictly valid JSON matching the schema.',
    userPrompt: analysisPrompt,
    imageDataUrl: input.imageDataUrl,
  });

  const identifiedRoomType = String(parsed.identifiedRoomType || '').trim();
  const summary = String(parsed.summary || '').trim();
  const roomAnalysisText = String(parsed.roomAnalysis || '').trim();

  if (!identifiedRoomType && !summary && !roomAnalysisText) {
    throw new AiProviderError(
      'Pollinations vision model could not extract room details from this image. Please try another clear photograph.',
      502,
      'EMPTY_ANALYSIS'
    );
  }

  const rawSwatches = Array.isArray(parsed.wallColors)
    ? parsed.wallColors
        .map((s) => {
          const item = s as { name?: unknown; hex?: unknown };
          const hex = String(item?.hex || '').trim();
          const name = String(item?.name || '').trim();
          return name && /^#[0-9A-Fa-f]{6}$/.test(hex) ? { name, hex } : null;
        })
        .filter((s): s is { name: string; hex: string } => s !== null)
    : [];

  return {
    identifiedRoomType: identifiedRoomType || input.roomCategory,
    observedFurniture: toStringArray(parsed.observedFurniture),
    observedWallColors: toStringArray(parsed.observedWallColors),
    observedLighting: String(parsed.observedLighting || '').trim(),
    observedWindowsAndDoors: String(parsed.observedWindowsAndDoors || '').trim(),
    availableSpaceSummary: String(parsed.availableSpaceSummary || '').trim(),
    summary: summary || `${identifiedRoomType || input.roomCategory} analyzed from uploaded photograph.`,
    roomAnalysis:
      roomAnalysisText ||
      [
        String(parsed.observedWindowsAndDoors || '').trim(),
        String(parsed.availableSpaceSummary || '').trim(),
      ]
        .filter(Boolean)
        .join(' '),
    recommendedStyle: String(parsed.recommendedStyle || input.interiorStyle).trim(),
    wallColors: rawSwatches.slice(0, 4),
    furnitureSuggestions: toStringArray(parsed.furnitureSuggestions),
    lightingSuggestions: toStringArray(parsed.lightingSuggestions),
    curtainsSuggestions: toStringArray(parsed.curtainsSuggestions),
    decorSuggestions: toStringArray(parsed.decorSuggestions),
    spaceSavingIdeas: toStringArray(parsed.spaceSavingIdeas),
    lowCostDecorIdeas: toStringArray(parsed.lowCostDecorIdeas),
    improvements: toStringArray(parsed.improvements),
  };
}

async function callPollinationsImageEdit(params: {
  apiKey: string;
  model: string;
  prompt: string;
  originalBuffer: Buffer;
  mimeType: string;
  ext: string;
  seed: number;
}): Promise<{ buffer: Buffer; mimeType: string; requestId?: string }> {
  const formData = new FormData();
  formData.append('model', params.model);
  formData.append('prompt', params.prompt);
  formData.append('size', 'auto');
  formData.append('quality', 'medium');
  formData.append('response_format', 'b64_json');
  formData.append('seed', String(params.seed));
  formData.append(
    'image',
    new Blob([new Uint8Array(params.originalBuffer)], { type: params.mimeType }),
    `room.${params.ext}`
  );

  let response: globalThis.Response;
  try {
    response = await fetch(POLLINATIONS_IMAGE_EDIT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: formData,
      signal: AbortSignal.timeout(95_000),
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
      throw new AiProviderError(
        'Pollinations image editing timed out. Please retry with a smaller room photo.',
        504,
        'API_TIMEOUT'
      );
    }
    throw new AiProviderError(
      'Unable to connect to Pollinations image editing service. Please check internet connection and retry.',
      502,
      'NETWORK_ERROR'
    );
  }

  const providerRequestId = response.headers.get('x-request-id') || undefined;
  const rawBody = await response.text();
  if (!response.ok) {
    throw parsePollinationsHttpError(response.status, rawBody, 'image editing');
  }

  let jsonBody: {
    data?: Array<{ b64_json?: string; url?: string }>;
  } = {};
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    jsonBody = {};
  }

  const firstItem = jsonBody.data?.[0];
  let generatedBuffer: Buffer | null = null;
  let generatedMime = 'image/png';

  if (firstItem?.b64_json) {
    generatedBuffer = Buffer.from(firstItem.b64_json, 'base64');
  } else if (firstItem?.url && isSafePollinationsMediaUrl(firstItem.url)) {
    const imgRes = await fetch(firstItem.url, { signal: AbortSignal.timeout(30_000) });
    if (imgRes.ok) {
      generatedMime = imgRes.headers.get('content-type') || 'image/png';
      generatedBuffer = Buffer.from(await imgRes.arrayBuffer());
    }
  }

  if (!generatedBuffer || generatedBuffer.length === 0) {
    throw new AiProviderError(
      'Pollinations returned an empty image response. Please try regenerating.',
      502,
      'EMPTY_RESPONSE'
    );
  }

  return {
    buffer: generatedBuffer,
    mimeType: generatedMime,
    requestId: providerRequestId,
  };
}

export async function generatePollinationsRoomRedesign(
  input: RoomRedesignInput
): Promise<RoomRedesignOutput> {
  if (!input.imageDataUrl) {
    throw new AiProviderError(
      'Please upload or capture a room photograph before generating a redesign.',
      400,
      'MISSING_IMAGE'
    );
  }
  if (!input.consentGiven) {
    throw new AiProviderError(
      'Please confirm permission to process your uploaded room photograph with Pollinations AI.',
      400,
      'CONSENT_REQUIRED'
    );
  }

  const parsedImage = validateRoomImageDataUrl(input.imageDataUrl);
  if (!parsedImage.valid || !parsedImage.base64Data || !parsedImage.mimeType) {
    throw new AiProviderError(
      parsedImage.error || 'Unsupported or invalid room image.',
      400,
      'INVALID_IMAGE'
    );
  }

  const pollinationsKey = getPollinationsApiKey();
  if (!pollinationsKey) {
    throw new AiProviderError(
      'Pollinations API key is not configured yet. Please add POLLINATIONS_API_KEY in Settings > Secrets or your backend .env file.',
      503,
      'MISSING_API_KEY'
    );
  }

  const areaStats =
    input.roomLength && input.roomWidth
      ? calculateRoomArea(input.roomLength, input.roomWidth, input.measurementUnit)
      : null;

  const dimensionsSummary =
    input.roomLength && input.roomWidth
      ? `${input.roomLength} × ${input.roomWidth}${input.ceilingHeight ? ` × ${input.ceilingHeight} ceiling` : ''} ${input.measurementUnit} (${areaStats?.area} ${areaStats?.unitLabel})`
      : 'Use existing visible room scale';

  // Run Pollinations Vision room inspection first to ground the image-edit prompt in real room architecture
  let roomAnalysis: PollinationsRoomAnalysis | undefined;
  try {
    roomAnalysis = await analyzeUploadedRoomWithPollinations({
      imageDataUrl: input.imageDataUrl,
      consentGiven: input.consentGiven,
      roomCategory: input.roomCategory,
      interiorStyle: input.interiorStyle,
      budgetPKR: input.budgetPKR,
      colorPreferences: input.colorPreferences,
      customRequirements: input.customRequirements,
      roomDimensions: dimensionsSummary,
    });
  } catch (err) {
    // Re-throw fatal auth/credit/rate errors immediately; allow image edit to proceed if only vision model was transiently busy
    if (
      err instanceof AiProviderError &&
      (err.statusCode === 401 || err.statusCode === 402 || err.statusCode === 429)
    ) {
      throw err;
    }
    console.warn(
      'Pollinations vision pre-analysis skipped during image redesign:',
      err instanceof Error ? err.message : err
    );
  }

  const stripForbiddenArchItems = (line?: string): string =>
    (line || '').replace(/\bmirrors?\b/gi, 'framed wall art').trim();

  const architecturalLock = roomAnalysis
    ? [
        roomAnalysis.observedWindowsAndDoors
          ? `- Windows/Doors/Ceiling observed (keep 100% identical, add NO others): ${roomAnalysis.observedWindowsAndDoors}`
          : '',
        roomAnalysis.observedWallColors.length > 0
          ? `- Existing walls/floor/ceiling surfaces: ${roomAnalysis.observedWallColors.join(', ')}`
          : '',
        roomAnalysis.observedFurniture.length > 0
          ? `- Existing items visible in room: ${roomAnalysis.observedFurniture.join(', ')}`
          : '',
        roomAnalysis.availableSpaceSummary
          ? `- Perspective & open spaces to decorate: ${roomAnalysis.availableSpaceSummary}`
          : '',
      ]
        .filter(Boolean)
        .join('\n')
    : undefined;

  const hasVisibleWindow = Boolean(
    roomAnalysis?.observedWindowsAndDoors &&
      !/no\s+window|none\s+visible|no\s+visible\s+window/i.test(roomAnalysis.observedWindowsAndDoors)
  );

  const visionHighlights = roomAnalysis
    ? [
        roomAnalysis.furnitureSuggestions[0],
        roomAnalysis.lightingSuggestions[0],
        hasVisibleWindow ? roomAnalysis.curtainsSuggestions[0] : '',
        roomAnalysis.decorSuggestions[0],
        roomAnalysis.improvements[0],
      ]
        .map(stripForbiddenArchItems)
        .filter(Boolean)
        .join('; ')
    : undefined;

  const generationPrompt = buildInteriorRedesignPrompt({
    roomCategory: input.roomCategory,
    selectedStyle: input.interiorStyle,
    customerBudget: input.budgetPKR,
    roomDimensions: dimensionsSummary,
    selectedColors: input.colorPreferences,
    customRequirements: input.customRequirements,
    preserveFurniture: input.preserveFurniture,
    variationTier: input.variationTier,
    architecturalLock,
    visionDecorHighlights: visionHighlights,
  });

  const matchedDesigns = matchDesignsForAI(input.designs, {
    category: input.roomCategory,
    budgetPKR: input.budgetPKR,
    style: input.interiorStyle === 'AI Recommended' ? 'Modern' : input.interiorStyle,
    limit: 3,
  });

  const costSummary = estimateRedesignCostBreakdown({
    budgetPKR: input.budgetPKR,
    roomCategory: input.roomCategory,
    variationTier: input.variationTier,
    matchedDesigns,
  });

  const originalBuffer = Buffer.from(parsedImage.base64Data, 'base64');
  const ext =
    parsedImage.mimeType === 'image/jpeg'
      ? 'jpg'
      : parsedImage.mimeType === 'image/webp'
        ? 'webp'
        : 'png';

  const seed = Math.floor(Math.random() * 2147483647);
  let editResult: { buffer: Buffer; mimeType: string; requestId?: string } | null = null;
  let activeModel = POLLINATIONS_EDIT_MODELS[0].model;
  let providerName: AIGeneratedDesign['provider'] = POLLINATIONS_EDIT_MODELS[0].provider;
  let lastEditError: unknown = null;

  for (let i = 0; i < POLLINATIONS_EDIT_MODELS.length; i += 1) {
    const candidate = POLLINATIONS_EDIT_MODELS[i];
    activeModel = candidate.model;
    providerName = candidate.provider;
    try {
      editResult = await callPollinationsImageEdit({
        apiKey: pollinationsKey,
        model: activeModel,
        prompt: generationPrompt,
        originalBuffer,
        mimeType: parsedImage.mimeType,
        ext,
        seed,
      });
      break;
    } catch (err) {
      lastEditError = err;
      const retryable =
        err instanceof AiProviderError &&
        (err.statusCode === 400 ||
          err.statusCode === 403 ||
          err.statusCode === 404 ||
          err.statusCode === 429 ||
          err.statusCode >= 500);
      if (retryable && i < POLLINATIONS_EDIT_MODELS.length - 1) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw err;
    }
  }

  if (!editResult) {
    throw lastEditError instanceof Error
      ? lastEditError
      : new AiProviderError('Pollinations image editing failed.', 502, 'PROVIDER_FAILURE');
  }

  const id = `aigen-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const generatedDataUrl = `data:${editResult.mimeType};base64,${editResult.buffer.toString('base64')}`;

  if (input.userId) {
    saveProtectedAiImage(id, 'original', parsedImage.mimeType, originalBuffer);
    saveProtectedAiImage(id, 'generated', editResult.mimeType, editResult.buffer);
  }

  const record: AIGeneratedDesign = {
    id,
    userId: input.userId,
    originalImage: input.userId ? `/api/ai/images/${id}/original` : input.imageDataUrl,
    generatedImage: input.userId ? `/api/ai/images/${id}/generated` : generatedDataUrl,
    roomCategory: input.roomCategory,
    interiorStyle: input.interiorStyle,
    budget: input.budgetPKR,
    estimatedCost: costSummary.totalEstimatedPKR,
    exceedsBudget: costSummary.exceedsBudget,
    costBreakdown: costSummary.breakdown,
    roomLength: input.roomLength,
    roomWidth: input.roomWidth,
    ceilingHeight: input.ceilingHeight,
    measurementUnit: input.measurementUnit,
    roomAreaLabel: areaStats ? `${areaStats.area} ${areaStats.unitLabel}` : undefined,
    colorPreferences: input.colorPreferences,
    preserveFurniture: input.preserveFurniture,
    customRequirements: input.customRequirements,
    variationTier: input.variationTier,
    generationPrompt,
    generationStatus: 'completed',
    provider: providerName,
    providerModel: activeModel,
    providerRequestId: editResult.requestId,
    roomAnalysis,
    matchedDesigns,
    createdAt: now,
    updatedAt: now,
  };

  return {
    record,
    originalDataUrl: input.imageDataUrl,
    generatedDataUrl,
    roomAnalysis,
  };
}
