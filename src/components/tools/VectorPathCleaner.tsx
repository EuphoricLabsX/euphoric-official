import { useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';

const SAMPLE_SVG = `<!-- Exported from vector editor -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="160" height="160" viewBox="0 0 160.0000 160.0000" fill="none">
  <title>Architectural Prism Mark</title>
  <desc>Generated vector sample</desc>
  <g id="layer-empty"></g>
  <g id="prism-planes">
    <path d="M 24.0000 32.5000 L 136.0000 32.5000 L 136.0000 50.2500 L 24.0000 50.2500 Z" fill="#C8F526" />
    <path d="M 24.0000 71.0000 L 104.0000 71.0000 L 104.0000 88.7500 L 24.0000 88.7500 Z" fill="currentColor" opacity="0.88" />
    <path d="M 24.0000 109.5000 L 136.0000 109.5000 L 136.0000 127.2500 L 24.0000 127.2500 Z" fill="currentColor" />
  </g>
</svg>`;

function cleanSvgMarkup(
  raw: string,
  opts: {
    stripComments: boolean;
    stripMeta: boolean;
    stripEmptyGroups: boolean;
    roundNumbers: boolean;
    collapseWhitespace: boolean;
    normalizeViewBox: boolean;
  },
): string {
  let out = raw;
  if (opts.stripComments) {
    out = out.replace(/<!--[\s\S]*?-->/g, '');
  }
  if (opts.stripMeta) {
    out = out.replace(/<(title|desc|metadata)[\s\S]*?<\/\1>/gi, '');
    out = out.replace(/\s+xmlns:(inkscape|sodipodi|xlink|sketch)="[^"]*"/gi, '');
    out = out.replace(/\s+(data-[a-z-]+|inkscape:[a-z-]+|sodipodi:[a-z-]+)="[^"]*"/gi, '');
  }
  if (opts.normalizeViewBox) {
    out = out.replace(/viewBox="([^"]+)"/i, (_, vb: string) => {
      const nums = vb
        .trim()
        .split(/[\s,]+/)
        .map((n) => Number(n));
      if (nums.length === 4 && nums.every((n) => !Number.isNaN(n))) {
        return `viewBox="${nums.map((n) => Number(n.toFixed(2))).join(' ')}"`;
      }
      return `viewBox="${vb.trim()}"`;
    });
  }
  if (opts.roundNumbers) {
    out = out.replace(/(\d+\.\d{2,})/g, (m) => {
      const n = Number(m);
      return Number.isFinite(n) ? String(Number(n.toFixed(1))) : m;
    });
  }
  if (opts.stripEmptyGroups) {
    out = out.replace(/<g[^>]*>\s*<\/g>/gi, '');
  }
  if (opts.collapseWhitespace) {
    out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
  } else {
    out = out
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
      .join('\n')
      .trim();
  }
  return out;
}

export function VectorPathCleaner() {
  const [rawSvg, setRawSvg] = useState(SAMPLE_SVG);
  const [stripComments, setStripComments] = useState(true);
  const [stripMeta, setStripMeta] = useState(true);
  const [stripEmptyGroups, setStripEmptyGroups] = useState(true);
  const [roundNumbers, setRoundNumbers] = useState(true);
  const [normalizeViewBox, setNormalizeViewBox] = useState(true);
  const [collapseWhitespace, setCollapseWhitespace] = useState(false);
  const [copied, setCopied] = useState(false);

  const cleaned = useMemo(
    () =>
      cleanSvgMarkup(rawSvg, {
        stripComments,
        stripMeta,
        stripEmptyGroups,
        roundNumbers,
        collapseWhitespace,
        normalizeViewBox,
      }),
    [
      rawSvg,
      stripComments,
      stripMeta,
      stripEmptyGroups,
      roundNumbers,
      collapseWhitespace,
      normalizeViewBox,
    ],
  );

  // Create safe data URI for preview without dangerouslySetInnerHTML
  const previewSrc = useMemo(() => {
    const trimmed = cleaned.trim();
    if (!trimmed.toLowerCase().includes('<svg')) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}`;
  }, [cleaned]);

  const rawBytes = useMemo(() => new Blob([rawSvg]).size, [rawSvg]);
  const cleanBytes = useMemo(() => new Blob([cleaned]).size, [cleaned]);
  const savedBytes = Math.max(0, rawBytes - cleanBytes);
  const savedPct = rawBytes > 0 ? ((savedBytes / rawBytes) * 100).toFixed(1) : '0.0';

  const copyOutput = () => {
    navigator.clipboard?.writeText(cleaned).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadOutput = () => {
    const blob = new Blob([cleaned], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cleaned-vector.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawSvg(reader.result);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Original Size
          </span>
          <div className="font-headline text-[26px] font-semibold tabular-nums mt-1">
            {rawBytes} B
          </div>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cleaned Output
          </span>
          <div className="font-headline text-[26px] font-semibold tabular-nums mt-1">
            {cleanBytes} B
          </div>
        </div>
        <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Payload Reduction
          </span>
          <div className="font-headline text-[26px] font-semibold tabular-nums studio-success-text mt-1">
            −{savedPct}% ({savedBytes} B)
          </div>
        </div>
      </div>

      {/* Options bar */}
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px]">
          {[
            { label: 'Strip comments', val: stripComments, set: setStripComments },
            { label: 'Remove metadata', val: stripMeta, set: setStripMeta },
            { label: 'Drop empty groups', val: stripEmptyGroups, set: setStripEmptyGroups },
            { label: 'Normalize viewBox', val: normalizeViewBox, set: setNormalizeViewBox },
            { label: 'Round decimals', val: roundNumbers, set: setRoundNumbers },
            { label: 'Minify output', val: collapseWhitespace, set: setCollapseWhitespace },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="rounded border-light-outline-variant dark:border-dark-outline-variant accent-[#C8F526]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="px-3.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold cursor-pointer hover:border-light-on-surface dark:hover:border-electric transition-colors">
            Upload .svg
            <input
              type="file"
              accept=".svg,image/svg+xml"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={() => setRawSvg(SAMPLE_SVG)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold cursor-pointer hover:border-light-on-surface dark:hover:border-electric transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sample</span>
          </button>
        </div>
      </div>

      {/* Editor + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Input SVG Markup
          </span>
          <textarea
            value={rawSvg}
            onChange={(e) => setRawSvg(e.target.value)}
            spellCheck={false}
            className="flex-1 min-h-[280px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed focus:border-light-on-surface dark:focus:border-electric focus:outline-none resize-y"
          />
        </div>

        <div className="lg:col-span-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cleaned SVG Markup
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyOutput}
                className="inline-flex items-center gap-1 text-[12px] font-label font-semibold studio-accent-text hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={downloadOutput}
                className="inline-flex items-center gap-1 text-[12px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.svg</span>
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={cleaned}
            spellCheck={false}
            className="flex-1 min-h-[280px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed focus:outline-none resize-y"
          />
        </div>

        <div className="lg:col-span-4 flex flex-col gap-2">
          <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Vector Preview
          </span>
          <div className="flex-1 min-h-[280px] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex items-center justify-center p-8">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Cleaned SVG preview"
                className="max-w-full max-h-[220px] object-contain"
              />
            ) : (
              <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
                Paste valid &lt;svg&gt; markup to render preview.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
