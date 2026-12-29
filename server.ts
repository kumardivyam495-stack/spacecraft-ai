import 'dotenv/config';
import { createHash } from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { requireAuth, optionalAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createProjectForUid,
  deleteProjectForUid,
  duplicateProjectForUid,
  getOrCreateUser,
  getProjectByIdForUid,
  listProjectsForUid,
  recordAiGeneration,
  replaceBudgetItemsForUid,
  updateProjectForUid,
  updateUserProfile,
} from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '25mb' }));

// Return clean JSON errors for invalid JSON or oversized request payloads
app.use((err: { type?: string; status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    res.status(413).json({ error: 'Uploaded images are too large to submit. Please use images under 8 MB.' });
    return;
  }
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  next(err);
});

function sanitizeImageRef(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? trimmed : '';
  } catch {
    return '';
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Tracks when the current GEMINI_API_KEY is confirmed to have 0 free-tier quota
// on gemini-3.1-flash-lite-image so we avoid spamming doomed 429 requests.
let geminiImageQuotaCooldown: { keyHash: string; until: number } | null = null;

function getGeminiKeyHash(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  return createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
}

function isGeminiImageOnCooldown(): boolean {
  if (!geminiImageQuotaCooldown) return false;
  if (Date.now() >= geminiImageQuotaCooldown.until) {
    geminiImageQuotaCooldown = null;
    return false;
  }
  return geminiImageQuotaCooldown.keyHash === getGeminiKeyHash();
}

function getCloudflareConfig(): { accountId: string; apiToken: string } | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? '';
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? '';
  if (
    !accountId ||
    !apiToken ||
    accountId === 'MY_CLOUDFLARE_ACCOUNT_ID' ||
    apiToken === 'MY_CLOUDFLARE_API_TOKEN' ||
    !/^[a-f0-9]{16,64}$/i.test(accountId) ||
    apiToken.length < 16
  ) {
    return null;
  }
  return { accountId, apiToken };
}

function detectImageMime(base64Data: string): string {
  if (base64Data.startsWith('iVBOR')) return 'image/png';
  if (base64Data.startsWith('UklGR')) return 'image/webp';
  return 'image/jpeg';
}

