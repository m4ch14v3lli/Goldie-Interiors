import 'dotenv/config';
import express from 'express';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEV_CATALOG_DIR = path.resolve(__dirname, 'developer-catalog');
const PRIMARY_DEVELOPER_EMAIL = 'melbournemtwo@gmail.com';

const ALLOWED_CATALOG_PACKS: Record<string, string> = {
  index: 'index.json',
  objects: 'objects.json',
  layouts: 'layouts.json',
  seating: 'seating.json',
  'wardrobe-organizers': 'wardrobe-organizers.json',
  'kitchen-styling': 'kitchen-styling.json',
  'door-profiles': 'door-profiles.json',
};

function resolveSafeCatalogFile(packKey: string): string | null {
  const fileName = ALLOWED_CATALOG_PACKS[packKey];
  if (!fileName) return null;
  const resolved = path.resolve(DEV_CATALOG_DIR, fileName);
  if (!resolved.startsWith(DEV_CATALOG_DIR + path.sep)) return null;
  return resolved;
}

let cachedFirebaseApiKey: string | null = null;
async function getFirebaseWebApiKey(): Promise<string> {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = await fs.readFile(cfgPath, 'utf8');
  const parsed = JSON.parse(raw) as { apiKey?: unknown };
  if (typeof parsed.apiKey !== 'string' || !parsed.apiKey.trim()) {
    throw new Error('Firebase Web API key missing in firebase-applet-config.json');
  }
  cachedFirebaseApiKey = parsed.apiKey.trim();
  return cachedFirebaseApiKey;
}

function getAllowedDeveloperEmails(): Set<string> {
  const set = new Set<string>([PRIMARY_DEVELOPER_EMAIL.toLowerCase()]);
  const envEmails = process.env.DEVELOPER_EMAIL || '';
  for (const part of envEmails.split(',')) {
    const clean = part.trim().toLowerCase();
    if (clean) set.add(clean);
  }
  return set;
}

async function verifyDeveloperRequest(
  req: express.Request
): Promise<{ ok: true; email: string; uid: string } | { ok: false; status: number; error: string }> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!match) {
    return { ok: false, status: 401, error: 'Developer sign-in required.' };
  }
  const idToken = match[1];

  try {
    const apiKey = await getFirebaseWebApiKey();
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired developer session.' };
    }

    const data = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        disabled?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user || user.disabled || !user.emailVerified || !user.email) {
      return {
        ok: false,
        status: 403,
        error: 'Verified developer email is required to access the private catalog.',
      };
    }

    const emailLower = user.email.trim().toLowerCase();
    if (!getAllowedDeveloperEmails().has(emailLower)) {
      return {
        ok: false,
        status: 403,
        error: 'Only the developer account can access this catalog.',
      };
    }

    return { ok: true, email: user.email, uid: String(user.localId || '') };
  } catch (err) {
    console.error('[dev-catalog] Auth verification failed:', err);
    return { ok: false, status: 500, error: 'Could not verify developer credentials.' };
  }
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

interface CatalogCandidate {
  id: string;
  name: string;
  swatchHex: string;
  finishType?: string;
}

interface CleanPhotoPart {
  mimeType: string;
  data: string;
}

function sanitizeCandidates(raw: unknown, maxItems = 12): CatalogCandidate[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, maxItems)
    .map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<
        string,
        unknown
      >;
      return {
        id: String(rec.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
        name: String(rec.name || '').replace(/[\r\n]/g, ' ').slice(0, 60),
        swatchHex: /^#[0-9a-fA-F]{6}$/.test(String(rec.swatchHex || ''))
          ? String(rec.swatchHex)
          : '#FFFFFF',
        finishType: rec.finishType
          ? String(rec.finishType).replace(/[\r\n]/g, ' ').slice(0, 32)
          : undefined,
      };
    })
    .filter((c) => c.id.length > 0 && c.name.length > 0);
}

