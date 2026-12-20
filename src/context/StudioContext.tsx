import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { INITIAL_STUDIO_STATE } from '../data/initialState';
import type {
  AdminSection,
  AnnouncementItem,
  AppearanceConfig,
  AppRoute,
  ContactInquiry,
  HeroContent,
  MediaAsset,
  PageEntry,
  ProjectItem,
  SeoConfig,
  StudioState,
  ToolItem,
} from '../types/studio';

const STORAGE_KEY = 'euphoric_studio_state_v1';

const VALID_TOOL_SLUGS: ToolItem['slug'][] = [
  'spectrum-contrast-lab',
  'vector-path-cleaner',
  'type-scale-architect',
  'structured-data-formatter',
  'surface-blur-composer',
];

const VALID_ADMIN_SECTIONS: AdminSection[] = [
  'overview',
  'pages',
  'tools',
  'projects',
  'media',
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

  // In-page section anchor on home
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

function loadInitialState(): StudioState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STUDIO_STATE;
    const parsed = JSON.parse(raw) as Partial<StudioState>;
    return {
      ...INITIAL_STUDIO_STATE,
      ...parsed,
      hero: { ...INITIAL_STUDIO_STATE.hero, ...(parsed.hero ?? {}) },
      seo: { ...INITIAL_STUDIO_STATE.seo, ...(parsed.seo ?? {}) },
      appearance: {
        ...INITIAL_STUDIO_STATE.appearance,
        ...(parsed.appearance ?? {}),
      },
      projects: Array.isArray(parsed.projects) && parsed.projects.length
        ? parsed.projects
        : INITIAL_STUDIO_STATE.projects,
      tools: Array.isArray(parsed.tools) && parsed.tools.length
        ? parsed.tools
        : INITIAL_STUDIO_STATE.tools,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : INITIAL_STUDIO_STATE.announcements,
      pages: Array.isArray(parsed.pages) && parsed.pages.length
        ? parsed.pages
        : INITIAL_STUDIO_STATE.pages,
      media: Array.isArray(parsed.media) && parsed.media.length
        ? parsed.media
        : INITIAL_STUDIO_STATE.media,
      inquiries: Array.isArray(parsed.inquiries)
        ? parsed.inquiries
        : INITIAL_STUDIO_STATE.inquiries,
    };
  } catch {
    return INITIAL_STUDIO_STATE;
  }
}

interface StudioContextValue {
  state: StudioState;
  route: AppRoute;
  isDark: boolean;
  navigate: (next: AppRoute) => void;
  toggleTheme: () => void;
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
  updateMedia: (id: string, patch: Partial<MediaAsset>) => void;
  addInquiry: (entry: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>) => void;
  updateInquiryStatus: (id: string, status: ContactInquiry['status']) => void;
  deleteInquiry: (id: string) => void;
  resetAllData: () => void;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudioState>(() => loadInitialState());
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashToRoute(window.location.hash),
  );

  const isDark = state.appearance.theme === 'dark';

  // Sync localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded or disabled; ignore gracefully.
    }
  }, [state]);

  // Sync HTML dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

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

  // Handle browser back/forward hash changes
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashToRoute(window.location.hash);
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Scroll to target section or top on route change
  useEffect(() => {
    if (route.view === 'home' && route.section) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(route.section!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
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
      setState((prev) => ({
        ...prev,
        hero: { ...prev.hero, ...patch },
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateSeo = useCallback(
    (patch: Partial<SeoConfig>) => {
      setState((prev) => ({
        ...prev,
        seo: { ...prev.seo, ...patch },
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateAppearance = useCallback(
    (patch: Partial<AppearanceConfig>) => {
      setState((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, ...patch },
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const addAnnouncement = useCallback(
    (item: Omit<AnnouncementItem, 'id'>) => {
      const id = `ann-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        announcements: [{ ...item, id }, ...prev.announcements],
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateAnnouncement = useCallback(
    (id: string, patch: Partial<AnnouncementItem>) => {
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, ...patch } : a,
        ),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const addProject = useCallback(
    (item: Omit<ProjectItem, 'id' | 'slug'>) => {
      const id = `proj-${Date.now()}`;
      const slug = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setState((prev) => ({
        ...prev,
        projects: [...prev.projects, { ...item, id, slug: slug || id }],
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<ProjectItem>) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === id ? { ...p, ...patch } : p,
        ),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateTool = useCallback(
    (id: string, patch: Partial<ToolItem>) => {
      setState((prev) => ({
        ...prev,
        tools: prev.tools.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updatePage = useCallback(
    (id: string, patch: Partial<PageEntry>) => {
      setState((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === id ? { ...p, ...patch, lastUpdated: stamp() } : p,
        ),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateMedia = useCallback(
    (id: string, patch: Partial<MediaAsset>) => {
      setState((prev) => ({
        ...prev,
        media: prev.media.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const addInquiry = useCallback(
    (entry: Omit<ContactInquiry, 'id' | 'createdAt' | 'status'>) => {
      const id = `inq-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        inquiries: [
          {
            ...entry,
            id,
            createdAt: stamp(),
            status: 'New',
          },
          ...prev.inquiries,
        ],
        lastSynced: stamp(),
      }));
    },
    [stamp],
  );

  const updateInquiryStatus = useCallback(
    (id: string, status: ContactInquiry['status']) => {
      setState((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          inq.id === id ? { ...inq, status } : inq,
        ),
      }));
    },
    [],
  );

  const deleteInquiry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      inquiries: prev.inquiries.filter((inq) => inq.id !== id),
    }));
  }, []);

  const resetAllData = useCallback(() => {
    setState(INITIAL_STUDIO_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const importStateJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<StudioState>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Root payload must be a JSON object.' };
        }
        setState((prev) => ({
          ...prev,
          ...parsed,
          hero: { ...prev.hero, ...(parsed.hero ?? {}) },
          seo: { ...prev.seo, ...(parsed.seo ?? {}) },
          appearance: { ...prev.appearance, ...(parsed.appearance ?? {}) },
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
    [stamp],
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      state,
      route,
      isDark,
      navigate,
      toggleTheme,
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
      updateMedia,
      addInquiry,
      updateInquiryStatus,
      deleteInquiry,
      resetAllData,
      importStateJson,
    }),
    [
      state,
      route,
      isDark,
      navigate,
      toggleTheme,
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
      updateMedia,
      addInquiry,
      updateInquiryStatus,
      deleteInquiry,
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
