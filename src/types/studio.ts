export type ToolCategory = 'all' | 'color' | 'typography' | 'graphics' | 'data';

export type ProjectStatus = 'Released' | 'In Development' | 'Concept';

export type AnnouncementStatus = 'Published' | 'Draft';

export type PageStatus = 'Published' | 'Draft';

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  status: ProjectStatus;
  year: string;
  discipline: string;
  imageUrl: string;
  imageAlt: string;
  highlights: string[];
  stack: string[];
  liveUrl?: string;
}

export interface ToolItem {
  id: string;
  slug:
    | 'spectrum-contrast-lab'
    | 'vector-path-cleaner'
    | 'type-scale-architect'
    | 'structured-data-formatter'
    | 'surface-blur-composer';
  name: string;
  category: Exclude<ToolCategory, 'all'>;
  categoryLabel: string;
  shortDescription: string;
  detailDescription: string;
  keywords: string[];
  version: string;
  active: boolean;
  featured?: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  dateLabel: string;
  tag: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
}

export interface PageEntry {
  id: string;
  title: string;
  route: string;
  section: string;
  status: PageStatus;
  lastUpdated: string;
  summary: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  path: string;
  alt: string;
  aspect: string;
  usedIn: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Reviewed';
}

export interface HeroContent {
  kicker: string;
  leadWord: string;
  italicWord: string;
  trailingLine: string;
  subtitle: string;
  introHeading: string;
  introParagraphOne: string;
  introParagraphTwo: string;
  aboutQuote: string;
  aboutBody: string;
  ctaHeadingLead: string;
  ctaHeadingItalic: string;
  ctaHeadingTrail: string;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImage: string;
  indexingEnabled: boolean;
}

export interface AppearanceConfig {
  theme: 'dark' | 'light';
  accentColor: string;
  surfaceStyle: 'glass' | 'solid';
  motionEnabled: boolean;
}

export interface StudioState {
  hero: HeroContent;
  projects: ProjectItem[];
  tools: ToolItem[];
  announcements: AnnouncementItem[];
  pages: PageEntry[];
  media: MediaAsset[];
  inquiries: ContactInquiry[];
  seo: SeoConfig;
  appearance: AppearanceConfig;
  lastSynced: string;
}

export type AppRoute =
  | { view: 'home'; section?: string }
  | { view: 'tools' }
  | { view: 'tool-detail'; slug: ToolItem['slug'] }
  | { view: 'admin'; section?: AdminSection };

export type AdminSection =
  | 'overview'
  | 'pages'
  | 'tools'
  | 'projects'
  | 'media'
  | 'announcements'
  | 'seo'
  | 'appearance'
  | 'health'
  | 'settings';
