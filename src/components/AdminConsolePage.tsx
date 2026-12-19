import React, { useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Box,
  Check,
  CheckCircle2,
  CloudUpload,
  Eye,
  EyeOff,
  FolderLock,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AdminUserRecord,
  CabinetMaterialOption,
  CapturedLead,
  CounterMaterialOption,
  DEFAULT_WHITE_LABEL,
  HardwareFinishOption,
  StudioSecurityConfig,
  WhiteLabelConfig,
  formatKES,
} from '../data/catalog';
import { BOOTSTRAPPED_ADMIN_EMAIL, auth } from '../firebase';
import {
  CatalogCollectionName,
  addAdminUser,
  createCustomBoard,
  createCustomHardware,
  createCustomStone,
  deleteCatalogItem,
  removeAdminUser,
  saveStudioPublicConfig,
  saveStudioSecurityConfig,
  seedDefaultCatalogToCloud,
  sha256Hex,
  updateBoardPriceMultiplier,
  updateCatalogItemAvailability,
  updateHardwarePriceDelta,
  updateStonePricePerMeter,
} from '../services/catalogService';
import {
  DeveloperCatalogPackId,
  fetchDeveloperCatalogBundle,
  saveDeveloperCatalogPack,
} from '../services/assetCatalogService';
import { RealLifeScenario } from '../data/scenarios';
import {
  ActiveStudioStateSummary,
  DeveloperCatalogStudio,
} from './DeveloperCatalogStudio';
import { getWorktopSwatchUrl } from '../data/worktops';

interface AdminConsolePageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckPending: boolean;
  boards: CabinetMaterialOption[];
  stones: CounterMaterialOption[];
  hardwareList: HardwareFinishOption[];
  hasCloudCatalog: boolean;
  whiteLabel: WhiteLabelConfig;
  securityConfig: StudioSecurityConfig;
  admins: AdminUserRecord[];
  leads: CapturedLead[];
  activeStudioState?: ActiveStudioStateSummary;
  onBackToStudio: () => void;
  onBackToCart: () => void;
  onRefreshAuth: () => Promise<void>;
  onDeveloperCatalogUpdated?: () => void;
  onPreviewScenarioInStudio?: (scenario: RealLifeScenario) => void;
  onToast: (msg: string) => void;
}

type AdminSectionTab = 'catalog' | 'settings' | 'leads' | 'dev-catalog';
type CatalogSubTab = 'boards' | 'stones' | 'hardware';
type AvailabilityFilter = 'all' | 'available' | 'out';

