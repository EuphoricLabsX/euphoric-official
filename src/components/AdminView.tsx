import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  Box,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Images,
  LayoutDashboard,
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
import { STUDIO_IMAGES } from '../data/initialState';
import type {
  AdminSection,
  AnnouncementStatus,
  ProjectStatus,
} from '../types/studio';
import { ModalShell } from './Modals';
import { StudioImage } from './StudioImage';
import { StudioLogo } from './StudioLogo';

const NAV_ITEMS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'pages', label: 'Content & Pages', icon: FileText },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'projects', label: 'Projects', icon: Box },
  { id: 'media', label: 'Media Library', icon: Images },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'seo', label: 'SEO', icon: SearchCheck },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'health', label: 'System Health', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminView() {
  const {
    state,
    route,
    isDark,
    toggleTheme,
    navigate,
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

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

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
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

  const storageBytes = useMemo(() => {
    try {
      return new Blob([JSON.stringify(state)]).size;
    } catch {
      return 0;
    }
  }, [state]);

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
    addProject({
      title: projTitle.trim(),
      discipline: projDiscipline.trim() || 'Software',
      status: projStatus,
      year: String(new Date().getFullYear()),
      summary: projSummary.trim(),
      description: projDescription.trim() || projSummary.trim(),
      imageUrl: STUDIO_IMAGES.projectMonolith,
      imageAlt: `${projTitle.trim()} studio study`,
      highlights: ['Managed live via /build-admin Console'],
      stack: ['TypeScript', 'React', 'Tailwind CSS'],
    });
    setProjTitle('');
    setProjSummary('');
    setProjDescription('');
    setNewProjOpen(false);
    showToast('Project added to Selected Works.');
  };

  const handleCopyPath = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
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
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="inline-flex items-center gap-2 font-label text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Public Site</span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-title text-[14px] font-semibold leading-tight">
                Administrator
              </span>
              <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Internal Console
              </span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle admin theme"
              className="hidden lg:inline-flex w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant items-center justify-center hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Operational Workspace */}
      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-8 min-w-0">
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
                  Content publishing, utility inventory, and system status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewAnnOpen(true)}
                className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[14px] font-semibold shrink-0 cursor-pointer hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <Plus className="w-4 h-4" strokeWidth={2.2} />
                <span>New Announcement</span>
              </button>
            </header>

            {/* Operational Status Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <article className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold tracking-[0.04em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  System Health
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-[22px] font-semibold studio-success-text">
                    Operational
                  </span>
                  <CheckCircle2 className="w-5 h-5 studio-success-text shrink-0" />
                </div>
                <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Local store &amp; routes ready
                </span>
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
                          onClick={() => setSection('pages')}
                          className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                        >
                          Edit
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
                    {state.projects.slice(1).map((proj) => (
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

        {/* CONTENT & PAGES */}
        {activeSection === 'pages' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                Content &amp; Pages
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Edit live studio hero copy and toggle page publication states.
              </p>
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
                onClick={() => navigate({ view: 'tools' })}
                className="font-label text-[13px] font-semibold studio-accent-text hover:underline cursor-pointer"
              >
                Open Public Directory →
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
                  Manage featured works displayed on the studio Home page.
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
              {state.projects.map((proj) => (
                <article
                  key={proj.id}
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
                >
                  <StudioImage
                    src={proj.imageUrl}
                    alt={proj.imageAlt}
                    className="w-full aspect-video object-cover border-b border-light-outline-variant dark:border-dark-outline-variant"
                    fallbackLabel={proj.title}
                  />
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
              ))}
            </div>
          </div>
        )}

        {/* MEDIA LIBRARY */}
        {activeSection === 'media' && (
          <div className="flex flex-col gap-8 animate-studio-enter">
            <header className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
                Media Library
              </h1>
              <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Editorial photography assets bundled locally with the studio.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {state.media.map((asset) => (
                <article
                  key={asset.id}
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
                >
                  <StudioImage
                    src={asset.path}
                    alt={asset.alt}
                    className="w-full aspect-video object-cover border-b border-light-outline-variant dark:border-dark-outline-variant"
                    fallbackLabel={asset.name}
                  />
                  <div className="p-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[13px] font-medium truncate">
                        {asset.name}
                      </span>
                      <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {asset.aspect} · {asset.usedIn}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={asset.alt}
                      onChange={(e) =>
                        updateMedia(asset.id, { alt: e.target.value })
                      }
                      aria-label={`Alt text for ${asset.name}`}
                      className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-body text-[13px] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyPath(asset.id, asset.path)}
                      className="self-start inline-flex items-center gap-1.5 font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                    >
                      {copiedId === asset.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === asset.id ? 'Path copied' : 'Copy asset path'}
                      </span>
                    </button>
                  </div>
                </article>
              ))}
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
                  Publish studio dispatches and review incoming contact messages.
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
                {state.announcements.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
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
                    <div className="flex items-center gap-3 shrink-0">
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
                ))}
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
                    <div
                      key={inq.id}
                      className="p-5 flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[13px]">
                          <span className="font-title font-semibold">
                            {inq.name}
                          </span>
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
                Changes update document.title and OpenGraph meta tags immediately.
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
                <span className="font-label text-[12px] uppercase tracking-[0.08em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Search &amp; Social Preview
                </span>
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden">
                  <StudioImage
                    src={state.seo.ogImage}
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
                Real client-side diagnostics for the active browser session.
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Local Storage Payload
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums">
                  {(storageBytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-1">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Registered Assets
                </span>
                <span className="font-headline text-[24px] font-semibold tabular-nums">
                  {state.media.length}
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
                Export, restore, or reset local studio configuration.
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
            This clears local edits, custom announcements, projects, and saved inquiries and restores the default EUPHORIC studio state.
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
