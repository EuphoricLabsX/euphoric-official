import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { INITIAL_STUDIO_STATE } from '../data/initialState';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import { isSafeMediaUrl, withCacheBust } from '../lib/mediaValidation';
import type {
  AdminSection,
  AdminUserProfile,
  AnnouncementItem,
  AppearanceConfig,
  AppRoute,
  ContactInquiry,
  HeroContent,
  MediaAsset,
  MediaCategory,
  MediaSlot,
  MediaSlotKey,
  PageEntry,
  ProjectItem,
  SeoConfig,
  StudioState,
  ToolItem,
} from '../types/studio';

const THEME_STORAGE_KEY = 'euphoric_theme_preference';

const VALID_TOOL_SLUGS: ToolItem['slug'][] = [
  'spectrum-contrast-lab',
  'vector-path-cleaner',
  'type-scale-architect',
  'structured-data-formatter',
  'surface-blur-composer',
];

const VALID_ADMIN_SECTIONS: AdminSection[] = [
  'overview',
  'media',
  'page-media',
  'pages',
  'tools',
  'projects',
  'announcements',
  'seo',
  'appearance',
  'health',
  'settings',
];

function formatDateStamp(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function parseHashToRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '');
  if (!cleaned) return { view: 'home' };

  if (cleaned === 'tools') return { view: 'tools' };

  if (cleaned.startsWith('tools/')) {
    const slug = cleaned.slice('tools/'.length) as ToolItem['slug'];
    if (VALID_TOOL_SLUGS.includes(slug)) {
      return { view: 'tool-detail', slug };
    }
    return { view: 'tools' };
  }

  if (cleaned === 'build-admin' || cleaned === 'admin') {
    return { view: 'admin', section: 'overview' };
  }

  if (cleaned.startsWith('build-admin/')) {
    const sec = cleaned.slice('build-admin/'.length) as AdminSection;
    return {
      view: 'admin',
      section: VALID_ADMIN_SECTIONS.includes(sec) ? sec : 'overview',
    };
  }

  return { view: 'home', section: cleaned };
}

function routeToHash(route: AppRoute): string {
  if (route.view === 'home') {
    return route.section ? `#${route.section}` : '#';
  }
  if (route.view === 'tools') return '#/tools';
  if (route.view === 'tool-detail') return `#/tools/${route.slug}`;
  if (route.view === 'admin') {
    return route.section && route.section !== 'overview'
      ? `#/build-admin/${route.section}`
      : '#/build-admin';
  }
  return '#';
}

export interface UploadMediaPayload {
  name: string;
  filename: string;
  category: Exclude<MediaCategory, 'all'>;
  alt: string;
  width: number | null;
  height: number | null;
  dataBase64: string;
  assignSlotKey?: MediaSlotKey;
}

