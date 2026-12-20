import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import express, { type Request, type Response } from 'express';
import { db } from './src/db/index.ts';
import {
  mediaAssets,
  mediaBlobs,
  mediaSlots,
  studioStateStore,
} from './src/db/schema.ts';
import {
  INITIAL_MEDIA_ASSETS,
  INITIAL_MEDIA_SLOTS,
  INITIAL_STUDIO_STATE,
} from './src/data/initialState.ts';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  detectMimeFromBytes,
  MAX_IMAGE_UPLOAD_BYTES,
  sanitizeFilename,
  sanitizeSvgMarkup,
} from './src/lib/mediaValidation.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import type { MediaAsset, MediaSlot, StudioState } from './src/types/studio.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env['PORT'] || 3000);
const isProd = process.env['NODE_ENV'] === 'production';

// Lazy idempotent database seeding on first request (no eager startup DB probe)
let seedPromise: Promise<void> | null = null;

async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingAssets = await db.select({ id: mediaAssets.id }).from(mediaAssets).limit(1);
      if (existingAssets.length === 0) {
        for (const asset of INITIAL_MEDIA_ASSETS) {
          await db
            .insert(mediaAssets)
            .values({
              id: asset.id,
              name: asset.name,
              filename: asset.filename,
              category: asset.category,
              mimeType: asset.mimeType,
              fileSize: asset.fileSize,
              width: asset.width,
              height: asset.height,
              altText: asset.alt,
              storageType: asset.storageType,
              publicUrl: asset.path,
              version: asset.version,
              isDefault: Boolean(asset.isDefault),
            })
            .onConflictDoNothing();
        }
      }

      // Ensure all defined media slots exist without overwriting admin assignments
      for (const slot of INITIAL_MEDIA_SLOTS) {
        await db
          .insert(mediaSlots)
          .values({
            slotKey: slot.slotKey,
            pageGroup: slot.pageGroup,
            label: slot.label,
            description: slot.description,
            recommendedAspect: slot.recommendedAspect,
            assetId: slot.assetId,
          })
          .onConflictDoNothing();
      }

      const existingState = await db
        .select({ key: studioStateStore.key })
        .from(studioStateStore)
        .where(eq(studioStateStore.key, 'main'))
        .limit(1);

      if (existingState.length === 0) {
        const { media: _m, mediaSlots: _s, ...coreState } = INITIAL_STUDIO_STATE;
        await db
          .insert(studioStateStore)
          .values({
            key: 'main',
            payload: coreState,
          })
          .onConflictDoNothing();
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

function computeAspectLabel(w: number | null, h: number | null): string {
  if (!w || !h || w <= 0 || h <= 0) return 'auto';
  const ratio = w / h;
  if (Math.abs(ratio - 1) < 0.12) return '1:1';
  if (Math.abs(ratio - 16 / 9) < 0.18) return '16:9';
  if (Math.abs(ratio - 4 / 3) < 0.15) return '4:3';
  if (Math.abs(ratio - 3 / 4) < 0.12) return '3:4';
  if (Math.abs(ratio - 9 / 16) < 0.12) return '9:16';
  return `${ratio.toFixed(2)}:1`;
}

function computeUsageMap(
  slots: MediaSlot[],
  statePayload: Partial<StudioState>,
): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  const add = (assetId: string | null | undefined, label: string) => {
    if (!assetId) return;
    const list = usage.get(assetId) ?? [];
    if (!list.includes(label)) list.push(label);
    usage.set(assetId, list);
  };

  for (const slot of slots) {
    if (slot.assetId) {
      add(slot.assetId, `${slot.label}`);
    }
  }

  for (const proj of statePayload.projects ?? []) {
    if (proj.coverAssetId) {
      add(proj.coverAssetId, `Project Cover: ${proj.title}`);
    }
    for (const galId of proj.galleryAssetIds ?? []) {
      add(galId, `Project Gallery: ${proj.title}`);
    }
  }

  for (const ann of statePayload.announcements ?? []) {
    if (ann.coverAssetId) {
      add(ann.coverAssetId, `Dispatch Cover: ${ann.title}`);
    }
  }

  if (statePayload.seo?.ogImageAssetId) {
    add(statePayload.seo.ogImageAssetId, 'SEO Social Preview (OG Image)');
  }

  return usage;
}

