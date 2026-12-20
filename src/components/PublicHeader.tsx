import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { StudioLogo } from './StudioLogo';

interface PublicHeaderProps {
  onOpenContact?: () => void;
}

const NAV_ITEMS = [
  { label: 'Discover', type: 'section' as const, target: 'ecosystem' },
  { label: 'Projects', type: 'section' as const, target: 'projects' },
  { label: 'Tools', type: 'tools' as const, target: 'tools' },
  { label: 'About', type: 'section' as const, target: 'about' },
  { label: 'Resources', type: 'section' as const, target: 'updates' },
  { label: 'Contact', type: 'section' as const, target: 'contact' },
];

export function PublicHeader({ onOpenContact }: PublicHeaderProps) {
  const { route, isDark, toggleTheme, navigate, resolveSlot } = useStudio();
  const [mobileOpen, setMobileOpen] = useState(false);
  const logoSlot = resolveSlot('branding.logo');

  const handleNav = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileOpen(false);
    if (item.type === 'tools') {
      navigate({ view: 'tools' });
      return;
    }
    if (item.target === 'contact' && route.view === 'tools' && onOpenContact) {
      onOpenContact();
      return;
    }
    navigate({ view: 'home', section: item.target });
  };

  const isToolsActive = route.view === 'tools' || route.view === 'tool-detail';

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-4 sm:pt-6">
      <div className="max-w-[1360px] mx-auto rounded-full bg-light-surface-container/85 dark:bg-dark-surface-container-low/80 backdrop-blur-xl border border-light-outline-variant/70 dark:border-dark-outline-variant px-4 sm:px-6 py-2 flex items-center justify-between gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            navigate({ view: 'home' });
          }}
          className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-full pr-1"
          aria-label="EUPHORIC Home"
        >
          {logoSlot.url ? (
            <img
              src={logoSlot.url}
              alt={logoSlot.asset?.alt || 'EUPHORIC logo'}
              className="w-6 h-6 object-contain shrink-0 rounded-sm"
            />
          ) : (
            <StudioLogo size={22} />
          )}
          <span className="font-display text-[18px] sm:text-[20px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
            EUPHORIC
          </span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4"
        >
          {NAV_ITEMS.map((item, idx) => {
            const active = item.type === 'tools' && isToolsActive;
            return (
              <div key={item.label} className="flex items-center gap-4">
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="text-light-outline-variant dark:text-dark-outline-variant select-none text-xs"
                  >
                    /
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleNav(item)}
                  aria-current={active ? 'page' : undefined}
                  className={`font-label text-[14px] font-semibold tracking-[0.02em] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline ${
                    active
                      ? 'text-light-on-surface dark:text-electric'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric'
                  }`}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface dark:hover:border-electric transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric"
          >
            {isDark ? (
              <Sun className="w-4 h-4" strokeWidth={1.8} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-electric text-on-electric cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-surface dark:focus-visible:ring-warm-ivory"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" strokeWidth={2} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden max-w-[1360px] mx-auto mt-2 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-xl border border-light-outline-variant dark:border-dark-outline-variant p-3 flex flex-col gap-1 shadow-xl animate-studio-enter"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.type === 'tools' && isToolsActive;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item)}
                className={`w-full text-left px-4 py-2.5 rounded-lg font-label text-[15px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-electric'
                    : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="my-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant" />
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate({ view: 'admin', section: 'overview' });
            }}
            className="w-full text-left px-4 py-2.5 rounded-lg font-mono text-xs studio-accent-text hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 transition-colors cursor-pointer"
          >
            /build-admin
          </button>
        </nav>
      )}
    </header>
  );
}