function validatePhotoInput(
  rawBase64: unknown,
  rawMime: unknown
): CleanPhotoPart | null {
  const b64Str = typeof rawBase64 === 'string' ? rawBase64.trim() : '';
  if (!b64Str || b64Str.length > 9_000_000) return null;
  const mimeStr = typeof rawMime === 'string' ? rawMime.trim().toLowerCase() : '';
  const mimeType = ALLOWED_MIME_TYPES.has(mimeStr) ? mimeStr : 'image/jpeg';
  const cleanedBase64 = b64Str.replace(
    /^data:image\/[a-zA-Z0-9+.-]+;base64,/,
    ''
  );
  if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
    return null;
  }
  return { mimeType, data: cleanedBase64 };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorStatus(err: unknown): number {
  const statusProp = (err as { status?: unknown })?.status;
  if (typeof statusProp === 'number' && statusProp >= 400 && statusProp < 600) {
    return statusProp;
  }
  const msg = err instanceof Error ? err.message : '';
  const codeMatch = msg.match(/"code"\s*:\s*(\d{3})/);
  if (codeMatch) {
    const parsed = Number(codeMatch[1]);
    if (parsed >= 400 && parsed < 600) return parsed;
  }
  return 500;
}

function isTransientGeminiError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  if (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('resource_exhausted') ||
    msg.includes('try again later')
  );
}

function formatGeminiUserError(err: unknown, status: number): string {
  const rawMessage = err instanceof Error ? err.message : 'Room photo analysis failed.';
  if (status === 503 || rawMessage.toLowerCase().includes('high demand')) {
    return 'The AI vision service is temporarily busy due to high demand. Please wait a few seconds and try scanning your photo again.';
  }
  if (status === 429) {
    return 'Too many scan requests right now. Please wait a moment and try again.';
  }
  if (status === 403 || status === 401 || rawMessage.includes('API_KEY_INVALID')) {
    return 'Gemini API key permission issue. Please verify GEMINI_API_KEY in Settings > Secrets.';
  }
  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Raw message is plain text
  }
  return rawMessage;
}

function parseModelJsonObject(rawText: string): Record<string, unknown> | null {
  const stripped = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!stripped) return null;
  const parsed: unknown = JSON.parse(stripped);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  return parsed as Record<string, unknown>;
}

