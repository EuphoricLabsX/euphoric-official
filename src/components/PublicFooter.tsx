import { useStudio } from '../context/StudioContext';

export type LegalDocKey = 'privacy' | 'terms' | 'copyright';

interface PublicFooterProps {
  compact?: boolean;
  onOpenLegal?: (doc: LegalDocKey) => void;
}

export function PublicFooter({ compact = false, onOpenLegal }: PublicFooterProps) {
  const { state, navigate, resolveSlot } = useStudio();
  const footerLogo = resolveSlot('branding.footerLogo');

  if (compact) {
    return (
      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest mt-16">
        <div className="max-w-[1360px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="flex items-center gap-2 font-display text-[20px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            {footerLogo.url && (
              <img
                src={footerLogo.url}
                alt={footerLogo.asset?.alt || 'EUPHORIC footer logo'}
                className="w-6 h-6 object-contain rounded-sm"
              />
            )}
            <span>EUPHORIC</span>
          </button>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => navigate({ view: 'admin', section: 'overview' })}
              className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
            >
              /build-admin
            </button>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {state.hero.copyrightText}
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
      <div className="max-w-[1360px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            {footerLogo.url && (
              <img
                src={footerLogo.url}
                alt={footerLogo.asset?.alt || 'EUPHORIC footer logo'}
                className="w-6 h-6 object-contain rounded-sm"
              />
            )}
            <span className="font-display text-[20px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              EUPHORIC
            </span>
          </div>
          <p className="font-body text-[13px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
            {state.hero.footerTagline}
          </p>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5 items-start">
          <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold text-light-on-surface dark:text-dark-on-surface mb-1">
            Studio
          </span>
          <button
            type="button"
            onClick={() => navigate({ view: 'home', section: 'ecosystem' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => navigate({ view: 'home', section: 'projects' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Projects
          </button>
          <button
            type="button"
            onClick={() => navigate({ view: 'tools' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Tools
          </button>
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5 items-start">
          <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold text-light-on-surface dark:text-dark-on-surface mb-1">
            Editorial
          </span>
          <button
            type="button"
            onClick={() => navigate({ view: 'home', section: 'about' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => navigate({ view: 'home', section: 'updates' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Resources
          </button>
          <button
            type="button"
            onClick={() => navigate({ view: 'home', section: 'contact' })}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Contact
          </button>
        </div>

        <div className="md:col-span-3 flex flex-col gap-1.5 items-start">
          <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold text-light-on-surface dark:text-dark-on-surface mb-1">
            Legal
          </span>
          <button
            type="button"
            onClick={() => onOpenLegal?.('privacy')}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal?.('terms')}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Terms of Use
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal?.('copyright')}
            className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            Copyright &amp; Legal
          </button>
        </div>
      </div>

      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
        <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {state.hero.copyrightText}
          </p>
          <button
            type="button"
            onClick={() => navigate({ view: 'admin', section: 'overview' })}
            className="self-start sm:self-auto font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric transition-colors cursor-pointer"
          >
            /build-admin console →
          </button>
        </div>
      </div>
    </footer>
  );
}