async function generateImageWithCloudflare(prompt: string): Promise<string> {
  const cfg = getCloudflareConfig();
  if (!cfg) {
    throw new Error('Cloudflare Workers AI is not configured.');
  }

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfg.accountId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
  const trimmedPrompt = prompt.trim().slice(0, 2000);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: trimmedPrompt,
        steps: 4,
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      result?: { image?: string };
      errors?: Array<{ message?: string }>;
    } | null;

    if (!response.ok || !data?.success || typeof data?.result?.image !== 'string' || !data.result.image) {
      const apiErr = data?.errors?.map((e) => e.message).filter(Boolean).join('; ');
      throw new Error(apiErr || `Cloudflare Workers AI HTTP ${response.status}`);
    }

    const base64Image = data.result.image.replace(/\s+/g, '');
    const mimeType = detectImageMime(base64Image);
    return `data:${mimeType};base64,${base64Image}`;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function generateImageWithPollinations(
  prompt: string,
): Promise<{ dataUrl?: string; retryAfterSeconds?: number; error?: string }> {
  const cleanPrompt = prompt
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420);
  const encoded = encodeURIComponent(cleanPrompt);
  const seed = Math.floor(10000 + Math.random() * 89999);
  const endpoint = `https://image.pollinations.ai/prompt/${encoded}?width=768&height=576&nologo=true&seed=${seed}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'image/jpeg,image/png,image/webp,*/*;q=0.8',
      },
      signal: controller.signal,
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    if (response.status === 402 || response.status === 429) {
      const bodyText = await response.text().catch(() => '');
      const retryMatch = /retry after\s+(\d+)\s*s/i.exec(bodyText);
      const retryAfterSeconds = retryMatch ? Math.max(5, Number(retryMatch[1])) : 45;
      return {
        retryAfterSeconds,
        error: `Free image generator is cooling down (limit: 1 image per 45 seconds). Please wait about ${retryAfterSeconds} seconds and click Regenerate.`,
      };
    }

    if (!response.ok || !contentType.startsWith('image/')) {
      return {
        error: `Free concept image generator returned HTTP ${response.status}.`,
      };
    }

    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength < 4096 || arrayBuf.byteLength > 10_000_000) {
      return {
        error: 'Free concept image generator returned an invalid image payload.',
      };
    }

    const base64Image = Buffer.from(arrayBuf).toString('base64');
    const mimeType = contentType.includes('png')
      ? 'image/png'
      : contentType.includes('webp')
        ? 'image/webp'
        : detectImageMime(base64Image);

    return { dataUrl: `data:${mimeType};base64,${base64Image}` };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { error: `Free concept image generator could not be reached (${msg}).` };
  } finally {
    clearTimeout(timeoutId);
  }
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return { mimeType, data: match[2] };
}

function parsePositiveId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// Health / capability check (never exposes keys or DB internals)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getGeminiClient()),
    freeImageConfigured: Boolean(getCloudflareConfig()),
    keylessImageFallback: true,
    dbConfigured: Boolean(process.env['SQL_HOST'] && process.env['SQL_DB_NAME']),
  });
});

// Authenticated User Profile
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name,
    );
    res.json({ user });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load profile.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { displayName, preferredUnit, defaultBudgetInr } = req.body ?? {};
    await getOrCreateUser(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const updated = await updateUserProfile(req.user!.uid, {
      displayName: typeof displayName === 'string' ? displayName : undefined,
      preferredUnit: preferredUnit === 'm' || preferredUnit === 'ft' ? preferredUnit : undefined,
      defaultBudgetInr:
        typeof defaultBudgetInr === 'number' ? defaultBudgetInr : undefined,
    });
    res.json({ user: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update profile.';
    res.status(500).json({ error: message });
  }
});

// Projects CRUD
app.get('/api/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    await getOrCreateUser(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const projects = await listProjectsForUid(req.user!.uid);
    res.json({ projects });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to fetch projects.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  try {
    const project = await getProjectByIdForUid(req.user!.uid, id);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to load project.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
  const body = req.body ?? {};
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
    res.status(400).json({ error: 'Project name is required.' });
    return;
  }
  if (!body.roomType || !body.style || typeof body.targetBudgetInr !== 'number' || !Number.isFinite(body.targetBudgetInr)) {
    res.status(400).json({ error: 'Room type, design style, and a valid numeric budget are required.' });
    return;
  }
  try {
    const rawItems = Array.isArray(body.budgetItems) ? body.budgetItems : [];
    const sanitizedItems = rawItems
      .filter((item: unknown) => item && typeof (item as { name?: unknown }).name === 'string' && String((item as { name: string }).name).trim())
      .map((item: Record<string, unknown>) => ({
        category: String(item.category || 'Miscellaneous'),
        name: String(item.name).trim(),
        estimatedCost: Math.max(0, Number(item.estimatedCost) || 0),
        quantity: Math.max(1, Number(item.quantity) || 1),
        notes: typeof item.notes === 'string' ? item.notes : '',
        isManualOverride: Boolean(item.isManualOverride),
      }));

    const project = await createProjectForUid(
      req.user!.uid,
      req.user!.email ?? '',
      {
        name: body.name,
        roomType: String(body.roomType),
        style: String(body.style),
        unit: body.unit === 'm' ? 'm' : 'ft',
        length: typeof body.length === 'string' ? body.length : '',
        width: typeof body.width === 'string' ? body.width : '',
        height: typeof body.height === 'string' ? body.height : '',
        targetBudgetInr: Math.max(10000, Number(body.targetBudgetInr)),
        furniturePreferences: typeof body.furniturePreferences === 'string' ? body.furniturePreferences : '',
        preferredColors: typeof body.preferredColors === 'string' ? body.preferredColors : '',
        materialPreferences: typeof body.materialPreferences === 'string' ? body.materialPreferences : '',
        keepExistingFurniture: Boolean(body.keepExistingFurniture),
        additionalInstructions: typeof body.additionalInstructions === 'string' ? body.additionalInstructions : '',
        originalImage: sanitizeImageRef(body.originalImage),
        redesignedImage: sanitizeImageRef(body.redesignedImage),
        sourceType: body.sourceType === 'ai' ? 'ai' : 'demo',
        conceptJson:
          body.conceptJson && typeof body.conceptJson === 'object' ? body.conceptJson : {},
      },
      sanitizedItems,
    );
    res.status(201).json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save project.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  try {
    const patchBody = { ...(req.body ?? {}) };
    if (patchBody.originalImage !== undefined) {
      patchBody.originalImage = sanitizeImageRef(patchBody.originalImage);
    }
    if (patchBody.redesignedImage !== undefined) {
      patchBody.redesignedImage = sanitizeImageRef(patchBody.redesignedImage);
    }
    const updated = await updateProjectForUid(req.user!.uid, id, patchBody);
    if (!updated) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ project: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update project.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/projects/:id/budget', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  const items = req.body?.items;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Budget items array is required.' });
    return;
  }
  try {
    const sanitized = items
      .filter((item) => item && typeof item.name === 'string' && item.name.trim())
      .map((item) => ({
        category: String(item.category || 'Miscellaneous'),
        name: String(item.name).trim(),
        estimatedCost: Math.max(0, Number(item.estimatedCost) || 0),
        quantity: Math.max(1, Number(item.quantity) || 1),
        notes: typeof item.notes === 'string' ? item.notes : '',
        isManualOverride: Boolean(item.isManualOverride),
      }));
    const updated = await replaceBudgetItemsForUid(req.user!.uid, id, sanitized);
    if (!updated) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ budgetItems: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save budget.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/projects/:id/duplicate', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  try {
    const project = await duplicateProjectForUid(req.user!.uid, id);
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.status(201).json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to duplicate project.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  try {
    const deleted = await deleteProjectForUid(req.user!.uid, id);
    if (!deleted) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to delete project.';
    res.status(500).json({ error: message });
  }
});

// Server-side Multimodal AI Design Generation
app.post('/api/design/generate', optionalAuth, async (req: AuthRequest, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'missing_api_key',
      error:
        'AI API key is not configured on the server yet. Please configure GEMINI_API_KEY in Settings > Secrets, or use the clearly labeled Sample Demonstration mode.',
    });
    return;
  }

  const {
    originalImage,
    roomType,
    style,
    unit = 'ft',
    length = '',
    width = '',
    height = '',
    targetBudgetInr = 250000,
    furniturePreferences = '',
    preferredColors = '',
    materialPreferences = '',
    keepExistingFurniture = false,
    additionalInstructions = '',
    generateImage = true,
  } = req.body ?? {};

  if (!roomType || !style) {
    res.status(400).json({ error: 'Room type and design style are required.' });
    return;
  }

  const safeBudget =
    Number.isFinite(Number(targetBudgetInr)) && Number(targetBudgetInr) >= 10000
      ? Math.round(Number(targetBudgetInr))
      : 250000;

  const parsedImg = typeof originalImage === 'string' ? parseDataUrl(originalImage) : null;
  const dimsText =
    length || width || height
      ? `${length || '?'} x ${width || '?'} x ${height || '?'} ${unit === 'm' ? 'meters' : 'feet'}`
      : 'Not specified';

  const designPrompt = `You are a principal residential interior architect designing a home in India.