function mapAssetRow(
  row: typeof mediaAssets.$inferSelect,
  usage: Map<string, string[]>,
): MediaAsset {
  return {
    id: row.id,
    name: row.name,
    filename: row.filename,
    category: row.category as MediaAsset['category'],
    mimeType: row.mimeType,
    fileSize: row.fileSize,
    width: row.width,
    height: row.height,
    alt: row.altText,
    storageType: row.storageType as MediaAsset['storageType'],
    path: row.publicUrl,
    version: row.version,
    isDefault: row.isDefault,
    aspect: computeAspectLabel(row.width, row.height),
    usedIn: usage.get(row.id) ?? [],
    createdAt: row.createdAt ? row.createdAt.toISOString() : undefined,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : undefined,
  };
}

function mapSlotRow(row: typeof mediaSlots.$inferSelect): MediaSlot {
  return {
    slotKey: row.slotKey as MediaSlot['slotKey'],
    pageGroup: row.pageGroup as MediaSlot['pageGroup'],
    label: row.label,
    description: row.description,
    recommendedAspect: row.recommendedAspect,
    assetId: row.assetId,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : undefined,
  };
}

async function loadPublicBundle() {
  await ensureSeeded();
  const [assetRows, slotRows, stateRows] = await Promise.all([
    db.select().from(mediaAssets),
    db.select().from(mediaSlots),
    db
      .select()
      .from(studioStateStore)
      .where(eq(studioStateStore.key, 'main'))
      .limit(1),
  ]);

  const rawPayload = (stateRows[0]?.payload ?? {}) as Partial<StudioState>;
  const slots = slotRows.map(mapSlotRow);
  const usage = computeUsageMap(slots, rawPayload);
  const assets = assetRows
    .map((r) => mapAssetRow(r, usage))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

  // Never expose private contact inquiries to unauthenticated public callers
  const { inquiries: _redactedInquiries, ...publicCore } = rawPayload;

  return {
    state: {
      ...INITIAL_STUDIO_STATE,
      ...publicCore,
      inquiries: [],
      hero: { ...INITIAL_STUDIO_STATE.hero, ...(publicCore.hero ?? {}) },
      seo: { ...INITIAL_STUDIO_STATE.seo, ...(publicCore.seo ?? {}) },
      appearance: {
        ...INITIAL_STUDIO_STATE.appearance,
        ...(publicCore.appearance ?? {}),
      },
      media: assets,
      mediaSlots: slots,
    } as StudioState,
    assets,
    slots,
  };
}

