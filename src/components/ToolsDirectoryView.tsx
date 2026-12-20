import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Search, SearchX } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { ToolCategory, ToolItem } from '../types/studio';
import { ContactModal } from './Modals';
import { PublicFooter } from './PublicFooter';
import { PublicHeader } from './PublicHeader';
import { StudioImage } from './StudioImage';
import { SpectrumContrastLab } from './tools/SpectrumContrastLab';
import { StructuredDataFormatter } from './tools/StructuredDataFormatter';
import { SurfaceBlurComposer } from './tools/SurfaceBlurComposer';
import { TypeScaleArchitect } from './tools/TypeScaleArchitect';
import { VectorPathCleaner } from './tools/VectorPathCleaner';

const CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'color', label: 'Color & Contrast' },
  { id: 'typography', label: 'Typography' },
  { id: 'graphics', label: 'Graphics & SVG' },
  { id: 'data', label: 'Developer Data' },
];

export function ToolsDirectoryView() {
  const { state, route, navigate, addInquiry, resolveSlot } = useStudio();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<ToolCategory>('all');
  const [contactOpen, setContactOpen] = useState(false);
  const toolsBanner = resolveSlot('tools.banner');

  const selectedTool: ToolItem | null =
    route.view === 'tool-detail'
      ? state.tools.find((t) => t.slug === route.slug) ?? null
      : null;

  const filteredTools = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.tools.filter((tool) => {
      if (!tool.active) return false;
      const matchesCat = activeFilter === 'all' || tool.category === activeFilter;
      if (!matchesCat) return false;
      if (!query) return true;
      const haystack = [
        tool.name,
        tool.categoryLabel,
        tool.shortDescription,
        ...tool.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [state.tools, search, activeFilter]);

  const resetFilters = () => {
    setSearch('');
    setActiveFilter('all');
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <PublicHeader onOpenContact={() => setContactOpen(true)} />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-10">
        {selectedTool ? (
          <>
            {/* Active Instrument Workbench */}
            <section className="flex flex-col gap-6 pb-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => navigate({ view: 'tools' })}
                  className="inline-flex items-center gap-2 font-label text-[13px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>All Tools &amp; Utilities</span>
                </button>
                <span className="font-label text-[12px] uppercase tracking-[0.06em] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedTool.categoryLabel} · v{selectedTool.version} · Runs locally
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                <div className="lg:col-span-8 flex flex-col gap-2">
                  <h1 className="font-display font-bold text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface">
                    {selectedTool.name}
                  </h1>
                </div>
                <p className="lg:col-span-4 font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedTool.detailDescription}
                </p>
              </div>
              {selectedTool.thumbnailSlotKey && (() => {
                const thumb = resolveSlot(selectedTool.thumbnailSlotKey);
                if (!thumb.url) return null;
                return (
                  <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant aspect-[21/6] max-h-48 w-full bg-[#0E0E11]">
                    <StudioImage
                      src={thumb.url}
                      alt={thumb.asset?.alt || `${selectedTool.name} illustration`}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedTool.name}
                    />
                  </div>
                );
              })()}
            </section>

            <section className="animate-studio-enter">
              {selectedTool.slug === 'spectrum-contrast-lab' && <SpectrumContrastLab />}
              {selectedTool.slug === 'vector-path-cleaner' && <VectorPathCleaner />}
              {selectedTool.slug === 'type-scale-architect' && <TypeScaleArchitect />}
              {selectedTool.slug === 'structured-data-formatter' && (
                <StructuredDataFormatter />
              )}
              {selectedTool.slug === 'surface-blur-composer' && <SurfaceBlurComposer />}
            </section>

            {/* Quick switcher to other active tools */}
            <section className="pt-10 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Switch Instrument
              </span>
              <div className="flex flex-wrap gap-2">
                {state.tools
                  .filter((t) => t.active && t.slug !== selectedTool.slug)
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigate({ view: 'tool-detail', slug: t.slug })}
                      className="px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
                    >
                      {t.name}
                    </button>
                  ))}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Editorial Directory Header */}
            <section className="flex flex-col gap-8 pb-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                <div className="lg:col-span-8 flex flex-col gap-3">
                  <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold studio-accent-text">
                    EUPHORIC · Tools &amp; Utilities
                  </span>
                  <h1 className="font-display font-semibold text-[34px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface text-balance">
                    Browser-native{' '}
                    <span className="font-editorial italic font-normal text-light-on-surface dark:text-electric">
                      instruments
                    </span>{' '}
                    for daily craft.
                  </h1>
                </div>
                <p className="lg:col-span-4 font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  Focused utilities running locally in your browser with zero tracking and immediate output.
                </p>
              </div>
              {toolsBanner.url && (
                <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant aspect-[21/6] max-h-56 w-full bg-[#0E0E11]">
                  <StudioImage
                    src={toolsBanner.url}
                    alt={toolsBanner.asset?.alt || 'EUPHORIC tools and utilities visual banner'}
                    className="w-full h-full object-cover"
                    fallbackLabel="Tools Banner"
                  />
                </div>
              )}
            </section>

            {/* Search & Filter Controls */}
            <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="w-full lg:w-96">
                <label className="flex flex-col">
                  <span className="sr-only">Search tools</span>
                  <div className="relative flex items-center">
                    <Search
                      className="w-4 h-4 absolute left-4 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
                      strokeWidth={1.75}
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search tools by name or purpose..."
                      className="w-full rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-11 pr-4 py-2.5 font-body text-[15px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by category"
              >
                {CATEGORIES.map((cat) => {
                  const active = activeFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveFilter(cat.id)}
                      className={`rounded-full px-4 py-1.5 font-label text-[12px] font-semibold tracking-[0.04em] transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-electric text-on-electric'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-on-surface dark:hover:border-electric'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Editorial Tool Directory Rows */}
            {filteredTools.length > 0 ? (
              <section className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-y border-light-outline-variant dark:border-dark-outline-variant">
                {filteredTools.map((tool, idx) => {
                  const thumb = tool.thumbnailSlotKey
                    ? resolveSlot(tool.thumbnailSlotKey)
                    : null;
                  return (
                    <article
                      key={tool.id}
                      onClick={() => navigate({ view: 'tool-detail', slug: tool.slug })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate({ view: 'tool-detail', slug: tool.slug });
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      className="group py-7 sm:py-8 px-3 sm:px-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-low/70 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric"
                    >
                      <div className="md:col-span-2 flex items-center gap-3">
                        {thumb?.url && (
                          <div className="w-14 aspect-[4/3] rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0 bg-[#0E0E11]">
                            <StudioImage
                              src={thumb.url}
                              alt={thumb.asset?.alt || `${tool.name} thumbnail`}
                              className="w-full h-full object-cover"
                              fallbackLabel={tool.name}
                            />
                          </div>
                        )}
                        <span
                          className={`font-label text-[12px] uppercase tracking-[0.08em] font-semibold ${
                            idx === 0 && activeFilter === 'all' && !search
                              ? 'studio-accent-text'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {tool.categoryLabel}
                        </span>
                      </div>
                      <h2 className="md:col-span-3 font-headline font-semibold text-[21px] sm:text-[22px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                        {tool.name}
                      </h2>
                      <p className="md:col-span-5 font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {tool.shortDescription}
                      </p>
                      <div className="md:col-span-2 flex md:justify-end">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-4 py-1.5 font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface group-hover:bg-electric group-hover:text-on-electric group-hover:border-electric transition-colors duration-150 whitespace-nowrap">
                          <span>Open Tool</span>
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              /* Empty Search State */
              <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center flex flex-col items-center gap-4">
                <SearchX
                  className="w-11 h-11 text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75"
                  strokeWidth={1.5}
                />
                <h2 className="font-headline font-semibold text-[22px] text-light-on-surface dark:text-dark-on-surface">
                  No matching tools found
                </h2>
                <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                  Try clearing your search query or switching back to all categories.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full bg-electric text-on-electric px-6 py-2.5 font-label text-[14px] font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </section>
            )}
          </>
        )}
      </main>

      <PublicFooter compact />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        onSubmit={addInquiry}
      />
    </div>
  );
}
