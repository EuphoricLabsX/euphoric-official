import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Box,
  CheckCircle2,
  Download,
  FileText,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  SearchCheck,
  Settings,
  Sun,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { formatBytes } from '../lib/mediaValidation';
import type {
  AdminSection,
  AnnouncementStatus,
  MediaCategory,
  ProjectStatus,
} from '../types/studio';
import { MediaLibraryPanel } from './media/MediaLibraryPanel';
import { MediaPickerModal } from './media/MediaPickerModal';
import { PageMediaManagerPanel } from './media/PageMediaManagerPanel';
import { ModalShell } from './Modals';
import { StudioImage } from './StudioImage';
import { StudioLogo } from './StudioLogo';

const NAV_ITEMS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'media', label: 'Media Library', icon: Images },
  { id: 'page-media', label: 'Page Media', icon: Layers },
  { id: 'pages', label: 'Content & Pages', icon: FileText },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'projects', label: 'Projects', icon: Box },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'seo', label: 'SEO', icon: SearchCheck },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'health', label: 'System Health', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

type PickerTarget =
  | { kind: 'project'; id: string; title: string; selectedAssetId?: string | null }
  | { kind: 'new-project' }
  | { kind: 'announcement'; id: string; title: string; selectedAssetId?: string | null }
  | { kind: 'seo-og' };