function parseValidatedUpload(body: unknown): {
  ok: true;
  buffer: Buffer;
  mimeType: string;
  filename: string;
  name: string;
  category: MediaAsset['category'];
  alt: string;
  width: number | null;
  height: number | null;
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid upload request payload.' };
  }
  const input = body as Record<string, unknown>;
  const rawBase64 = typeof input['dataBase64'] === 'string' ? input['dataBase64'] : '';
  const cleanedBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '').trim();

  if (!cleanedBase64) {
    return { ok: false, error: 'No image data provided.' };
  }

  const buffer = Buffer.from(cleanedBase64, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'Uploaded image buffer is empty.' };
  }
  if (buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: 'Image exceeds maximum allowed size of 5 MB.' };
  }

  const detected = detectMimeFromBytes(new Uint8Array(buffer));
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.includes(detected)) {
    return {
      ok: false,
      error: 'Unsupported image format. Allowed types: JPG, PNG, WEBP, SVG.',
    };
  }

  let finalBuffer = buffer;
  if (detected === 'image/svg+xml') {
    const svgCheck = sanitizeSvgMarkup(buffer.toString('utf-8'));
    if (!svgCheck.ok) {
      return { ok: false, error: svgCheck.error ?? 'SVG failed security validation.' };
    }
    finalBuffer = Buffer.from(svgCheck.sanitized, 'utf-8');
  }

  const safeFilename = sanitizeFilename(
    typeof input['filename'] === 'string' ? input['filename'] : 'upload',
  );
  const nameRaw = typeof input['name'] === 'string' ? input['name'].trim() : '';
  const name = (nameRaw || safeFilename.replace(/\.[^.]+$/, '')).slice(0, 120);

  const allowedCategories = new Set([
    'hero',
    'about',
    'discover',
    'projects',
    'tools',
    'resources',
    'updates',
    'contact',
    'branding',
    'decorative',
  ]);
  const rawCat = typeof input['category'] === 'string' ? input['category'] : 'decorative';
  const category = (
    allowedCategories.has(rawCat) ? rawCat : 'decorative'
  ) as MediaAsset['category'];

  const alt =
    typeof input['alt'] === 'string' ? input['alt'].trim().slice(0, 240) : '';

  const width =
    typeof input['width'] === 'number' && Number.isFinite(input['width']) && input['width'] > 0
      ? Math.round(input['width'])
      : null;
  const height =
    typeof input['height'] === 'number' && Number.isFinite(input['height']) && input['height'] > 0
      ? Math.round(input['height'])
      : null;

  return {
    ok: true,
    buffer: finalBuffer,
    mimeType: detected,
    filename: safeFilename,
    name,
    category,
    alt,
    width,
    height,
  };
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));

// Global security headers (no X-Frame-Options so AI Studio iframe works smoothly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------------------------------------------------------------------------
// PUBLIC API ROUTES
// ---------------------------------------------------------------------------

app.get('/api/bootstrap', async (_req: Request, res: Response) => {
  try {
    const bundle = await loadPublicBundle();
    res.setHeader('Cache-Control', 'no-store');
    res.json(bundle);
  } catch (error) {
    console.error('Failed to bootstrap studio state:', error);
    res.status(500).json({ error: 'Failed to load studio content.' });
  }
});

app.get('/api/media/:id/file', async (req: Request, res: Response) => {
  try {
    const assetId = String(req.params['id'] ?? '').trim();
    if (!assetId) {
      res.status(400).json({ error: 'Missing asset ID.' });
      return;
    }

    const [assetRows, blobRows] = await Promise.all([
      db.select().from(mediaAssets).where(eq(mediaAssets.id, assetId)).limit(1),
      db.select().from(mediaBlobs).where(eq(mediaBlobs.assetId, assetId)).limit(1),
    ]);

    if (assetRows.length === 0) {
      res.status(404).json({ error: 'Image asset not found.' });
      return;
    }

    const asset = assetRows[0];
    if (blobRows.length === 0) {
      // Bundled or external asset fallback redirect
      if (asset.publicUrl.startsWith('/src/assets/')) {
        res.redirect(302, asset.publicUrl);
        return;
      }
      res.status(404).json({ error: 'Asset payload missing.' });
      return;
    }

    const data = Buffer.from(blobRows[0].dataBase64, 'base64');
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Content-Length', String(data.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('ETag', `"${asset.id}-v${asset.version}"`);
    // Immutable per version query param (?v=X), instant invalidation on replace!
    res.setHeader(
      'Cache-Control',
      req.query['v'] ? 'public, max-age=31536000, immutable' : 'no-cache, must-revalidate',
    );
    if (asset.mimeType === 'image/svg+xml') {
      res.setHeader(
        'Content-Security-Policy',
        "sandbox; default-src 'none'; style-src 'unsafe-inline'",
      );
    }
    res.send(data);
  } catch (error) {
    console.error('Failed to stream media file:', error);
    res.status(500).json({ error: 'Failed to serve image asset.' });
  }
});

