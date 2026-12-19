import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  AdminUserRecord,
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CabinetMaterialOption,
  CameraPresetId,
  CapturedLead,
  CounterMaterialId,
  CounterMaterialOption,
  DEFAULT_WHITE_LABEL,
  HARDWARE_FINISHES,
  HardwareFinishId,
  HardwareFinishOption,
  KENYAN_ESTATES,
  LAYOUT_OPTIONS,
  LayoutId,
  QuoteCartItem,
  StudioSecurityConfig,
  WhiteLabelConfig,
  aggregateCartQuote,
  calculateQuoteBreakdown,
  formatKES,
} from './data/catalog';
import { StageViewportSection } from './components/StageViewportSection';
import { DEFAULT_PHOTO_FIT, PhotoFitTransform } from './components/Viewport3D';
import { RoomSurfaceKey, RoomSurfacesConfig } from './three/materials';
import { preloadGlbModels } from './three/modelLoader';
import { BOOTSTRAPPED_ADMIN_EMAIL, auth } from './firebase';

const CartQuotePage = lazy(() =>
  import('./components/CartQuotePage').then((m) => ({ default: m.CartQuotePage }))
);
const AdminConsolePage = lazy(() =>
  import('./components/AdminConsolePage').then((m) => ({
    default: m.AdminConsolePage,
  }))
);
const ScenariosGalleryModal = lazy(() =>
  import('./components/ScenariosGalleryModal').then((m) => ({
    default: m.ScenariosGalleryModal,
  }))
);
import {
  RoomBlueprint,
  createDefaultBlueprint,
  getBlueprintMetrics,
  mapBlueprintToBaseLayoutId,
  resizeBlueprintMainWall,
} from './data/blueprint';
import {
  normalizeDoorProfileId,
  resolveDoorProfileSpec,
} from './data/doorProfiles';
import {
  REAL_LIFE_SCENARIOS,
  RealLifeScenario,
  cloneBlueprintForStudio,
  createCompactSnapshotThumbnail,
  loadSavedScenarios,
  persistSavedScenarios,
} from './data/scenarios';
import { analyzeExistingRoomPhoto } from './services/roomAnalyzerService';
import {
  FALLBACK_DOOR_PROFILES,
  FALLBACK_KITCHEN_STYLING,
  FALLBACK_SEATING_PACKS,
  FALLBACK_WARDROBE_ORGANIZERS,
  LoadedAssetCatalogs,
  fetchDeveloperCatalogBundle,
} from './services/assetCatalogService';
import {
  subscribeAdminUsers,
  subscribeBoardsCatalog,
  subscribeCapturedLeads,
  subscribeHardwareCatalog,
  subscribeStonesCatalog,
  subscribeStudioPublicConfig,
  subscribeStudioSecurityConfig,
  submitCapturedLead,
  verifyIsStudioAdmin,
} from './services/catalogService';

type AppPageView = 'studio' | 'cart' | 'admin';

