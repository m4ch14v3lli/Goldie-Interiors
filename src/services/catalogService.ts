import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminUserRecord,
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialOption,
  CapturedLead,
  CounterMaterialOption,
  DEFAULT_WHITE_LABEL,
  HARDWARE_FINISHES,
  HardwareFinishOption,
  StudioSecurityConfig,
  WhiteLabelConfig,
} from '../data/catalog';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';

export type CatalogCollectionName =
  | 'catalog_boards'
  | 'catalog_stones'
  | 'catalog_hardware';

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(hex: string, fallback = '#CCCCCC'): string {
  const trimmed = hex.trim();
  if (HEX_PATTERN.test(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

export function slugifyCatalogId(prefix: string, name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Date.now().toString(36).slice(-5);
  const candidate = `${prefix}-${base || 'swatch'}-${suffix}`;
  return candidate.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
}

export function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function finishPresetToPBR(
  finishType: CabinetMaterialOption['finishType']
): {
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
} {
  if (finishType === 'High-Gloss UV') {
    return { roughness: 0.08, metalness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.06 };
  }
  if (finishType === 'Super-Matte Acrylic') {
    return { roughness: 0.82, metalness: 0.08, clearcoat: 0.05, clearcoatRoughness: 0.8 };
  }
  return { roughness: 0.56, metalness: 0.03, clearcoat: 0.14, clearcoatRoughness: 0.45 };
}

export function hardwareStyleToPBR(
  style: HardwareFinishOption['finishStyle']
): { metalness: number; roughness: number } {
  if (style === 'matte-anodized') {
    return { metalness: 0.55, roughness: 0.65 };
  }
  return { metalness: 0.92, roughness: 0.22 };
}

function formatDocTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('en-KE', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof ts === 'string' && ts.trim()) return ts;
  return 'Just now';
}

// =========================================================================
// ADMIN AUTHORIZATION CHECK
// =========================================================================

export async function verifyIsStudioAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// =========================================================================
// LIVE CATALOG & CONFIG SUBSCRIPTIONS (BOUNDED)
// =========================================================================

export function subscribeBoardsCatalog(
  onData: (boards: CabinetMaterialOption[], hasCloudDocs: boolean) => void
): () => void {
  const path = 'catalog_boards';
  const q = query(
    collection(db, path),
    where('sortOrder', '>=', 0),
    orderBy('sortOrder', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(CABINET_MATERIALS, false);
        return;
      }
      const cloudItems: CabinetMaterialOption[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          name: String(raw.name || ''),
          shortName: String(raw.shortName || ''),
          brandCode: String(raw.brandCode || ''),
          origin: String(raw.origin || ''),
          finishType:
            raw.finishType === 'High-Gloss UV' ||
            raw.finishType === 'Super-Matte Acrylic'
              ? raw.finishType
              : 'Textured Melamine',
          priceMultiplier: Number(raw.priceMultiplier ?? 1),
          swatchHex: sanitizeHexColor(String(raw.swatchHex || '#F5F6F8')),
          secondaryHex: sanitizeHexColor(String(raw.secondaryHex || '#E2E5EC')),
          roughness: Number(raw.roughness ?? 0.4),
          metalness: Number(raw.metalness ?? 0.04),
          clearcoat: Number(raw.clearcoat ?? 0.3),
          clearcoatRoughness: Number(raw.clearcoatRoughness ?? 0.3),
          description: String(raw.description || ''),
          isAvailable: Boolean(raw.isAvailable),
          stockNote: String(raw.stockNote || ''),
          isCustom: Boolean(raw.isCustom),
          sortOrder: Number(raw.sortOrder ?? 10),
        };
      });

      const cloudById = new Map(cloudItems.map((c) => [c.id, c]));
      const mergedBuiltIns = CABINET_MATERIALS.map((localItem) => {
        const override = cloudById.get(localItem.id);
        return override ? override : localItem;
      });
      const builtInIds = new Set(CABINET_MATERIALS.map((i) => i.id));
      const extraCloudItems = cloudItems.filter((c) => !builtInIds.has(c.id));
      const merged = [...mergedBuiltIns, ...extraCloudItems].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );

      onData(merged, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeStonesCatalog(
  onData: (stones: CounterMaterialOption[], hasCloudDocs: boolean) => void
): () => void {
  const path = 'catalog_stones';
  const q = query(
    collection(db, path),
    where('sortOrder', '>=', 0),
    orderBy('sortOrder', 'asc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(COUNTER_MATERIALS, false);
        return;
      }
      const cloudItems: CounterMaterialOption[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          name: String(raw.name || ''),
          shortName: String(raw.shortName || ''),
          slabThickness: String(raw.slabThickness || '20mm'),
          stonePattern: raw.stonePattern === 'granite' ? 'granite' : 'veined',
          pricePerMeterKES: Number(raw.pricePerMeterKES ?? 20000),
          swatchHex: sanitizeHexColor(String(raw.swatchHex || '#F2F3F5')),
          veinHex: sanitizeHexColor(String(raw.veinHex || '#C5C9D1')),
          roughness: Number(raw.roughness ?? 0.14),
          clearcoat: Number(raw.clearcoat ?? 0.9),
          description: String(raw.description || ''),
          isAvailable: Boolean(raw.isAvailable),
          stockNote: String(raw.stockNote || ''),
          isCustom: Boolean(raw.isCustom),
          sortOrder: Number(raw.sortOrder ?? 10),
        };
      });

      const cloudById = new Map(cloudItems.map((c) => [c.id, c]));
      const mergedBuiltIns = COUNTER_MATERIALS.map((localItem) => {
        const override = cloudById.get(localItem.id);
        return override ? override : localItem;
      });
      const builtInIds = new Set(COUNTER_MATERIALS.map((i) => i.id));
      const extraCloudItems = cloudItems.filter((c) => !builtInIds.has(c.id));
      const merged = [...mergedBuiltIns, ...extraCloudItems].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );

      onData(merged, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeHardwareCatalog(
  onData: (hardware: HardwareFinishOption[], hasCloudDocs: boolean) => void
): () => void {
  const path = 'catalog_hardware';
  const q = query(
    collection(db, path),
    where('sortOrder', '>=', 0),
    orderBy('sortOrder', 'asc'),
    limit(500)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(HARDWARE_FINISHES, false);
        return;
      }
      const cloudItems: HardwareFinishOption[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          name: String(raw.name || ''),
          finishStyle:
            raw.finishStyle === 'matte-anodized' ? 'matte-anodized' : 'brushed-metal',
          swatchHex: sanitizeHexColor(String(raw.swatchHex || '#D4A853')),
          metalness: Number(raw.metalness ?? 0.9),
          roughness: Number(raw.roughness ?? 0.22),
          priceDeltaKES: Number(raw.priceDeltaKES ?? 0),
          isAvailable: Boolean(raw.isAvailable),
          stockNote: String(raw.stockNote || ''),
          isCustom: Boolean(raw.isCustom),
          sortOrder: Number(raw.sortOrder ?? 10),
        };
      });

      const cloudById = new Map(cloudItems.map((c) => [c.id, c]));
      const mergedBuiltIns = HARDWARE_FINISHES.map((localItem) => {
        const override = cloudById.get(localItem.id);
        return override ? override : localItem;
      });
      const builtInIds = new Set(HARDWARE_FINISHES.map((i) => i.id));
      const extraCloudItems = cloudItems.filter((c) => !builtInIds.has(c.id));
      const merged = [...mergedBuiltIns, ...extraCloudItems].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );

      onData(merged, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeStudioPublicConfig(
  onData: (config: WhiteLabelConfig) => void
): () => void {
  const path = 'studio_config/public';
  return onSnapshot(
    doc(db, 'studio_config', 'public'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_WHITE_LABEL);
        return;
      }
      const raw = snap.data();
      onData({
        studioName: String(raw.studioName || DEFAULT_WHITE_LABEL.studioName),
        cityTag: String(raw.cityTag || DEFAULT_WHITE_LABEL.cityTag),
        whatsappNumber: String(
          raw.whatsappNumber || DEFAULT_WHITE_LABEL.whatsappNumber
        ),
        baseRateFactor: Number(raw.baseRateFactor ?? 1.0),
        rangeSpreadPercent: Number(raw.rangeSpreadPercent ?? 15),
        fabricationWeeks: String(
          raw.fabricationWeeks || DEFAULT_WHITE_LABEL.fabricationWeeks
        ),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// =========================================================================
// ADMIN-GATED SUBSCRIPTIONS (SECURITY CONFIG, ADMINS, LEADS)
// =========================================================================

export function subscribeStudioSecurityConfig(
  onData: (config: StudioSecurityConfig) => void
): () => void {
  const path = 'studio_config/security';
  return onSnapshot(
    doc(db, 'studio_config', 'security'),
    (snap) => {
      if (!snap.exists()) {
        onData({ pinEnabled: false, pinHash: '' });
        return;
      }
      const raw = snap.data();
      onData({
        pinEnabled: Boolean(raw.pinEnabled),
        pinHash: String(raw.pinHash || ''),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAdminUsers(
  onData: (admins: AdminUserRecord[]) => void
): () => void {
  const path = 'admins';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const records: AdminUserRecord[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          uid: String(raw.uid || d.id),
          email: String(raw.email || ''),
          label: String(raw.label || 'Studio Admin'),
          addedBy: String(raw.addedBy || ''),
          createdAt: formatDocTimestamp(raw.createdAt),
        };
      });
      onData(records);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCapturedLeads(
  onData: (leads: CapturedLead[]) => void
): () => void {
  const path = 'leads';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: CapturedLead[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          fullName: String(raw.fullName || ''),
          whatsapp: String(raw.whatsapp || ''),
          estate: String(raw.estate || ''),
          timeline: String(raw.timeline || ''),
          layoutName: String(raw.layoutName || ''),
          wallLengthMeters: Number(raw.wallLengthMeters ?? 0),
          cabinetMaterialName: String(raw.cabinetMaterialName || ''),
          counterMaterialName: String(raw.counterMaterialName || ''),
          hardwareName: String(raw.hardwareName || ''),
          minKES: Number(raw.minKES ?? 0),
          maxKES: Number(raw.maxKES ?? 0),
          createdAt: formatDocTimestamp(raw.createdAt),
        };
      });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// =========================================================================
// MUTATIONS (ADMIN CATALOG & CONFIG + PUBLIC LEAD SUBMISSION)
// =========================================================================

export async function seedDefaultCatalogToCloud(
  currentPublicConfig: WhiteLabelConfig
): Promise<void> {
  const path = 'catalog_boards (batch seed)';
  try {
    const batch = writeBatch(db);

    CABINET_MATERIALS.forEach((b, idx) => {
      batch.set(doc(db, 'catalog_boards', b.id), {
        id: b.id,
        name: b.name,
        shortName: b.shortName,
        brandCode: b.brandCode,
        origin: b.origin,
        finishType: b.finishType,
        priceMultiplier: b.priceMultiplier,
        swatchHex: sanitizeHexColor(b.swatchHex),
        secondaryHex: sanitizeHexColor(b.secondaryHex),
        roughness: b.roughness,
        metalness: b.metalness,
        clearcoat: b.clearcoat,
        clearcoatRoughness: b.clearcoatRoughness,
        description: b.description,
        isAvailable: true,
        stockNote: '',
        isCustom: false,
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });

    COUNTER_MATERIALS.forEach((s, idx) => {
      batch.set(doc(db, 'catalog_stones', s.id), {
        id: s.id,
        name: s.name,
        shortName: s.shortName,
        slabThickness: s.slabThickness,
        stonePattern: s.stonePattern,
        pricePerMeterKES: s.pricePerMeterKES,
        swatchHex: sanitizeHexColor(s.swatchHex),
        veinHex: sanitizeHexColor(s.veinHex),
        roughness: s.roughness,
        clearcoat: s.clearcoat,
        description: s.description,
        isAvailable: true,
        stockNote: '',
        isCustom: false,
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });

    HARDWARE_FINISHES.forEach((h, idx) => {
      batch.set(doc(db, 'catalog_hardware', h.id), {
        id: h.id,
        name: h.name,
        finishStyle: h.finishStyle,
        swatchHex: sanitizeHexColor(h.swatchHex),
        metalness: h.metalness,
        roughness: h.roughness,
        priceDeltaKES: h.priceDeltaKES,
        isAvailable: true,
        stockNote: '',
        isCustom: false,
        sortOrder: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'studio_config', 'public'), {
      studioName: clampString(currentPublicConfig.studioName, 80) || DEFAULT_WHITE_LABEL.studioName,
      cityTag: clampString(currentPublicConfig.cityTag, 120) || DEFAULT_WHITE_LABEL.cityTag,
      whatsappNumber:
        currentPublicConfig.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20) ||
        DEFAULT_WHITE_LABEL.whatsappNumber,
      baseRateFactor: clampNumber(currentPublicConfig.baseRateFactor, 0.5, 3.0),
      rangeSpreadPercent: clampNumber(currentPublicConfig.rangeSpreadPercent, 4, 50),
      fabricationWeeks:
        clampString(currentPublicConfig.fabricationWeeks, 40) ||
        DEFAULT_WHITE_LABEL.fabricationWeeks,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCatalogItemAvailability(
  collectionName: CatalogCollectionName,
  id: string,
  isAvailable: boolean,
  stockNote: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await updateDoc(doc(db, collectionName, id), {
      isAvailable: Boolean(isAvailable),
      stockNote: clampString(stockNote, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBoardPriceMultiplier(
  id: string,
  priceMultiplier: number
): Promise<void> {
  const path = `catalog_boards/${id}`;
  try {
    await updateDoc(doc(db, 'catalog_boards', id), {
      priceMultiplier: Number(clampNumber(priceMultiplier, 0.2, 10.0).toFixed(2)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStonePricePerMeter(
  id: string,
  pricePerMeterKES: number
): Promise<void> {
  const path = `catalog_stones/${id}`;
  try {
    await updateDoc(doc(db, 'catalog_stones', id), {
      pricePerMeterKES: Math.round(clampNumber(pricePerMeterKES, 0, 500000)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateHardwarePriceDelta(
  id: string,
  priceDeltaKES: number
): Promise<void> {
  const path = `catalog_hardware/${id}`;
  try {
    await updateDoc(doc(db, 'catalog_hardware', id), {
      priceDeltaKES: Math.round(clampNumber(priceDeltaKES, 0, 500000)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateCustomBoardInput {
  name: string;
  shortName: string;
  brandCode: string;
  origin: string;
  finishType: CabinetMaterialOption['finishType'];
  priceMultiplier: number;
  swatchHex: string;
  secondaryHex: string;
  description: string;
  isAvailable: boolean;
  stockNote: string;
  sortOrder: number;
}

export async function createCustomBoard(
  input: CreateCustomBoardInput
): Promise<string> {
  const id = slugifyCatalogId('board', input.shortName || input.name);
  const path = `catalog_boards/${id}`;
  const pbr = finishPresetToPBR(input.finishType);
  try {
    await setDoc(doc(db, 'catalog_boards', id), {
      id,
      name: clampString(input.name, 80) || 'Custom Board',
      shortName: clampString(input.shortName || input.name, 40) || 'Custom',
      brandCode: clampString(input.brandCode, 40) || 'PG-CUST',
      origin: clampString(input.origin, 80) || 'Studio Custom Range',
      finishType: input.finishType,
      priceMultiplier: Number(clampNumber(input.priceMultiplier, 0.2, 10.0).toFixed(2)),
      swatchHex: sanitizeHexColor(input.swatchHex, '#E5E1DA'),
      secondaryHex: sanitizeHexColor(input.secondaryHex, '#B8ACA0'),
      roughness: pbr.roughness,
      metalness: pbr.metalness,
      clearcoat: pbr.clearcoat,
      clearcoatRoughness: pbr.clearcoatRoughness,
      description: clampString(input.description, 240),
      isAvailable: Boolean(input.isAvailable),
      stockNote: clampString(input.stockNote, 80),
      isCustom: true,
      sortOrder: Math.round(clampNumber(input.sortOrder, 1, 9999)),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreateCustomStoneInput {
  name: string;
  shortName: string;
  slabThickness: string;
  stonePattern: 'veined' | 'granite';
  pricePerMeterKES: number;
  swatchHex: string;
  veinHex: string;
  description: string;
  isAvailable: boolean;
  stockNote: string;
  sortOrder: number;
}

export async function createCustomStone(
  input: CreateCustomStoneInput
): Promise<string> {
  const id = slugifyCatalogId('stone', input.shortName || input.name);
  const path = `catalog_stones/${id}`;
  try {
    await setDoc(doc(db, 'catalog_stones', id), {
      id,
      name: clampString(input.name, 80) || 'Custom Stone',
      shortName: clampString(input.shortName || input.name, 40) || 'Stone',
      slabThickness: clampString(input.slabThickness, 60) || '20mm Mitred',
      stonePattern: input.stonePattern === 'granite' ? 'granite' : 'veined',
      pricePerMeterKES: Math.round(clampNumber(input.pricePerMeterKES, 0, 500000)),
      swatchHex: sanitizeHexColor(input.swatchHex, '#EAE4DC'),
      veinHex: sanitizeHexColor(input.veinHex, '#9A8F82'),
      roughness: input.stonePattern === 'granite' ? 0.16 : 0.13,
      clearcoat: 0.9,
      description: clampString(input.description, 240),
      isAvailable: Boolean(input.isAvailable),
      stockNote: clampString(input.stockNote, 80),
      isCustom: true,
      sortOrder: Math.round(clampNumber(input.sortOrder, 1, 9999)),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreateCustomHardwareInput {
  name: string;
  finishStyle: HardwareFinishOption['finishStyle'];
  swatchHex: string;
  priceDeltaKES: number;
  isAvailable: boolean;
  stockNote: string;
  sortOrder: number;
}

export async function createCustomHardware(
  input: CreateCustomHardwareInput
): Promise<string> {
  const id = slugifyCatalogId('hw', input.name);
  const path = `catalog_hardware/${id}`;
  const pbr = hardwareStyleToPBR(input.finishStyle);
  try {
    await setDoc(doc(db, 'catalog_hardware', id), {
      id,
      name: clampString(input.name, 80) || 'Custom Hardware',
      finishStyle: input.finishStyle,
      swatchHex: sanitizeHexColor(input.swatchHex, '#D4A853'),
      metalness: pbr.metalness,
      roughness: pbr.roughness,
      priceDeltaKES: Math.round(clampNumber(input.priceDeltaKES, 0, 500000)),
      isAvailable: Boolean(input.isAvailable),
      stockNote: clampString(input.stockNote, 80),
      isCustom: true,
      sortOrder: Math.round(clampNumber(input.sortOrder, 1, 9999)),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCatalogItem(
  collectionName: CatalogCollectionName,
  id: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStudioPublicConfig(
  config: WhiteLabelConfig
): Promise<void> {
  const path = 'studio_config/public';
  const digits = config.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 20);
  try {
    await setDoc(doc(db, 'studio_config', 'public'), {
      studioName: clampString(config.studioName, 80) || DEFAULT_WHITE_LABEL.studioName,
      cityTag: clampString(config.cityTag, 120) || DEFAULT_WHITE_LABEL.cityTag,
      whatsappNumber: digits.length >= 7 ? digits : DEFAULT_WHITE_LABEL.whatsappNumber,
      baseRateFactor: Number(clampNumber(config.baseRateFactor, 0.5, 3.0).toFixed(2)),
      rangeSpreadPercent: Math.round(clampNumber(config.rangeSpreadPercent, 4, 50)),
      fabricationWeeks:
        clampString(config.fabricationWeeks, 40) ||
        DEFAULT_WHITE_LABEL.fabricationWeeks,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveStudioSecurityConfig(
  config: StudioSecurityConfig
): Promise<void> {
  const path = 'studio_config/security';
  try {
    await setDoc(doc(db, 'studio_config', 'security'), {
      pinEnabled: Boolean(config.pinEnabled),
      pinHash: clampString(config.pinHash, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addAdminUser(
  uid: string,
  email: string,
  label: string,
  addedByUid: string
): Promise<void> {
  const cleanUid = uid.trim();
  if (!ID_PATTERN.test(cleanUid) || cleanUid.length > 128) {
    throw new Error('Firebase Auth UID must be 1–128 alphanumeric characters.');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clampString(email, 120),
      label: clampString(label, 80) || 'Studio Manager',
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SubmitLeadInput {
  fullName: string;
  whatsapp: string;
  estate: string;
  timeline: string;
  layoutName: string;
  wallLengthMeters: number;
  cabinetMaterialName: string;
  counterMaterialName: string;
  hardwareName: string;
  minKES: number;
  maxKES: number;
}

export async function submitCapturedLead(
  input: SubmitLeadInput
): Promise<string> {
  const leadId = `lead-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const path = `leads/${leadId}`;
  const minKES = Math.max(0, Math.round(input.minKES));
  const maxKES = Math.max(minKES, Math.round(input.maxKES));

  try {
    await setDoc(doc(db, 'leads', leadId), {
      id: leadId,
      fullName: clampString(input.fullName, 80),
      whatsapp: clampString(input.whatsapp, 25),
      estate: clampString(input.estate, 80),
      timeline: clampString(input.timeline, 40) || '3–4 Weeks',
      layoutName: clampString(input.layoutName, 160),
      wallLengthMeters: Number(clampNumber(input.wallLengthMeters, 0.5, 100.0).toFixed(1)),
      cabinetMaterialName: clampString(input.cabinetMaterialName, 80),
      counterMaterialName: clampString(input.counterMaterialName, 80),
      hardwareName: clampString(input.hardwareName, 80),
      minKES,
      maxKES,
      createdAt: serverTimestamp(),
    });
    return leadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