interface StudioContextValue {
  state: StudioState;
  route: AppRoute;
  isDark: boolean;
  isLoading: boolean;
  syncError: string | null;
  isSaving: boolean;
  authUser: User | null;
  adminProfile: AdminUserProfile | null;
  authReady: boolean;
  isVerifyingAuth: boolean;
  authError: string | null;
  isAdminAuthenticated: boolean;
  navigate: (next: AppRoute) => void;
  toggleTheme: () => void;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  verifyAdminSession: (targetUser?: User | null) => Promise<void>;
  refreshPublicData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  resolveAsset: (assetId: string | null | undefined) => MediaAsset | null;
  resolveAssetUrl: (assetId: string | null | undefined, fallback?: string) => string;
  resolveSlot: (slotKey: MediaSlotKey) => { slot: MediaSlot | null; asset: MediaAsset | null; url: string };
  updateHero: (patch: Partial<HeroContent>) => void;
  updateSeo: (patch: Partial<SeoConfig>) => void;
  updateAppearance: (patch: Partial<AppearanceConfig>) => void;
  addAnnouncement: (item: Omit<AnnouncementItem, 'id'>) => void;
  updateAnnouncement: (id: string, patch: Partial<AnnouncementItem>) => void;
  deleteAnnouncement: (id: string) => void;
  addProject: (item: Omit<ProjectItem, 'id' | 'slug'>) => void;
  updateProject: (id: string, patch: Partial<ProjectItem>) => void;
  deleteProject: (id: string) => void;
  updateTool: (id: string, patch: Partial<ToolItem>) => void;
  updatePage: (id: string, patch: Partial<PageEntry>) => void;
  addInquiry: (entry: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateInquiryStatus: (id: string, status: ContactInquiry['status']) => void;
  deleteInquiry: (id: string) => void;
  uploadMediaAsset: (payload: UploadMediaPayload) => Promise<{ ok: boolean; asset?: MediaAsset; error?: string }>;
  replaceMediaAsset: (assetId: string, payload: UploadMediaPayload) => Promise<{ ok: boolean; asset?: MediaAsset; error?: string }>;
  updateMediaMetadata: (assetId: string, patch: { name?: string; alt?: string; category?: string }) => Promise<{ ok: boolean; error?: string }>;
  deleteMediaAsset: (assetId: string, force?: boolean) => Promise<{ ok: boolean; error?: string; usedIn?: string[] }>;
  assignMediaSlot: (slotKey: MediaSlotKey, assetId: string | null) => Promise<{ ok: boolean; error?: string }>;
  resetAllData: () => void;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudioState>(() => {
    let preferredTheme: 'dark' | 'light' = INITIAL_STUDIO_STATE.appearance.theme;
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        preferredTheme = savedTheme;
      }
    } catch {
      // Ignore
    }
    return {
      ...INITIAL_STUDIO_STATE,
      appearance: { ...INITIAL_STUDIO_STATE.appearance, theme: preferredTheme },
    };
  });

  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashToRoute(window.location.hash),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isVerifyingAuth, setIsVerifyingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const isAdminAuthenticated = Boolean(authUser && adminProfile?.role === 'admin');
  const isDark = state.appearance.theme === 'dark';

  // Fetch public bootstrap data from PostgreSQL API
  const refreshPublicData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to reach media backend.');
      const data = (await res.json()) as {
        state: StudioState;
        assets: MediaAsset[];
        slots: MediaSlot[];
      };
      setState((prev) => ({
        ...data.state,
        // Keep local theme choice if user explicitly toggled in this browser
        appearance: {
          ...data.state.appearance,
          theme: prev.appearance.theme,
        },
        // Keep already-loaded private inquiries if admin is signed in
        inquiries: isAdminAuthenticated ? prev.inquiries : [],
        media: data.assets,
        mediaSlots: data.slots,
      }));
      setSyncError(null);
    } catch (err) {
      console.error('Bootstrap error:', err);
      setSyncError('Could not load live media from the server. Showing cached studio defaults.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdminAuthenticated]);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const res = await authFetch('/api/admin/overview', { cache: 'no-store' });
      if (res.status === 403) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(errData.error ?? 'This account does not have administrator access.');
        return;
      }
      if (!res.ok) throw new Error('Failed to load admin console state.');
      const data = (await res.json()) as {
        state: StudioState;
        assets: MediaAsset[];
        slots: MediaSlot[];
      };
      setState((prev) => ({
        ...data.state,
        appearance: { ...data.state.appearance, theme: prev.appearance.theme },
        media: data.assets,
        mediaSlots: data.slots,
      }));
      setAuthError(null);
    } catch (err) {
      console.error('Admin refresh error:', err);
      setSyncError('Failed to sync admin overview.');
    }
  }, []);

  // Initial public load
  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  const verifyAdminSession = useCallback(async (targetUser?: User | null) => {
    const activeUser = targetUser ?? auth.currentUser;
    if (!activeUser) {
      setAdminProfile(null);
      setAuthReady(true);
      setIsVerifyingAuth(false);
      return;
    }

    setIsVerifyingAuth(true);
    setAuthError(null);
    try {
      const fetchProfile = async (forceRefresh: boolean) => {
        const token = await activeUser.getIdToken(forceRefresh);
        return fetch('/api/auth/me', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
      };

      let res = await fetchProfile(false);
      if (res.status === 401) {
        res = await fetchProfile(true);
      }

      if (res.ok) {
        const data = (await res.json()) as { user: AdminUserProfile };
        setAdminProfile(data.user);
        if (data.user?.role === 'admin') {
          setAuthError(null);
        } else {
          setAuthError(
            `Signed in as ${data.user.email}, which does not have administrator permissions.`,
          );
        }
      } else {
        setAdminProfile(null);
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          setAuthError(
            errData.error ?? `Unable to verify administrator session (HTTP ${res.status}).`,
          );
        } else {
          setAuthError(
            `Verification endpoint returned an unexpected response (HTTP ${res.status}). Please refresh or restart the server.`,
          );
        }
      }
    } catch (err) {
      console.error('Auth profile fetch error:', err);
      setAdminProfile(null);
      setAuthError(
        err instanceof Error
          ? `Could not reach verification server: ${err.message}`
          : 'Could not reach verification server. Please try again.',
      );
    } finally {
      setIsVerifyingAuth(false);
      setAuthReady(true);
    }
  }, []);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      await verifyAdminSession(user);
    });
    return () => unsubscribe();
  }, [verifyAdminSession]);

  // Whenever admin signs in and is verified, load full admin state (including private inquiries)
  useEffect(() => {
    if (isAdminAuthenticated) {
      refreshAdminData();
    }
  }, [isAdminAuthenticated, refreshAdminData]);

  // Sync HTML dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, state.appearance.theme);
    } catch {
      // Ignore
    }
  }, [isDark, state.appearance.theme]);

  // Sync document SEO metadata
  useEffect(() => {
    document.title = state.seo.siteTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', state.seo.metaDescription);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', state.seo.siteTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', state.seo.metaDescription);
  }, [state.seo.siteTitle, state.seo.metaDescription]);

  // Resolve assets & slots helpers
  const assetById = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    for (const a of state.media) map.set(a.id, a);
    return map;
  }, [state.media]);

  const slotByKey = useMemo(() => {
    const map = new Map<MediaSlotKey, MediaSlot>();
    for (const s of state.mediaSlots) map.set(s.slotKey, s);
    return map;
  }, [state.mediaSlots]);

  const resolveAsset = useCallback(
    (assetId: string | null | undefined): MediaAsset | null => {
      if (!assetId) return null;
      return assetById.get(assetId) ?? null;
    },
    [assetById],
  );

  const resolveAssetUrl = useCallback(
    (assetId: string | null | undefined, fallback = ''): string => {
      const asset = resolveAsset(assetId);
      if (asset && isSafeMediaUrl(asset.path)) {
        return withCacheBust(asset.path, asset.version);
      }
      return fallback && isSafeMediaUrl(fallback) ? fallback : '';
    },
    [resolveAsset],
  );

  const resolveSlot = useCallback(
    (slotKey: MediaSlotKey) => {
      const slot = slotByKey.get(slotKey) ?? null;
      const asset = slot?.assetId ? resolveAsset(slot.assetId) : null;
      const url =
        asset && isSafeMediaUrl(asset.path)
          ? withCacheBust(asset.path, asset.version)
          : '';
      return { slot, asset, url };
    },
    [slotByKey, resolveAsset],
  );

  // Live-update browser favicon whenever branding.favicon slot changes
  useEffect(() => {
    const favicon = resolveSlot('branding.favicon');
    if (!favicon.url) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = favicon.url;
    if (favicon.asset?.mimeType) {
      link.type = favicon.asset.mimeType;
    }
  }, [resolveSlot]);

  // Hash routing listener
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashToRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (route.view === 'home' && route.section) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(route.section!);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const navigate = useCallback((next: AppRoute) => {
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
  }, []);

  // Debounced persist of core CMS state for authenticated admin edits
  const persistStateToServer = useCallback(
    (nextState: StudioState) => {
      if (!isAdminAuthenticated) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setIsSaving(true);
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          const res = await authFetch('/api/admin/state', {
            method: 'PUT',
            body: JSON.stringify({ state: nextState }),
          });
          if (!res.ok) {
            const errData = (await res.json().catch(() => ({}))) as { error?: string };
            setSyncError(errData.error ?? 'Failed to save changes to database.');
            return;
          }
          const data = (await res.json()) as { lastSynced?: string };
          if (data.lastSynced) {
            setState((prev) => ({ ...prev, lastSynced: data.lastSynced! }));
          }
          setSyncError(null);
          // Re-fetch media usage counts so Used In badges reflect latest edits
          const overview = await authFetch('/api/admin/overview', { cache: 'no-store' });
          if (overview.ok) {
            const fresh = (await overview.json()) as {
              assets: MediaAsset[];
              slots: MediaSlot[];
            };
            setState((prev) => ({
              ...prev,
              media: fresh.assets,
              mediaSlots: fresh.slots,
            }));
          }
        } catch (err) {
          console.error('Persist state error:', err);
          setSyncError('Network error while saving changes.');
        } finally {
          setIsSaving(false);
        }
      }, 350);
    },
    [isAdminAuthenticated],
  );

  const mutateState = useCallback(
    (updater: (prev: StudioState) => StudioState) => {
      setState((prev) => {
        const next = updater(prev);
        persistStateToServer(next);
        return next;
      });
    },
    [persistStateToServer],
  );

  const signInAdmin = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `auth/unauthorized-domain: Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled before completing.');
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google sign-in was cancelled.',
        );
      }
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    await logOut();
    setAdminProfile(null);
    setAuthError(null);
  }, []);

  const stamp = useCallback(() => formatDateStamp(), []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        theme: prev.appearance.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const updateHero = useCallback(
    (patch: Partial<HeroContent>) => {
      mutateState((prev) => ({
        ...prev,
        hero: { ...prev.hero, ...patch },
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updateSeo = useCallback(
    (patch: Partial<SeoConfig>) => {
      mutateState((prev) => ({
        ...prev,
        seo: { ...prev.seo, ...patch },
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updateAppearance = useCallback(
    (patch: Partial<AppearanceConfig>) => {
      mutateState((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, ...patch },
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const addAnnouncement = useCallback(
    (item: Omit<AnnouncementItem, 'id'>) => {
      const id = `ann-${Date.now()}`;
      mutateState((prev) => ({
        ...prev,
        announcements: [{ ...item, id }, ...prev.announcements],
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updateAnnouncement = useCallback(
    (id: string, patch: Partial<AnnouncementItem>) => {
      mutateState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, ...patch } : a,
        ),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const addProject = useCallback(
    (item: Omit<ProjectItem, 'id' | 'slug'>) => {
      const id = `proj-${Date.now()}`;
      const slug = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      mutateState((prev) => ({
        ...prev,
        projects: [...prev.projects, { ...item, id, slug: slug || id }],
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<ProjectItem>) => {
      mutateState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === id ? { ...p, ...patch } : p,
        ),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const deleteProject = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updateTool = useCallback(
    (id: string, patch: Partial<ToolItem>) => {
      mutateState((prev) => ({
        ...prev,
        tools: prev.tools.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const updatePage = useCallback(
    (id: string, patch: Partial<PageEntry>) => {
      mutateState((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === id ? { ...p, ...patch, lastUpdated: stamp() } : p,
        ),
        lastSynced: stamp(),
      }));
    },
    [mutateState, stamp],
  );

  const addInquiry = useCallback(
    async (entry: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>) => {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? 'Failed to submit inquiry.');
      }
      const data = (await res.json()) as { inquiry: ContactInquiry };
      if (isAdminAuthenticated && data.inquiry) {
        setState((prev) => ({
          ...prev,
          inquiries: [data.inquiry, ...prev.inquiries],
        }));
      }
    },
    [isAdminAuthenticated],
  );

  const updateInquiryStatus = useCallback(
    (id: string, status: ContactInquiry['status']) => {
      mutateState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          inq.id === id ? { ...inq, status } : inq,
        ),
      }));
    },
    [mutateState],
  );

  const deleteInquiry = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.filter((inq) => inq.id !== id),
      }));
    },
    [mutateState],
  );

  // Centralized Media Library CRUD (authenticated server endpoints)
  const uploadMediaAsset = useCallback(
    async (payload: UploadMediaPayload) => {
      try {
        const res = await authFetch('/api/admin/media', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          asset?: MediaAsset;
          assets?: MediaAsset[];
          slots?: MediaSlot[];
          error?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error ?? 'Upload failed.' };
        }
        setState((prev) => ({
          ...prev,
          media: data.assets ?? prev.media,
          mediaSlots: data.slots ?? prev.mediaSlots,
          lastSynced: stamp(),
        }));
        return { ok: true, asset: data.asset };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Upload failed.',
        };
      }
    },
    [stamp],
  );

  const replaceMediaAsset = useCallback(
    async (assetId: string, payload: UploadMediaPayload) => {
      try {
        const res = await authFetch(`/api/admin/media/${encodeURIComponent(assetId)}/replace`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          asset?: MediaAsset;
          assets?: MediaAsset[];
          slots?: MediaSlot[];
          error?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error ?? 'Replacement failed. Original image preserved.' };
        }
        setState((prev) => ({
          ...prev,
          media: data.assets ?? prev.media,
          mediaSlots: data.slots ?? prev.mediaSlots,
          lastSynced: stamp(),
        }));
        return { ok: true, asset: data.asset };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Replacement failed.',
        };
      }
    },
    [stamp],
  );

  const updateMediaMetadata = useCallback(
    async (assetId: string, patch: { name?: string; alt?: string; category?: string }) => {
      try {
        const res = await authFetch(`/api/admin/media/${encodeURIComponent(assetId)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        const data = (await res.json().catch(() => ({}))) as {
          assets?: MediaAsset[];
          slots?: MediaSlot[];
          error?: string;
        };
        if (!res.ok) return { ok: false, error: data.error ?? 'Update failed.' };
        setState((prev) => ({
          ...prev,
          media: data.assets ?? prev.media,
          mediaSlots: data.slots ?? prev.mediaSlots,
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Update failed.',
        };
      }
    },
    [],
  );

  const deleteMediaAsset = useCallback(
    async (assetId: string, force = false) => {
      try {
        const url = `/api/admin/media/${encodeURIComponent(assetId)}${force ? '?force=true' : ''}`;
        const res = await authFetch(url, { method: 'DELETE' });
        const data = (await res.json().catch(() => ({}))) as {
          assets?: MediaAsset[];
          slots?: MediaSlot[];
          error?: string;
          usedIn?: string[];
        };
        if (!res.ok) {
          return {
            ok: false,
            error: data.error ?? 'Delete failed.',
            usedIn: data.usedIn,
          };
        }
        setState((prev) => ({
          ...prev,
          media: data.assets ?? prev.media,
          mediaSlots: data.slots ?? prev.mediaSlots,
          projects: prev.projects.map((p) => ({
            ...p,
            coverAssetId: p.coverAssetId === assetId ? null : p.coverAssetId,
            galleryAssetIds: (p.galleryAssetIds ?? []).filter((g) => g !== assetId),
          })),
          announcements: prev.announcements.map((a) => ({
            ...a,
            coverAssetId: a.coverAssetId === assetId ? null : a.coverAssetId,
          })),
          seo: {
            ...prev.seo,
            ogImageAssetId:
              prev.seo.ogImageAssetId === assetId ? null : prev.seo.ogImageAssetId,
          },
          lastSynced: stamp(),
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Delete failed.',
        };
      }
    },
    [stamp],
  );

  const assignMediaSlot = useCallback(
    async (slotKey: MediaSlotKey, assetId: string | null) => {
      try {
        const res = await authFetch(
          `/api/admin/media-slots/${encodeURIComponent(slotKey)}`,
          {
            method: 'PUT',
            body: JSON.stringify({ assetId }),
          },
        );
        const data = (await res.json().catch(() => ({}))) as {
          assets?: MediaAsset[];
          slots?: MediaSlot[];
          error?: string;
        };
        if (!res.ok) return { ok: false, error: data.error ?? 'Failed to assign image.' };
        setState((prev) => ({
          ...prev,
          media: data.assets ?? prev.media,
          mediaSlots: data.slots ?? prev.mediaSlots,
          lastSynced: stamp(),
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to assign image.',
        };
      }
    },
    [stamp],
  );

  const resetAllData = useCallback(() => {
    mutateState((prev) => ({
      ...INITIAL_STUDIO_STATE,
      media: prev.media,
      mediaSlots: prev.mediaSlots,
      lastSynced: stamp(),
    }));
  }, [mutateState, stamp]);

  const importStateJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<StudioState>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Root payload must be a JSON object.' };
        }
        mutateState((prev) => ({
          ...prev,
          ...parsed,
          hero: { ...prev.hero, ...(parsed.hero ?? {}) },
          seo: { ...prev.seo, ...(parsed.seo ?? {}) },
          appearance: { ...prev.appearance, ...(parsed.appearance ?? {}) },
          media: prev.media,
          mediaSlots: prev.mediaSlots,
          lastSynced: stamp(),
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
        };
      }
    },
    [mutateState, stamp],
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      state,
      route,
      isDark,
      isLoading,
      syncError,
      isSaving,
      authUser,
      adminProfile,
      authReady,
      isVerifyingAuth,
      authError,
      isAdminAuthenticated,
      navigate,
      toggleTheme,
      signInAdmin,
      signOutAdmin,
      verifyAdminSession,
      refreshPublicData,
      refreshAdminData,
      resolveAsset,
      resolveAssetUrl,
      resolveSlot,
      updateHero,
      updateSeo,
      updateAppearance,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      addProject,
      updateProject,
      deleteProject,
      updateTool,
      updatePage,
      addInquiry,
      updateInquiryStatus,
      deleteInquiry,
      uploadMediaAsset,
      replaceMediaAsset,
      updateMediaMetadata,
      deleteMediaAsset,
      assignMediaSlot,
      resetAllData,
      importStateJson,
    }),
    [
      state,
      route,
      isDark,
      isLoading,
      syncError,
      isSaving,
      authUser,
      adminProfile,
      authReady,
      isVerifyingAuth,
      authError,
      isAdminAuthenticated,
      navigate,
      toggleTheme,
      signInAdmin,
      signOutAdmin,
      verifyAdminSession,
      refreshPublicData,
      refreshAdminData,
      resolveAsset,
      resolveAssetUrl,
      resolveSlot,
      updateHero,
      updateSeo,
      updateAppearance,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      addProject,
      updateProject,
      deleteProject,
      updateTool,
      updatePage,
      addInquiry,
      updateInquiryStatus,
      deleteInquiry,
      uploadMediaAsset,
      replaceMediaAsset,
      updateMediaMetadata,
      deleteMediaAsset,
      assignMediaSlot,
      resetAllData,
      importStateJson,
    ],
  );

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