export default function App() {
  const [activePage, setActivePage] = useState<AppPageView>('studio');

  // Firebase Auth & Admin State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminCheckPending, setAdminCheckPending] = useState<boolean>(false);

  // Live Cloud Catalog State (with built-in fallback before/if cloud unseeded)
  const [boards, setBoards] = useState<CabinetMaterialOption[]>(CABINET_MATERIALS);
  const [stones, setStones] = useState<CounterMaterialOption[]>(COUNTER_MATERIALS);
  const [hardwareList, setHardwareList] =
    useState<HardwareFinishOption[]>(HARDWARE_FINISHES);
  const [hasCloudBoards, setHasCloudBoards] = useState<boolean>(false);
  const [hasCloudStones, setHasCloudStones] = useState<boolean>(false);
  const [hasCloudHardware, setHasCloudHardware] = useState<boolean>(false);

  // 3D Studio Active Configuration State
  const [layoutId, setLayoutId] = useState<LayoutId>('l-shape');
  const [wallLengthMeters, setWallLengthMeters] = useState<number>(3.6);
  const [cabinetMaterialId, setCabinetMaterialId] =
    useState<CabinetMaterialId>('supagloss-white');
  const [counterMaterialId, setCounterMaterialId] =
    useState<CounterMaterialId>('white-quartz');
  const [hardwareFinishId, setHardwareFinishId] =
    useState<HardwareFinishId>('brushed-brass');
  const [showHandles, setShowHandles] = useState<boolean>(true);
  const [doorProfileId, setDoorProfileId] = useState<string>('slab');
  const [flooringId, setFlooringId] = useState<string>('');
  const [lockDoorStyleOnScenario, setLockDoorStyleOnScenario] =
    useState<boolean>(false);

  // Quote Cart Items State
  const [cartItems, setCartItems] = useState<QuoteCartItem[]>([
    {
      id: 'initial-item-1',
      layoutId: 'l-shape',
      wallLengthMeters: 3.6,
      cabinetMaterialId: 'supagloss-white',
      counterMaterialId: 'white-quartz',
      hardwareFinishId: 'brushed-brass',
      doorProfileId: 'slab',
      quantity: 1,
      addedAt: 'Active configuration',
    },
  ]);

  // 3D Viewport Inspection Controls
  const [doorsOpen, setDoorsOpen] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [roomPhotoUrl, setRoomPhotoUrl] = useState<string | null>(null);
  const [roomSurfaces, setRoomSurfaces] = useState<RoomSurfacesConfig>({});
  const [customBlueprint, setCustomBlueprint] = useState<RoomBlueprint | null>(null);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [scannedPhotoUrls, setScannedPhotoUrls] = useState<string[]>([]);
  const [photoFit, setPhotoFit] = useState<PhotoFitTransform>(DEFAULT_PHOTO_FIT);
  const [photoInteractionMode, setPhotoInteractionMode] = useState<'fit' | 'orbit'>(
    'fit'
  );
  const [scenariosOpen, setScenariosOpen] = useState<boolean>(false);
  const [scanTriggerTick, setScanTriggerTick] = useState<number>(0);
  const [assetCatalogs, setAssetCatalogs] = useState<LoadedAssetCatalogs>({
    seating: FALLBACK_SEATING_PACKS,
    wardrobeOrganizers: FALLBACK_WARDROBE_ORGANIZERS,
    kitchenStyling: FALLBACK_KITCHEN_STYLING,
    doorProfiles: FALLBACK_DOOR_PROFILES,
  });
  const [catalogScenarios, setCatalogScenarios] =
    useState<RealLifeScenario[]>(REAL_LIFE_SCENARIOS);
  const [savedScenarios, setSavedScenarios] = useState<RealLifeScenario[]>(() =>
    loadSavedScenarios()
  );
  const roomPhotoObjectUrlRef = useRef<string | null>(null);
  const scannedPhotoFilesRef = useRef<File[]>([]);
  const scannedPhotoObjectUrlsRef = useRef<string[]>([]);
  const surfaceObjectUrlsRef = useRef<Partial<Record<RoomSurfaceKey, string>>>({});

  // Lead Capture State (Unlocks KES Estimate)
  const [leadUnlocked, setLeadUnlocked] = useState<boolean>(false);
  const [clientName, setClientName] = useState<string>('');
  const [clientWhatsapp, setClientWhatsapp] = useState<string>('+254 7');
  const [clientEstate, setClientEstate] = useState<string>(KENYAN_ESTATES[0]);
  const [formError, setFormError] = useState<string>('');

  // White-Label Studio & Admin Security / Leads State
  const [whiteLabel, setWhiteLabel] = useState<WhiteLabelConfig>(DEFAULT_WHITE_LABEL);
  const [securityConfig, setSecurityConfig] = useState<StudioSecurityConfig>({
    pinEnabled: false,
    pinHash: '',
  });
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [capturedLeads, setCapturedLeads] = useState<CapturedLead[]>([]);

  // Feedback Toast Notice
  const [copiedNotice, setCopiedNotice] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);
  const captureFnRef = useRef<(() => string) | null>(null);

  const showToast = useCallback((msg: string) => {
    setCopiedNotice(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setCopiedNotice(''), 3200);
  }, []);

  useEffect(() => {
    const conn = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    const isCompactMobile = window.innerWidth < 768;
    const isSlowOrSaveData =
      Boolean(conn?.saveData) ||
      conn?.effectiveType === 'slow-2g' ||
      conn?.effectiveType === '2g' ||
      conn?.effectiveType === '3g';

    // On phones or constrained connections, only load GLBs actually mounted in the active scene.
    if (isCompactMobile || isSlowOrSaveData) {
      return;
    }

    const startPreload = () => {
      preloadGlbModels(
        [
          '/models/extracted/atelier-gooseneck-faucet.glb',
          '/models/extracted/atelier-induction-cookware.glb',
          '/models/extracted/atelier-extractor-hood.glb',
          '/models/extracted/atelier-double-oven-tower.glb',
          '/models/extracted/atelier-french-fridge.glb',
          '/models/eames_chair.glb',
          '/models/taburete_stool.glb',
        ],
        2
      );
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(startPreload, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const warmTimer = window.setTimeout(startPreload, 1500);
    return () => window.clearTimeout(warmTimer);
  }, []);

  useEffect(() => {
    return () => {
      if (roomPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
      }
      scannedPhotoObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      Object.values(surfaceObjectUrlsRef.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const syncDeveloperPrivateCatalog = useCallback(async (activeUser: User | null) => {
    if (
      !activeUser ||
      !activeUser.emailVerified ||
      activeUser.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
    ) {
      setAssetCatalogs({
        seating: FALLBACK_SEATING_PACKS,
        wardrobeOrganizers: FALLBACK_WARDROBE_ORGANIZERS,
        kitchenStyling: FALLBACK_KITCHEN_STYLING,
        doorProfiles: FALLBACK_DOOR_PROFILES,
      });
      setCatalogScenarios(REAL_LIFE_SCENARIOS);
      return;
    }

    try {
      const token = await activeUser.getIdToken();
      const bundle = await fetchDeveloperCatalogBundle(token);
      setAssetCatalogs(bundle.designCatalogs);
      if (bundle.layouts.length > 0) {
        setCatalogScenarios(bundle.layouts);
      }
    } catch {
      // Keep safe built-in defaults if offline
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void syncDeveloperPrivateCatalog(user);
  }, [authReady, user, syncDeveloperPrivateCatalog]);

  const handleUploadRoomPhoto = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file (JPG, PNG, or HEIC).');
        return;
      }
      if (roomPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(file);
      roomPhotoObjectUrlRef.current = nextUrl;
      setRoomPhotoUrl(nextUrl);
      setPhotoFit(DEFAULT_PHOTO_FIT);
      setPhotoInteractionMode('fit');
      showToast('Room photo loaded — drag & pinch cabinets to fit your wall');
    },
    [showToast]
  );

  const handleClearRoomPhoto = useCallback(() => {
    if (roomPhotoObjectUrlRef.current) {
      URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
      roomPhotoObjectUrlRef.current = null;
    }
    setRoomPhotoUrl(null);
    setPhotoFit(DEFAULT_PHOTO_FIT);
    setPhotoInteractionMode('fit');
    showToast('Returned to 3D studio backdrop');
  }, [showToast]);

  const handleResetPhotoFit = useCallback(() => {
    setPhotoFit(DEFAULT_PHOTO_FIT);
    setPhotoInteractionMode('fit');
    showToast('Cabinet alignment reset');
  }, [showToast]);

  const SURFACE_LABELS: Record<RoomSurfaceKey, string> = {
    backWall: 'Back Wall',
    floor: 'Floor',
    leftWall: 'Left Wall',
    rightWall: 'Right Wall',
    ceiling: 'Top / Ceiling',
  };

  const handleUploadRoomSurface = useCallback(
    (slot: RoomSurfaceKey, file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file (JPG, PNG, or HEIC).');
        return;
      }
      // If Full Photo AR backdrop was active, switch back into 3D Room Surfaces cleanly
      if (roomPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
        roomPhotoObjectUrlRef.current = null;
      }
      setRoomPhotoUrl(null);
      setPhotoFit(DEFAULT_PHOTO_FIT);

      const prevSlotUrl = surfaceObjectUrlsRef.current[slot];
      if (prevSlotUrl) {
        URL.revokeObjectURL(prevSlotUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      surfaceObjectUrlsRef.current[slot] = nextUrl;
      setRoomSurfaces((prev) => ({
        ...prev,
        [slot]: { url: nextUrl, tiled: prev[slot]?.tiled ?? false },
      }));
      showToast(`${SURFACE_LABELS[slot]} photo placed in 3D studio`);
    },
    [showToast]
  );

  const handleToggleSurfaceTiled = useCallback((slot: RoomSurfaceKey) => {
    setRoomSurfaces((prev) => {
      const existing = prev[slot];
      if (!existing) return prev;
      return {
        ...prev,
        [slot]: { ...existing, tiled: !existing.tiled },
      };
    });
  }, []);

  const handleClearRoomSurface = useCallback(
    (slot: RoomSurfaceKey) => {
      const prevSlotUrl = surfaceObjectUrlsRef.current[slot];
      if (prevSlotUrl) {
        URL.revokeObjectURL(prevSlotUrl);
        delete surfaceObjectUrlsRef.current[slot];
      }
      setRoomSurfaces((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
      showToast(`${SURFACE_LABELS[slot]} reset to default studio`);
    },
    [showToast]
  );

  const handleClearAllRoomSurfaces = useCallback(() => {
    (Object.keys(surfaceObjectUrlsRef.current) as RoomSurfaceKey[]).forEach((k) => {
      const u = surfaceObjectUrlsRef.current[k];
      if (u) URL.revokeObjectURL(u);
    });
    surfaceObjectUrlsRef.current = {};
    setRoomSurfaces({});
    showToast('All studio room surfaces reset to default');
  }, [showToast]);

  const handleAnalyzeExistingPhoto = useCallback(
    async (filesInput: File[] | File, appendAngles = false) => {
      const incoming = (Array.isArray(filesInput) ? filesInput : [filesInput]).filter(
        (f) => f.type.startsWith('image/')
      );
      if (incoming.length === 0) {
        setScanError('Please select 1 to 3 valid image files (JPG, PNG, or WebP).');
        return;
      }

      const nextFiles = appendAngles
        ? [...scannedPhotoFilesRef.current, ...incoming].slice(0, 3)
        : incoming.slice(0, 3);

      scannedPhotoFilesRef.current = nextFiles;
      scannedPhotoObjectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      const previewUrls = nextFiles.map((f) => URL.createObjectURL(f));
      scannedPhotoObjectUrlsRef.current = previewUrls;
      setScannedPhotoUrls(previewUrls);
      setScanError('');
      setIsAnalyzingPhoto(true);

      try {
        const result = await analyzeExistingRoomPhoto(
          nextFiles,
          boards,
          stones,
          hardwareList
        );

        // Clear Full Photo AR overlay so the reconstructed 3D room shell is immediately visible
        if (roomPhotoObjectUrlRef.current) {
          URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
          roomPhotoObjectUrlRef.current = null;
        }
        setRoomPhotoUrl(null);
        setPhotoFit(DEFAULT_PHOTO_FIT);

        const mappedLayoutId = mapBlueprintToBaseLayoutId(result.blueprint);
        setLayoutId(mappedLayoutId);
        setWallLengthMeters(result.blueprint.mainWallMeters);
        setCustomBlueprint(result.blueprint);
        setDoorProfileId(normalizeDoorProfileId(result.blueprint.doorProfile));
        setCameraPreset('overview');

        if (result.recommendedBoardId) {
          const matchedBoard = boards.find(
            (b) => b.id === result.recommendedBoardId && b.isAvailable
          );
          if (matchedBoard) setCabinetMaterialId(matchedBoard.id);
        }
        if (result.recommendedStoneId) {
          const matchedStone = stones.find(
            (s) => s.id === result.recommendedStoneId && s.isAvailable
          );
          if (matchedStone) setCounterMaterialId(matchedStone.id);
        }
        if (result.recommendedHardwareId) {
          const matchedHw = hardwareList.find(
            (h) => h.id === result.recommendedHardwareId && h.isAvailable
          );
          if (matchedHw) setHardwareFinishId(matchedHw.id);
        }

        showToast(
          nextFiles.length > 1
            ? `${result.blueprint.title} built from ${nextFiles.length} angles`
            : `${result.blueprint.title} reconstructed in 3D`
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not reconstruct layout from photo.';
        setScanError(msg);
      } finally {
        setIsAnalyzingPhoto(false);
      }
    },
    [boards, stones, hardwareList, showToast]
  );

  const handleSelectDoorProfile = useCallback((nextId: string) => {
    const normalized = normalizeDoorProfileId(nextId);
    setDoorProfileId(normalized);
    setCustomBlueprint((prev) => {
      if (!prev) return prev;
      const next = { ...prev, doorProfile: normalized };
      if (next.fullSceneGlbUrl) {
        delete next.fullSceneGlbUrl;
      }
      return next;
    });
  }, []);

  const handleChangeBlueprint = useCallback((next: RoomBlueprint) => {
    setCustomBlueprint((prev) => {
      if (
        next.fullSceneGlbUrl &&
        prev &&
        normalizeDoorProfileId(next.doorProfile) !==
          normalizeDoorProfileId(prev.doorProfile)
      ) {
        const stripped = { ...next };
        delete stripped.fullSceneGlbUrl;
        return stripped;
      }
      return next;
    });
    setLayoutId(mapBlueprintToBaseLayoutId(next));
    setWallLengthMeters(next.mainWallMeters);
    setDoorProfileId(normalizeDoorProfileId(next.doorProfile));
  }, []);

  const handleResetBlueprint = useCallback(() => {
    setCustomBlueprint(null);
    scannedPhotoFilesRef.current = [];
    scannedPhotoObjectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    scannedPhotoObjectUrlsRef.current = [];
    setScannedPhotoUrls([]);
    setScanError('');
    showToast('Returned to standard 3D studio template');
  }, [showToast]);

  const handleChangeWallLength = useCallback(
    (meters: number) => {
      setWallLengthMeters(meters);
      setCustomBlueprint((prev) =>
        prev ? resizeBlueprintMainWall(prev, meters) : prev
      );
    },
    []
  );

  const handleSelectScenario = useCallback(
    (scenario: RealLifeScenario) => {
      if (roomPhotoObjectUrlRef.current) {
        URL.revokeObjectURL(roomPhotoObjectUrlRef.current);
        roomPhotoObjectUrlRef.current = null;
      }
      setRoomPhotoUrl(null);
      setPhotoFit(DEFAULT_PHOTO_FIT);
      setScanError('');

      const cloned = cloneBlueprintForStudio(scenario.blueprint, 'preset-custom');
      if (lockDoorStyleOnScenario) {
        cloned.doorProfile = doorProfileId;
      } else {
        setDoorProfileId(normalizeDoorProfileId(cloned.doorProfile));
      }
      const mappedLayoutId = mapBlueprintToBaseLayoutId(cloned);

      setCustomBlueprint(cloned);
      setLayoutId(mappedLayoutId);
      setWallLengthMeters(cloned.mainWallMeters);
      setCameraPreset('overview');
      setDoorsOpen(false);

      const boardMatch =
        boards.find((b) => b.id === scenario.cabinetMaterialId && b.isAvailable) ||
        boards.find((b) => b.isAvailable);
      if (boardMatch) setCabinetMaterialId(boardMatch.id);

      const stoneMatch =
        stones.find((s) => s.id === scenario.counterMaterialId && s.isAvailable) ||
        stones.find((s) => s.isAvailable);
      if (stoneMatch) setCounterMaterialId(stoneMatch.id);

      const hwMatch =
        hardwareList.find((h) => h.id === scenario.hardwareFinishId && h.isAvailable) ||
        hardwareList.find((h) => h.isAvailable);
      if (hwMatch) setHardwareFinishId(hwMatch.id);

      setScenariosOpen(false);
      showToast(`Loaded "${scenario.title}" in 3D — swap doors, bays, or finishes live`);
    },
    [boards, stones, hardwareList, lockDoorStyleOnScenario, doorProfileId, showToast]
  );

  const handleSaveCurrentScenario = useCallback(
    async (customTitle: string) => {
      const cleanTitle = customTitle.trim().slice(0, 55);
      if (!cleanTitle) return;

      const baseBp =
        customBlueprint ||
        createDefaultBlueprint(layoutId, wallLengthMeters, doorProfileId);
      const cloned = cloneBlueprintForStudio(
        { ...baseBp, title: cleanTitle, doorProfile: customBlueprint?.doorProfile ?? doorProfileId },
        'preset-custom'
      );

      let thumbUrl: string | undefined;
      if (captureFnRef.current) {
        try {
          const snapData = captureFnRef.current();
          thumbUrl = await createCompactSnapshotThumbnail(snapData);
        } catch {
          thumbUrl = undefined;
        }
      }

      const shapeLabel =
        cloned.shape === 'wardrobe'
          ? 'Wardrobe'
          : cloned.shape === 'u-shape'
          ? 'U-Shape'
          : cloned.shape === 'l-shape'
          ? 'L-Shape'
          : cloned.shape === 'island'
          ? 'Island'
          : 'Straight';

      const newScenario: RealLifeScenario = {
        id: `saved-${Date.now()}`,
        title: cleanTitle,
        subtitle:
          cloned.detectedSummary ||
          `${cloned.mainWallMeters.toFixed(1)}m ${shapeLabel.toLowerCase()} layout customized in 3D studio.`,
        category: cloned.category,
        neighborhoodTag: 'Saved 3D Design',
        roomSpanText: cloned.hasIsland
          ? `${cloned.mainWallMeters.toFixed(1)}m + ${cloned.islandMeters.toFixed(1)}m Island`
          : `${cloned.mainWallMeters.toFixed(1)}m ${shapeLabel}`,
        imageUrl: thumbUrl,
        blueprint: cloned,
        cabinetMaterialId,
        counterMaterialId,
        hardwareFinishId,
        isUserSaved: true,
        createdAt: new Date().toISOString(),
      };

      setSavedScenarios((prev) => {
        const next = [newScenario, ...prev].slice(0, 12);
        persistSavedScenarios(next);
        return next;
      });
      showToast(`Saved "${cleanTitle}" to Scenarios`);
    },
    [
      customBlueprint,
      layoutId,
      wallLengthMeters,
      doorProfileId,
      cabinetMaterialId,
      counterMaterialId,
      hardwareFinishId,
      showToast,
    ]
  );

  const handleDeleteSavedScenario = useCallback(
    (id: string) => {
      setSavedScenarios((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persistSavedScenarios(next);
        return next;
      });
      showToast('Removed saved scenario');
    },
    [showToast]
  );

  // Auth listener + admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckPending(false);
        return;
      }
      setAdminCheckPending(true);
      try {
        const ok = await verifyIsStudioAdmin(nextUser);
        setIsAdmin(ok);
      } finally {
        setAdminCheckPending(false);
      }
    });
    return unsub;
  }, []);

  const handleRefreshAdminAuth = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    setAdminCheckPending(true);
    try {
      await current.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed ? ({ ...refreshed } as User) : null);
      const ok = await verifyIsStudioAdmin(refreshed);
      setIsAdmin(ok);
      if (refreshed?.emailVerified && ok) {
        showToast('Email verified — Admin Console unlocked');
      } else if (refreshed && !refreshed.emailVerified) {
        showToast('Email is not verified yet — please check your inbox');
      }
    } finally {
      setAdminCheckPending(false);
    }
  }, [showToast]);

  // Public live catalog & white-label subscriptions
  useEffect(() => {
    const unsubBoards = subscribeBoardsCatalog((items, hasDocs) => {
      setBoards(items);
      setHasCloudBoards(hasDocs);
    });
    const unsubStones = subscribeStonesCatalog((items, hasDocs) => {
      setStones(items);
      setHasCloudStones(hasDocs);
    });
    const unsubHardware = subscribeHardwareCatalog((items, hasDocs) => {
      setHardwareList(items);
      setHasCloudHardware(hasDocs);
    });
    const unsubConfig = subscribeStudioPublicConfig((cfg) => {
      setWhiteLabel(cfg);
    });
    return () => {
      unsubBoards();
      unsubStones();
      unsubHardware();
      unsubConfig();
    };
  }, []);

  // Admin-gated live subscriptions (security PIN, admins list, leads)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAdmins([]);
      setCapturedLeads([]);
      setSecurityConfig({ pinEnabled: false, pinHash: '' });
      return;
    }
    const unsubSec = subscribeStudioSecurityConfig(setSecurityConfig);
    const unsubAdmins = subscribeAdminUsers(setAdmins);
    const unsubLeads = subscribeCapturedLeads(setCapturedLeads);
    return () => {
      unsubSec();
      unsubAdmins();
      unsubLeads();
    };
  }, [authReady, user, isAdmin]);

  // Auto-fallback if active 3D finish is marked Out of Stock or removed by Admin
  useEffect(() => {
    const activeBoard = boards.find((b) => b.id === cabinetMaterialId);
    if (!activeBoard || !activeBoard.isAvailable) {
      const firstAvail = boards.find((b) => b.isAvailable);
      if (firstAvail && firstAvail.id !== cabinetMaterialId) {
        setCabinetMaterialId(firstAvail.id);
        if (activeBoard && !activeBoard.isAvailable) {
          showToast(
            `${activeBoard.shortName} went Out of Stock — switched to ${firstAvail.shortName}`
          );
        }
      }
    }
  }, [boards, cabinetMaterialId, showToast]);

  useEffect(() => {
    const activeStone = stones.find((s) => s.id === counterMaterialId);
    if (!activeStone || !activeStone.isAvailable) {
      const firstAvail = stones.find((s) => s.isAvailable);
      if (firstAvail && firstAvail.id !== counterMaterialId) {
        setCounterMaterialId(firstAvail.id);
        if (activeStone && !activeStone.isAvailable) {
          showToast(
            `${activeStone.shortName} went Out of Stock — switched to ${firstAvail.shortName}`
          );
        }
      }
    }
  }, [stones, counterMaterialId, showToast]);

  useEffect(() => {
    const activeHw = hardwareList.find((h) => h.id === hardwareFinishId);
    if (!activeHw || !activeHw.isAvailable) {
      const firstAvail = hardwareList.find((h) => h.isAvailable);
      if (firstAvail && firstAvail.id !== hardwareFinishId) {
        setHardwareFinishId(firstAvail.id);
        if (activeHw && !activeHw.isAvailable) {
          showToast(
            `${activeHw.name} went Out of Stock — switched to ${firstAvail.name}`
          );
        }
      }
    }
  }, [hardwareList, hardwareFinishId, showToast]);

  const handleSelectLayout = useCallback(
    (nextId: LayoutId) => {
      const found = LAYOUT_OPTIONS.find((l) => l.id === nextId);
      setCustomBlueprint(null);
      setLayoutId(nextId);
      if (!roomPhotoUrl) {
        if (found) {
          setWallLengthMeters(found.defaultLength);
        }
        setCameraPreset('overview');
      }
    },
    [roomPhotoUrl]
  );

  const handlePrevLayout = useCallback(() => {
    const idx = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
    const prevIdx = (idx - 1 + LAYOUT_OPTIONS.length) % LAYOUT_OPTIONS.length;
    handleSelectLayout(LAYOUT_OPTIONS[prevIdx].id);
  }, [layoutId, handleSelectLayout]);

  const handleNextLayout = useCallback(() => {
    const idx = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
    const nextIdx = (idx + 1) % LAYOUT_OPTIONS.length;
    handleSelectLayout(LAYOUT_OPTIONS[nextIdx].id);
  }, [layoutId, handleSelectLayout]);

  // Keyboard shortcuts: Left/Right Arrows to cycle layouts in 3D Studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && activePage === 'studio') {
        handlePrevLayout();
      } else if (e.key === 'ArrowRight' && activePage === 'studio') {
        handleNextLayout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, handlePrevLayout, handleNextLayout]);

  const currentLayout =
    LAYOUT_OPTIONS.find((l) => l.id === layoutId) || LAYOUT_OPTIONS[0];
  const currentCabinetMat =
    boards.find((c) => c.id === cabinetMaterialId) || boards[0];
  const currentCounterMat =
    stones.find((c) => c.id === counterMaterialId) || stones[0];
  const currentHardware =
    hardwareList.find((h) => h.id === hardwareFinishId) || hardwareList[0];

  const liveCatalog = { boards, stones, hardware: hardwareList };

  // Live quote for the single active 3D scene
  const studioQuote = calculateQuoteBreakdown(
    layoutId,
    wallLengthMeters,
    cabinetMaterialId,
    counterMaterialId,
    hardwareFinishId,
    whiteLabel,
    liveCatalog,
    customBlueprint
  );

  // Add current 3D Studio configuration to the Quote Cart
  const handleAddToCart = (andGoToCart: boolean) => {
    if (
      !currentCabinetMat.isAvailable ||
      !currentCounterMat.isAvailable ||
      !currentHardware.isAvailable
    ) {
      showToast('Please select available finishes before adding to cart.');
      return;
    }

    const blueprintSnapshot = customBlueprint
      ? JSON.parse(JSON.stringify(customBlueprint)) as RoomBlueprint
      : null;

    const activeDoorProfileId = normalizeDoorProfileId(
      blueprintSnapshot?.doorProfile ?? doorProfileId
    );

    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.id === 'initial-item-1' ||
          (!blueprintSnapshot &&
            !item.blueprint &&
            item.layoutId === layoutId &&
            Math.abs(item.wallLengthMeters - wallLengthMeters) < 0.05 &&
            item.cabinetMaterialId === cabinetMaterialId &&
            item.counterMaterialId === counterMaterialId &&
            item.hardwareFinishId === hardwareFinishId &&
            normalizeDoorProfileId(item.doorProfileId) === activeDoorProfileId) ||
          (blueprintSnapshot &&
            item.blueprint &&
            item.blueprint.id === blueprintSnapshot.id &&
            item.cabinetMaterialId === cabinetMaterialId &&
            item.counterMaterialId === counterMaterialId &&
            item.hardwareFinishId === hardwareFinishId &&
            JSON.stringify(item.blueprint) === JSON.stringify(blueprintSnapshot))
      );

      const newItem: QuoteCartItem = {
        id: `cart-${Date.now()}`,
        layoutId,
        wallLengthMeters,
        cabinetMaterialId,
        counterMaterialId,
        hardwareFinishId,
        doorProfileId: activeDoorProfileId,
        quantity: 1,
        addedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        blueprint: blueprintSnapshot,
      };

      if (existingIdx !== -1 && prev[existingIdx].id === 'initial-item-1') {
        const updated = [...prev];
        updated[existingIdx] = newItem;
        return updated;
      }

      if (existingIdx !== -1 && !andGoToCart) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + 1,
        };
        return updated;
      }

      if (existingIdx !== -1 && andGoToCart) {
        return prev;
      }

      return [...prev, newItem];
    });

    const addedName = customBlueprint?.title || currentLayout.name;
    if (andGoToCart) {
      setActivePage('cart');
      showToast(`${addedName} added to Quote Cart`);
    } else {
      showToast(`${addedName} (${wallLengthMeters.toFixed(1)}m) added to Cart`);
    }
  };

  const handleEditCartItemIn3D = (item: QuoteCartItem) => {
    setCustomBlueprint(item.blueprint ?? null);
    setLayoutId(item.layoutId);
    setWallLengthMeters(item.wallLengthMeters);
    setCabinetMaterialId(item.cabinetMaterialId);
    setCounterMaterialId(item.counterMaterialId);
    setHardwareFinishId(item.hardwareFinishId);
    setDoorProfileId(
      normalizeDoorProfileId(item.blueprint?.doorProfile ?? item.doorProfileId)
    );
    setActivePage('studio');
    showToast('Loaded item into 3D Studio for editing');
  };

  const handleUpdateCartItemQty = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item
      )
    );
  };

  const handleUpdateCartItemSpec = (
    id: string,
    patch: Partial<
      Pick<
        QuoteCartItem,
        | 'wallLengthMeters'
        | 'cabinetMaterialId'
        | 'counterMaterialId'
        | 'hardwareFinishId'
        | 'doorProfileId'
        | 'blueprint'
      >
    >
  ) => {
    setCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
  };

  const aggregatedQuote = aggregateCartQuote(
    cartItems,
    whiteLabel,
    liveCatalog
  );

  const handleUnlockEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = clientName.trim();
    const digitsOnly = clientWhatsapp.replace(/[^0-9]/g, '');

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name to personalize your estimate.');
      return;
    }
    if (digitsOnly.length < 9) {
      setFormError(
        'Please enter a valid Kenyan WhatsApp number (e.g. +254 712 345 678).'
      );
      return;
    }

    setFormError('');
    setLeadUnlocked(true);

    const leadSummary = {
      fullName: trimmedName,
      whatsapp: clientWhatsapp.trim(),
      estate: clientEstate,
      timeline: whiteLabel.fabricationWeeks,
      layoutName: `${cartItems.length} Item(s): ${cartItems
        .map(
          (i) =>
            i.blueprint?.title ||
            LAYOUT_OPTIONS.find((l) => l.id === i.layoutId)?.shortLabel ||
            i.layoutId
        )
        .join(' + ')}`,
      wallLengthMeters: aggregatedQuote.effectiveRunMeters,
      cabinetMaterialName: currentCabinetMat.name,
      counterMaterialName: currentCounterMat.name,
      hardwareName: currentHardware.name,
      minKES: aggregatedQuote.minKES,
      maxKES: aggregatedQuote.maxKES,
    };

    try {
      await submitCapturedLead(leadSummary);
      showToast('KES Ballpark Estimate Unlocked');
    } catch {
      showToast('KES Estimate Unlocked');
    }
  };

  const handleFillDemoLead = () => {
    setClientName('Wanjiku Mwangi');
    setClientWhatsapp('+254 722 841 902');
    setClientEstate('Kilimani / Kileleshwa');
    setFormError('');
  };

  const handleCaptureSnapshot = () => {
    if (!captureFnRef.current) return;
    const dataUrl = captureFnRef.current();
    const link = document.createElement('a');
    link.download = `${whiteLabel.studioName
      .toLowerCase()
      .replace(/\s+/g, '-')}-${layoutId}-${wallLengthMeters}m.png`;
    link.href = dataUrl;
    link.click();
    showToast('3D PNG Snapshot downloaded');
  };

  const buildWhatsAppSummaryText = () => {
    const itemLines = cartItems.map((item, idx) => {
      const lay =
        LAYOUT_OPTIONS.find((l) => l.id === item.layoutId) || LAYOUT_OPTIONS[0];
      const cab =
        boards.find((c) => c.id === item.cabinetMaterialId) || boards[0];
      const stn =
        stones.find((c) => c.id === item.counterMaterialId) || stones[0];
      const hw =
        hardwareList.find((h) => h.id === item.hardwareFinishId) ||
        hardwareList[0];
      const itemName = item.blueprint?.title || lay.name;
      const runLen = item.blueprint
        ? getBlueprintMetrics(item.blueprint).effectiveRunMeters
        : item.wallLengthMeters;
      const itemDoor = resolveDoorProfileSpec(
        item.blueprint?.doorProfile ?? item.doorProfileId,
        assetCatalogs.doorProfiles
      );
      return `${idx + 1}. ${itemName} (${runLen.toFixed(1)}m × Qty ${
        item.quantity
      }) — ${itemDoor.name} Doors · ${cab.shortName} + ${stn.shortName} + ${hw.name}`;
    });

    return [
      `Habari ${whiteLabel.studioName}, I customized a 3D quote:`,
      `• Client: ${clientName || 'Homeowner'} (${clientEstate})`,
      ...itemLines,
      `• Total Modules: ${aggregatedQuote.moduleCount} bays (~${aggregatedQuote.boardCountSheets} PG Bison sheets)`,
      `• Estimated Ballpark: ${formatKES(aggregatedQuote.minKES)} – ${formatKES(
        aggregatedQuote.maxKES
      )}`,
      `Please book my site measurement visit.`,
    ].join('\n');
  };

  const handleCopySpecSummary = async () => {
    const text = buildWhatsAppSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('Quote specification copied to clipboard');
    } catch {
      showToast('Specification ready');
    }
  };

  const handleDownloadDossierFile = () => {
    const lines = [
      `${whiteLabel.studioName} — Project Budget Dossier`,
      `${whiteLabel.cityTag}`,
      `Prepared for: ${clientName || 'Homeowner'} (${clientWhatsapp})`,
      `Project Site: ${clientEstate}`,
      `Lead Time: ${whiteLabel.fabricationWeeks}`,
      ``,
      `CONFIGURED ITEMS`,
      ...cartItems.map((item, idx) => {
        const lay =
          LAYOUT_OPTIONS.find((l) => l.id === item.layoutId) || LAYOUT_OPTIONS[0];
        const cab =
          boards.find((c) => c.id === item.cabinetMaterialId) || boards[0];
        const stn =
          stones.find((c) => c.id === item.counterMaterialId) || stones[0];
        const hw =
          hardwareList.find((h) => h.id === item.hardwareFinishId) ||
          hardwareList[0];
        const itemName = item.blueprint?.title || lay.name;
        const runLen = item.blueprint
          ? getBlueprintMetrics(item.blueprint).effectiveRunMeters
          : item.wallLengthMeters;
        const itemDoor = resolveDoorProfileSpec(
          item.blueprint?.doorProfile ?? item.doorProfileId,
          assetCatalogs.doorProfiles
        );
        return `0${idx + 1}. ${itemName} | ${runLen.toFixed(1)}m × ${
          item.quantity
        } | Door Style: ${itemDoor.name} | Board: ${cab.name} | Stone: ${stn.name} | Hardware: ${hw.name}`;
      }),
      ``,
      `BILL OF QUANTITIES SUMMARY`,
      `01. Carcass & Front Doors (~${aggregatedQuote.boardCountSheets} sheets): ${formatKES(
        aggregatedQuote.carcassAndFrontsKES
      )}`,
      `02. Engineered Stone Slabs (${aggregatedQuote.countertopLengthMeters}m): ${formatKES(
        aggregatedQuote.countertopSlabKES
      )}`,
      `03. Soft-Close Hardware (${aggregatedQuote.moduleCount} units): ${formatKES(
        aggregatedQuote.hardwarePackageKES
      )}`,
      `04. CNC Cutting, Delivery & Fitting: ${formatKES(
        aggregatedQuote.installationAndDeliveryKES
      )}`,
      ``,
      `TOTAL BALLPARK ESTIMATE: ${formatKES(
        aggregatedQuote.minKES
      )} – ${formatKES(aggregatedQuote.maxKES)}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${whiteLabel.studioName
      .toLowerCase()
      .replace(/\s+/g, '-')}-kes-dossier.txt`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('BOQ Dossier saved');
  };

  const whatsappDeepLink = `https://wa.me/${whiteLabel.whatsappNumber}?text=${encodeURIComponent(
    buildWhatsAppSummaryText()
  )}`;

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const hasCloudCatalog = hasCloudBoards && hasCloudStones && hasCloudHardware;

  return (
    <div className="min-h-screen w-screen bg-[#f4f1ea] text-[#181615] flex flex-col">
      {/* Toast Feedback Banner */}
      {copiedNotice && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#14532d] text-white text-xs font-semibold shadow-xl max-w-[92vw] text-center">
          {copiedNotice}
        </div>
      )}

      {/* Main Content Area: Full-Screen 3D Studio OR Cart & Quote Page OR Protected Admin Console */}
      <main className="flex-1 w-full relative">
        {/* Page 1: Full-Screen 3D Studio Page (Kept mounted for WebGL PNG snapshot capture) */}
        <div
          className={
            activePage === 'studio'
              ? 'w-full h-[100dvh] sm:h-screen p-2 sm:p-4 block'
              : 'sr-only pointer-events-none h-0 overflow-hidden'
          }
        >
          <StageViewportSection
            layoutId={layoutId}
            wallLengthMeters={wallLengthMeters}
            cabinetMaterialId={cabinetMaterialId}
            counterMaterialId={counterMaterialId}
            hardwareFinishId={hardwareFinishId}
            showHandles={showHandles}
            flooringId={flooringId}
            boards={boards}
            stones={stones}
            hardwareList={hardwareList}
            doorsOpen={doorsOpen}
            cameraPreset={cameraPreset}
            roomPhotoUrl={roomPhotoUrl}
            roomSurfaces={roomSurfaces}
            photoFit={photoFit}
            photoInteractionMode={photoInteractionMode}
            onChangePhotoFit={setPhotoFit}
            onChangePhotoInteractionMode={setPhotoInteractionMode}
            onResetPhotoFit={handleResetPhotoFit}
            onUploadRoomSurface={handleUploadRoomSurface}
            onToggleSurfaceTiled={handleToggleSurfaceTiled}
            onClearRoomSurface={handleClearRoomSurface}
            onClearAllRoomSurfaces={handleClearAllRoomSurfaces}
            onRegisterCapture={(fn) => {
              captureFnRef.current = fn;
            }}
            currentLayout={currentLayout}
            currentCabinetMat={currentCabinetMat}
            currentCounterMat={currentCounterMat}
            currentHardware={currentHardware}
            quote={studioQuote}
            whiteLabel={whiteLabel}
            cartCount={totalCartCount}
            onChangeWallLength={handleChangeWallLength}
            onSelectCabinetMaterial={setCabinetMaterialId}
            onSelectCounterMaterial={setCounterMaterialId}
            onSelectHardwareFinish={setHardwareFinishId}
            onToggleHandles={() => setShowHandles((prev) => !prev)}
            onSelectCameraPreset={setCameraPreset}
            onToggleDoors={() => setDoorsOpen((prev) => !prev)}
            onUploadRoomPhoto={handleUploadRoomPhoto}
            onClearRoomPhoto={handleClearRoomPhoto}
            onCaptureSnapshot={handleCaptureSnapshot}
            onPrevLayout={handlePrevLayout}
            onNextLayout={handleNextLayout}
            onOpenStudioConsole={() => setActivePage('admin')}
            onAddToCart={handleAddToCart}
            onOpenCartPage={() => {
              handleAddToCart(true);
            }}
            onNotify={showToast}
            customBlueprint={customBlueprint}
            doorProfileId={customBlueprint?.doorProfile ?? doorProfileId}
            lockDoorStyleOnScenario={lockDoorStyleOnScenario}
            onToggleLockDoorStyleOnScenario={() =>
              setLockDoorStyleOnScenario((prev) => !prev)
            }
            onSelectDoorProfile={handleSelectDoorProfile}
            onSelectFlooring={setFlooringId}
            assetCatalogs={assetCatalogs}
            isAnalyzingPhoto={isAnalyzingPhoto}
            scanError={scanError}
            scannedPhotoUrls={scannedPhotoUrls}
            onAnalyzeExistingPhoto={handleAnalyzeExistingPhoto}
            onChangeBlueprint={handleChangeBlueprint}
            onResetBlueprint={handleResetBlueprint}
            onDismissScanError={() => setScanError('')}
            onOpenScenarios={() => setScenariosOpen(true)}
            scanTriggerTick={scanTriggerTick}
          />
        </div>

        {/* Real-Life Scenarios Gallery Modal (Lazy-loaded on open) */}
        {scenariosOpen && (
          <Suspense fallback={null}>
            <ScenariosGalleryModal
              open={scenariosOpen}
              scenarios={catalogScenarios}
              savedScenarios={savedScenarios}
              boards={boards}
              stones={stones}
              hardwareList={hardwareList}
              assetCatalogs={assetCatalogs}
              whiteLabel={whiteLabel}
              activeBlueprintTitle={customBlueprint?.title || currentLayout.name}
              onClose={() => setScenariosOpen(false)}
              onSelectScenario={handleSelectScenario}
              onSaveCurrentScenario={handleSaveCurrentScenario}
              onDeleteSavedScenario={handleDeleteSavedScenario}
              onTriggerPhotoScan={() => {
                setScenariosOpen(false);
                setScanTriggerTick((n) => n + 1);
              }}
            />
          </Suspense>
        )}

        {/* Page 2: Quote Cart, Layout Blueprint Review & Unlock KES Estimate Page */}
        {activePage === 'cart' && (
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center text-xs font-medium text-[#5c554d]">
                Loading Quote & BOQ...
              </div>
            }
          >
            <CartQuotePage
              cartItems={cartItems}
              boards={boards}
              stones={stones}
              hardwareList={hardwareList}
              doorProfiles={assetCatalogs.doorProfiles}
              aggregatedQuote={aggregatedQuote}
              whiteLabel={whiteLabel}
              leadUnlocked={leadUnlocked}
              clientName={clientName}
              onChangeClientName={setClientName}
              clientWhatsapp={clientWhatsapp}
              onChangeClientWhatsapp={setClientWhatsapp}
              clientEstate={clientEstate}
              onChangeClientEstate={setClientEstate}
              formError={formError}
              onFillDemoLead={handleFillDemoLead}
              onSubmitUnlock={handleUnlockEstimate}
              onReturnTo3DStudio={() => setActivePage('studio')}
              onOpenStudioConsole={() => setActivePage('admin')}
              onEditCartItemIn3D={handleEditCartItemIn3D}
              onUpdateCartItemQty={handleUpdateCartItemQty}
              onUpdateCartItemSpec={handleUpdateCartItemSpec}
              onRemoveCartItem={handleRemoveCartItem}
              whatsappDeepLink={whatsappDeepLink}
              onCopySpecSummary={handleCopySpecSummary}
              onCaptureSnapshot={handleCaptureSnapshot}
              onDownloadDossierFile={handleDownloadDossierFile}
            />
          </Suspense>
        )}

        {/* Page 3: Protected Admin Inventory, Custom Swatches & Leads Console */}
        {activePage === 'admin' && (
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center text-xs font-medium text-[#5c554d]">
                Loading Studio Console...
              </div>
            }
          >
            <AdminConsolePage
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              adminCheckPending={adminCheckPending}
              boards={boards}
              stones={stones}
              hardwareList={hardwareList}
              hasCloudCatalog={hasCloudCatalog}
              whiteLabel={whiteLabel}
              securityConfig={securityConfig}
              admins={admins}
              leads={capturedLeads}
              activeStudioState={{
                layoutId,
                wallLengthMeters,
                cabinetMaterialId,
                counterMaterialId,
                hardwareFinishId,
                customBlueprint,
              }}
              onBackToStudio={() => setActivePage('studio')}
              onBackToCart={() => setActivePage('cart')}
              onRefreshAuth={handleRefreshAdminAuth}
              onDeveloperCatalogUpdated={() => {
                void syncDeveloperPrivateCatalog(user);
              }}
              onPreviewScenarioInStudio={(scenario) => {
                handleSelectScenario(scenario);
                setActivePage('studio');
              }}
              onToast={showToast}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