app.post('/api/inquiries', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body['name'] === 'string' ? body['name'].trim().slice(0, 120) : '';
    const email = typeof body['email'] === 'string' ? body['email'].trim().slice(0, 160) : '';
    const topic = typeof body['topic'] === 'string' ? body['topic'].trim().slice(0, 120) : 'General';
    const message = typeof body['message'] === 'string' ? body['message'].trim().slice(0, 2000) : '';

    if (!name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }

    const existingRows = await db
      .select()
      .from(studioStateStore)
      .where(eq(studioStateStore.key, 'main'))
      .limit(1);

    const payload = (existingRows[0]?.payload ?? {}) as Partial<StudioState>;
    const currentInquiries = Array.isArray(payload.inquiries) ? payload.inquiries : [];
    const entry = {
      id: `inq-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      email,
      topic,
      message,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      status: 'New' as const,
    };

    const nextPayload = {
      ...payload,
      inquiries: [entry, ...currentInquiries].slice(0, 200),
      lastSynced: entry.createdAt,
    };

    await db
      .insert(studioStateStore)
      .values({ key: 'main', payload: nextPayload, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: studioStateStore.key,
        set: { payload: nextPayload, updatedAt: new Date() },
      });

    res.status(201).json({ ok: true, inquiry: entry });
  } catch (error) {
    console.error('Failed to save inquiry:', error);
    res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

// ---------------------------------------------------------------------------
// AUTHENTICATED ADMIN API ROUTES
// ---------------------------------------------------------------------------

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.dbUser });
});

app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const [assetRows, slotRows, stateRows] = await Promise.all([
      db.select().from(mediaAssets),
      db.select().from(mediaSlots),
      db
        .select()
        .from(studioStateStore)
        .where(eq(studioStateStore.key, 'main'))
        .limit(1),
    ]);

    const payload = (stateRows[0]?.payload ?? {}) as Partial<StudioState>;
    const slots = slotRows.map(mapSlotRow);
    const usage = computeUsageMap(slots, payload);
    const assets = assetRows
      .map((r) => mapAssetRow(r, usage))
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      state: {
        ...INITIAL_STUDIO_STATE,
        ...payload,
        hero: { ...INITIAL_STUDIO_STATE.hero, ...(payload.hero ?? {}) },
        seo: { ...INITIAL_STUDIO_STATE.seo, ...(payload.seo ?? {}) },
        appearance: {
          ...INITIAL_STUDIO_STATE.appearance,
          ...(payload.appearance ?? {}),
        },
        inquiries: Array.isArray(payload.inquiries)
          ? payload.inquiries
          : INITIAL_STUDIO_STATE.inquiries,
        media: assets,
        mediaSlots: slots,
      },
      assets,
      slots,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.put('/api/admin/state', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const incoming = body['state'] as Partial<StudioState> | undefined;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid studio state payload.' });
      return;
    }

    // Store core CMS content without duplicating media_assets/media_slots tables
    const { media: _m, mediaSlots: _s, ...coreState } = incoming;
    const stamped = {
      ...coreState,
      lastSynced: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    await db
      .insert(studioStateStore)
      .values({ key: 'main', payload: stamped, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: studioStateStore.key,
        set: { payload: stamped, updatedAt: new Date() },
      });

    res.json({ ok: true, lastSynced: stamped.lastSynced });
  } catch (error) {
    console.error('Failed to persist studio state:', error);
    res.status(500).json({ error: 'Failed to save studio state.' });
  }
});

app.post('/api/admin/media', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const parsed = parseValidatedUpload(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const id = `media-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const publicUrl = `/api/media/${id}/file`;

    await db.transaction(async (tx) => {
      await tx.insert(mediaAssets).values({
        id,
        name: parsed.name,
        filename: parsed.filename,
        category: parsed.category,
        mimeType: parsed.mimeType,
        fileSize: parsed.buffer.length,
        width: parsed.width,
        height: parsed.height,
        altText: parsed.alt,
        storageType: 'database',
        publicUrl,
        version: 1,
        isDefault: false,
      });

      await tx.insert(mediaBlobs).values({
        assetId: id,
        dataBase64: parsed.buffer.toString('base64'),
      });
    });

    const slotKey =
      typeof (req.body as Record<string, unknown>)['assignSlotKey'] === 'string'
        ? String((req.body as Record<string, unknown>)['assignSlotKey']).trim()
        : '';

    if (slotKey) {
      await db
        .update(mediaSlots)
        .set({ assetId: id, updatedAt: new Date() })
        .where(eq(mediaSlots.slotKey, slotKey));
    }

    const bundle = await loadPublicBundle();
    const created = bundle.assets.find((a) => a.id === id);
    res.status(201).json({ ok: true, asset: created, assets: bundle.assets, slots: bundle.slots });
  } catch (error) {
    console.error('Failed to upload media asset:', error);
    res.status(500).json({ error: 'Failed to store uploaded image.' });
  }
});

