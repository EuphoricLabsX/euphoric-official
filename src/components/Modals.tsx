import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import type { AnnouncementItem, ProjectItem, ToolItem } from '../types/studio';
import { useStudio } from '../context/StudioContext';
import type { LegalDocKey } from './PublicFooter';
import { StudioImage } from './StudioImage';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function ModalShell({
  open,
  onClose,
  title,
  kicker,
  maxWidthClass = 'max-w-2xl',
  children,
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl overflow-hidden animate-studio-enter`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-1 min-w-0">
            {kicker && (
              <span className="font-label text-[11px] uppercase tracking-[0.08em] font-semibold studio-accent-text">
                {kicker}
              </span>
            )}
            <h2 className="font-headline text-[20px] sm:text-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface leading-tight">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

export function ProjectDetailModal({
  project,
  onClose,
  onOpenTool,
}: {
  project: ProjectItem | null;
  onClose: () => void;
  onOpenTool: (slug: ToolItem['slug']) => void;
}) {
  const { resolveAssetUrl } = useStudio();
  const coverUrl = project
    ? resolveAssetUrl(project.coverAssetId, project.imageUrl)
    : '';

  return (
    <ModalShell
      open={Boolean(project)}
      onClose={onClose}
      title={project?.title ?? ''}
      kicker={project ? `${project.discipline} · ${project.year}` : undefined}
      maxWidthClass="max-w-3xl"
    >
      {project && (
        <div className="flex flex-col gap-6">
          <div className="overflow-hidden rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
            <StudioImage
              src={coverUrl}
              alt={project.imageAlt}
              className="w-full aspect-video object-cover"
              fallbackLabel={project.title}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <span
              className={`font-semibold ${
                project.status === 'Released'
                  ? 'studio-success-text'
                  : 'studio-warning-text'
              }`}
            >
              {project.status}
            </span>
            <span aria-hidden="true" className="text-light-outline-variant dark:text-dark-outline-variant">
              ·
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {project.stack.join(' · ')}
            </span>
          </div>

          <p className="font-body text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            {project.description}
          </p>

          <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-3">
            <h3 className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Architecture Highlights
            </h3>
            <ul className="flex flex-col gap-2">
              {project.highlights.map((item) => (
                <li
                  key={item}
                  className="font-body text-[14px] text-light-on-surface dark:text-dark-on-surface flex items-start gap-2.5"
                >
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-light-on-surface dark:bg-electric shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (project.slug === 'kinetic-surface-engine') {
                  onOpenTool('surface-blur-composer');
                } else {
                  onOpenTool('spectrum-contrast-lab');
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-electric text-on-electric font-label text-[14px] font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <span>
                {project.slug === 'kinetic-surface-engine'
                  ? 'Open Surface Blur Composer'
                  : 'Explore Related Instrument'}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function AnnouncementModal({
  announcement,
  onClose,
}: {
  announcement: AnnouncementItem | null;
  onClose: () => void;
}) {
  const { resolveAssetUrl } = useStudio();
  const coverUrl = announcement?.coverAssetId
    ? resolveAssetUrl(announcement.coverAssetId)
    : '';

  return (
    <ModalShell
      open={Boolean(announcement)}
      onClose={onClose}
      title={announcement?.title ?? ''}
      kicker={
        announcement ? `${announcement.dateLabel} · ${announcement.tag}` : undefined
      }
      maxWidthClass="max-w-2xl"
    >
      {announcement && (
        <div className="flex flex-col gap-5">
          {coverUrl && (
            <div className="overflow-hidden rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-dark-surface-container-lowest">
              <StudioImage
                src={coverUrl}
                alt={announcement.title}
                className="w-full aspect-video object-cover"
              />
            </div>
          )}
          <p className="font-body text-[17px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            {announcement.summary}
          </p>
          <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant pt-5 flex flex-col gap-4">
            {announcement.body.split('\n\n').map((para, i) => (
              <p
                key={i}
                className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {para}
              </p>
            ))}
          </div>
          <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
            >
              Done reading
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function ContactModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    email: string;
    topic: string;
    message: string;
  }) => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Custom Web Application');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setSubmitted(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSending(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setMessage('');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={handleClose}
      title={submitted ? 'Message received' : 'Start a conversation'}
      kicker="07 / Contact EUPHORIC"
      maxWidthClass="max-w-xl"
    >
      {submitted ? (
        <div className="flex flex-col items-start gap-4 py-4">
          <div className="w-11 h-11 rounded-full bg-success/15 flex items-center justify-center studio-success-text">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="font-body text-[15px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            Your note has been saved securely to the studio database. Administrators can review it inside <span className="font-mono text-xs">/build-admin → Announcements &amp; Inbox</span>.
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="mt-2 px-6 py-2.5 rounded-full bg-electric text-on-electric font-label text-[14px] font-semibold cursor-pointer"
          >
            Back to Studio
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tell us about the product, browser utility, or research prototype you are planning.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 font-body text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                Email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@studio.com"
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 font-body text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Focus Area
            </span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 font-body text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
            >
              <option>Custom Web Application</option>
              <option>Design System &amp; Tooling</option>
              <option>Browser Utility Commission</option>
              <option>Editorial Prototype / Research</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              Project Brief
            </span>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Outline your goals, constraints, and preferred timeline..."
              className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 font-body text-[14px] text-light-on-surface dark:text-dark-on-surface focus:border-light-on-surface dark:focus:border-electric focus:outline-none resize-y"
            />
          </label>

          {error && (
            <p className="text-[13px] studio-warning-text">{error}</p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-electric text-on-electric font-label text-[14px] font-semibold hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
            >
              <span>{sending ? 'Sending...' : 'Send message'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

const LEGAL_CONTENT: Record<LegalDocKey, { title: string; updated: string; paragraphs: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated December 20, 2026',
    paragraphs: [
      'EUPHORIC browser utilities execute entirely client-side inside your browser tab. SVG markup, JSON/YAML payloads, color scales, and typography configurations are never transmitted to an external server.',
      'Studio media assets and content managed inside /build-admin are stored securely in PostgreSQL and served via validated read-only routes.',
      'We do not run behavioral tracking pixels, advertising cookies, or third-party session recorders.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    updated: 'Last updated December 20, 2026',
    paragraphs: [
      'All browser-native tools provided under EUPHORIC Tools & Utilities are offered as-is for design, engineering, and educational workflows.',
      'Output generated by Spectrum Contrast Lab, Vector Path Cleaner, Type Scale Architect, Structured Data Formatter, and Surface Blur Composer may be used freely in personal or commercial software.',
      'You remain responsible for verifying generated code, accessibility ratios, and formatted data payloads before deploying to production environments.',
    ],
  },
  copyright: {
    title: 'Copyright & Legal',
    updated: 'Last updated December 20, 2026',
    paragraphs: [
      '© 2026 EUPHORIC. All Rights Reserved. Editorial photography, studio layouts, typography token scales, and application design belong to EUPHORIC.',
      'Space Grotesk, Sora, Instrument Serif, Manrope, and JetBrains Mono are served via Google Fonts under their respective open font licenses.',
    ],
  },
};

export function LegalModal({
  doc,
  onClose,
}: {
  doc: LegalDocKey | null;
  onClose: () => void;
}) {
  const content = doc ? LEGAL_CONTENT[doc] : null;
  return (
    <ModalShell
      open={Boolean(content)}
      onClose={onClose}
      title={content?.title ?? ''}
      kicker={content?.updated}
      maxWidthClass="max-w-xl"
    >
      {content && (
        <div className="flex flex-col gap-4">
          {content.paragraphs.map((p, idx) => (
            <p
              key={idx}
              className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {p}
            </p>
          ))}
        </div>
      )}
    </ModalShell>
  );
}