export const AdminConsolePage: React.FC<AdminConsolePageProps> = ({
  user,
  authReady,
  isAdmin,
  adminCheckPending,
  boards,
  stones,
  hardwareList,
  hasCloudCatalog,
  whiteLabel,
  securityConfig,
  admins,
  leads,
  activeStudioState,
  onBackToStudio,
  onBackToCart,
  onRefreshAuth,
  onDeveloperCatalogUpdated,
  onPreviewScenarioInStudio,
  onToast,
}) => {
  const isDeveloper = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
  const [sectionTab, setSectionTab] = useState<AdminSectionTab>('catalog');
  const [catalogTab, setCatalogTab] = useState<CatalogSubTab>('boards');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [leadSearch, setLeadSearch] = useState<string>('');

  // Developer-Only Private Catalog Editor State
  const [devPacks, setDevPacks] = useState<Partial<Record<DeveloperCatalogPackId, unknown>>>({});
  const [activeDevPack, setActiveDevPack] = useState<DeveloperCatalogPackId>('objects');
  const [devDraftJson, setDevDraftJson] = useState<string>('');
  const [devLoading, setDevLoading] = useState<boolean>(false);
  const [devSaving, setDevSaving] = useState<boolean>(false);
  const [devError, setDevError] = useState<string>('');

  // Email & Password Auth state
  const [portalRole, setPortalRole] = useState<'admin' | 'developer'>('admin');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string>('');

  // PIN gate state
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');

  // Seed & save busy states
  const [seedingCloud, setSeedingCloud] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Local editable drafts keyed by item ID (avoid writes per keystroke)
  const [stockNoteDrafts, setStockNoteDrafts] = useState<Record<string, string>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Custom swatch modal state
  const [customModalOpen, setCustomModalOpen] = useState<boolean>(false);
  const [creatingSwatch, setCreatingSwatch] = useState<boolean>(false);
  const [customFormError, setCustomFormError] = useState<string>('');

  // Board form state
  const [boardName, setBoardName] = useState<string>('');
  const [boardShortName, setBoardShortName] = useState<string>('');
  const [boardBrandCode, setBoardBrandCode] = useState<string>('PG-CUST-01');
  const [boardOrigin, setBoardOrigin] = useState<string>('PG Bison Architectural');
  const [boardFinishType, setBoardFinishType] =
    useState<CabinetMaterialOption['finishType']>('Super-Matte Acrylic');
  const [boardPrimaryHex, setBoardPrimaryHex] = useState<string>('#6A7B6E');
  const [boardSecondaryHex, setBoardSecondaryHex] = useState<string>('#4B594F');
  const [boardMultiplier, setBoardMultiplier] = useState<string>('1.12');
  const [boardDescription, setBoardDescription] = useState<string>('');
  const [boardAvailable, setBoardAvailable] = useState<boolean>(true);
  const [boardStockNote, setBoardStockNote] = useState<string>('');

  // Stone form state
  const [stoneName, setStoneName] = useState<string>('');
  const [stoneShortName, setStoneShortName] = useState<string>('');
  const [stoneThickness, setStoneThickness] = useState<string>(
    '20mm Mitred Quartz'
  );
  const [stonePattern, setStonePattern] = useState<'veined' | 'granite'>('veined');
  const [stonePrimaryHex, setStonePrimaryHex] = useState<string>('#E4DED4');
  const [stoneVeinHex, setStoneVeinHex] = useState<string>('#9F9485');
  const [stonePricePerMeter, setStonePricePerMeter] = useState<string>('25500');
  const [stoneDescription, setStoneDescription] = useState<string>('');
  const [stoneAvailable, setStoneAvailable] = useState<boolean>(true);
  const [stoneStockNote, setStoneStockNote] = useState<string>('');

  // Hardware form state
  const [hwName, setHwName] = useState<string>('');
  const [hwStyle, setHwStyle] =
    useState<HardwareFinishOption['finishStyle']>('brushed-metal');
  const [hwHex, setHwHex] = useState<string>('#A67C52');
  const [hwPriceDelta, setHwPriceDelta] = useState<string>('12000');
  const [hwAvailable, setHwAvailable] = useState<boolean>(true);
  const [hwStockNote, setHwStockNote] = useState<string>('');

  // White-Label & Rates draft
  const [brandDraft, setBrandDraft] = useState<WhiteLabelConfig>(whiteLabel);
  const [savingBrand, setSavingBrand] = useState<boolean>(false);

  // Showroom PIN Setup form
  const [newPinInput, setNewPinInput] = useState<string>('');
  const [savingPin, setSavingPin] = useState<boolean>(false);

  // Add Admin form
  const [newAdminUid, setNewAdminUid] = useState<string>('');
  const [newAdminEmail, setNewAdminEmail] = useState<string>('');
  const [newAdminLabel, setNewAdminLabel] = useState<string>('');
  const [savingAdmin, setSavingAdmin] = useState<boolean>(false);
  const [adminFormError, setAdminFormError] = useState<string>('');

  useEffect(() => {
    setBrandDraft(whiteLabel);
  }, [whiteLabel]);

  // Reset PIN gate if security config turns PIN off
  useEffect(() => {
    if (!securityConfig.pinEnabled) {
      setPinUnlocked(true);
    }
  }, [securityConfig.pinEnabled]);

  const outOfStockCounts = useMemo(() => {
    return {
      boards: boards.filter((b) => !b.isAvailable).length,
      stones: stones.filter((s) => !s.isAvailable).length,
      hardware: hardwareList.filter((h) => !h.isAvailable).length,
    };
  }, [boards, stones, hardwareList]);

  const totalOutOfStock =
    outOfStockCounts.boards +
    outOfStockCounts.stones +
    outOfStockCounts.hardware;

  const formatAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code)
        : '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Sign In.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled yet in your Firebase Console (Authentication → Sign-in method → Email/Password).';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !passwordInput) {
      setAuthError('Please enter both your admin email and password.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      if (authMode === 'signin') {
        await signInWithEmailAndPassword(auth, cleanEmail, passwordInput);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          passwordInput
        );
        await sendEmailVerification(cred.user);
        setAuthNotice(
          'Account created. A verification link has been sent to your email.'
        );
      }
      setPasswordInput('');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = emailInput.trim();
    if (!cleanEmail) {
      setAuthError('Enter your admin email address first to reset your password.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice(`Password reset link sent to ${cleanEmail}.`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    try {
      await sendEmailVerification(user);
      setAuthNotice(`Verification email sent to ${user.email}.`);
      onToast('Verification email sent');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setPinUnlocked(false);
    setPinInput('');
    setAuthError('');
    setAuthNotice('');
    onToast('Signed out of Admin Console');
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      setPinError('Enter your 4 to 6 digit numeric Showroom PIN.');
      return;
    }
    const hashed = await sha256Hex(cleaned);
    if (hashed === securityConfig.pinHash) {
      setPinError('');
      setPinInput('');
      setPinUnlocked(true);
      onToast('Showroom PIN verified');
    } else {
      setPinError('Incorrect PIN. Please check and try again.');
    }
  };

  const ensureCloudSeededBeforeWrite = async (): Promise<boolean> => {
    if (hasCloudCatalog) return true;
    await seedDefaultCatalogToCloud(whiteLabel);
    onToast('Synced default catalog to cloud database');
    return true;
  };

  const handleSeedCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedDefaultCatalogToCloud(whiteLabel);
      onToast('Catalog synced to cloud for all visitors');
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleToggleAvailability = async (
    collectionName: CatalogCollectionName,
    id: string,
    nextAvailable: boolean,
    currentNote: string
  ) => {
    setBusyId(id);
    try {
      await ensureCloudSeededBeforeWrite();
      const note =
        stockNoteDrafts[id] !== undefined ? stockNoteDrafts[id] : currentNote;
      await updateCatalogItemAvailability(
        collectionName,
        id,
        nextAvailable,
        note
      );
      onToast(
        nextAvailable
          ? 'Marked Available — live in 3D Studio'
          : 'Marked Out of Stock — grayed out for visitors'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveStockNote = async (
    collectionName: CatalogCollectionName,
    id: string,
    isAvailable: boolean
  ) => {
    setBusyId(id);
    try {
      await ensureCloudSeededBeforeWrite();
      const note = stockNoteDrafts[id] ?? '';
      await updateCatalogItemAvailability(collectionName, id, isAvailable, note);
      onToast('Restock note saved');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveItemPrice = async (
    type: CatalogSubTab,
    id: string,
    fallbackVal: number
  ) => {
    setBusyId(id);
    try {
      await ensureCloudSeededBeforeWrite();
      const parsed = Number(priceDrafts[id] ?? fallbackVal);
      if (type === 'boards') {
        await updateBoardPriceMultiplier(id, parsed);
      } else if (type === 'stones') {
        await updateStonePricePerMeter(id, parsed);
      } else {
        await updateHardwarePriceDelta(id, parsed);
      }
      onToast('KES pricing updated in cloud catalog');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (
    collectionName: CatalogCollectionName,
    id: string
  ) => {
    setBusyId(id);
    try {
      await deleteCatalogItem(collectionName, id);
      setConfirmDeleteId(null);
      onToast('Removed swatch from cloud catalog');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCustomSwatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomFormError('');
    setCreatingSwatch(true);
    try {
      await ensureCloudSeededBeforeWrite();
      if (catalogTab === 'boards') {
        if (!boardName.trim()) {
          setCustomFormError('Please enter a board finish name.');
          return;
        }
        await createCustomBoard({
          name: boardName,
          shortName: boardShortName || boardName,
          brandCode: boardBrandCode || 'PG-CUST',
          origin: boardOrigin || 'Studio Custom Range',
          finishType: boardFinishType,
          priceMultiplier: Number(boardMultiplier) || 1.0,
          swatchHex: boardPrimaryHex,
          secondaryHex: boardSecondaryHex,
          description: boardDescription || 'Custom architectural board swatch.',
          isAvailable: boardAvailable,
          stockNote: boardStockNote,
          sortOrder: boards.length + 10,
        });
        setBoardName('');
        setBoardShortName('');
        setBoardDescription('');
        setBoardStockNote('');
      } else if (catalogTab === 'stones') {
        if (!stoneName.trim()) {
          setCustomFormError('Please enter a stone finish name.');
          return;
        }
        await createCustomStone({
          name: stoneName,
          shortName: stoneShortName || stoneName,
          slabThickness: stoneThickness || '20mm Mitred Quartz',
          stonePattern,
          pricePerMeterKES: Number(stonePricePerMeter) || 22000,
          swatchHex: stonePrimaryHex,
          veinHex: stoneVeinHex,
          description: stoneDescription || 'Custom engineered slab swatch.',
          isAvailable: stoneAvailable,
          stockNote: stoneStockNote,
          sortOrder: stones.length + 10,
        });
        setStoneName('');
        setStoneShortName('');
        setStoneDescription('');
        setStoneStockNote('');
      } else {
        if (!hwName.trim()) {
          setCustomFormError('Please enter a hardware finish name.');
          return;
        }
        await createCustomHardware({
          name: hwName,
          finishStyle: hwStyle,
          swatchHex: hwHex,
          priceDeltaKES: Number(hwPriceDelta) || 0,
          isAvailable: hwAvailable,
          stockNote: hwStockNote,
          sortOrder: hardwareList.length + 10,
        });
        setHwName('');
        setHwStockNote('');
      }
      setCustomModalOpen(false);
      onToast('Custom swatch added & live in 3D Studio');
    } finally {
      setCreatingSwatch(false);
    }
  };

  const handleSaveBrandConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await saveStudioPublicConfig(brandDraft);
      onToast('Studio brand & pricing factors saved');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleEnablePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPinInput.trim();
    if (!/^\d{4,6}$/.test(cleaned)) {
      onToast('PIN must be 4 to 6 digits');
      return;
    }
    setSavingPin(true);
    try {
      const hashed = await sha256Hex(cleaned);
      await saveStudioSecurityConfig({ pinEnabled: true, pinHash: hashed });
      setNewPinInput('');
      setPinUnlocked(true);
      onToast('Showroom PIN lock enabled');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDisablePin = async () => {
    setSavingPin(true);
    try {
      await saveStudioSecurityConfig({ pinEnabled: false, pinHash: '' });
      setPinUnlocked(true);
      onToast('Showroom PIN lock disabled');
    } finally {
      setSavingPin(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFormError('');
    if (!user) return;
    if (!newAdminUid.trim() || !newAdminEmail.trim()) {
      setAdminFormError('Enter both Firebase Auth UID and Admin Email.');
      return;
    }
    setSavingAdmin(true);
    try {
      await addAdminUser(
        newAdminUid,
        newAdminEmail,
        newAdminLabel || 'Studio Manager',
        user.uid
      );
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminLabel('');
      onToast('Authorized admin added');
    } catch (err) {
      setAdminFormError(
        err instanceof Error ? err.message : 'Could not add admin UID.'
      );
    } finally {
      setSavingAdmin(false);
    }
  };

  const filterMatch = (
    name: string,
    extra: string,
    isAvailable: boolean
  ): boolean => {
    if (availabilityFilter === 'available' && !isAvailable) return false;
    if (availabilityFilter === 'out' && isAvailable) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      name.toLowerCase().includes(q) || extra.toLowerCase().includes(q)
    );
  };

  const filteredBoards = boards.filter((b) =>
    filterMatch(b.name, `${b.brandCode} ${b.finishType}`, b.isAvailable)
  );
  const filteredStones = stones.filter((s) =>
    filterMatch(s.name, `${s.slabThickness} ${s.stonePattern}`, s.isAvailable)
  );
  const filteredHardware = hardwareList.filter((h) =>
    filterMatch(h.name, h.finishStyle, h.isAvailable)
  );
  const filteredLeads = leads.filter((l) => {
    const q = leadSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.fullName.toLowerCase().includes(q) ||
      l.estate.toLowerCase().includes(q) ||
      l.whatsapp.toLowerCase().includes(q) ||
      l.layoutName.toLowerCase().includes(q)
    );
  });

  const loadDeveloperCatalog = async (packToSelect = activeDevPack) => {
    if (!user || !isDeveloper) return;
    setDevLoading(true);
    setDevError('');
    try {
      const token = await user.getIdToken();
      const bundle = await fetchDeveloperCatalogBundle(token);
      setDevPacks(bundle.packs);
      setDevDraftJson(JSON.stringify(bundle.packs[packToSelect] ?? {}, null, 2));
    } catch (err) {
      setDevError(
        err instanceof Error ? err.message : 'Failed to load private catalog.'
      );
    } finally {
      setDevLoading(false);
    }
  };

  useEffect(() => {
    if (portalRole === 'developer' && isDeveloper) {
      setSectionTab('dev-catalog');
    } else if (portalRole === 'admin' && sectionTab === 'dev-catalog') {
      setSectionTab('catalog');
    }
  }, [portalRole, isDeveloper]);

  useEffect(() => {
    if (sectionTab === 'dev-catalog' && isDeveloper && Object.keys(devPacks).length === 0) {
      void loadDeveloperCatalog('objects');
    }
  }, [sectionTab, isDeveloper]);

  const handleSelectDevPack = (packId: DeveloperCatalogPackId) => {
    setActiveDevPack(packId);
    setDevError('');
    const existing = devPacks[packId];
    setDevDraftJson(existing ? JSON.stringify(existing, null, 2) : '');
  };

  const handleSaveDevPackData = async (
    packId: DeveloperCatalogPackId,
    data: unknown,
    successMessage?: string
  ): Promise<boolean> => {
    if (!user || !isDeveloper) return false;
    setDevError('');
    setDevSaving(true);
    try {
      const token = await user.getIdToken();
      const saved = await saveDeveloperCatalogPack(token, packId, data);
      setDevPacks((prev) => ({ ...prev, [packId]: saved }));
      if (packId === activeDevPack) {
        setDevDraftJson(JSON.stringify(saved, null, 2));
      }
      onDeveloperCatalogUpdated?.();
      onToast(successMessage || `Saved ${packId}.json to private developer storage`);
      return true;
    } catch (err) {
      setDevError(
        err instanceof Error ? err.message : 'Could not save developer catalog pack.'
      );
      return false;
    } finally {
      setDevSaving(false);
    }
  };

  const handleSaveDevPack = async () => {
    if (!user || !isDeveloper) return;
    setDevError('');
    let parsed: unknown;
    try {
      parsed = JSON.parse(devDraftJson);
    } catch {
      setDevError('Invalid JSON syntax. Please check commas, quotes, or brackets.');
      return;
    }
    await handleSaveDevPackData(activeDevPack, parsed);
  };

  const handleDownloadDevPack = () => {
    const blob = new Blob([devDraftJson || '{}'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeDevPack}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onToast(`Downloaded ${activeDevPack}.json`);
  };

  const handleFormatDevJson = () => {
    try {
      setDevDraftJson(JSON.stringify(JSON.parse(devDraftJson), null, 2));
      setDevError('');
    } catch {
      setDevError('Cannot format invalid JSON.');
    }
  };

  // =========================================================================
  // RENDER AUTH / PIN GATES IF NOT FULLY UNLOCKED
  // =========================================================================

  if (!authReady || adminCheckPending) {
    return (
      <div className="min-h-screen w-full bg-[#f4f1ea] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-[#d6cfc2] p-6 text-center space-y-3">
          <ShieldCheck className="w-8 h-8 text-[#14532d] mx-auto animate-pulse" />
          <div className="font-display text-lg font-semibold text-[#181615]">
            Checking Studio Admin Session…
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    const isDevChoice = portalRole === 'developer';
    return (
      <div className="min-h-screen w-full bg-[#f4f1ea] flex items-center justify-center p-3 sm:p-6">
        <div className="max-w-md w-full rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-md overflow-hidden">
          <div className="p-5 sm:p-6 bg-[#f7f4ed] border-b border-[#e4ded3]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9a6b32] font-semibold">
                {isDevChoice ? 'Private Developer Portal' : 'Protected Admin Console'}
              </span>
              <button
                type="button"
                onClick={onBackToStudio}
                className="min-h-[34px] px-3 rounded-xl bg-white border border-[#d6cfc2] text-xs font-semibold text-[#181615] hover:bg-[#efeae0] flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#14532d]" />
                <span>3D Studio</span>
              </button>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#181615] mt-2">
              {whiteLabel.studioName}{' '}
              {isDevChoice ? 'Developer Login' : 'Admin Login'}
            </h1>
            <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
              {isDevChoice
                ? 'Sign in with your verified developer email to access and edit the private 3D layout & organization catalog files.'
                : 'Sign in with your authorized Admin email and password to manage board, stone, and hardware availability, KES pricing, and leads.'}
            </p>
          </div>

          <form onSubmit={handleEmailPasswordSubmit} className="p-5 sm:p-6 space-y-3.5">
            {/* Portal Role Switcher: Studio Admin vs Developer */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b645c]">
                Sign In Role
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortalRole('admin');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    !isDevChoice
                      ? 'bg-[#181615] border-[#181615] text-white shadow-xs'
                      : 'bg-[#faf8f4] border-[#d6cfc2] text-[#181615] hover:border-[#14532d]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        !isDevChoice ? 'text-emerald-300' : 'text-[#14532d]'
                      }`}
                    />
                    <span>Studio Admin</span>
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 leading-snug ${
                      !isDevChoice ? 'text-white/75' : 'text-[#6b645c]'
                    }`}
                  >
                    Stock, KES pricing & leads
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPortalRole('developer');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    isDevChoice
                      ? 'bg-[#14532d] border-[#14532d] text-white shadow-xs'
                      : 'bg-[#faf8f4] border-[#d6cfc2] text-[#181615] hover:border-[#14532d]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <FolderLock
                      className={`w-3.5 h-3.5 ${
                        isDevChoice ? 'text-emerald-200' : 'text-[#14532d]'
                      }`}
                    />
                    <span>Developer</span>
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 leading-snug ${
                      isDevChoice ? 'text-emerald-100/90' : 'text-[#6b645c]'
                    }`}
                  >
                    Private 3D catalog & owner tools
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#f4f1ea] border border-[#dcd5c7]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                  authMode === 'signin'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                  setAuthNotice('');
                }}
                className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#5c554d] hover:text-[#181615]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#181615] mb-1"
              >
                {isDevChoice ? 'Developer Email' : 'Admin Email'}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={
                  isDevChoice
                    ? 'developer@yourstudio.co.ke'
                    : 'admin@yourstudio.co.ke'
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#181615]"
                >
                  Password
                </label>
                {authMode === 'signin' && (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handlePasswordReset}
                    className="text-[11px] font-semibold text-[#14532d] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    authMode === 'signin' ? 'current-password' : 'new-password'
                  }
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6b645c] hover:text-[#181615]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 leading-relaxed">
                {authError}
              </div>
            )}

            {authNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-[#14532d] leading-relaxed">
                {authNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-sm font-semibold text-white shadow-sm transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>
                {authBusy
                  ? 'Authenticating…'
                  : authMode === 'signin'
                  ? isDevChoice
                    ? 'Sign In as Developer'
                    : 'Sign In as Admin'
                  : isDevChoice
                  ? 'Create Developer Account'
                  : 'Create Admin Account'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!user.emailVerified) {
    return (
      <div className="min-h-screen w-full bg-[#f4f1ea] flex items-center justify-center p-3 sm:p-6">
        <div className="max-w-md w-full rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-md p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-[#14532d]" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold text-[#181615]">
                Verify Your Admin Email
              </h1>
              <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                Signed in as{' '}
                <span className="font-mono-tabular font-semibold text-[#181615]">
                  {user.email}
                </span>
                . Click the verification link sent to your inbox, then refresh below to unlock inventory edits.
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          {authNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-[#14532d]">
              {authNotice}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={onRefreshAuth}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>I&apos;ve Verified — Refresh</span>
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={handleResendVerification}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Resend Link</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#ebe6dc] text-xs">
            <button
              type="button"
              onClick={handleSignOut}
              className="font-semibold text-[#6b645c] hover:text-[#181615]"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToStudio}
              className="font-semibold text-[#14532d] hover:underline"
            >
              Back to 3D Studio
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin || (portalRole === 'developer' && !isDeveloper)) {
    const failedDevRole = isAdmin && portalRole === 'developer' && !isDeveloper;
    return (
      <div className="min-h-screen w-full bg-[#f4f1ea] flex items-center justify-center p-3 sm:p-6">
        <div className="max-w-md w-full rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-md p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold text-[#181615]">
                {failedDevRole
                  ? 'Developer Account Required'
                  : 'Admin Access Required'}
              </h1>
              <p className="text-xs text-[#5c554d] mt-1 leading-relaxed">
                Signed in as{' '}
                <span className="font-mono-tabular font-semibold text-[#181615]">
                  {user.email}
                </span>
                .{' '}
                {failedDevRole
                  ? 'This account has Studio Admin access, not Developer Catalog access. Switch to Admin mode or sign in with the developer email.'
                  : 'This account is not listed as an authorized Studio Admin.'}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#faf8f4] border border-[#e4ded3] space-y-1">
            <div className="text-[11px] text-[#6b645c]">Your Auth UID (share with owner if adding you):</div>
            <div className="text-xs font-mono-tabular font-semibold text-[#181615] break-all">
              {user.uid}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {failedDevRole && (
              <button
                type="button"
                onClick={() => {
                  setPortalRole('admin');
                  setSectionTab('catalog');
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#181615] hover:bg-[#2b2724] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>Continue as Studio Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onBackToStudio}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Back to 3D Studio</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (securityConfig.pinEnabled && !pinUnlocked) {
    return (
      <div className="min-h-screen w-full bg-[#f4f1ea] flex items-center justify-center p-3 sm:p-6">
        <form
          onSubmit={handleVerifyPin}
          className="max-w-sm w-full rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-md overflow-hidden"
        >
          <div className="p-5 bg-[#f7f4ed] border-b border-[#e4ded3]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#9a6b32] font-semibold">
                Showroom PIN Lock
              </span>
              <button
                type="button"
                onClick={onBackToStudio}
                className="text-xs font-semibold text-[#14532d] hover:underline"
              >
                Back to 3D
              </button>
            </div>
            <h1 className="font-display text-xl font-semibold text-[#181615] mt-1.5">
              Enter Showroom PIN
            </h1>
            <p className="text-xs text-[#5c554d] mt-1">
              Signed in as {user.email}. Enter your 4–6 digit PIN to unlock inventory controls.
            </p>
          </div>

          <div className="p-5 space-y-3.5">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="••••"
              className="w-full h-12 px-4 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-center text-lg font-mono-tabular tracking-[0.4em] text-[#181615] focus:outline-none focus:border-[#14532d]"
            />
            {pinError && (
              <p className="text-xs font-semibold text-rose-600">{pinError}</p>
            )}
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>Unlock Admin Console</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // MAIN AUTHENTICATED ADMIN CONSOLE
  // =========================================================================

  return (
    <div className="min-h-screen w-full bg-[#f4f1ea] text-[#181615] py-3.5 sm:py-6 px-2.5 sm:px-6 pb-14">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-5">
        {/* Top Admin Header Bar */}
        <header className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-[#9a6b32] font-semibold">
              <span>
                {whiteLabel.studioName.toUpperCase()} ·{' '}
                {portalRole === 'developer' && isDeveloper
                  ? 'DEVELOPER MODE'
                  : 'ADMIN CONSOLE'}
              </span>
              <span className="text-[#cfc7b8]">|</span>
              <span className="text-[#14532d] truncate">{user.email}</span>
            </div>
            <h1 className="font-display text-lg sm:text-2xl font-semibold text-[#181615] tracking-tight mt-0.5">
              {portalRole === 'developer' && isDeveloper
                ? 'Private 3D Catalog, Inventory & Studio Controls'
                : 'Catalog Availability, Swatches & KES Rates'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {isDeveloper && (
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#f4f1ea] border border-[#d6cfc2]">
                <button
                  type="button"
                  onClick={() => {
                    setPortalRole('admin');
                    if (sectionTab === 'dev-catalog') setSectionTab('catalog');
                  }}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    portalRole === 'admin'
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615]'
                  }`}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalRole('developer');
                    setSectionTab('dev-catalog');
                  }}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    portalRole === 'developer'
                      ? 'bg-[#14532d] text-white'
                      : 'text-[#5c554d] hover:text-[#181615]'
                  }`}
                >
                  Developer
                </button>
              </div>
            )}

            {securityConfig.pinEnabled && (
              <button
                type="button"
                onClick={() => {
                  setPinUnlocked(false);
                  onToast('Console locked with Showroom PIN');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#faf8f4] hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#9a6b32]" />
                <span>Lock Screen</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#faf8f4] hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-[#6b645c]" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            <button
              type="button"
              onClick={onBackToCart}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-xs font-semibold text-[#181615] flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#14532d]" />
              <span>Quote Cart</span>
            </button>

            <button
              type="button"
              onClick={onBackToStudio}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center gap-1.5 shadow-sm"
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Studio</span>
            </button>
          </div>
        </header>

        {/* Cloud Sync Banner (Shown if default catalog is not yet seeded to Firestore) */}
        {!hasCloudCatalog && (
          <div className="p-4 rounded-2xl bg-white border-2 border-[#14532d]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[#181615]">
                Initialize Cloud Catalog for All Visitors
              </div>
              <p className="text-xs text-[#5c554d]">
                The showroom is currently showing built-in starter finishes. Sync them to the cloud database once so availability toggles and custom swatches persist for every customer.
              </p>
            </div>
            <button
              type="button"
              disabled={seedingCloud}
              onClick={handleSeedCloud}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-xs font-semibold text-white flex items-center justify-center gap-2 shrink-0"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {seedingCloud ? 'Syncing…' : 'Sync Default Catalog to Cloud'}
              </span>
            </button>
          </div>
        )}

        {/* Top-Level Admin Section Tabs */}
        <div
          className={`grid ${
            isDeveloper ? 'grid-cols-2 sm:inline-flex' : 'grid-cols-3 sm:inline-flex'
          } gap-1.5 p-1.5 rounded-2xl bg-white border border-[#d6cfc2] w-full sm:w-auto`}
        >
          <button
            type="button"
            onClick={() => setSectionTab('catalog')}
            className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              sectionTab === 'catalog'
                ? 'bg-[#181615] text-white'
                : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#f4f1ea]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Catalog ({boards.length + stones.length + hardwareList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('settings')}
            className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              sectionTab === 'settings'
                ? 'bg-[#181615] text-white'
                : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#f4f1ea]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Brand & PIN</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('leads')}
            className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
              sectionTab === 'leads'
                ? 'bg-[#181615] text-white'
                : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#f4f1ea]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Leads ({leads.length})</span>
          </button>

          {isDeveloper && (
            <button
              type="button"
              onClick={() => setSectionTab('dev-catalog')}
              className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                sectionTab === 'dev-catalog'
                  ? 'bg-[#14532d] text-white'
                  : 'text-[#14532d] hover:bg-[#ebe6dc]'
              }`}
            >
              <FolderLock className="w-3.5 h-3.5 shrink-0" />
              <span>Dev Catalog</span>
            </button>
          )}
        </div>

        {/* ================================================================ */}
        {/* SECTION 1: CATALOG & AVAILABILITY MANAGEMENT                     */}
        {/* ================================================================ */}
        {sectionTab === 'catalog' && (
          <div className="space-y-4">
            {/* Compact Inventory KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#d6cfc2]">
                <div className="text-[11px] text-[#6b645c]">Cabinet Boards</div>
                <div className="text-lg sm:text-xl font-mono-tabular font-bold text-[#181615] mt-0.5">
                  {boards.length - outOfStockCounts.boards}/{boards.length}
                  <span className="text-[11px] font-normal text-[#6b645c] ml-1">
                    in stock
                  </span>
                </div>
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#d6cfc2]">
                <div className="text-[11px] text-[#6b645c]">Stone Worktops</div>
                <div className="text-lg sm:text-xl font-mono-tabular font-bold text-[#181615] mt-0.5">
                  {stones.length - outOfStockCounts.stones}/{stones.length}
                  <span className="text-[11px] font-normal text-[#6b645c] ml-1">
                    in stock
                  </span>
                </div>
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#d6cfc2]">
                <div className="text-[11px] text-[#6b645c]">Hardware Trims</div>
                <div className="text-lg sm:text-xl font-mono-tabular font-bold text-[#181615] mt-0.5">
                  {hardwareList.length - outOfStockCounts.hardware}/
                  {hardwareList.length}
                  <span className="text-[11px] font-normal text-[#6b645c] ml-1">
                    in stock
                  </span>
                </div>
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#d6cfc2]">
                <div className="text-[11px] text-[#6b645c]">Out of Stock</div>
                <div
                  className={`text-lg sm:text-xl font-mono-tabular font-bold mt-0.5 ${
                    totalOutOfStock > 0 ? 'text-amber-700' : 'text-[#14532d]'
                  }`}
                >
                  {totalOutOfStock}
                  <span className="text-[11px] font-normal text-[#6b645c] ml-1">
                    grayed in 3D
                  </span>
                </div>
              </div>
            </div>

            {/* Category Sub-Tabs + Search + Add Custom Swatch Button */}
            <div className="p-3 sm:p-4 rounded-2xl bg-white border border-[#d6cfc2] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="grid grid-cols-3 sm:flex items-center gap-1.5">
                {(
                  [
                    { id: 'boards', label: `Boards (${boards.length})` },
                    { id: 'stones', label: `Stones (${stones.length})` },
                    { id: 'hardware', label: `Hardware (${hardwareList.length})` },
                  ] as { id: CatalogSubTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCatalogTab(t.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      catalogTab === t.id
                        ? 'bg-[#14532d] text-white'
                        : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 md:justify-end">
                <div className="relative flex-1 sm:flex-initial sm:w-52 min-w-[150px]">
                  <Search className="w-3.5 h-3.5 text-[#7a7066] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter finishes…"
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                </div>

                <select
                  value={availabilityFilter}
                  onChange={(e) =>
                    setAvailabilityFilter(e.target.value as AvailabilityFilter)
                  }
                  aria-label="Filter by availability"
                  className="h-9 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-medium text-[#181615] focus:outline-none focus:border-[#14532d]"
                >
                  <option value="all">All Status</option>
                  <option value="available">Available Only</option>
                  <option value="out">Out of Stock Only</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setCustomFormError('');
                    setCustomModalOpen(true);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#181615] hover:bg-[#2b2724] text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Add Custom{' '}
                    {catalogTab === 'boards'
                      ? 'Board'
                      : catalogTab === 'stones'
                      ? 'Stone'
                      : 'Hardware'}
                  </span>
                </button>
              </div>
            </div>

            {/* CATALOG LIST: BOARDS */}
            {catalogTab === 'boards' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredBoards.map((board) => {
                  const isBusy = busyId === board.id;
                  const noteDraft =
                    stockNoteDrafts[board.id] !== undefined
                      ? stockNoteDrafts[board.id]
                      : board.stockNote;
                  const priceDraft =
                    priceDrafts[board.id] !== undefined
                      ? priceDrafts[board.id]
                      : String(board.priceMultiplier);
                  const noteChanged = noteDraft !== board.stockNote;
                  const priceChanged =
                    Number(priceDraft) !== board.priceMultiplier;

                  return (
                    <div
                      key={board.id}
                      className={`p-4 rounded-2xl bg-white border transition-colors space-y-3 ${
                        board.isAvailable
                          ? 'border-[#d6cfc2]'
                          : 'border-amber-300 bg-[#fcfaf6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-xl border border-black/20 shrink-0 relative ${
                              !board.isAvailable ? 'opacity-45 grayscale-[60%]' : ''
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${board.swatchHex} 55%, ${board.secondaryHex} 100%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-display text-base font-semibold text-[#181615] truncate">
                                {board.name}
                              </h3>
                              {board.isCustom && (
                                <span className="px-1.5 py-0.5 rounded bg-[#f4f1ea] border border-[#dcd5c7] text-[10px] font-mono-tabular text-[#9a6b32]">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#6b645c] truncate">
                              {board.brandCode} · {board.finishType}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleToggleAvailability(
                              'catalog_boards',
                              board.id,
                              !board.isAvailable,
                              board.stockNote
                            )
                          }
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 shrink-0 ${
                            board.isAvailable
                              ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-[#14532d]'
                              : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
                          }`}
                        >
                          {board.isAvailable ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Available</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>Out of Stock</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Price Multiplier & Restock Note */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#ebe6dc]">
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            Board Price Index (×)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="0.02"
                              min="0.2"
                              max="10"
                              value={priceDraft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [board.id]: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {priceChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveItemPrice(
                                    'boards',
                                    board.id,
                                    board.priceMultiplier
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#14532d] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-7">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            Restock Note (shown when Out of Stock)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={80}
                              value={noteDraft}
                              onChange={(e) =>
                                setStockNoteDrafts((prev) => ({
                                  ...prev,
                                  [board.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Back in stock Friday"
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {noteChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveStockNote(
                                    'catalog_boards',
                                    board.id,
                                    board.isAvailable
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#181615] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {board.isCustom && (
                        <div className="flex justify-end pt-1">
                          {confirmDeleteId === board.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDeleteItem('catalog_boards', board.id)
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-[#f4f1ea] text-[#181615] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(board.id)}
                              className="text-[11px] font-semibold text-rose-700 hover:underline flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Custom Swatch</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* CATALOG LIST: STONES */}
            {catalogTab === 'stones' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredStones.map((stone) => {
                  const isBusy = busyId === stone.id;
                  const noteDraft =
                    stockNoteDrafts[stone.id] !== undefined
                      ? stockNoteDrafts[stone.id]
                      : stone.stockNote;
                  const priceDraft =
                    priceDrafts[stone.id] !== undefined
                      ? priceDrafts[stone.id]
                      : String(stone.pricePerMeterKES);
                  const noteChanged = noteDraft !== stone.stockNote;
                  const priceChanged =
                    Number(priceDraft) !== stone.pricePerMeterKES;

                  return (
                    <div
                      key={stone.id}
                      className={`p-4 rounded-2xl bg-white border transition-colors space-y-3 ${
                        stone.isAvailable
                          ? 'border-[#d6cfc2]'
                          : 'border-amber-300 bg-[#fcfaf6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {getWorktopSwatchUrl(stone.id) ? (
                            <img
                              src={getWorktopSwatchUrl(stone.id)!}
                              alt={stone.name}
                              loading="lazy"
                              decoding="async"
                              className={`w-12 h-12 rounded-xl border border-black/20 object-cover shrink-0 ${
                                !stone.isAvailable ? 'opacity-45 grayscale-[60%]' : ''
                              }`}
                            />
                          ) : (
                            <div
                              className={`w-12 h-12 rounded-xl border border-black/20 shrink-0 ${
                                !stone.isAvailable ? 'opacity-45 grayscale-[60%]' : ''
                              }`}
                              style={{
                                background: `linear-gradient(135deg, ${stone.swatchHex} 55%, ${stone.veinHex} 100%)`,
                              }}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-display text-base font-semibold text-[#181615] truncate">
                                {stone.name}
                              </h3>
                              {stone.isCustom && (
                                <span className="px-1.5 py-0.5 rounded bg-[#f4f1ea] border border-[#dcd5c7] text-[10px] font-mono-tabular text-[#9a6b32]">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#6b645c] truncate">
                              {stone.slabThickness} · {stone.stonePattern}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleToggleAvailability(
                              'catalog_stones',
                              stone.id,
                              !stone.isAvailable,
                              stone.stockNote
                            )
                          }
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 shrink-0 ${
                            stone.isAvailable
                              ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-[#14532d]'
                              : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
                          }`}
                        >
                          {stone.isAvailable ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Available</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>Out of Stock</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#ebe6dc]">
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            KES per Linear Meter
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="500"
                              min="0"
                              max="500000"
                              value={priceDraft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [stone.id]: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {priceChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveItemPrice(
                                    'stones',
                                    stone.id,
                                    stone.pricePerMeterKES
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#14532d] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-7">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            Restock Note
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={80}
                              value={noteDraft}
                              onChange={(e) =>
                                setStockNoteDrafts((prev) => ({
                                  ...prev,
                                  [stone.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Slab shipment arriving next week"
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {noteChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveStockNote(
                                    'catalog_stones',
                                    stone.id,
                                    stone.isAvailable
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#181615] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {stone.isCustom && (
                        <div className="flex justify-end pt-1">
                          {confirmDeleteId === stone.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDeleteItem('catalog_stones', stone.id)
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-[#f4f1ea] text-[#181615] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(stone.id)}
                              className="text-[11px] font-semibold text-rose-700 hover:underline flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Custom Swatch</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* CATALOG LIST: HARDWARE */}
            {catalogTab === 'hardware' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredHardware.map((hw) => {
                  const isBusy = busyId === hw.id;
                  const noteDraft =
                    stockNoteDrafts[hw.id] !== undefined
                      ? stockNoteDrafts[hw.id]
                      : hw.stockNote;
                  const priceDraft =
                    priceDrafts[hw.id] !== undefined
                      ? priceDrafts[hw.id]
                      : String(hw.priceDeltaKES);
                  const noteChanged = noteDraft !== hw.stockNote;
                  const priceChanged = Number(priceDraft) !== hw.priceDeltaKES;

                  return (
                    <div
                      key={hw.id}
                      className={`p-4 rounded-2xl bg-white border transition-colors space-y-3 ${
                        hw.isAvailable
                          ? 'border-[#d6cfc2]'
                          : 'border-amber-300 bg-[#fcfaf6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-12 h-12 rounded-xl border border-black/20 shrink-0 ${
                              !hw.isAvailable ? 'opacity-45 grayscale-[60%]' : ''
                            }`}
                            style={{ backgroundColor: hw.swatchHex }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-display text-base font-semibold text-[#181615] truncate">
                                {hw.name}
                              </h3>
                              {hw.isCustom && (
                                <span className="px-1.5 py-0.5 rounded bg-[#f4f1ea] border border-[#dcd5c7] text-[10px] font-mono-tabular text-[#9a6b32]">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#6b645c] truncate">
                              {hw.finishStyle === 'brushed-metal'
                                ? 'Brushed Metallic'
                                : 'Matte Anodized'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleToggleAvailability(
                              'catalog_hardware',
                              hw.id,
                              !hw.isAvailable,
                              hw.stockNote
                            )
                          }
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 shrink-0 ${
                            hw.isAvailable
                              ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-[#14532d]'
                              : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
                          }`}
                        >
                          {hw.isAvailable ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Available</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>Out of Stock</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#ebe6dc]">
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            Hardware Upgrade Delta (KES)
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="500"
                              min="0"
                              max="500000"
                              value={priceDraft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [hw.id]: e.target.value,
                                }))
                              }
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {priceChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveItemPrice(
                                    'hardware',
                                    hw.id,
                                    hw.priceDeltaKES
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#14532d] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-7">
                          <label className="block text-[10px] text-[#6b645c] mb-1">
                            Restock Note
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={80}
                              value={noteDraft}
                              onChange={(e) =>
                                setStockNoteDrafts((prev) => ({
                                  ...prev,
                                  [hw.id]: e.target.value,
                                }))
                              }
                              placeholder="e.g. Restocking in 5 days"
                              className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
                            />
                            {noteChanged && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleSaveStockNote(
                                    'catalog_hardware',
                                    hw.id,
                                    hw.isAvailable
                                  )
                                }
                                className="h-9 px-2.5 rounded-lg bg-[#181615] text-white text-[11px] font-semibold shrink-0"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {hw.isCustom && (
                        <div className="flex justify-end pt-1">
                          {confirmDeleteId === hw.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleDeleteItem('catalog_hardware', hw.id)
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-[#f4f1ea] text-[#181615] text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(hw.id)}
                              className="text-[11px] font-semibold text-rose-700 hover:underline flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete Custom Swatch</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* SECTION 2: STUDIO BRAND, KES MARGINS, PIN LOCK & ADMINS          */}
        {/* ================================================================ */}
        {sectionTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left 7 Cols: Studio Branding & Pricing Index */}
            <form
              onSubmit={handleSaveBrandConfig}
              className="lg:col-span-7 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-semibold text-[#181615]">
                  White-Label Brand & KES Pricing Calibration
                </h2>
                <p className="text-xs text-[#6b645c] mt-0.5">
                  Updates showroom identity, WhatsApp deep-link destination, and quote margins across all sessions.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    Studio Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={brandDraft.studioName}
                    onChange={(e) =>
                      setBrandDraft({ ...brandDraft, studioName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    WhatsApp Sales Number (254…)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={brandDraft.whatsappNumber}
                    onChange={(e) =>
                      setBrandDraft({
                        ...brandDraft,
                        whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm font-mono-tabular text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    Showroom Location Tagline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={brandDraft.cityTag}
                    onChange={(e) =>
                      setBrandDraft({ ...brandDraft, cityTag: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181615] mb-1">
                    Fabrication Lead Time
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={brandDraft.fabricationWeeks}
                    onChange={(e) =>
                      setBrandDraft({
                        ...brandDraft,
                        fabricationWeeks: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-sm text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#181615]">
                      Workshop Price Index
                    </span>
                    <span className="font-mono-tabular font-bold text-[#14532d]">
                      {Math.round(brandDraft.baseRateFactor * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.45}
                    step={0.05}
                    value={brandDraft.baseRateFactor}
                    onChange={(e) =>
                      setBrandDraft({
                        ...brandDraft,
                        baseRateFactor: parseFloat(e.target.value),
                      })
                    }
                    className="w-full touch-slider"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-[#181615]">
                      Ballpark Range Spread
                    </span>
                    <span className="font-mono-tabular font-bold text-[#14532d]">
                      ±{Math.round(brandDraft.rangeSpreadPercent / 2)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={26}
                    step={2}
                    value={brandDraft.rangeSpreadPercent}
                    onChange={(e) =>
                      setBrandDraft({
                        ...brandDraft,
                        rangeSpreadPercent: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full touch-slider"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#ebe6dc]">
                <button
                  type="button"
                  onClick={() => setBrandDraft(DEFAULT_WHITE_LABEL)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#faf8f4] hover:bg-[#efeae0] border border-[#d6cfc2] text-xs font-semibold text-[#181615]"
                >
                  Load Defaults
                </button>
                <button
                  type="submit"
                  disabled={savingBrand}
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingBrand ? 'Saving…' : 'Save Cloud Studio Settings'}</span>
                </button>
              </div>
            </form>

            {/* Right 5 Cols: Showroom PIN Lock + Authorized Admins */}
            <div className="lg:col-span-5 space-y-4">
              {/* Showroom PIN Lock Card */}
              <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#14532d]" />
                    <h2 className="font-display text-base font-semibold text-[#181615]">
                      Showroom PIN Lock
                    </h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                      securityConfig.pinEnabled
                        ? 'bg-emerald-50 text-[#14532d] border border-emerald-200'
                        : 'bg-[#f4f1ea] text-[#6b645c] border border-[#dcd5c7]'
                    }`}
                  >
                    {securityConfig.pinEnabled ? 'Active' : 'Off'}
                  </span>
                </div>
                <p className="text-xs text-[#6b645c]">
                  Add a secondary 4–6 digit PIN on top of Email &amp; Password sign-in when using a shared showroom tablet.
                </p>

                <form onSubmit={handleEnablePin} className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPinInput}
                    onChange={(e) =>
                      setNewPinInput(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder={
                      securityConfig.pinEnabled ? 'New 4–6 digit PIN' : 'Set 4–6 digit PIN'
                    }
                    className="flex-1 h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular text-[#181615] focus:outline-none focus:border-[#14532d]"
                  />
                  <button
                    type="submit"
                    disabled={savingPin}
                    className="h-10 px-3.5 rounded-xl bg-[#181615] text-white text-xs font-semibold shrink-0"
                  >
                    {securityConfig.pinEnabled ? 'Update PIN' : 'Enable PIN'}
                  </button>
                </form>

                {securityConfig.pinEnabled && (
                  <button
                    type="button"
                    disabled={savingPin}
                    onClick={handleDisablePin}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Disable Showroom PIN Lock
                  </button>
                )}
              </div>

              {/* Authorized Admins Card */}
              <div className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#14532d]" />
                  <h2 className="font-display text-base font-semibold text-[#181615]">
                    Authorized Studio Admins
                  </h2>
                </div>

                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e4ded3] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#181615] truncate">
                        {BOOTSTRAPPED_ADMIN_EMAIL}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-[#14532d]">
                        Primary Studio Owner
                      </div>
                    </div>
                  </div>

                  {admins.map((adm) => (
                    <div
                      key={adm.uid}
                      className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e4ded3] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#181615] truncate">
                          {adm.label} ({adm.email})
                        </div>
                        <div className="text-[10px] font-mono-tabular text-[#6b645c] truncate">
                          UID: {adm.uid}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAdminUser(adm.uid)}
                        className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 shrink-0"
                        title="Revoke Admin Access"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddAdmin} className="space-y-2 pt-2 border-t border-[#ebe6dc]">
                  <div className="text-[11px] font-semibold text-[#181615]">
                    Authorize Additional Manager
                  </div>
                  <input
                    type="text"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Firebase Auth UID"
                    className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular text-[#181615]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="Manager Email"
                      className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615]"
                    />
                    <input
                      type="text"
                      value={newAdminLabel}
                      onChange={(e) => setNewAdminLabel(e.target.value)}
                      placeholder="Role Label"
                      className="w-full h-9 px-2.5 rounded-lg bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615]"
                    />
                  </div>
                  {adminFormError && (
                    <p className="text-[11px] font-semibold text-rose-600">
                      {adminFormError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={savingAdmin}
                    className="w-full min-h-[36px] rounded-xl bg-[#14532d] hover:bg-[#166534] text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{savingAdmin ? 'Adding…' : 'Authorize Admin UID'}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* SECTION 3: CAPTURED QUOTE LEADS                                  */}
        {/* ================================================================ */}
        {sectionTab === 'leads' && (
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#181615]">
                  Captured Homeowner Quote Leads ({leads.length})
                </h2>
                <p className="text-xs text-[#6b645c]">
                  Synced live whenever a homeowner unlocks a KES budget dossier.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#7a7066] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search name, estate, phone…"
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs text-[#181615] focus:outline-none focus:border-[#14532d]"
                />
              </div>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-[#d6cfc2] rounded-2xl bg-[#faf8f4]">
                <p className="text-sm font-semibold text-[#181615]">
                  No matching quote leads yet
                </p>
                <p className="text-xs text-[#6b645c] mt-1">
                  Unlocked customer estimates from Quote Cart appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-4 rounded-2xl bg-[#faf8f4] border border-[#dfd9cd] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#181615]">
                          {lead.fullName}
                        </div>
                        <div className="text-xs text-[#6b645c]">
                          {lead.estate} · {lead.createdAt}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-[#14532d] shrink-0">
                        {formatKES(lead.minKES)} – {formatKES(lead.maxKES)}
                      </span>
                    </div>

                    <div className="text-xs text-[#181615] pt-2 border-t border-[#e4ded3] space-y-1">
                      <div className="font-medium">
                        {lead.layoutName} ({lead.wallLengthMeters.toFixed(1)}m)
                      </div>
                      <div className="text-[11px] text-[#5c554d]">
                        {lead.cabinetMaterialName} · {lead.counterMaterialName} ·{' '}
                        {lead.hardwareName}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#14532d]">
                        WhatsApp: {lead.whatsapp} · Lead time: {lead.timeline}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* SECTION 4: DEVELOPER-ONLY PRIVATE 3D VISUAL DESIGN STUDIO        */}
        {/* ================================================================ */}
        {sectionTab === 'dev-catalog' && isDeveloper && (
          <DeveloperCatalogStudio
            developerEmail={user.email || ''}
            devPacks={devPacks}
            activeDevPack={activeDevPack}
            devDraftJson={devDraftJson}
            devLoading={devLoading}
            devSaving={devSaving}
            devError={devError}
            boards={boards}
            stones={stones}
            hardwareList={hardwareList}
            whiteLabel={whiteLabel}
            activeStudioState={activeStudioState}
            onSelectPack={handleSelectDevPack}
            onChangeDraftJson={setDevDraftJson}
            onReloadAll={loadDeveloperCatalog}
            onSaveRawJson={handleSaveDevPack}
            onSavePackData={handleSaveDevPackData}
            onDownloadPack={handleDownloadDevPack}
            onFormatJson={handleFormatDevJson}
            onPreviewInStudio={onPreviewScenarioInStudio}
            onToast={onToast}
          />
        )}
      </div>

      {/* ================================================================== */}
      {/* ADD CUSTOM SWATCH MODAL                                            */}
      {/* ================================================================== */}
      {customModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateCustomSwatch}
            className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white border border-[#d6cfc2] shadow-2xl"
          >
            <div className="px-5 py-4 bg-[#f7f4ed] border-b border-[#e4ded3] flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#181615]">
                  Add Custom{' '}
                  {catalogTab === 'boards'
                    ? 'Cabinet Board'
                    : catalogTab === 'stones'
                    ? 'Countertop Stone'
                    : 'Hardware Finish'}
                </h2>
                <p className="text-xs text-[#6b645c]">
                  Renders immediately in Three.js 3D Studio for all visitors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="p-2 rounded-xl text-[#6b645c] hover:bg-[#e8e2d6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              {/* BOARD FORM */}
              {catalogTab === 'boards' && (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f4] border border-[#e4ded3]">
                    <div
                      className="w-12 h-12 rounded-xl border border-black/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${boardPrimaryHex} 55%, ${boardSecondaryHex} 100%)`,
                      }}
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-[#181615]">
                        {boardName || 'Custom Board Preview'}
                      </div>
                      <div className="text-[#6b645c]">
                        {boardFinishType} · ×{boardMultiplier || '1.00'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Full Board Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={boardName}
                        onChange={(e) => setBoardName(e.target.value)}
                        placeholder="e.g. Sage Green SupaMatt"
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Short Cart Label
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={boardShortName}
                        onChange={(e) => setBoardShortName(e.target.value)}
                        placeholder="e.g. Sage SupaMatt"
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Brand Code
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={boardBrandCode}
                        onChange={(e) => setBoardBrandCode(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Finish Surface
                      </label>
                      <select
                        value={boardFinishType}
                        onChange={(e) =>
                          setBoardFinishType(
                            e.target.value as CabinetMaterialOption['finishType']
                          )
                        }
                        className="w-full h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="High-Gloss UV">High-Gloss UV</option>
                        <option value="Textured Melamine">Textured Melamine</option>
                        <option value="Super-Matte Acrylic">Super-Matte Acrylic</option>
                      </select>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-xs font-semibold mb-1">
                        Price Index (×)
                      </label>
                      <input
                        type="number"
                        step="0.02"
                        min="0.2"
                        max="10"
                        value={boardMultiplier}
                        onChange={(e) => setBoardMultiplier(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Primary Color Hex
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={boardPrimaryHex}
                          onChange={(e) => setBoardPrimaryHex(e.target.value)}
                          className="w-10 h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                        />
                        <input
                          type="text"
                          value={boardPrimaryHex}
                          onChange={(e) => setBoardPrimaryHex(e.target.value)}
                          className="flex-1 h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Grain / Edge Hex
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={boardSecondaryHex}
                          onChange={(e) => setBoardSecondaryHex(e.target.value)}
                          className="w-10 h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                        />
                        <input
                          type="text"
                          value={boardSecondaryHex}
                          onChange={(e) => setBoardSecondaryHex(e.target.value)}
                          className="flex-1 h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Origin / Mill
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={boardOrigin}
                        onChange={(e) => setBoardOrigin(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Initial Stock Status
                      </label>
                      <select
                        value={boardAvailable ? 'available' : 'out'}
                        onChange={(e) =>
                          setBoardAvailable(e.target.value === 'available')
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="available">Available</option>
                        <option value="out">Out of Stock</option>
                      </select>
                    </div>
                  </div>

                  {!boardAvailable && (
                    <input
                      type="text"
                      maxLength={80}
                      value={boardStockNote}
                      onChange={(e) => setBoardStockNote(e.target.value)}
                      placeholder="Restock note (optional)"
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  )}
                </>
              )}

              {/* STONE FORM */}
              {catalogTab === 'stones' && (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f4] border border-[#e4ded3]">
                    <div
                      className="w-12 h-12 rounded-xl border border-black/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${stonePrimaryHex} 55%, ${stoneVeinHex} 100%)`,
                      }}
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-[#181615]">
                        {stoneName || 'Custom Stone Preview'}
                      </div>
                      <div className="text-[#6b645c]">
                        {stonePattern} · KES{' '}
                        {Number(stonePricePerMeter || 0).toLocaleString()}/m
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Stone Slab Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={stoneName}
                        onChange={(e) => setStoneName(e.target.value)}
                        placeholder="e.g. Emerald Terrazzo Quartz"
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Short Cart Label
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={stoneShortName}
                        onChange={(e) => setStoneShortName(e.target.value)}
                        placeholder="e.g. Emerald Quartz"
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        3D Texture Style
                      </label>
                      <select
                        value={stonePattern}
                        onChange={(e) =>
                          setStonePattern(
                            e.target.value as 'veined' | 'granite'
                          )
                        }
                        className="w-full h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="veined">Veined Marble/Quartz</option>
                        <option value="granite">Speckled Granite</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        KES / Linear Meter
                      </label>
                      <input
                        type="number"
                        step="500"
                        min="0"
                        max="500000"
                        value={stonePricePerMeter}
                        onChange={(e) => setStonePricePerMeter(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-xs font-semibold mb-1">
                        Stock Status
                      </label>
                      <select
                        value={stoneAvailable ? 'available' : 'out'}
                        onChange={(e) =>
                          setStoneAvailable(e.target.value === 'available')
                        }
                        className="w-full h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="available">Available</option>
                        <option value="out">Out of Stock</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Slab Base Hex
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={stonePrimaryHex}
                          onChange={(e) => setStonePrimaryHex(e.target.value)}
                          className="w-10 h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                        />
                        <input
                          type="text"
                          value={stonePrimaryHex}
                          onChange={(e) => setStonePrimaryHex(e.target.value)}
                          className="flex-1 h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Vein / Mineral Hex
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={stoneVeinHex}
                          onChange={(e) => setStoneVeinHex(e.target.value)}
                          className="w-10 h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                        />
                        <input
                          type="text"
                          value={stoneVeinHex}
                          onChange={(e) => setStoneVeinHex(e.target.value)}
                          className="flex-1 h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Edge & Thickness Profile
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={stoneThickness}
                      onChange={(e) => setStoneThickness(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                    />
                  </div>
                </>
              )}

              {/* HARDWARE FORM */}
              {catalogTab === 'hardware' && (
                <>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#faf8f4] border border-[#e4ded3]">
                    <div
                      className="w-12 h-12 rounded-xl border border-black/20 shrink-0"
                      style={{ backgroundColor: hwHex }}
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-[#181615]">
                        {hwName || 'Custom Hardware Preview'}
                      </div>
                      <div className="text-[#6b645c]">
                        {hwStyle} · +KES {Number(hwPriceDelta || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Hardware Finish Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={hwName}
                        onChange={(e) => setHwName(e.target.value)}
                        placeholder="e.g. Brushed Copper Bronze"
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Surface Treatment
                      </label>
                      <select
                        value={hwStyle}
                        onChange={(e) =>
                          setHwStyle(
                            e.target.value as HardwareFinishOption['finishStyle']
                          )
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="brushed-metal">Brushed Metallic</option>
                        <option value="matte-anodized">Matte Anodized</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Swatch Hex
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={hwHex}
                          onChange={(e) => setHwHex(e.target.value)}
                          className="w-10 h-10 rounded-lg border border-[#d6cfc2] cursor-pointer"
                        />
                        <input
                          type="text"
                          value={hwHex}
                          onChange={(e) => setHwHex(e.target.value)}
                          className="flex-1 h-10 px-2 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Price Delta (KES)
                      </label>
                      <input
                        type="number"
                        step="500"
                        min="0"
                        max="500000"
                        value={hwPriceDelta}
                        onChange={(e) => setHwPriceDelta(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Stock Status
                      </label>
                      <select
                        value={hwAvailable ? 'available' : 'out'}
                        onChange={(e) =>
                          setHwAvailable(e.target.value === 'available')
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-[#faf8f4] border border-[#d6cfc2] text-xs"
                      >
                        <option value="available">Available</option>
                        <option value="out">Out of Stock</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {customFormError && (
                <p className="text-xs font-semibold text-rose-600">
                  {customFormError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e4ded3]">
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#f4f1ea] text-xs font-semibold text-[#181615]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSwatch}
                  className="min-h-[40px] px-5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:opacity-60 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creatingSwatch ? 'Adding…' : 'Save Custom Swatch'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