// Atomic replace: preserves original image until new payload passes validation & transaction commits
app.put('/api/admin/media/:id/replace', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const assetId = String(req.params['id'] ?? '').trim();
    const existingRows = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, assetId))
      .limit(1);

    if (existingRows.length === 0) {
      res.status(404).json({ error: 'Image asset not found.' });
      return;
    }

    const parsed = parseValidatedUpload(req.body);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const existing = existingRows[0];
    const nextVersion = (existing.version ?? 1) + 1;
    const publicUrl = `/api/media/${assetId}/file`;

    await db.transaction(async (tx) => {
      await tx
        .insert(mediaBlobs)
        .values({
          assetId,
          dataBase64: parsed.buffer.toString('base64'),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: mediaBlobs.assetId,
          set: {
            dataBase64: parsed.buffer.toString('base64'),
            updatedAt: new Date(),
          },
        });

      await tx
        .update(mediaAssets)
        .set({
          filename: parsed.filename,
          mimeType: parsed.mimeType,
          fileSize: parsed.buffer.length,
          width: parsed.width ?? existing.width,
          height: parsed.height ?? existing.height,
          altText: parsed.alt || existing.altText,
          name: parsed.name || existing.name,
          category: (req.body as Record<string, unknown>)['category']
            ? parsed.category
            : existing.category,
          storageType: 'database',
          publicUrl,
          version: nextVersion,
          updatedAt: new Date(),
        })
        .where(eq(mediaAssets.id, assetId));
    });

    const bundle = await loadPublicBundle();
    const updated = bundle.assets.find((a) => a.id === assetId);
    res.json({ ok: true, asset: updated, assets: bundle.assets, slots: bundle.slots });
  } catch (error) {
    console.error('Failed to replace media asset:', error);
    res.status(500).json({ error: 'Failed to replace image. Original asset preserved.' });
  }
});

app.patch('/api/admin/media/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const assetId = String(req.params['id'] ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;

    const patch: Partial<typeof mediaAssets.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (typeof body['name'] === 'string' && body['name'].trim()) {
      patch.name = body['name'].trim().slice(0, 120);
    }
    if (typeof body['alt'] === 'string') {
      patch.altText = body['alt'].trim().slice(0, 240);
    }
    const allowedCategories = new Set([
      'hero',
      'about',
      'discover',
      'projects',
      'tools',
      'resources',
      'updates',
      'contact',
      'branding',
      'decorative',
    ]);
    if (typeof body['category'] === 'string' && body['category'].trim()) {
      const cat = body['category'].trim();
      if (!allowedCategories.has(cat)) {
        res.status(400).json({ error: 'Invalid media category.' });
        return;
      }
      patch.category = cat;
    }

    await db.update(mediaAssets).set(patch).where(eq(mediaAssets.id, assetId));
    const bundle = await loadPublicBundle();
    res.json({ ok: true, assets: bundle.assets, slots: bundle.slots });
  } catch (error) {
    console.error('Failed to update media metadata:', error);
    res.status(500).json({ error: 'Failed to update image metadata.' });
  }
});