export function AdminView() {
  const {
    state,
    route,
    isDark,
    toggleTheme,
    navigate,
    authReady,
    isVerifyingAuth,
    authUser,
    adminProfile,
    authError,
    isAdminAuthenticated,
    isSaving,
    syncError,
    signInAdmin,
    signOutAdmin,
    verifyAdminSession,
    resolveAssetUrl,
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
    updateInquiryStatus,
    deleteInquiry,
    resetAllData,
    importStateJson,
  } = useStudio();

  const activeSection: AdminSection =
    route.view === 'admin' && route.section ? route.section : 'overview';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newAnnOpen, setNewAnnOpen] = useState(false);
  const [newProjOpen, setNewProjOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dismissedSyncErr, setDismissedSyncErr] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);

  // New Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annTag, setAnnTag] = useState('RELEASE');
  const [annSummary, setAnnSummary] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annStatus, setAnnStatus] = useState<AnnouncementStatus>('Published');

  // New Project form state
  const [projTitle, setProjTitle] = useState('');
  const [projDiscipline, setProjDiscipline] = useState('Software · Utility');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('In Development');
  const [projSummary, setProjSummary] = useState('');
  const [projDescription, setProjDescription] = useState('');
  const [projCoverAssetId, setProjCoverAssetId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const setSection = (sec: AdminSection) => {
    setMobileMenuOpen(false);
    navigate({ view: 'admin', section: sec });
  };

  const activeToolsCount = state.tools.filter((t) => t.active).length;
  const releasedProjectsCount = state.projects.filter(
    (p) => p.status === 'Released',
  ).length;
  const devProjectsCount = state.projects.filter(
    (p) => p.status === 'In Development',
  ).length;
  const newInquiriesCount = state.inquiries.filter(
    (i) => i.status === 'New',
  ).length;

  const mediaStats = useMemo(() => {
    const totalBytes = state.media.reduce(
      (sum, a) => sum + (Number.isFinite(a.fileSize) ? a.fileSize : 0),
      0,
    );
    const assignedSlots = state.mediaSlots.filter((s) => Boolean(s.assetId)).length;
    const dbAssets = state.media.filter((a) => a.storageType === 'database').length;
    return {
      totalBytes,
      assetCount: state.media.length,
      dbAssets,
      assignedSlots,
      totalSlots: state.mediaSlots.length,
    };
  }, [state.media, state.mediaSlots]);

  const handleCreateAnnouncement = (e: FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annSummary.trim()) return;
    const now = new Date();
    const month = now.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    addAnnouncement({
      title: annTitle.trim(),
      tag: annTag.trim().toUpperCase() || 'NOTE',
      dateLabel: `${month} ${now.getFullYear()}`,
      summary: annSummary.trim(),
      body: annBody.trim() || annSummary.trim(),
      status: annStatus,
      coverAssetId: null,
    });
    setAnnTitle('');
    setAnnSummary('');
    setAnnBody('');
    setNewAnnOpen(false);
    showToast('Announcement published to studio dispatches.');
  };

  const handleCreateProject = (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projSummary.trim()) return;
    const chosenAssetId =
      projCoverAssetId ||
      state.media.find((m) => m.category === 'projects')?.id ||
      state.media[0]?.id ||
      null;
    addProject({
      title: projTitle.trim(),
      discipline: projDiscipline.trim() || 'Software',
      status: projStatus,
      year: String(new Date().getFullYear()),
      summary: projSummary.trim(),
      description: projDescription.trim() || projSummary.trim(),
      imageUrl: chosenAssetId ? resolveAssetUrl(chosenAssetId) : '',
      coverAssetId: chosenAssetId,
      imageAlt: `${projTitle.trim()} studio study`,
      highlights: ['Managed live via /build-admin Console'],
      stack: ['TypeScript', 'React', 'Tailwind CSS'],
    });
    setProjTitle('');
    setProjSummary('');
    setProjDescription('');
    setProjCoverAssetId(null);
    setNewProjOpen(false);
    showToast('Project added to Selected Works.');
  };

  const handleExportState = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'euphoric-studio-config.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Studio configuration exported as JSON.');
  };

  const handleImportState = (e: FormEvent) => {
    e.preventDefault();
    setImportError(null);
    const res = importStateJson(importText);
    if (!res.ok) {
      setImportError(res.error ?? 'Failed to import JSON.');
      return;
    }
    setImportText('');
    showToast('Studio state imported successfully.');
  };

  // Loading auth state
  if (!authReady || (authUser && isVerifyingAuth)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface p-6">
        <div className="flex items-center gap-3 font-label text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Verifying studio access...</span>
        </div>
      </div>
    );
  }

  // Protected Admin Sign-In Gate
  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(200,245,38,0.12),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(120,130,255,0.1),transparent_45%)]"
        />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/85 dark:bg-dark-surface-container-low/85 backdrop-blur-xl p-8 flex flex-col gap-6 shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <StudioLogo size={22} />
              <div className="flex flex-col">
                <span className="font-display text-[17px] font-bold tracking-tight leading-none">
                  EUPHORIC
                </span>
                <span className="font-mono text-[11px] studio-accent-text mt-1 leading-none">
                  /build-admin
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <div className="inline-flex items-center gap-1.5 font-label text-[11px] uppercase tracking-[0.08em] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Lock className="w-3.5 h-3.5" />
              <span>Private Console</span>
            </div>
            <h1 className="font-headline font-semibold text-[26px] leading-tight">
              Administrator Sign In
            </h1>
            <p className="font-body text-[14px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in with Google to manage EUPHORIC pages, global media assets, and live site content.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-col gap-2.5 text-[13px] font-body studio-warning-text">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
              {authError.includes('auth/unauthorized-domain') && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.hostname).catch(() => {});
                  }}
                  className="self-start rounded-full border border-amber-500/40 px-3 py-1 font-label text-[11px] font-semibold hover:bg-amber-500/15 transition-colors cursor-pointer"
                >
                  Copy domain: {window.location.hostname}
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {!authUser ? (
              <button
                type="button"
                onClick={signInAdmin}
                className="w-full rounded-full bg-electric text-on-electric px-5 py-3 font-label text-[14px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                Sign in with Google
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => verifyAdminSession()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-electric text-on-electric px-5 py-3 font-label text-[14px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry Verification</span>
                </button>
                <button
                  type="button"
                  onClick={signOutAdmin}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-5 py-3 font-label text-[14px] font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out ({authUser.email})</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => navigate({ view: 'home' })}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-5 py-2.5 font-label text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Public Site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pickerConfig: {
    title: string;
    selectedAssetId?: string | null;
    defaultCategory: Exclude<MediaCategory, 'all'>;
    recommendedAspect?: string;
    onSelect: (assetId: string) => void;
  } | null = (() => {
    if (!pickerTarget) return null;
    if (pickerTarget.kind === 'project') {
      return {
        title: `Cover Image · ${pickerTarget.title}`,
        selectedAssetId: pickerTarget.selectedAssetId,
        defaultCategory: 'projects',
        recommendedAspect: '16:9',
        onSelect: (assetId) => {
          updateProject(pickerTarget.id, {
            coverAssetId: assetId,
            imageUrl: resolveAssetUrl(assetId),
          });
          showToast('Project cover image updated.');
        },
      };
    }
    if (pickerTarget.kind === 'new-project') {
      return {
        title: 'Choose Cover Image for New Project',
        selectedAssetId: projCoverAssetId,
        defaultCategory: 'projects',
        recommendedAspect: '16:9',
        onSelect: (assetId) => setProjCoverAssetId(assetId),
      };
    }
    if (pickerTarget.kind === 'announcement') {
      return {
        title: `Cover Image · ${pickerTarget.title}`,
        selectedAssetId: pickerTarget.selectedAssetId,
        defaultCategory: 'updates',
        recommendedAspect: '16:9',
        onSelect: (assetId) => {
          updateAnnouncement(pickerTarget.id, { coverAssetId: assetId });
          showToast('Announcement image updated.');
        },
      };
    }
    return {
      title: 'Social Share (OG) Preview Image',
      selectedAssetId: state.seo.ogImageAssetId,
      defaultCategory: 'hero',
      recommendedAspect: '16:9',
      onSelect: (assetId) => {
        updateSeo({
          ogImageAssetId: assetId,
          ogImage: resolveAssetUrl(assetId),
        });
        showToast('Social share image updated.');
      },
    };
  })();

  const visibleSyncError = syncError && syncError !== dismissedSyncErr ? syncError : null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* Sidebar (/build-admin) */}
      <aside className="w-full lg:w-64 shrink-0 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant p-5 lg:p-6 flex flex-col justify-between gap-6 lg:min-h-screen lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSection('overview')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <StudioLogo size={20} />
              <div className="flex flex-col">
                <span className="font-display text-[16px] font-bold tracking-tight leading-none">
                  EUPHORIC
                </span>
                <span className="font-mono text-[11px] studio-accent-text mt-1 leading-none">
                  /build-admin
                </span>
              </div>
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle admin navigation"
                className="w-9 h-9 rounded-full bg-electric text-on-electric flex items-center justify-center"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <nav
            aria-label="Admin navigation"
            className={`${mobileMenuOpen ? 'flex' : 'hidden'} lg:flex flex-col gap-1`}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg font-label text-[14px] font-semibold transition-colors duration-150 cursor-pointer text-left ${
                    active
                      ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-electric'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'announcements' && newInquiriesCount > 0 && (
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-electric text-on-electric tabular-nums">
                      {newInquiriesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className={`${mobileMenuOpen ? 'flex' : 'hidden'} lg:flex flex-col gap-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant`}
        >
          {isSaving && (
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving changes...</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="inline-flex items-center gap-2 font-label text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Public Site</span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col min-w-0">
              <span className="font-title text-[13px] font-semibold leading-tight truncate">
                {adminProfile?.displayName || 'Administrator'}
              </span>
              <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {adminProfile?.email || authUser?.email || 'Internal Console'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle admin theme"
                className="hidden lg:inline-flex w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant items-center justify-center hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={signOutAdmin}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant items-center justify-center hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Operational Workspace */}
      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-8 min-w-0">
        {visibleSyncError && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 flex items-center justify-between gap-3 text-[13px] font-label font-semibold studio-warning-text">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {visibleSyncError}
            </span>
            <button
              type="button"
              onClick={() => setDismissedSyncErr(syncError)}
              aria-label="Dismiss error"
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {toast && (
          <div className="rounded-lg border border-success/35 bg-success/10 px-4 py-2.5 flex items-center justify-between gap-3 text-[13px] font-label font-semibold studio-success-text animate-studio-enter">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {activeSection === 'overview' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h1 className="font-headline font-semibold text-[28px] sm:text-[36px] leading-[1.18] tracking-[-0.02em]">
                  Platform Overview
                </h1>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Global media library, content publishing, and utility inventory.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSection('media')}
                  className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5 font-label text-[13px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Images className="w-4 h-4" />
                  <span>Media Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewAnnOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[14px] font-semibold shrink-0 cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.2} />
                  <span>New Announcement</span>
                </button>
              </div>
            </header>

            {/* Operational Status Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold tracking-[0.04em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Media Library
                </span>
                <span className="font-headline text-[28px] font-semibold tabular-nums leading-tight">
                  {mediaStats.assetCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSection('page-media')}
                  className="text-left font-body text-[13px] studio-accent-text hover:underline cursor-pointer"
                >
                  {mediaStats.assignedSlots} / {mediaStats.totalSlots} page slots linked →
                </button>
              </article>

              <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold tracking-[0.04em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Public Pages
                </span>
                <span className="font-headline text-[28px] font-semibold tabular-nums leading-tight">
                  {state.pages.length}
                </span>
                <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  All routes indexed
                </span>
              </article>

              <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold tracking-[0.04em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Tools
                </span>
                <span className="font-headline text-[28px] font-semibold tabular-nums leading-tight">
                  {activeToolsCount}
                </span>
                <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Browser-native utilities
                </span>
              </article>

              <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold tracking-[0.04em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Projects
                </span>
                <span className="font-headline text-[28px] font-semibold tabular-nums leading-tight">
                  {state.projects.length}
                </span>
                <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {releasedProjectsCount} Released · {devProjectsCount} In Development
                </span>
              </article>
            </section>

            {/* Managed Content Table */}
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-[22px] font-semibold">
                  Managed Content &amp; Releases
                </h2>
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Last synced {state.lastSynced}
                </span>
              </div>

              <div className="w-full overflow-x-auto rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <th className="px-6 py-3.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Title
                      </th>
                      <th className="px-6 py-3.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Section
                      </th>
                      <th className="px-6 py-3.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Status
                      </th>
                      <th className="px-6 py-3.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant">
                    <tr className="hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 transition-colors">
                      <td className="px-6 py-4 font-title text-[14px] font-semibold">
                        Home — Experimental Studio
                      </td>
                      <td className="px-6 py-4 font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Public Page
                      </td>
                      <td className="px-6 py-4 font-label text-[12px] font-semibold studio-success-text">
                        Published
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSection('page-media')}
                          className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                        >
                          Manage Media
                        </button>
                      </td>
                    </tr>
                    <tr className="hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 transition-colors">
                      <td className="px-6 py-4 font-title text-[14px] font-semibold">
                        Spectrum Contrast Lab
                      </td>
                      <td className="px-6 py-4 font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Tool Utility
                      </td>
                      <td className="px-6 py-4 font-label text-[12px] font-semibold studio-success-text">
                        {state.tools[0]?.active ? 'Live' : 'Paused'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSection('tools')}
                          className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                        >
                          Configure
                        </button>
                      </td>
                    </tr>
                    {state.projects.map((proj) => (
                      <tr
                        key={proj.id}
                        className="hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 transition-colors"
                      >
                        <td className="px-6 py-4 font-title text-[14px] font-semibold">
                          {proj.title}
                        </td>
                        <td className="px-6 py-4 font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Project
                        </td>
                        <td
                          className={`px-6 py-4 font-label text-[12px] font-semibold ${
                            proj.status === 'Released'
                              ? 'studio-success-text'
                              : 'studio-warning-text'
                          }`}
                        >
                          {proj.status}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSection('projects')}
                            className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* CENTRAL MEDIA LIBRARY */}
        {activeSection === 'media' && (
          <MediaLibraryPanel onToast={showToast} />
        )}

        {/* PAGE-WISE MEDIA & CONTENT MANAGER */}
        {activeSection === 'page-media' && (
          <PageMediaManagerPanel onToast={showToast} />
        )}

        {/* CONTENT & PAGES */}
        {activeSection === 'pages' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                  Content &amp; Pages
                </h1>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Edit live studio hero copy and toggle page publication states.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('page-media')}
                className="font-label text-[13px] font-semibold studio-accent-text hover:underline cursor-pointer"
              >
                Manage Page Images →
              </button>
            </header>

            <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[18px] font-semibold">
                  Home Editorial Copy
                </h2>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'home' })}
                  className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                >
                  Preview on Home →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hero Kicker
                  </span>
                  <input
                    type="text"
                    value={state.hero.kicker}
                    onChange={(e) => updateHero({ kicker: e.target.value })}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Hero Italic Word
                  </span>
                  <input
                    type="text"
                    value={state.hero.italicWord}
                    onChange={(e) => updateHero({ italicWord: e.target.value })}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Hero Subtitle
                </span>
                <textarea
                  rows={2}
                  value={state.hero.subtitle}
                  onChange={(e) => updateHero({ subtitle: e.target.value })}
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  About Editorial Quote
                </span>
                <textarea
                  rows={2}
                  value={state.hero.aboutQuote}
                  onChange={(e) => updateHero({ aboutQuote: e.target.value })}
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                />
              </label>
            </section>

            <section className="overflow-x-auto rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th className="px-6 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Page Title
                    </th>
                    <th className="px-6 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Route
                    </th>
                    <th className="px-6 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Updated
                    </th>
                    <th className="px-6 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant">
                  {state.pages.map((page) => (
                    <tr key={page.id}>
                      <td className="px-6 py-3.5 font-title text-[14px] font-semibold">
                        {page.title}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {page.route}
                      </td>
                      <td className="px-6 py-3.5 font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {page.lastUpdated}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            updatePage(page.id, {
                              status:
                                page.status === 'Published' ? 'Draft' : 'Published',
                            })
                          }
                          className={`font-label text-[12px] font-semibold cursor-pointer ${
                            page.status === 'Published'
                              ? 'studio-success-text'
                              : 'studio-warning-text'
                          }`}
                        >
                          {page.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {/* TOOLS */}
        {activeSection === 'tools' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                  Tools Inventory
                </h1>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Enable, pause, or update descriptions for public browser instruments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('page-media')}
                className="font-label text-[13px] font-semibold studio-accent-text hover:underline cursor-pointer"
              >
                Edit Tool Thumbnails →
              </button>
            </header>

            <div className="flex flex-col gap-4">
              {state.tools.map((tool) => (
                <article
                  key={tool.id}
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {tool.categoryLabel} · v{tool.version}
                      </span>
                      <h2 className="font-headline text-[20px] font-semibold mt-0.5">
                        {tool.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'tool-detail', slug: tool.slug })}
                        className="px-3.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
                      >
                        Launch
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateTool(tool.id, { active: !tool.active });
                          showToast(
                            `${tool.name} ${tool.active ? 'paused' : 'activated'}.`,
                          );
                        }}
                        className={`px-3.5 py-1.5 rounded-full font-label text-[12px] font-semibold cursor-pointer ${
                          tool.active
                            ? 'bg-electric text-on-electric'
                            : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {tool.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={tool.shortDescription}
                    onChange={(e) =>
                      updateTool(tool.id, { shortDescription: e.target.value })
                    }
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                  />
                </article>
              ))}
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {activeSection === 'projects' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                  Projects
                </h1>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Manage featured works and cover images displayed on the studio Home page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewProjOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[14px] font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
              </button>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {state.projects.map((proj) => {
                const coverUrl = resolveAssetUrl(proj.coverAssetId, proj.imageUrl);
                return (
                  <article
                    key={proj.id}
                    className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
                  >
                    <div className="relative w-full aspect-video border-b border-light-outline-variant dark:border-dark-outline-variant bg-[#0E0E11]">
                      <StudioImage
                        src={coverUrl}
                        alt={proj.imageAlt}
                        className="w-full h-full object-cover"
                        fallbackLabel={proj.title}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPickerTarget({
                            kind: 'project',
                            id: proj.id,
                            title: proj.title,
                            selectedAssetId: proj.coverAssetId,
                          })
                        }
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-white px-3.5 py-1.5 font-label text-[12px] font-semibold hover:bg-black/85 transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Change Cover</span>
                      </button>
                    </div>
                    <div className="p-6 flex flex-col gap-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-label text-[11px] uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {proj.discipline} · {proj.year}
                          </span>
                          <h2 className="font-headline text-[20px] font-semibold mt-0.5">
                            {proj.title}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            deleteProject(proj.id);
                            showToast(`Removed ${proj.title}.`);
                          }}
                          aria-label={`Delete ${proj.title}`}
                          className="p-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={proj.summary}
                        onChange={(e) =>
                          updateProject(proj.id, { summary: e.target.value })
                        }
                        className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                      />

                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Release Status
                        </span>
                        <select
                          value={proj.status}
                          onChange={(e) =>
                            updateProject(proj.id, {
                              status: e.target.value as ProjectStatus,
                            })
                          }
                          className="rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-1.5 font-label text-[12px] font-semibold focus:outline-none"
                        >
                          <option value="Released">Released</option>
                          <option value="In Development">In Development</option>
                          <option value="Concept">Concept</option>
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS & INBOX */}
        {activeSection === 'announcements' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                  Announcements &amp; Inbox
                </h1>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Publish studio dispatches with imagery and review incoming contact messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewAnnOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[14px] font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Announcement</span>
              </button>
            </header>

            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-[18px] font-semibold">
                Dispatches ({state.announcements.length})
              </h2>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low">
                {state.announcements.map((item) => {
                  const coverUrl = resolveAssetUrl(item.coverAssetId);
                  return (
                    <div
                      key={item.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        {coverUrl && (
                          <div className="w-20 aspect-[4/3] rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0 bg-[#0E0E11]">
                            <StudioImage
                              src={coverUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={item.title}
                            />
                          </div>
                        )}
                        <div className="flex flex-col gap-1 min-w-0">
                          <span className="font-label text-[11px] uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.dateLabel} · {item.tag}
                          </span>
                          <h3 className="font-title text-[16px] font-semibold">
                            {item.title}
                          </h3>
                          <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.summary}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPickerTarget({
                              kind: 'announcement',
                              id: item.id,
                              title: item.title,
                              selectedAssetId: item.coverAssetId,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1 font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{coverUrl ? 'Change' : 'Add'} Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateAnnouncement(item.id, {
                              status:
                                item.status === 'Published' ? 'Draft' : 'Published',
                            })
                          }
                          className={`font-label text-[12px] font-semibold cursor-pointer ${
                            item.status === 'Published'
                              ? 'studio-success-text'
                              : 'studio-warning-text'
                          }`}
                        >
                          {item.status}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteAnnouncement(item.id);
                            showToast('Announcement deleted.');
                          }}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-[18px] font-semibold">
                Contact Inquiries ({state.inquiries.length})
              </h2>
              {state.inquiries.length === 0 ? (
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No inquiries received yet. Submit one from the public Contact modal.
                </p>
              ) : (
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  {state.inquiries.map((inq) => (
                    <div key={inq.id} className="p-5 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[13px]">
                          <span className="font-title font-semibold">{inq.name}</span>
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {inq.email}
                          </span>
                          <span className="text-light-outline-variant dark:text-dark-outline-variant">
                            ·
                          </span>
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {inq.topic}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {inq.createdAt}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateInquiryStatus(
                                inq.id,
                                inq.status === 'New' ? 'Reviewed' : 'New',
                              )
                            }
                            className={`font-label text-[12px] font-semibold cursor-pointer ${
                              inq.status === 'New'
                                ? 'studio-accent-text'
                                : 'studio-success-text'
                            }`}
                          >
                            {inq.status}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteInquiry(inq.id)}
                            aria-label={`Delete inquiry from ${inq.name}`}
                            className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SEO */}
        {activeSection === 'seo' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                SEO &amp; Metadata
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Changes update document title, meta tags, and social share preview image immediately.
              </p>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-7 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold">
                    Site Title
                  </span>
                  <input
                    type="text"
                    value={state.seo.siteTitle}
                    onChange={(e) => updateSeo({ siteTitle: e.target.value })}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold">
                    Meta Description
                  </span>
                  <textarea
                    rows={3}
                    value={state.seo.metaDescription}
                    onChange={(e) =>
                      updateSeo({ metaDescription: e.target.value })
                    }
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold">
                    Canonical URL
                  </span>
                  <input
                    type="url"
                    value={state.seo.canonicalUrl}
                    onChange={(e) => updateSeo({ canonicalUrl: e.target.value })}
                    className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-mono text-[13px] focus:outline-none"
                  />
                </label>

                <label className="inline-flex items-center gap-2.5 text-[14px] pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.seo.indexingEnabled}
                    onChange={(e) =>
                      updateSeo({ indexingEnabled: e.target.checked })
                    }
                    className="rounded accent-[#C8F526]"
                  />
                  <span>Allow search engine indexing</span>
                </label>
              </div>

              <div className="xl:col-span-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Search &amp; Social Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerTarget({ kind: 'seo-og' })}
                    className="inline-flex items-center gap-1.5 font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Change Image</span>
                  </button>
                </div>
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden">
                  <StudioImage
                    src={resolveAssetUrl(state.seo.ogImageAssetId, state.seo.ogImage)}
                    alt="Social share preview"
                    className="w-full h-40 object-cover border-b border-light-outline-variant dark:border-dark-outline-variant"
                    fallbackLabel="OG Preview"
                  />
                  <div className="p-4 flex flex-col gap-1">
                    <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {state.seo.canonicalUrl}
                    </span>
                    <span className="font-title text-[15px] font-semibold">
                      {state.seo.siteTitle}
                    </span>
                    <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                      {state.seo.metaDescription}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* APPEARANCE */}
        {activeSection === 'appearance' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                Appearance &amp; Tokens
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Inspect theme polarity, color tokens, and studio type pairing.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
                <h2 className="font-headline text-[18px] font-semibold">
                  Active Polarity
                </h2>
                <div className="inline-flex rounded-full p-1 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start">
                  {(['dark', 'light'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateAppearance({ theme: t })}
                      className={`px-5 py-2 rounded-full font-label text-[13px] font-semibold capitalize cursor-pointer ${
                        state.appearance.theme === t
                          ? 'bg-electric text-on-electric'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {t} mode
                    </button>
                  ))}
                </div>
                <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Dark mode pairs Obsidian Charcoal (#131316) with Warm Ivory (#F4F1EA) and Electric Lime (#C8F526). Light mode pairs Warm Stone (#F7F5F0) with deep Charcoal (#131316).
                </p>
              </div>

              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-3">
                <h2 className="font-headline text-[18px] font-semibold">
                  Typography Stack
                </h2>
                <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant text-[14px]">
                  <div className="py-2 flex items-center justify-between">
                    <span className="font-display font-bold text-[18px]">
                      Space Grotesk
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Display / Brand
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="font-editorial italic text-[22px]">
                      Instrument Serif
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Editorial Emphasis
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="font-headline font-semibold text-[16px]">
                      Sora
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Section Headlines
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="font-body text-[15px]">Manrope</span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Body / Labels
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SYSTEM HEALTH */}
        {activeSection === 'health' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                System Health
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Live PostgreSQL media storage and site publishing summary.
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Uploaded Media Size
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums">
                  {formatBytes(mediaStats.totalBytes)}
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {mediaStats.dbAssets} stored in database
                </span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Registered Assets
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums">
                  {mediaStats.assetCount}
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {mediaStats.assignedSlots} / {mediaStats.totalSlots} slots assigned
                </span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Active Tools
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums">
                  {activeToolsCount} / {state.tools.length}
                </span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Indexing Status
                </span>
                <span className="font-headline text-[24px] font-semibold studio-success-text">
                  {state.seo.indexingEnabled ? 'Enabled' : 'Paused'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeSection === 'settings' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                Settings &amp; Backup
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Export, restore, or reset studio configuration JSON. Uploaded media files remain safely preserved in the database.
              </p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
                <h2 className="font-headline text-[18px] font-semibold">
                  Export Configuration
                </h2>
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Download the full studio state (copy, tools, projects, dispatches, and SEO settings) as a JSON file.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportState}
                    className="inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[13px] font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetConfirmOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-5 py-2.5 font-label text-[13px] font-semibold hover:border-light-on-surface dark:hover:border-electric cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Defaults</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleImportState}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-3"
              >
                <h2 className="font-headline text-[18px] font-semibold">
                  Import Configuration
                </h2>
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste exported JSON configuration here..."
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 font-mono text-[12px] focus:outline-none"
                />
                {importError && (
                  <p className="font-mono text-[12px] studio-warning-text">
                    {importError}
                  </p>
                )}
                <button
                  type="submit"
                  className="self-start rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-5 py-2 font-label text-[13px] font-semibold hover:bg-electric hover:text-on-electric hover:border-electric transition-colors cursor-pointer"
                >
                  Apply JSON
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Centralized Media Picker for Projects, Announcements, and SEO OG Image */}
      {pickerConfig && (
        <MediaPickerModal
          open={Boolean(pickerTarget)}
          onClose={() => setPickerTarget(null)}
          title={pickerConfig.title}
          selectedAssetId={pickerConfig.selectedAssetId}
          defaultCategory={pickerConfig.defaultCategory}
          recommendedAspect={pickerConfig.recommendedAspect}
          onSelect={(asset) => pickerConfig.onSelect(asset.id)}
        />
      )}

      {/* New Announcement Modal */}
      <ModalShell
        open={newAnnOpen}
        onClose={() => setNewAnnOpen(false)}
        title="New Announcement"
        kicker="/build-admin · Dispatches"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateAnnouncement} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Title</span>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Vector Path Cleaner v1.1 Released"
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold">Tag</span>
              <select
                value={annTag}
                onChange={(e) => setAnnTag(e.target.value)}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
              >
                <option value="RELEASE">RELEASE</option>
                <option value="IDENTITY">IDENTITY</option>
                <option value="RESEARCH">RESEARCH</option>
                <option value="NOTE">NOTE</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold">Status</span>
              <select
                value={annStatus}
                onChange={(e) =>
                  setAnnStatus(e.target.value as AnnouncementStatus)
                }
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Summary</span>
            <input
              type="text"
              required
              value={annSummary}
              onChange={(e) => setAnnSummary(e.target.value)}
              placeholder="Concise one-sentence summary shown on the dispatch reader."
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">
              Full Note (Optional)
            </span>
            <textarea
              rows={4}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Write full dispatch notes..."
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNewAnnOpen(false)}
              className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer"
            >
              Save Announcement
            </button>
          </div>
        </form>
      </ModalShell>

      {/* New Project Modal */}
      <ModalShell
        open={newProjOpen}
        onClose={() => setNewProjOpen(false)}
        title="Add Studio Project"
        kicker="/build-admin · Projects"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateProject} className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="w-28 aspect-video rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-[#0E0E11] shrink-0">
              <StudioImage
                src={resolveAssetUrl(
                  projCoverAssetId ||
                    state.media.find((m) => m.category === 'projects')?.id ||
                    state.media[0]?.id,
                )}
                alt="New project cover preview"
                className="w-full h-full object-cover"
                fallbackLabel="Cover"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold">
                Cover Image
              </span>
              <button
                type="button"
                onClick={() => setPickerTarget({ kind: 'new-project' })}
                className="self-start inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Choose / Upload Cover</span>
              </button>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Title</span>
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Helios Grid System"
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold">
                Discipline
              </span>
              <input
                type="text"
                value={projDiscipline}
                onChange={(e) => setProjDiscipline(e.target.value)}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold">
                Status
              </span>
              <select
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
              >
                <option value="Released">Released</option>
                <option value="In Development">In Development</option>
                <option value="Concept">Concept</option>
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Summary</span>
            <input
              type="text"
              required
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              placeholder="Short editorial description shown on the card."
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">
              Details (Optional)
            </span>
            <textarea
              rows={3}
              value={projDescription}
              onChange={(e) => setProjDescription(e.target.value)}
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
            />
          </label>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNewProjOpen(false)}
              className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer"
            >
              Create Project
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Reset Confirm Modal */}
      <ModalShell
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset studio data?"
        kicker="Confirm Action"
        maxWidthClass="max-w-md"
      >
        <div className="flex flex-col gap-5">
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            This restores default copy, projects, announcements, and SEO settings while keeping uploaded media assets intact in PostgreSQL.
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setResetConfirmOpen(false);
                showToast('Studio data restored to defaults.');
              }}
              className="px-5 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer"
            >
              Reset Defaults
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
