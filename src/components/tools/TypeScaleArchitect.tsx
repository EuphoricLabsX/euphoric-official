import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const RATIOS = [
  { label: 'Minor Third', value: 1.2 },
  { label: 'Major Third', value: 1.25 },
  { label: 'Perfect Fourth', value: 1.333 },
  { label: 'Augmented Fourth', value: 1.414 },
  { label: 'Golden Ratio', value: 1.618 },
];

const STEPS = [
  { token: 'display-lg', step: 5, label: 'Display Hero', sample: 'Building ideas into reality' },
  { token: 'display-md', step: 4, label: 'Display Section', sample: 'Editorial restraint' },
  { token: 'headline-lg', step: 3, label: 'Headline Large', sample: 'Four disciplines, one studio' },
  { token: 'headline-md', step: 2, label: 'Headline Medium', sample: 'Precision browser instruments' },
  { token: 'title-lg', step: 1, label: 'Title Large', sample: 'Spectrum Contrast Lab' },
  { token: 'body-md', step: 0, label: 'Body Base', sample: 'Clear typography and honest engineering.' },
  { token: 'label-sm', step: -1, label: 'Caption / Label', sample: 'DECEMBER 2026 · STUDIO INDEX' },
];

export function TypeScaleArchitect() {
  const [baseSize, setBaseSize] = useState(16);
  const [ratio, setRatio] = useState(1.333);
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);

  const effectiveRatio = viewport === 'desktop' ? ratio : Math.max(1.15, Number((ratio - 0.12).toFixed(3)));
  const effectiveBase = viewport === 'desktop' ? baseSize : Math.max(14, baseSize - 1);

  const ramp = useMemo(() => {
    return STEPS.map((item) => {
      const sizePx = effectiveBase * Math.pow(effectiveRatio, item.step);
      const rounded = Math.round(sizePx * 10) / 10;
      const lineHeight =
        item.step >= 3 ? 1.08 : item.step >= 1 ? 1.25 : item.step === 0 ? 1.55 : 1.4;
      const trackingEm =
        item.step >= 4 ? -0.03 : item.step >= 2 ? -0.02 : item.step === -1 ? 0.06 : 0;
      return {
        ...item,
        sizePx: rounded,
        sizeRem: (rounded / 16).toFixed(3),
        lineHeight,
        trackingEm,
      };
    });
  }, [effectiveBase, effectiveRatio]);

  const cssTokens = useMemo(() => {
    const lines = ramp.map(
      (r) =>
        `  --text-${r.token}: ${r.sizeRem}rem; /* ${r.sizePx}px | lh ${r.lineHeight} | ls ${r.trackingEm}em */`,
    );
    return `:root {\n  /* ${viewport} scale · base ${effectiveBase}px · ratio ${effectiveRatio} */\n${lines.join('\n')}\n}`;
  }, [ramp, viewport, effectiveBase, effectiveRatio]);

  const copyTokens = () => {
    navigator.clipboard?.writeText(cssTokens).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <label className="lg:col-span-3 flex flex-col gap-2">
          <div className="flex justify-between text-[12px] font-label font-semibold">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Base Size
            </span>
            <span className="tabular-nums">{baseSize}px</span>
          </div>
          <input
            type="range"
            min={14}
            max={20}
            step={1}
            value={baseSize}
            onChange={(e) => setBaseSize(Number(e.target.value))}
            className="studio-range w-full my-2"
          />
        </label>

        <label className="lg:col-span-4 flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Modular Ratio
          </span>
          <select
            value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))}
            className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
          >
            {RATIOS.map((r) => (
              <option key={r.label} value={r.value}>
                {r.label} ({r.value})
              </option>
            ))}
          </select>
        </label>

        <div className="lg:col-span-3 flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Target Ramp
          </span>
          <div className="inline-flex rounded-full p-1 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            {(['desktop', 'mobile'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewport(mode)}
                className={`flex-1 px-4 py-1.5 rounded-full font-label text-[12px] font-semibold capitalize transition-colors cursor-pointer ${
                  viewport === mode
                    ? 'bg-electric text-on-electric'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 flex lg:justify-end">
          <button
            type="button"
            onClick={copyTokens}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy CSS'}</span>
          </button>
        </div>
      </div>

      {/* Live Type Ramp */}
      <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant border-y border-light-outline-variant dark:border-dark-outline-variant">
        {ramp.map((row) => (
          <div
            key={row.token}
            className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
          >
            <div className="md:col-span-3 flex flex-col gap-0.5">
              <span className="font-mono text-[12px] font-medium studio-accent-text">
                {row.token}
              </span>
              <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {row.sizePx}px · {row.sizeRem}rem · lh {row.lineHeight}
              </span>
            </div>
            <div className="md:col-span-9 overflow-hidden">
              <p
                className={`${
                  row.step >= 4
                    ? 'font-display font-bold'
                    : row.step >= 2
                      ? 'font-headline font-semibold'
                      : 'font-body'
                } text-light-on-surface dark:text-dark-on-surface truncate`}
                style={{
                  fontSize: `${Math.min(row.sizePx, viewport === 'mobile' ? 42 : 76)}px`,
                  lineHeight: row.lineHeight,
                  letterSpacing: `${row.trackingEm}em`,
                }}
              >
                {row.sample}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* CSS Output */}
      <pre className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-5 font-mono text-[12px] leading-relaxed overflow-x-auto">
        {cssTokens}
      </pre>
    </div>
  );
}
