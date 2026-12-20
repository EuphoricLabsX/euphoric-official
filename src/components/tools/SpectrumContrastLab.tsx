import { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';

interface Rgba {
  r: number;
  g: number;
  b: number;
}

function normalizeHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '#' + clean.toUpperCase();
  }
  return null;
}

function hexToRgb(hex: string): Rgba {
  const valid = normalizeHex(hex) ?? '#000000';
  const n = parseInt(valid.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }: Rgba): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function relativeLuminance({ r, g, b }: Rgba): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexToRgb(hexA));
  const l2 = relativeLuminance(hexToRgb(hexB));
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function mixHex(baseHex: string, targetHex: string, weight: number): string {
  const a = hexToRgb(baseHex);
  const b = hexToRgb(targetHex);
  return rgbToHex({
    r: a.r + (b.r - a.r) * weight,
    g: a.g + (b.g - a.g) * weight,
    b: a.b + (b.b - a.b) * weight,
  });
}

const PRESETS = [
  { name: 'Electric on Obsidian', fg: '#C8F526', bg: '#131316' },
  { name: 'On-Electric on Lime', fg: '#161E00', bg: '#C8F526' },
  { name: 'Ivory on Charcoal', fg: '#F4F1EA', bg: '#18181B' },
  { name: 'Charcoal on Warm Stone', fg: '#131316', bg: '#F7F5F0' },
  { name: 'Silver on Surface', fg: '#A1A1AA', bg: '#131316' },
];