function reconcileBlueprintWithAudit(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const audit =
    raw.visualAudit && typeof raw.visualAudit === 'object'
      ? (raw.visualAudit as Record<string, unknown>)
      : null;

  if (!audit) return raw;

  const out: Record<string, unknown> = { ...raw };
  const appliances = new Set<string>(
    Array.isArray(audit.observedAppliances)
      ? audit.observedAppliances.map((x) => String(x).toLowerCase())
      : []
  );

  const visibleIsland = String(audit.visibleIsland || '').toLowerCase();
  if (visibleIsland === 'none') {
    out.hasIsland = false;
    out.islandHasSink = false;
    out.islandHasHob = false;
    if (out.category === 'Kitchen') {
      out.seatingPackId = 'none';
    }
  } else if (visibleIsland === 'plain') {
    out.hasIsland = true;
    out.islandHasSink = false;
    out.islandHasHob = false;
  } else if (visibleIsland === 'with-sink') {
    out.hasIsland = true;
    out.islandHasSink = true;
    out.islandHasHob = false;
  } else if (visibleIsland === 'with-hob') {
    out.hasIsland = true;
    out.islandHasSink = false;
    out.islandHasHob = true;
  }

  const rawDoor = String(out.doorProfile || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{2,48}$/.test(rawDoor)) {
    out.doorProfile = 'slab';
  } else {
    out.doorProfile = rawDoor;
  }

  const validSeatingPacks = new Set([
    'boucle-bar-stools',
    'walnut-saddle-stools',
    'brass-velvet-chairs',
    'minimalist-wire-stools',
    'breakfast-bench',
    'none',
  ]);
  if (!validSeatingPacks.has(String(out.seatingPackId || ''))) {
    out.seatingPackId =
      out.category === 'Wardrobe'
        ? 'brass-velvet-chairs'
        : out.hasIsland
        ? 'boucle-bar-stools'
        : 'none';
  }

  const validWardrobeOrgs = new Set([
    'tailored-boutique',
    'long-dress-gala',
    'folded-knitwear-grid',
    'suit-trouser-valet',
    'shoe-bag-boutique',
  ]);
  if (
    out.category === 'Wardrobe' &&
    !validWardrobeOrgs.has(String(out.wardrobeOrganizerId || ''))
  ) {
    out.wardrobeOrganizerId = 'tailored-boutique';
  }

  const validKitchenStyling = new Set([
    'lived-in-chef',
    'espresso-coffee-bar',
    'botanical-atelier',
    'minimal-architectural',
  ]);
  if (
    out.category === 'Kitchen' &&
    !validKitchenStyling.has(String(out.kitchenStylingId || ''))
  ) {
    out.kitchenStylingId = 'minimal-architectural';
  }

  const visibleUppers = String(audit.visibleUpperCabinets || '').toLowerCase();

  const scrubModuleList = (list: unknown, isReturnWing: boolean): unknown => {
    if (!Array.isArray(list)) return list;
    return list.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const mod = { ...(entry as Record<string, unknown>) };
      let kind = String(mod.kind || '');

      if (out.category === 'Kitchen') {
        if (kind === 'tall-oven' && !appliances.has('built-in-oven')) {
          kind = 'tall-pantry';
        }
        if (kind === 'tall-fridge' && !appliances.has('tall-fridge')) {
          kind = 'tall-pantry';
        }
        if (kind === 'base-dishwasher' && !appliances.has('dishwasher')) {
          kind = 'base-doors';
        }
        if (kind === 'base-wine' && !appliances.has('wine-cooler')) {
          kind = 'base-doors';
        }
        if (
          kind === 'base-sink' &&
          !appliances.has('sink-faucet') &&
          visibleIsland !== 'with-sink'
        ) {
          kind = 'base-doors';
        }
        if (kind === 'base-hob' && !appliances.has('hob-cooktop')) {
          kind = 'base-drawers';
        }
      }

      mod.kind = kind;

      if (!isReturnWing && out.category === 'Kitchen' && visibleUppers === 'none') {
        if (kind !== 'base-hob' || !appliances.has('extractor-hood')) {
          mod.upperStyle = 'none';
          mod.hasUpperCabinet = false;
        }
      }

      return mod;
    });
  };

  out.mainModules = scrubModuleList(out.mainModules, false);
  out.returnModules = scrubModuleList(out.returnModules, true);
  out.leftReturnModules = scrubModuleList(out.leftReturnModules, true);

  const shell =
    out.roomShell && typeof out.roomShell === 'object'
      ? { ...(out.roomShell as Record<string, unknown>) }
      : {};

  const winPos = String(audit.windowPosition || '').toLowerCase();
  if (winPos === 'none') {
    shell.windowOnWall = 'none';
  } else if (winPos === 'back-left') {
    shell.windowOnWall = 'back';
    shell.windowAlign = 'left';
  } else if (winPos === 'back-center') {
    shell.windowOnWall = 'back';
    shell.windowAlign = 'center';
  } else if (winPos === 'back-right') {
    shell.windowOnWall = 'back';
    shell.windowAlign = 'right';
  } else if (winPos === 'left-wall') {
    shell.windowOnWall = 'left';
    shell.hasLeftWall = true;
  } else if (winPos === 'right-wall') {
    shell.windowOnWall = 'right';
    shell.hasRightWall = true;
  }
  out.roomShell = shell;

  const note =
    typeof audit.uncertainOrOccludedNote === 'string'
      ? audit.uncertainOrOccludedNote.trim()
      : '';
  const summary =
    typeof out.detectedSummary === 'string' ? out.detectedSummary.trim() : '';
  if (note && note.toLowerCase() !== 'none' && summary && !summary.includes(note)) {
    out.detectedSummary = `${summary} (${note})`.slice(0, 220);
  }

  return out;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '16mb' }));

  // Serve compressed 3D GLBs and Draco WASM decoders with strong browser caching
  app.use(
    '/models',
    express.static(path.resolve(__dirname, 'public/models'), {
      maxAge: '7d',
      immutable: false,
    })
  );
  app.use(
    '/draco',
    express.static(path.resolve(__dirname, 'public/draco'), {
      maxAge: '30d',
      immutable: true,
    })
  );

  // Explicitly ensure public /catalog paths cannot expose private developer catalog files
  app.use('/catalog', (_req, res) => {
    res.status(403).json({
      error: 'Catalog storage is restricted to verified developer access.',
    });
  });

  // Developer-only private catalog inspection & management routes
  app.get('/api/dev/catalog', async (req, res) => {
    const authCheck = await verifyDeveloperRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    try {
      const packs: Record<string, unknown> = {};
      for (const packKey of Object.keys(ALLOWED_CATALOG_PACKS)) {
        const filePath = resolveSafeCatalogFile(packKey);
        if (!filePath) continue;
        const raw = await fs.readFile(filePath, 'utf8');
        packs[packKey] = JSON.parse(raw);
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        storage: 'developer-catalog/',
        developerEmail: authCheck.email,
        packs,
      });
    } catch (err) {
      console.error('[dev-catalog] Read error:', err);
      res.status(500).json({ error: 'Could not read private developer catalog files.' });
    }
  });

  app.get('/api/dev/catalog/:pack', async (req, res) => {
    const authCheck = await verifyDeveloperRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const packKey = String(req.params.pack || '');
    const filePath = resolveSafeCatalogFile(packKey);
    if (!filePath) {
      res.status(404).json({ error: 'Unknown catalog pack.' });
      return;
    }

    try {
      const raw = await fs.readFile(filePath, 'utf8');
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        pack: packKey,
        fileName: ALLOWED_CATALOG_PACKS[packKey],
        data: JSON.parse(raw),
      });
    } catch (err) {
      console.error(`[dev-catalog] Read ${packKey} error:`, err);
      res.status(500).json({ error: 'Could not load catalog pack.' });
    }
  });

  app.put('/api/dev/catalog/:pack', async (req, res) => {
    const authCheck = await verifyDeveloperRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const packKey = String(req.params.pack || '');
    const filePath = resolveSafeCatalogFile(packKey);
    if (!filePath) {
      res.status(404).json({ error: 'Unknown catalog pack.' });
      return;
    }

    const payload = req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      res.status(400).json({ error: 'Catalog pack must be a valid JSON object.' });
      return;
    }

    const rec = payload as Record<string, unknown>;
    if (packKey === 'index') {
      if (!rec.packs || typeof rec.packs !== 'object' || Array.isArray(rec.packs)) {
        res.status(400).json({ error: 'Index manifest must contain a "packs" object.' });
        return;
      }
    } else if (!Array.isArray(rec.items)) {
      res.status(400).json({ error: 'Catalog pack must contain an "items" array.' });
      return;
    }

    try {
      const serialized = JSON.stringify(payload, null, 2) + '\n';
      const tmpPath = `${filePath}.${Date.now()}.tmp`;
      if (!tmpPath.startsWith(DEV_CATALOG_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid catalog path.' });
        return;
      }
      await fs.writeFile(tmpPath, serialized, 'utf8');
      await fs.rename(tmpPath, filePath);
      res.json({
        ok: true,
        pack: packKey,
        fileName: ALLOWED_CATALOG_PACKS[packKey],
        data: payload,
      });
    } catch (err) {
      console.error(`[dev-catalog] Write ${packKey} error:`, err);
      res.status(500).json({ error: 'Failed to save catalog pack.' });
    }
  });

  app.post('/api/analyze-room-photo', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;

      const photoParts: CleanPhotoPart[] = [];

      if (Array.isArray(body.images) && body.images.length > 0) {
        for (const item of body.images.slice(0, 3)) {
          if (!item || typeof item !== 'object') {
            res.status(400).json({
              error: 'Invalid photo entry. Please upload valid JPG, PNG, or WebP images.',
            });
            return;
          }
          const rec = item as Record<string, unknown>;
          const clean = validatePhotoInput(rec.imageBase64, rec.mimeType);
          if (!clean) {
            res.status(400).json({
              error: 'Invalid image encoding or oversized photo. Please upload JPG, PNG, or WebP images under 6 MB each.',
            });
            return;
          }
          photoParts.push(clean);
        }
      } else {
        const clean = validatePhotoInput(body.imageBase64, body.mimeType);
        if (!clean) {
          res.status(400).json({
            error: 'Please provide 1 to 3 valid room photos (JPG, PNG, or WebP under 6 MB).',
          });
          return;
        }
        photoParts.push(clean);
      }

      const boards = sanitizeCandidates(body.availableBoards);
      const stones = sanitizeCandidates(body.availableStones);
      const hardware = sanitizeCandidates(body.availableHardware);

      const ai = getGeminiClient();

      const catalogContext = JSON.stringify({
        boards,
        stones,
        hardware,
      });

      const systemInstruction = [
        'You are an architectural joinery and interior layout surveyor for a Kenyan kitchen and wardrobe 3D configurator.',
        'Analyze the uploaded photo(s) (1 to 3 angles of the same existing kitchen, wardrobe, or room) and reconstruct one accurate, non-hallucinated modular 3D blueprint in JSON.',
        'STRICT ANTI-HALLUCINATION PROTOCOL:',
        'Step 1 — Fill visualAudit FIRST based strictly on what is directly visible in the pixels:',
        '  - Never invent appliances, sinks, hobs, wine racks, dishwashers, islands, waterfall stone edges, LED strips, or windows unless directly seen in the photo(s).',
        '  - If a tall cabinet has plain doors and no visible oven glass/screen or stainless fridge doors, mark tall-pantry instead of guessing tall-oven or tall-fridge.',
        '  - If a base bay is closed cabinet doors and no dishwasher control panel or glass wine door is visible, use base-doors or base-drawers.',
        '  - If an area is cropped, dark, or occluded by furniture, note it briefly in visualAudit.uncertainOrOccludedNote rather than inventing features.',
        'Step 2 — Construct the modular blueprint consistent with visualAudit:',
        '1. If none of the images show an interior room, kitchen, cabinetry, or wardrobe space, set isValidRoom=false and explain briefly in detectedSummary.',
        '2. Identify category: "Kitchen" or "Wardrobe".',
        '3. Identify shape: "straight" (single wall run), "l-shape" (main wall + left OR right return), "u-shape" (main wall + both left and right returns), "island" (back wall + center island), or "wardrobe".',
        '4. For l-shape, check which side of the back wall comes toward the viewer: set returnSide="left" or "right". For u-shape use "both". Otherwise "none".',
        '5. Count actual cabinet doors/drawer stacks along the visible run (1 bay ≈ 0.6m, mainWallMeters 1.8..6.0, returnWallMeters 1.2..3.6, leftReturnMeters 1.2..3.6, islandMeters 1.2..3.0). Do NOT pad extra bays that are not visible.',
        '6. Kitchen mainModules (left-to-right along back wall): "tall-oven", "tall-pantry", "tall-fridge", "base-doors", "base-drawers", "base-sink", "base-hob", "base-dishwasher", "base-wine", "base-open-shelves".',
        '   Set upperStyle strictly per bay: "none" (if wall above counter is empty, tiled, or windowed!), "cabinet" (solid overhead doors), "glass-cabinet" (glass-front uppers), or "open-shelf" (floating shelves). Keep hasUpperCabinet=(upperStyle !== "none").',
        '   For returnModules and leftReturnModules (back-to-front along wing), use base kinds only with upperStyle="none" and hasUpperCabinet=false.',
        '7. Wardrobe mainModules (left-to-right): "hanging-glass", "hanging-solid", "sliding-mirror", "shelves-drawers", "tall-linen", "vanity-desk". Set hasIsland=true ONLY if a center dresser island is clearly visible.',
        '8. Detect doorProfile ("slab" | "shaker-frame" | "fluted-reed"), handleStyle ("bar" | "gola-handleless" | "knobs"), backsplashStyle ("matching-stone" | "subway-tile" | "herringbone-tile" | "fluted-wood"), hoodStyle ("chimney" | "concealed" | "canopy"), islandWaterfall (true ONLY if countertop stone visibly cascades down the sides), underCabinetLed (true ONLY if strip lighting is visibly lit), and windowPosition ("none" | "back-left" | "back-center" | "back-right" | "left-wall" | "right-wall").',
        '9. Match visible styling & furniture packs accurately without inventing unseen items:',
        '   - seatingPackId: "boucle-bar-stools" | "walnut-saddle-stools" | "brass-velvet-chairs" | "minimalist-wire-stools" | "breakfast-bench" | "none" (set "none" if no stools, chairs, or banquette are visibly present in the photo).',
        '   - For Kitchen: kitchenStylingId ("lived-in-chef" | "espresso-coffee-bar" | "botanical-atelier" | "minimal-architectural") matching counter clutter, espresso machine, plants, or clean minimalism.',
        '   - For Wardrobe: wardrobeOrganizerId ("tailored-boutique" | "long-dress-gala" | "folded-knitwear-grid" | "suit-trouser-valet" | "shoe-bag-boutique") matching visible hanging garments, folded knitwear, or shoe/bag displays.',
        '10. Sample accurate hex colors for roomShell: wallHex, floorHex, ceilingHex, floorStyle ("tile" | "wood" | "polished-screed"), hasLeftWall, hasRightWall.',
        '11. Pick the closest available board ID, stone ID, and hardware ID from the provided catalog JSON.',
      ].join('\n');

      const moduleSchema = {
        type: Type.OBJECT,
        properties: {
          kind: {
            type: Type.STRING,
            description:
              'Kitchen: tall-oven | tall-pantry | tall-fridge | base-doors | base-drawers | base-sink | base-hob | base-dishwasher | base-wine | base-open-shelves. Wardrobe: hanging-glass | hanging-solid | sliding-mirror | shelves-drawers | tall-linen | vanity-desk',
          },
          upperStyle: {
            type: Type.STRING,
            description: 'none | cabinet | glass-cabinet | open-shelf',
          },
          hasUpperCabinet: {
            type: Type.BOOLEAN,
          },
        },
        required: ['kind', 'upperStyle'],
      };

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          isValidRoom: { type: Type.BOOLEAN },
          visualAudit: {
            type: Type.OBJECT,
            properties: {
              observedCabinetColor: { type: Type.STRING },
              observedCountertop: { type: Type.STRING },
              observedAppliances: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Strictly visible items only: built-in-oven, tall-fridge, hob-cooktop, sink-faucet, dishwasher, wine-cooler, extractor-hood, or none',
              },
              visibleUpperCabinets: {
                type: Type.STRING,
                description: 'solid | glass | open-shelf | mixed | none',
              },
              visibleIsland: {
                type: Type.STRING,
                description: 'none | plain | with-sink | with-hob',
              },
              windowPosition: {
                type: Type.STRING,
                description:
                  'none | back-left | back-center | back-right | left-wall | right-wall',
              },
              uncertainOrOccludedNote: {
                type: Type.STRING,
                description: 'Short note if an edge or appliance is unclear, or "none"',
              },
            },
            required: [
              'observedAppliances',
              'visibleUpperCabinets',
              'visibleIsland',
              'windowPosition',
            ],
          },
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          shape: { type: Type.STRING },
          returnSide: { type: Type.STRING },
          mainWallMeters: { type: Type.NUMBER },
          returnWallMeters: { type: Type.NUMBER },
          leftReturnMeters: { type: Type.NUMBER },
          hasIsland: { type: Type.BOOLEAN },
          islandMeters: { type: Type.NUMBER },
          islandWaterfall: { type: Type.BOOLEAN },
          islandHasSink: { type: Type.BOOLEAN },
          islandHasHob: { type: Type.BOOLEAN },
          underCabinetLed: { type: Type.BOOLEAN },
          doorProfile: {
            type: Type.STRING,
            description: 'slab | shaker-frame | fluted-reed',
          },
          seatingPackId: {
            type: Type.STRING,
            description:
              'boucle-bar-stools | walnut-saddle-stools | brass-velvet-chairs | minimalist-wire-stools | breakfast-bench | none',
          },
          wardrobeOrganizerId: {
            type: Type.STRING,
            description:
              'tailored-boutique | long-dress-gala | folded-knitwear-grid | suit-trouser-valet | shoe-bag-boutique',
          },
          kitchenStylingId: {
            type: Type.STRING,
            description:
              'lived-in-chef | espresso-coffee-bar | botanical-atelier | minimal-architectural',
          },
          handleStyle: { type: Type.STRING },
          backsplashStyle: { type: Type.STRING },
          hoodStyle: { type: Type.STRING },
          mainModules: {
            type: Type.ARRAY,
            items: moduleSchema,
          },
          returnModules: {
            type: Type.ARRAY,
            items: moduleSchema,
          },
          leftReturnModules: {
            type: Type.ARRAY,
            items: moduleSchema,
          },
          roomShell: {
            type: Type.OBJECT,
            properties: {
              wallHex: { type: Type.STRING },
              floorHex: { type: Type.STRING },
              ceilingHex: { type: Type.STRING },
              floorStyle: { type: Type.STRING },
              hasLeftWall: { type: Type.BOOLEAN },
              hasRightWall: { type: Type.BOOLEAN },
              windowOnWall: { type: Type.STRING },
              windowAlign: { type: Type.STRING },
            },
            required: ['wallHex', 'floorHex', 'ceilingHex', 'windowOnWall'],
          },
          recommendedBoardId: { type: Type.STRING },
          recommendedStoneId: { type: Type.STRING },
          recommendedHardwareId: { type: Type.STRING },
          detectedSummary: { type: Type.STRING },
        },
        required: [
          'isValidRoom',
          'visualAudit',
          'title',
          'category',
          'shape',
          'returnSide',
          'mainWallMeters',
          'mainModules',
          'roomShell',
          'detectedSummary',
        ],
      };

      const attempts: Array<{ model: string; useThinking: boolean; delayBeforeMs: number }> = [
        { model: 'gemini-4-hydrogen', useThinking: true, delayBeforeMs: 0 },
        { model: 'gemini-3.5-flash-lite', useThinking: false, delayBeforeMs: 350 },
        { model: 'gemini-4-hydrogen', useThinking: true, delayBeforeMs: 900 },
      ];

      let parsed: Record<string, unknown> | null = null;
      let lastError: unknown = null;

      const angleNote =
        photoParts.length > 1
          ? `These ${photoParts.length} photos show different angles of the same room. Cross-reference every angle for corners, appliances, backsplash, handles, and flooring. Do not invent anything hidden.`
          : 'Audit strictly what is visible in this photo first, then map bays left-to-right. Do not guess hidden appliances.';

      for (const attempt of attempts) {
        if (attempt.delayBeforeMs > 0) {
          await sleep(attempt.delayBeforeMs + Math.round(Math.random() * 200));
        }

        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: {
              parts: [
                ...photoParts.map((p) => ({
                  inlineData: {
                    mimeType: p.mimeType,
                    data: p.data,
                  },
                })),
                {
                  text: `${angleNote}\nMatch finishes from this available catalog:\n${catalogContext}`,
                },
              ],
            },
            config: {
              systemInstruction,
              ...(attempt.useThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              responseMimeType: 'application/json',
              responseSchema,
            },
          });

          const rawText = (response.text ?? '').trim();
          const obj = parseModelJsonObject(rawText);
          if (obj) {
            parsed = obj;
            break;
          }
          lastError = new Error('Empty or non-object JSON returned from vision model.');
        } catch (err: unknown) {
          lastError = err;
          if (!isTransientGeminiError(err)) {
            throw err;
          }
          console.info(
            `[room-analyzer] ${attempt.model} busy (HTTP ${extractErrorStatus(err)}), trying next model...`
          );
        }
      }

      if (!parsed) {
        if (lastError && extractErrorStatus(lastError) !== 500) {
          throw lastError;
        }
        res.status(502).json({
          error: 'Could not interpret the photo cleanly. Please try a wider, well-lit angle.',
        });
        return;
      }

      if (parsed.isValidRoom === false) {
        res.status(422).json({
          error:
            typeof parsed.detectedSummary === 'string' && parsed.detectedSummary
              ? parsed.detectedSummary
              : 'That image does not appear to show a kitchen or wardrobe space. Please upload a room photo.',
        });
        return;
      }

      const reconciled = reconcileBlueprintWithAudit(parsed);

      res.json({
        blueprint: reconciled,
        recommendedBoardId:
          typeof reconciled.recommendedBoardId === 'string'
            ? reconciled.recommendedBoardId
            : undefined,
        recommendedStoneId:
          typeof reconciled.recommendedStoneId === 'string'
            ? reconciled.recommendedStoneId
            : undefined,
        recommendedHardwareId:
          typeof reconciled.recommendedHardwareId === 'string'
            ? reconciled.recommendedHardwareId
            : undefined,
        detectedSummary:
          typeof reconciled.detectedSummary === 'string'
            ? reconciled.detectedSummary
            : 'Room layout scanned into editable 3D blueprint.',
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'MISSING_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      console.error('Analyze room photo error:', err);
      const status = extractErrorStatus(err);
      const userMessage = formatGeminiUserError(err, status);

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: userMessage,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const compressibleMime: Record<string, string> = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.wasm': 'application/wasm',
    };

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (!acceptEncoding.includes('gzip')) return next();

      const reqPath = req.path === '/' ? '/index.html' : req.path;
      const ext = path.extname(reqPath).toLowerCase();
      const contentType = compressibleMime[ext];
      if (!contentType) return next();

      const filePath = path.resolve(distDir, '.' + reqPath);
      if (!filePath.startsWith(distDir + path.sep)) return next();
      if (!fsSync.existsSync(filePath)) return next();
      const stat = fsSync.statSync(filePath);
      if (!stat.isFile() || stat.size < 1024) return next();

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      if (reqPath.startsWith('/assets/') && !reqPath.startsWith('/assets/worktops/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (ext === '.html') {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fsSync.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) next();
        else res.end();
      });
      stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
    });

    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (normalized.includes('/assets/') && !normalized.includes('/assets/worktops/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Jenga3D server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
