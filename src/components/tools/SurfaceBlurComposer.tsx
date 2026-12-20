import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { StudioImage } from '../StudioImage';

export function SurfaceBlurComposer() {
  const { resolveSlot } = useStudio();
  const backdrop = resolveSlot('tools.blur.backdrop');
  const [tone, setTone] = useState<'dark' | 'light'>('dark');
  const [opacity, setOpacity] = useState(72);
  const [blur, setBlur] = useState(20);
  const [borderOpacity, setBorderOpacity] = useState(18);
  const [radius, setRadius] = useState(16);
  const [copied, setCopied] = useState(false);

  const bgRgb = tone === 'dark' ? '14, 14, 17' : '247, 245, 240';
  const borderRgb = tone === 'dark' ? '244, 241, 234' : '19, 19, 22';
  const textHex = tone === 'dark' ? '#F4F1EA' : '#131316';

  const cssSnippet = useMemo(() => {
    return `.glass-surface {\n  background: rgba(${bgRgb}, ${(opacity / 100).toFixed(2)});\n  backdrop-filter: blur(${blur}px);\n  -webkit-backdrop-filter: blur(${blur}px);\n  border: 1px solid rgba(${borderRgb}, ${(borderOpacity / 100).toFixed(2)});\n  border-radius: ${radius}px;\n}`;
  }, [bgRgb, borderRgb, opacity, blur, borderOpacity, radius]);

  const copyCss = () => {
    navigator.clipboard?.writeText(cssSnippet).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Controls */}
      <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-[18px] font-semibold">Surface Parameters</h2>
          <div className="inline-flex rounded-full p-1 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold capitalize cursor-pointer ${
                  tone === t
                    ? 'bg-electric text-on-electric'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-[12px] font-label font-semibold">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Surface Opacity
            </span>
            <span className="tabular-nums">{opacity}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={96}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="studio-range w-full"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-[12px] font-label font-semibold">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Backdrop Blur Radius
            </span>
            <span className="tabular-nums">{blur}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            value={blur}
            onChange={(e) => setBlur(Number(e.target.value))}
            className="studio-range w-full"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-[12px] font-label font-semibold">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hairline Border Luminance
            </span>
            <span className="tabular-nums">{borderOpacity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={50}
            value={borderOpacity}
            onChange={(e) => setBorderOpacity(Number(e.target.value))}
            className="studio-range w-full"
          />
        </label>

        <label className="flex flex-col gap-2">
          <div className="flex justify-between text-[12px] font-label font-semibold">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Corner Radius
            </span>
            <span className="tabular-nums">{radius}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={32}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="studio-range w-full"
          />
        </label>

        <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Generated CSS
            </span>
            <button
              type="button"
              onClick={copyCss}
              className="inline-flex items-center gap-1.5 text-[12px] font-label font-semibold studio-accent-text hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy CSS'}</span>
            </button>
          </div>
          <pre className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed overflow-x-auto">
            {cssSnippet}
          </pre>
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant min-h-[420px] flex items-center justify-center p-6 sm:p-10 bg-dark-surface-container-lowest">
        {backdrop.url ? (
          <StudioImage
            src={backdrop.url}
            alt={backdrop.asset?.alt || 'Optical glass refraction backdrop for glass preview'}
            className="absolute inset-0 w-full h-full object-cover"
            fallbackLabel="Optical Glass Backdrop"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(200,245,38,0.28),transparent_48%),radial-gradient(circle_at_80%_75%,rgba(130,145,255,0.24),transparent_52%),linear-gradient(135deg,#0d0d11_0%,#191922_55%,#0e0e13_100%)]"
          />
        )}

        <div
          className="relative z-10 w-full max-w-md p-7 sm:p-8 flex flex-col gap-4 transition-all duration-150"
          style={{
            backgroundColor: `rgba(${bgRgb}, ${opacity / 100})`,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            border: `1px solid rgba(${borderRgb}, ${borderOpacity / 100})`,
            borderRadius: `${radius}px`,
            color: textHex,
          }}
        >
          <span
            className="font-label text-[11px] uppercase tracking-[0.08em] font-semibold"
            style={{ color: tone === 'dark' ? '#C8F526' : '#3D5200' }}
          >
            Selective Translucency
          </span>
          <h3 className="font-headline text-[22px] font-semibold leading-snug">
            Kinetic Surface Fragment
          </h3>
          <p className="font-body text-[14px] leading-relaxed opacity-85">
            Balanced opacity and crisp hairline borders keep foreground typography calm and legible across high-contrast photography.
          </p>
          <div className="pt-3 border-t border-current/15 flex items-center justify-between font-mono text-[11px] opacity-80 tabular-nums">
            <span>blur({blur}px)</span>
            <span>alpha {(opacity / 100).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
