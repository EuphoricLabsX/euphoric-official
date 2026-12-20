export type ToolCategory = 'all' | 'color' | 'typography' | 'graphics' | 'data';

export type ProjectStatus = 'Released' | 'In Development' | 'Concept';

export type AnnouncementStatus = 'Published' | 'Draft';

export type PageStatus = 'Published' | 'Draft';

export type MediaCategory =
  | 'all'
  | 'hero'
  | 'about'
  | 'discover'
  | 'projects'
  | 'tools'
  | 'resources'
  | 'updates'
  | 'contact'
  | 'branding'
  | 'decorative';

export type MediaPageGroup =
  | 'home'
  | 'about'
  | 'discover'
  | 'tools'
  | 'projects'
  | 'resources'
  | 'updates'
  | 'contact'
  | 'footer'
  | 'branding';

export type MediaSlotKey =
  | 'home.hero.primary'
  | 'home.hero.background'
  | 'home.featured.accent'
  | 'discover.visual'
  | 'projects.banner'
  | 'tools.banner'
  | 'tools.spectrum.thumb'
  | 'tools.vector.thumb'
  | 'tools.type.thumb'
  | 'tools.data.thumb'
  | 'tools.blur.thumb'
  | 'tools.blur.backdrop'
  | 'about.material'
  | 'about.banner'
  | 'resources.thumb'
  | 'updates.banner'
  | 'contact.visual'
  | 'branding.logo'
  | 'branding.footerLogo'
  | 'branding.favicon';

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
  coverAssetId?: string | null;
  galleryAssetIds?: string[];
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
  thumbnailSlotKey?: MediaSlotKey;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  dateLabel: string;
  tag: string;
  summary: string;
  body: string;
  status: AnnouncementStatus;
  coverAssetId?: string | null;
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
  filename: string;
  category: Exclude<MediaCategory, 'all'>;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  alt: string;
  storageType: 'bundle' | 'database' | 'external';
  path: string; // Resolved public URL (e.g. /api/media/:id/file or /src/assets/...)
  version: number;
  isDefault?: boolean;
  aspect: string;
  usedIn: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MediaSlot {
  slotKey: MediaSlotKey;
  pageGroup: MediaPageGroup;
  label: string;
  description: string;
  recommendedAspect: string;
  assetId: string | null;
  updatedAt?: string;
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
  footerTagline: string;
  copyrightText: string;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogImage: string;
  ogImageAssetId?: string | null;
  indexingEnabled: boolean;
}

export interface AppearanceConfig {
  theme: 'dark' | 'light';
  accentColor: string;
  surfaceStyle: 'glass' | 'solid';
  motionEnabled: boolean;
}

export interface AdminUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'viewer';
}

export interface StudioState {
  hero: HeroContent;
  projects: ProjectItem[];
  tools: ToolItem[];
  announcements: AnnouncementItem[];
  pages: PageEntry[];
  media: MediaAsset[];
  mediaSlots: MediaSlot[];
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
  | 'media'
  | 'page-media'
  | 'pages'
  | 'tools'
  | 'projects'
  | 'announcements'
  | 'seo'
  | 'appearance'
  | 'health'
  | 'settings';