export function SpectrumContrastLab() {
  const [fg, setFg] = useState('#C8F526');
  const [bg, setBg] = useState('#131316');
  const [fgInput, setFgInput] = useState('#C8F526');
  const [bgInput, setBgInput] = useState('#131316');
  const [copied, setCopied] = useState(false);

  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);

  const tonalScale = useMemo(() => {
    const steps = [
      { stop: 100, hex: mixHex(fg, '#FFFFFF', 0.85) },
      { stop: 200, hex: mixHex(fg, '#FFFFFF', 0.65) },
      { stop: 300, hex: mixHex(fg, '#FFFFFF', 0.42) },
      { stop: 400, hex: mixHex(fg, '#FFFFFF', 0.2) },
      { stop: 500, hex: fg },
      { stop: 600, hex: mixHex(fg, '#0E0E11', 0.18) },
      { stop: 700, hex: mixHex(fg, '#0E0E11', 0.38) },
      { stop: 800, hex: mixHex(fg, '#0E0E11', 0.58) },
      { stop: 900, hex: mixHex(fg, '#0E0E11', 0.78) },
    ];
    return steps;
  }, [fg]);

  const cssExport = useMemo(() => {
    const lines = tonalScale.map((s) => `  --color-scale-${s.stop}: ${s.hex};`);
    return `:root {\n  --color-fg: ${fg};\n  --color-bg: ${bg};\n${lines.join('\n')}\n}`;
  }, [fg, bg, tonalScale]);

  const applyFg = (val: string) => {
    setFgInput(val);
    const norm = normalizeHex(val);
    if (norm) setFg(norm);
  };

  const applyBg = (val: string) => {
    setBgInput(val);
    const norm = normalizeHex(val);
    if (norm) setBg(norm);
  };

  const swapColors = () => {
    setFg(bg);
    setBg(fg);
    setFgInput(bg);
    setBgInput(fg);
  };

  const copyCss = () => {
    navigator.clipboard?.writeText(cssExport).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const checks = [
    { label: 'WCAG AA Normal Text', threshold: 4.5 },
    { label: 'WCAG AAA Normal Text', threshold: 7.0 },
    { label: 'WCAG AA Large Text / UI', threshold: 3.0 },
    { label: 'WCAG AAA Large Text', threshold: 4.5 },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[18px] font-semibold">Color Pair</h2>
            <button
              type="button"
              onClick={swapColors}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Foreground
              </span>
              <div className="flex items-center gap-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-1.5">
                <input
                  type="color"
                  value={fg}
                  onChange={(e) => applyFg(e.target.value)}
                  className="w-9 h-9 rounded-md border-0 cursor-pointer bg-transparent shrink-0"
                  aria-label="Foreground color picker"
                />
                <input
                  type="text"
                  value={fgInput}
                  onChange={(e) => applyFg(e.target.value)}
                  className="w-full bg-transparent font-mono text-[13px] focus:outline-none uppercase"
                  aria-label="Foreground hex code"
                />
              </div>
            </label>

            <label className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Background
              </span>
              <div className="flex items-center gap-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-1.5">
                <input
                  type="color"
                  value={bg}
                  onChange={(e) => applyBg(e.target.value)}
                  className="w-9 h-9 rounded-md border-0 cursor-pointer bg-transparent shrink-0"
                  aria-label="Background color picker"
                />
                <input
                  type="text"
                  value={bgInput}
                  onChange={(e) => applyBg(e.target.value)}
                  className="w-full bg-transparent font-mono text-[13px] focus:outline-none uppercase"
                  aria-label="Background hex code"
                />
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-2.5">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Studio Presets
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setFg(preset.fg);
                    setBg(preset.bg);
                    setFgInput(preset.fg);
                    setBgInput(preset.bg);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-[12px] font-label hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)`,
                    }}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-2.5">
            {checks.map((c) => {
              const pass = ratio >= c.threshold;
              return (
                <div
                  key={c.label}
                  className="flex items-center justify-between text-[13px]"
                >
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {c.label} ({c.threshold}:1)
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      pass ? 'studio-success-text' : 'studio-warning-text'
                    }`}
                  >
                    {pass ? 'Pass' : 'Fail'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Specimen Preview */}
        <div
          className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant p-8 sm:p-10 flex flex-col justify-between gap-8 transition-colors duration-150"
          style={{ backgroundColor: bg, color: fg }}
        >
          <div className="flex items-start justify-between gap-4">
            <span className="font-label text-[12px] uppercase tracking-[0.08em] font-semibold opacity-85">
              Live Contrast Specimen
            </span>
            <div className="text-right">
              <div className="font-display font-bold text-[44px] sm:text-[56px] leading-none tabular-nums">
                {ratio.toFixed(2)}:1
              </div>
              <span className="font-label text-[12px] opacity-80">
                {ratio >= 7
                  ? 'AAA Enhanced Contrast'
                  : ratio >= 4.5
                    ? 'AA Compliant Body Text'
                    : ratio >= 3
                      ? 'AA Large Text Only'
                      : 'Insufficient Contrast'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-display text-[28px] sm:text-[36px] font-bold leading-tight text-balance">
              Architectural legibility starts with measured luminance.
            </h3>
            <p className="font-body text-[15px] leading-relaxed max-w-xl opacity-90">
              Good interfaces respect attention across dark obsidian rooms and daylight stone surfaces. Verify foreground and background pairings directly before writing CSS tokens.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-current/20">
            <span
              className="px-5 py-2.5 rounded-full font-label text-[13px] font-semibold"
              style={{ backgroundColor: fg, color: bg }}
            >
              Primary Button Preview
            </span>
            <span className="px-5 py-2.5 rounded-full border border-current/40 font-label text-[13px] font-semibold">
              Outlined Control
            </span>
          </div>
        </div>
      </div>

      {/* Tonal Scale & Export */}
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-[18px] font-semibold">
              Derived Tonal Scale (Foreground Base)
            </h2>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Click any swatch to inspect or copy the CSS custom property ramp.
            </p>
          </div>
          <button
            type="button"
            onClick={copyCss}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied CSS Tokens' : 'Copy CSS Tokens'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {tonalScale.map((step) => (
            <button
              key={step.stop}
              type="button"
              onClick={() => applyFg(step.hex)}
              className="group flex flex-col gap-1.5 text-left cursor-pointer"
              title={`Use ${step.hex} as foreground`}
            >
              <div
                className="w-full h-14 rounded-lg border border-black/10 dark:border-white/10 transition-transform duration-150 group-hover:-translate-y-0.5"
                style={{ backgroundColor: step.hex }}
              />
              <span className="font-mono text-[11px] font-medium tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {step.stop}
              </span>
              <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {step.hex}
              </span>
            </button>
          ))}
        </div>

        <pre className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed overflow-x-auto text-light-on-surface dark:text-dark-on-surface">
          {cssExport}
        </pre>
      </div>
    </div>
  );
}