Analyze the room photograph (if provided) and produce a refined, practical, budget-aware ${style} interior redesign plan for a ${roomType}.

Client brief:
- Room type: ${roomType}
- Target design style: ${style}
- Dimensions: ${dimsText}
- Target total budget: INR ${safeBudget.toLocaleString('en-IN')}
- Furniture preferences: ${furniturePreferences || 'Curated for balance and comfort'}
- Preferred colours: ${preferredColors || 'Harmonious warm neutrals matching the style'}
- Material preferences: ${materialPreferences || 'Natural timber, stone, linen, muted metals'}
- Keep existing furniture: ${keepExistingFurniture ? 'Yes, integrate key existing furniture pieces where practical' : 'No, open to replacing major pieces'}
- Additional instructions: ${additionalInstructions || 'None'}

Make all costs realistic for the Indian interior design market in INR and ensure the itemized budget sums close to the target budget. Do NOT invent fake retailer links or stock availability claims.`;

  const responseSchema = {
    type: 'object',
    properties: {
      roomAnalysis: { type: 'string' },
      conceptTitle: { type: 'string' },
      designConcept: { type: 'string' },
      colorPalette: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            hex: { type: 'string' },
            usage: { type: 'string' },
          },
          required: ['name', 'hex', 'usage'],
        },
      },
      materials: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            category: { type: 'string' },
            application: { type: 'string' },
            reason: { type: 'string' },
            estimatedPriceInr: { type: 'number' },
            affordableAlternative: { type: 'string' },
          },
          required: ['name', 'category', 'application', 'reason', 'estimatedPriceInr', 'affordableAlternative'],
        },
      },
      furniture: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            material: { type: 'string' },
            dimensions: { type: 'string' },
            estimatedPriceInr: { type: 'number' },
            reason: { type: 'string' },
            affordableAlternative: { type: 'string' },
          },
          required: ['name', 'material', 'dimensions', 'estimatedPriceInr', 'reason', 'affordableAlternative'],
        },
      },
      layoutSuggestions: { type: 'array', items: { type: 'string' } },
      lightingRecommendations: { type: 'array', items: { type: 'string' } },
      spaceOptimization: { type: 'array', items: { type: 'string' } },
      budgetItems: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              enum: ['Furniture', 'Flooring', 'Wall Paint', 'Lighting', 'Decoration', 'Labour', 'Miscellaneous'],
            },
            name: { type: 'string' },
            estimatedCost: { type: 'number' },
            quantity: { type: 'number' },
            notes: { type: 'string' },
          },
          required: ['category', 'name', 'estimatedCost', 'quantity', 'notes'],
        },
      },
    },
    required: [
      'roomAnalysis',
      'conceptTitle',
      'designConcept',
      'colorPalette',
      'materials',
      'furniture',
      'layoutSuggestions',
      'lightingRecommendations',
      'spaceOptimization',
      'budgetItems',
    ],
  };

  try {
    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];
    if (parsedImg) {
      inputBlocks.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.data,
      });
    }
    inputBlocks.push({ type: 'text', text: designPrompt });

    const textInteraction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputBlocks,
      system_instruction:
        'You are SpaceCraft AI, a luxury architectural interior design studio. Respond strictly with valid structured JSON following the provided schema. Avoid generic filler and produce specific, actionable Indian-market recommendations.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: responseSchema,
      },
    });

    const rawJson = textInteraction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({
        code: 'empty_response',
        error: 'The AI model returned an empty design analysis. Please try regenerating.',
      });
      return;
    }

    let concept: Record<string, unknown>;
    try {
      concept = JSON.parse(rawJson);
    } catch {
      res.status(502).json({
        code: 'parse_error',
        error: 'Unable to parse the AI design plan. Please try again.',
      });
      return;
    }

    let redesignedImage = '';
    let imageGenerationWarning: string | undefined;
    let imageModelUsed = '';

    if (generateImage) {
      const paletteList = Array.isArray(concept.colorPalette)
        ? concept.colorPalette
            .slice(0, 4)
            .map((p) => {
              const entry = p as { name?: string };
              return typeof entry?.name === 'string' ? entry.name : '';
            })
            .filter(Boolean)
            .join(', ')
        : '';

      const keyFurniture = Array.isArray(concept.furniture)
        ? concept.furniture
            .slice(0, 4)
            .map((f) => {
              const entry = f as { name?: string };
              return typeof entry?.name === 'string' ? entry.name : '';
            })
            .filter(Boolean)
            .join(', ')
        : '';

      const imagePrompt = `Photorealistic architectural interior redesign of this exact ${roomType} in ${style} style. ${
        parsedImg
          ? 'Preserve the exact room geometry, camera angle, walls, window placement, door openings, and perspective from the input photo.'
          : 'Wide-angle editorial architectural photography shot.'
      } Incorporate: ${String(concept.conceptTitle || style)}, color tones ${preferredColors || paletteList || 'warm ivory, muted olive, natural beige, warm wood'}, materials ${materialPreferences || 'plaster, natural timber, linen, stone'}. ${
        keepExistingFurniture
          ? 'Keep major existing furniture pieces in position while elevating upholstery, textiles, lighting, wall finish, flooring, and styling.'
          : 'Update furniture with refined, well-proportioned pieces fitting the budget and room dimensions.'
      } Natural diffused daylight, warm ambient lighting, Architectural Digest quality, zero text, zero watermarks.`;

      const cfPrompt = `Photorealistic wide-angle architectural interior photography of a ${style} ${roomType} in an Indian home. Concept: ${String(concept.conceptTitle || style)}. ${
        parsedImg && typeof concept.roomAnalysis === 'string'
          ? `Room context: ${concept.roomAnalysis.slice(0, 420)}. `
          : ''
      }Color palette: ${preferredColors || paletteList || 'warm ivory, muted olive, natural beige, warm oak'}. Materials: ${materialPreferences || 'matte plaster, natural wood, stone, linen'}.${
        keyFurniture ? ` Key furniture: ${keyFurniture}.` : ''
      } Soft natural daylight, warm layered architectural lighting, editorial luxury composition, sharp focus, realistic textures, no text, no watermarks.`;

      const tryFreeImageFallbacks = async () => {
        // Priority 2: Cloudflare Workers AI (high free-tier quota if configured)
        if (getCloudflareConfig()) {
          try {
            redesignedImage = await generateImageWithCloudflare(cfPrompt);
            imageModelUsed = 'cloudflare/flux-1-schnell';
            if (parsedImg) {
              imageGenerationWarning =
                'Generated using the free concept renderer (FLUX.1-schnell) from your room analysis. It creates a new styled visualization rather than editing your exact photo geometry.';
            }
            return;
          } catch (cfErr: unknown) {
            const cfMsg = cfErr instanceof Error ? cfErr.message : String(cfErr);
            console.warn('Cloudflare Workers AI image generation unavailable:', cfMsg);
          }
        }

        // Priority 3: Zero-key Pollinations.ai free concept image generator
        const pollRes = await generateImageWithPollinations(cfPrompt);
        if (pollRes.dataUrl) {
          redesignedImage = pollRes.dataUrl;
          imageModelUsed = 'pollinations/free';
          if (parsedImg) {
            imageGenerationWarning =
              'Generated using the free concept renderer based on your room analysis. It creates a new styled visualization rather than editing your exact uploaded photo geometry.';
          }
          return;
        }

        console.warn('Free concept image generator unavailable:', pollRes.error || 'unknown error');
        imageGenerationWarning =
          pollRes.error ||
          'Your room analysis and design plan are ready, though the free image generator could not complete right now. Please try regenerating in a minute.';
      };

      if (isGeminiImageOnCooldown()) {
        await tryFreeImageFallbacks();
      } else {
        try {
          const imgInput: Array<
            | { type: 'image'; mime_type: string; data: string }
            | { type: 'text'; text: string }
          > = [];
          if (parsedImg) {
            imgInput.push({
              type: 'image',
              mime_type: parsedImg.mimeType,
              data: parsedImg.data,
            });
          }
          imgInput.push({ type: 'text', text: imagePrompt });

          const imgInteraction = await ai.interactions.create({
            model: 'gemini-3.1-flash-lite-image',
            input: imgInput,
            response_format: {
              type: 'image',
              aspect_ratio: '4:3',
            },
            store: false,
          });

          const imgOut = imgInteraction.output_image;
          if (imgOut?.data) {
            redesignedImage = `data:${imgOut.mime_type || 'image/png'};base64,${imgOut.data}`;
            imageModelUsed = 'gemini-3.1-flash-lite-image';
          }
        } catch (imgErr: unknown) {
          const errMsg = imgErr instanceof Error ? imgErr.message : String(imgErr);
          const isPaidOrQuotaErr = /429|RESOURCE_EXHAUSTED|quota|billing|paid|limit:\s*0/i.test(errMsg);
          if (isPaidOrQuotaErr) {
            if (/limit:\s*0|Free Tier|billing|paid/i.test(errMsg)) {
              geminiImageQuotaCooldown = {
                keyHash: getGeminiKeyHash(),
                until: Date.now() + 30 * 60 * 1000,
              };
            }
            console.warn('Gemini image generation skipped (free tier/quota):', errMsg);
          } else {
            console.error('Gemini image generation failed:', errMsg);
          }
          await tryFreeImageFallbacks();
        }
      }

      // If Gemini succeeded without returning an image payload, try free fallbacks
      if (!redesignedImage && !imageGenerationWarning) {
        await tryFreeImageFallbacks();
      }
    }

    const fullModelUsed = imageModelUsed ? `gemini-helium + ${imageModelUsed}` : 'gemini-helium';

    if (req.user) {
      await recordAiGeneration({
        uid: req.user.uid,
        email: req.user.email ?? '',
        roomType: String(roomType),
        style: String(style),
        modelUsed: fullModelUsed,
        imageGenerated: Boolean(redesignedImage),
        promptSummary: `${style} ${roomType} · INR ${Number(targetBudgetInr).toLocaleString('en-IN')}`,
      });
    }

    res.json({
      sourceType: 'ai',
      concept,
      redesignedImage,
      imageGenerationWarning,
      modelUsed: fullModelUsed,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('AI design generation error:', errMsg);
    if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(errMsg)) {
      res.status(502).json({
        code: 'invalid_api_key',
        error: 'The configured Gemini API key could not be authorized. Please check Settings > Secrets.',
      });
      return;
    }
    if (/429|RESOURCE_EXHAUSTED/i.test(errMsg)) {
      res.status(429).json({
        code: 'quota_exceeded',
        error: 'AI API quota reached. Please upgrade or wait a moment, or explore Sample Demonstration mode.',
      });
      return;
    }
    res.status(502).json({
      code: 'generation_failed',
      error: 'Unable to complete AI design generation right now. Please try again.',
    });
  }
});

// Serve Vite in dev or static build in production
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpaceCraft AI server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
