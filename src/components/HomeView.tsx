import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { AnnouncementItem, ProjectItem, ToolItem } from '../types/studio';
import {
  AnnouncementModal,
  ContactModal,
  LegalModal,
  ProjectDetailModal,
} from './Modals';
import { PublicFooter, type LegalDocKey } from './PublicFooter';
import { PublicHeader } from './PublicHeader';
import { StudioImage } from './StudioImage';

export function HomeView() {
  const { state, navigate, addInquiry, resolveSlot, resolveAssetUrl } = useStudio();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);

  // Centralized global media slots
  const heroPrimary = resolveSlot('home.hero.primary');
  const heroBackground = resolveSlot('home.hero.background');
  const featuredAccent = resolveSlot('home.featured.accent');
  const discoverVisual = resolveSlot('discover.visual');
  const projectsBanner = resolveSlot('projects.banner');
  const aboutMaterial = resolveSlot('about.material');
  const aboutBanner = resolveSlot('about.banner');
  const resourcesThumb = resolveSlot('resources.thumb');
  const updatesBanner = resolveSlot('updates.banner');
  const contactVisual = resolveSlot('contact.visual');

  const activeTools = state.tools.filter((t) => t.active);
  const featuredTool = activeTools.find((t) => t.featured) ?? activeTools[0];
  const secondaryTools = activeTools
    .filter((t) => t.id !== featuredTool?.id)
    .slice(0, 3);
  const publishedAnnouncements = state.announcements.filter(
    (a) => a.status === 'Published',
  );

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openTool = (slug: ToolItem['slug']) => {
    navigate({ view: 'tool-detail', slug });
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col">
      <PublicHeader onOpenContact={() => setContactOpen(true)} />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6">
        {/* ASYMMETRICAL EDITORIAL HERO */}
        <section className="relative pt-10 sm:pt-12 pb-16 sm:pb-24 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {heroBackground.url && (
            <div className="pointer-events-none absolute inset-0 -mx-6 overflow-hidden opacity-20 dark:opacity-25 rounded-3xl">
              <StudioImage
                src={heroBackground.url}
                alt={heroBackground.asset?.alt || 'Homepage background visual'}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="relative z-10 lg:col-span-7 flex flex-col gap-6 sm:gap-8">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-light-on-surface dark:bg-electric shrink-0"
              />
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {state.hero.kicker}
              </span>
            </div>

            <h1 className="font-display font-bold text-[42px] leading-[1.04] tracking-[-0.03em] sm:text-[58px] lg:text-[72px] lg:leading-[74px] lg:tracking-[-2px] text-light-on-surface dark:text-dark-on-surface text-balance">
              {state.hero.leadWord}{' '}
              <span className="font-editorial italic font-normal text-light-on-surface dark:text-electric">
                {state.hero.italicWord}
              </span>
              <br />
              {state.hero.trailingLine}
            </h1>

            <p className="font-body text-[16px] sm:text-[18px] leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl text-pretty">
              {state.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => scrollToSection('ecosystem')}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full bg-electric text-on-electric px-8 py-3.5 font-label text-[14px] font-semibold tracking-[0.02em] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-electric"
              >
                <span>Explore</span>
                <ArrowDown className="w-4 h-4" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('projects')}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface px-8 py-3.5 font-label text-[14px] font-semibold tracking-[0.02em] hover:border-light-on-surface dark:hover:border-electric transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
              >
                <span>Discover</span>
              </button>
            </div>

            <div className="pt-6 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between max-w-xl">
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Scroll to explore ecosystem
              </span>
              <span className="font-label text-[12px] tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                01 — 07
              </span>
            </div>
          </div>

          <div className="relative z-10 lg:col-span-5">
            <div className="relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
              <StudioImage
                src={heroPrimary.url}
                alt={
                  heroPrimary.asset?.alt ||
                  'Sculptural charcoal architectural planes and smoked glass prism'
                }
                className="w-full aspect-[4/5] lg:aspect-[3/4] object-cover block"
                fallbackLabel="Homepage Hero Visual"
              />
              {/* Selective Floating Glass Fragment */}
              <button
                type="button"
                onClick={() => navigate({ view: 'tools' })}
                className="group absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 rounded-lg bg-[#0E0E11]/75 backdrop-blur-xl border border-[#2E2E34] hover:border-electric px-5 py-4 flex items-center justify-between gap-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-label text-[11px] uppercase tracking-[0.08em] font-semibold text-electric">
                    Studio Index
                  </span>
                  <span className="font-title text-[14px] font-semibold text-warm-ivory truncate">
                    Experimental Digital Architecture
                  </span>
                </div>
                <ArrowUpRight
                  className="w-5 h-5 text-warm-ivory group-hover:text-electric transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                  strokeWidth={1.75}
                />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION A — INTRODUCTION */}
        <section className="py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-3">
            <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              01 / Introduction
            </span>
          </div>
          <div className="lg:col-span-9 flex flex-col gap-8">
            <h2 className="font-display font-semibold text-[32px] leading-[1.12] tracking-[-0.02em] sm:text-[42px] lg:text-[52px] lg:leading-[56px] lg:tracking-[-1.5px] text-light-on-surface dark:text-dark-on-surface text-balance">
              Where{' '}
              <span className="font-editorial italic font-normal">
                {state.hero.introHeading}
              </span>{' '}
              meets editorial restraint.
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              <p className="font-body text-[17px] leading-[1.6] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {state.hero.introParagraphOne}
              </p>
              <p className="font-body text-[15px] leading-[1.65] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {state.hero.introParagraphTwo}
              </p>
            </div>
            {featuredAccent.url && (
              <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mt-2">
                <StudioImage
                  src={featuredAccent.url}
                  alt={featuredAccent.asset?.alt || 'Studio architectural divider'}
                  className="w-full max-h-[360px] object-cover block"
                />
              </div>
            )}
          </div>
        </section>

        {/* SECTION B — DIGITAL ECOSYSTEM */}
        <section
          id="ecosystem"
          className="scroll-mt-24 py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-8 sm:gap-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                02 / Digital Ecosystem
              </span>
              <h2 className="font-headline font-semibold text-[28px] sm:text-[36px] leading-[1.2] tracking-[-0.02em] text-light-on-surface dark:text-dark-on-surface">
                Four disciplines, one studio
              </h2>
            </div>
            <p className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              Select a discipline to inspect how EUPHORIC structures its software, tools, and research.
            </p>
          </div>

          {discoverVisual.url && (
            <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
              <StudioImage
                src={discoverVisual.url}
                alt={discoverVisual.asset?.alt || 'Digital ecosystem visual'}
                className="w-full aspect-[21/7] object-cover block"
              />
            </div>
          )}

          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-y border-light-outline-variant dark:border-dark-outline-variant">
            {[
              {
                index: '01 · UTILITIES',
                title: 'Tools & Browser Utilities',
                description:
                  'Zero-install instruments for contrast verification, SVG cleanup, and modular type scales.',
                action: () => navigate({ view: 'tools' }),
              },
              {
                index: '02 · SOFTWARE',
                title: 'Original Projects',
                description:
                  'Focused web applications and creative environments with transparent release status.',
                action: () => scrollToSection('projects'),
              },
              {
                index: '03 · LIBRARY',
                title: 'Resources & Guides',
                description:
                  'Technical notes, interface architecture studies, and open documentation.',
                action: () => scrollToSection('updates'),
              },
              {
                index: '04 · LAB',
                title: 'Experimental Innovation',
                description:
                  'Ongoing material, shader, and interaction prototypes tested before production release.',
                action: () => scrollToSection('about'),
              },
            ].map((row) => (
              <button
                key={row.index}
                type="button"
                onClick={row.action}
                className="w-full text-left group py-7 sm:py-8 px-3 sm:px-4 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center transition-colors duration-150 hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container-low/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric"
              >
                <span className="md:col-span-2 font-label text-[12px] font-semibold tracking-[0.06em] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-on-surface dark:group-hover:text-electric tabular-nums transition-colors">
                  {row.index}
                </span>
                <h3 className="md:col-span-4 font-headline font-semibold text-[22px] sm:text-[26px] leading-snug tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface">
                  {row.title}
                </h3>
                <p className="md:col-span-5 font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {row.description}
                </p>
                <div className="md:col-span-1 flex md:justify-end">
                  <ArrowRight
                    className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-on-surface dark:group-hover:text-electric transition-transform duration-150 group-hover:translate-x-1"
                    strokeWidth={1.75}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION C — FEATURED PROJECTS */}
        <section
          id="projects"
          className="scroll-mt-24 py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-10"
        >
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              03 / Featured Projects
            </span>
            <h2 className="font-display font-semibold text-[34px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface">
              Selected{' '}
              <span className="font-editorial italic font-normal">works</span>
            </h2>
          </div>

          {projectsBanner.url && (
            <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
              <StudioImage
                src={projectsBanner.url}
                alt={projectsBanner.asset?.alt || 'Selected projects banner'}
                className="w-full aspect-[21/7] object-cover block"
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {state.projects.map((project, idx) => {
              const isPrimary = idx === 0;
              const coverSrc = resolveAssetUrl(
                project.coverAssetId,
                project.imageUrl,
              );
              return (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`${
                    isPrimary
                      ? 'lg:col-span-7'
                      : idx === 1
                        ? 'lg:col-span-5 lg:mt-12'
                        : 'lg:col-span-6'
                  } group flex flex-col gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-xl`}
                >
                  <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
                    <StudioImage
                      src={coverSrc}
                      alt={project.imageAlt}
                      className={`w-full ${
                        isPrimary ? 'aspect-video' : 'aspect-[4/3]'
                      } object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]`}
                      fallbackLabel={project.title}
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4 pt-1">
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3
                          className={`font-headline font-semibold text-light-on-surface dark:text-dark-on-surface ${
                            isPrimary
                              ? 'text-[24px] sm:text-[28px] leading-tight tracking-[-0.015em]'
                              : 'text-[22px] leading-snug tracking-[-0.01em]'
                          }`}
                        >
                          {project.title}
                        </h3>
                        <span
                          aria-hidden="true"
                          className="text-light-outline-variant dark:text-dark-outline-variant"
                        >
                          ·
                        </span>
                        <span
                          className={`font-label text-[12px] font-semibold tracking-[0.04em] ${
                            project.status === 'Released'
                              ? 'studio-success-text'
                              : project.status === 'In Development'
                                ? 'studio-warning-text'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {project.status}
                        </span>
                      </div>
                      <p className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
                        {project.summary}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface group-hover:bg-electric group-hover:text-on-electric group-hover:border-electric transition-colors duration-150"
                    >
                      <ArrowUpRight className="w-4 h-4" strokeWidth={1.85} />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* SECTION D — TOOLS & UTILITIES */}
        <section className="py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-8 sm:gap-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                04 / Tools &amp; Utilities
              </span>
              <h2 className="font-headline font-semibold text-[28px] sm:text-[36px] leading-[1.2] tracking-[-0.02em] text-light-on-surface dark:text-dark-on-surface">
                Precision browser instruments
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'tools' })}
              className="self-start md:self-auto inline-flex items-center gap-1.5 font-label text-[14px] font-semibold studio-accent-text hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>Open full directory</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {featuredTool && (
              <button
                type="button"
                onClick={() => openTool(featuredTool.slug)}
                className="lg:col-span-4 text-left group rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-electric p-7 sm:p-8 flex flex-col justify-between gap-8 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold studio-accent-text">
                    Featured Utility
                  </span>
                  {featuredTool.thumbnailSlotKey &&
                    resolveSlot(featuredTool.thumbnailSlotKey).url && (
                      <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant aspect-[16/9]">
                        <StudioImage
                          src={resolveSlot(featuredTool.thumbnailSlotKey).url}
                          alt={featuredTool.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  <h3 className="font-headline font-semibold text-[22px] leading-snug text-light-on-surface dark:text-dark-on-surface">
                    {featuredTool.name}
                  </h3>
                  <p className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {featuredTool.shortDescription}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-label text-[14px] font-semibold studio-accent-text group-hover:underline">
                  <span>Launch utility</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            )}

            <div className="lg:col-span-8 rounded-xl bg-light-surface-container/70 dark:bg-dark-surface-container/70 backdrop-blur-xl border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant overflow-hidden flex flex-col justify-center">
              {secondaryTools.map((tool) => {
                const thumbUrl = tool.thumbnailSlotKey
                  ? resolveSlot(tool.thumbnailSlotKey).url
                  : '';
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => openTool(tool.slug)}
                    className="w-full text-left flex-1 p-6 flex items-center justify-between gap-4 hover:bg-light-surface-container-high/60 dark:hover:bg-dark-surface-container-high/60 transition-colors duration-150 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {thumbUrl && (
                        <div className="w-16 h-12 rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                          <StudioImage
                            src={thumbUrl}
                            alt={tool.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-on-surface dark:group-hover:text-electric transition-colors">
                          {tool.name}
                        </span>
                        <span className="font-body text-[13px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {tool.shortDescription}
                        </span>
                      </div>
                    </div>
                    <span className="font-label text-[12px] uppercase tracking-[0.06em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 hidden sm:inline">
                      {tool.category === 'graphics'
                        ? 'Graphics'
                        : tool.category === 'typography'
                          ? 'Typography'
                          : tool.category === 'color'
                            ? 'Color'
                            : 'Developer'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION E — ABOUT EUPHORIC */}
        <section
          id="about"
          className="scroll-mt-24 py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-10"
        >
          {aboutBanner.url && (
            <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
              <StudioImage
                src={aboutBanner.url}
                alt={aboutBanner.asset?.alt || 'About EUPHORIC banner'}
                className="w-full aspect-[21/7] object-cover block"
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
                <StudioImage
                  src={aboutMaterial.url}
                  alt={
                    aboutMaterial.asset?.alt ||
                    'Layered translucent acrylic and brushed steel material study'
                  }
                  className="w-full aspect-[4/3] object-cover block"
                  fallbackLabel="About Studio Material Study"
                />
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-col gap-6">
              <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                05 / About EUPHORIC
              </span>
              <h2 className="font-editorial text-[30px] sm:text-[38px] lg:text-[44px] leading-[1.12] tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface text-balance">
                {state.hero.aboutQuote}
              </h2>
              <p className="font-body text-[15px] leading-[1.7] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
                {state.hero.aboutBody}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION F — LATEST UPDATES & RESOURCES */}
        <section
          id="updates"
          className="scroll-mt-24 py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-8"
        >
          {updatesBanner.url && (
            <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
              <StudioImage
                src={updatesBanner.url}
                alt={updatesBanner.asset?.alt || 'Latest updates banner'}
                className="w-full aspect-[21/7] object-cover block"
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  06 / Latest Updates
                </span>
                <h2 className="font-headline font-semibold text-[26px] sm:text-[28px] leading-[1.25] tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface">
                  Studio dispatches &amp; releases
                </h2>
              </div>
              {resourcesThumb.url && (
                <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant mt-2">
                  <StudioImage
                    src={resourcesThumb.url}
                    alt={resourcesThumb.asset?.alt || 'Studio resources thumbnail'}
                    className="w-full aspect-[4/3] object-cover block"
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-8 divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-t border-light-outline-variant dark:border-dark-outline-variant lg:border-t-0">
              {publishedAnnouncements.length === 0 ? (
                <p className="py-8 font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No published dispatches yet. Check back soon for studio notes and releases.
                </p>
              ) : (
                publishedAnnouncements.map((item, idx) => {
                  const annCover = item.coverAssetId
                    ? resolveAssetUrl(item.coverAssetId)
                    : '';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedAnnouncement(item)}
                      className="w-full text-left group py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-low/50 px-2 -mx-2 rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        {annCover && (
                          <div className="w-20 h-14 rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                            <StudioImage
                              src={annCover}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex flex-col gap-1 min-w-0">
                          <span
                            className={`font-label text-[12px] font-semibold tracking-[0.06em] ${
                              idx === 0
                                ? 'studio-accent-text'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {item.dateLabel} · {item.tag}
                          </span>
                          <h3 className="font-title text-[19px] sm:text-[20px] font-semibold leading-snug text-light-on-surface dark:text-dark-on-surface group-hover:text-light-on-surface dark:group-hover:text-electric transition-colors">
                            {item.title}
                          </h3>
                        </div>
                      </div>
                      <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-on-surface dark:group-hover:text-electric shrink-0 transition-colors">
                        {item.tag === 'RELEASE' ? 'Release notes →' : 'Read note →'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* SECTION G — FINAL CTA */}
        <section
          id="contact"
          className="scroll-mt-24 py-16 sm:py-24 lg:py-28 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className={`${contactVisual.url ? 'lg:col-span-7' : 'lg:col-span-12'} flex flex-col items-start gap-8`}>
            <span className="font-label text-[12px] uppercase tracking-[0.08em] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              07 / Contact
            </span>
            <h2 className="font-display font-semibold text-[34px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface max-w-4xl text-balance">
              {state.hero.ctaHeadingLead}{' '}
              <span className="font-editorial italic font-normal text-light-on-surface dark:text-electric">
                {state.hero.ctaHeadingItalic}
              </span>{' '}
              {state.hero.ctaHeadingTrail}
            </h2>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-electric text-on-electric px-8 py-4 font-label text-[14px] font-semibold tracking-[0.02em] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-electric"
            >
              <span>Start a conversation</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
          {contactVisual.url && (
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                <StudioImage
                  src={contactVisual.url}
                  alt={contactVisual.asset?.alt || 'Contact studio visual'}
                  className="w-full aspect-video object-cover block"
                />
              </div>
            </div>
          )}
        </section>
      </main>

      <PublicFooter onOpenLegal={setLegalDoc} />

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onOpenTool={openTool}
      />

      <AnnouncementModal
        announcement={selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
      />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        onSubmit={addInquiry}
      />

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