app.delete('/api/admin/media/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const assetId = String(req.params['id'] ?? '').trim();
    const force = req.query['force'] === 'true';

    const bundle = await loadPublicBundle();
    const target = bundle.assets.find((a) => a.id === assetId);
    if (!target) {
      res.status(404).json({ error: 'Image asset not found.' });
      return;
    }

    if (target.usedIn.length > 0 && !force) {
      res.status(409).json({
        error: 'This image is currently in use. Confirm removal to detach it safely before deleting.',
        usedIn: target.usedIn,
      });
      return;
    }

    // Safely detach references inside studio state JSON if forced
    if (target.usedIn.length > 0 && force) {
      const stateRows = await db
        .select()
        .from(studioStateStore)
        .where(eq(studioStateStore.key, 'main'))
        .limit(1);
      if (stateRows.length > 0) {
        const payload = stateRows[0].payload as Partial<StudioState>;
        const nextPayload = {
          ...payload,
          projects: (payload.projects ?? []).map((p) => ({
            ...p,
            coverAssetId: p.coverAssetId === assetId ? null : p.coverAssetId,
            galleryAssetIds: (p.galleryAssetIds ?? []).filter((g) => g !== assetId),
          })),
          announcements: (payload.announcements ?? []).map((a) => ({
            ...a,
            coverAssetId: a.coverAssetId === assetId ? null : a.coverAssetId,
          })),
          seo: payload.seo
            ? {
                ...payload.seo,
                ogImageAssetId:
                  payload.seo.ogImageAssetId === assetId
                    ? null
                    : payload.seo.ogImageAssetId,
              }
            : undefined,
        };
        await db
          .update(studioStateStore)
          .set({ payload: nextPayload, updatedAt: new Date() })
          .where(eq(studioStateStore.key, 'main'));
      }
    }

    await db.delete(mediaAssets).where(eq(mediaAssets.id, assetId));
    const refreshed = await loadPublicBundle();
    res.json({ ok: true, assets: refreshed.assets, slots: refreshed.slots });
  } catch (error) {
    console.error('Failed to delete media asset:', error);
    res.status(500).json({ error: 'Failed to delete image asset.' });
  }
});

app.put('/api/admin/media-slots/:slotKey', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const slotKey = String(req.params['slotKey'] ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const assetId =
      body['assetId'] === null || body['assetId'] === ''
        ? null
        : typeof body['assetId'] === 'string'
          ? body['assetId'].trim()
          : null;

    if (assetId) {
      const exists = await db
        .select({ id: mediaAssets.id })
        .from(mediaAssets)
        .where(eq(mediaAssets.id, assetId))
        .limit(1);
      if (exists.length === 0) {
        res.status(400).json({ error: 'Referenced image asset does not exist.' });
        return;
      }
    }

    await db
      .update(mediaSlots)
      .set({ assetId, updatedAt: new Date() })
      .where(eq(mediaSlots.slotKey, slotKey));

    const bundle = await loadPublicBundle();
    res.json({ ok: true, assets: bundle.assets, slots: bundle.slots });
  } catch (error) {
    console.error('Failed to update media slot:', error);
    res.status(500).json({ error: 'Failed to update page image slot.' });
  }
});

// ---------------------------------------------------------------------------
// VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVING
// ---------------------------------------------------------------------------

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EUPHORIC server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EUPHORIC server:', err);
  process.exit(1);
});
