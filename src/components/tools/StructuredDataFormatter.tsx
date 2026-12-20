import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const SAMPLE_JSON = `{
  "studio": "EUPHORIC",
  "founded": 2026,
  "theme": {
    "accent": "#C8F526",
    "mode": "dark"
  },
  "disciplines": [
    "utilities",
    "software",
    "resources",
    "lab"
  ]
}`;

const SAMPLE_COMPARE = `{
  "studio": "EUPHORIC",
  "founded": 2026,
  "theme": {
    "accent": "#C8F526",
    "mode": "light"
  },
  "disciplines": [
    "utilities",
    "software",
    "lab"
  ],
  "version": "1.2"
}`;

function toYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  if (typeof value === 'string') {
    if (/[:#\n]|^\s|\s$/.test(value) || value === '') {
      return JSON.stringify(value);
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = toYaml(item, indent + 1);
          return `${pad}- ${nested.trimStart()}`;
        }
        return `${pad}- ${toYaml(item, indent)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      if (v !== null && typeof v === 'object' && (!Array.isArray(v) || v.length > 0)) {
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYaml(v, indent)}`;
    })
    .join('\n');
}

function diffLines(a: string, b: string): { kind: 'same' | 'removed' | 'added'; text: string }[] {
  const linesA = a.split('\n');
  const linesB = b.split('\n');
  const max = Math.max(linesA.length, linesB.length);
  const rows: { kind: 'same' | 'removed' | 'added'; text: string }[] = [];
  for (let i = 0; i < max; i++) {
    const la = linesA[i];
    const lb = linesB[i];
    if (la === lb && la !== undefined) {
      rows.push({ kind: 'same', text: la });
    } else {
      if (la !== undefined) rows.push({ kind: 'removed', text: la });
      if (lb !== undefined) rows.push({ kind: 'added', text: lb });
    }
  }
  return rows;
}

export function StructuredDataFormatter() {
  const [mode, setMode] = useState<'format' | 'yaml' | 'diff'>('format');
  const [input, setInput] = useState(SAMPLE_JSON);
  const [compareInput, setCompareInput] = useState(SAMPLE_COMPARE);
  const [copied, setCopied] = useState(false);

  const parsedResult = useMemo(() => {
    try {
      const value = JSON.parse(input) as unknown;
      return {
        valid: true as const,
        value,
        pretty: JSON.stringify(value, null, 2),
        minified: JSON.stringify(value),
        yaml: toYaml(value),
        keysCount:
          value && typeof value === 'object' && !Array.isArray(value)
            ? Object.keys(value).length
            : Array.isArray(value)
              ? value.length
              : 1,
      };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : 'Invalid JSON payload.',
      };
    }
  }, [input]);

  const diffRows = useMemo(() => {
    if (mode !== 'diff') return [];
    let left = input;
    let right = compareInput;
    try {
      left = JSON.stringify(JSON.parse(input), null, 2);
    } catch {
      // Keep raw text
    }
    try {
      right = JSON.stringify(JSON.parse(compareInput), null, 2);
    } catch {
      // Keep raw text
    }
    return diffLines(left, right);
  }, [mode, input, compareInput]);

  const copyOutput = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full p-1 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          {(
            [
              { id: 'format', label: 'Format & Validate' },
              { id: 'yaml', label: 'JSON → YAML' },
              { id: 'diff', label: 'Compare Diff' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-4 py-1.5 rounded-full font-label text-[13px] font-semibold transition-colors cursor-pointer ${
                mode === tab.id
                  ? 'bg-electric text-on-electric'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[13px]">
          <span
            className={`font-semibold ${
              parsedResult.valid ? 'studio-success-text' : 'studio-warning-text'
            }`}
          >
            {parsedResult.valid ? 'Valid JSON' : 'Syntax Issue'}
          </span>
          {parsedResult.valid && (
            <>
              <span aria-hidden="true" className="text-light-outline-variant dark:text-dark-outline-variant">
                ·
              </span>
              <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {parsedResult.keysCount} top-level entries
              </span>
            </>
          )}
        </div>
      </div>

      {!parsedResult.valid && (
        <div className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 font-mono text-[12px] studio-warning-text">
          {parsedResult.error}
        </div>
      )}

      {mode === 'diff' ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <label className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Baseline JSON
              </span>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
                className="min-h-[220px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target JSON
              </span>
              <textarea
                value={compareInput}
                onChange={(e) => setCompareInput(e.target.value)}
                spellCheck={false}
                className="min-h-[220px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed focus:border-light-on-surface dark:focus:border-electric focus:outline-none"
              />
            </label>
          </div>

          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest overflow-hidden">
            <div className="px-4 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Line-by-Line Structural Diff
            </div>
            <div className="p-2 font-mono text-[12px] leading-relaxed overflow-x-auto">
              {diffRows.map((row, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-0.5 rounded whitespace-pre ${
                    row.kind === 'added'
                      ? 'bg-success/15 studio-success-text'
                      : row.kind === 'removed'
                        ? 'bg-warning/15 studio-warning-text'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="inline-block w-5 select-none opacity-70">
                    {row.kind === 'added' ? '+' : row.kind === 'removed' ? '−' : ' '}
                  </span>
                  {row.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Input JSON Payload
              </span>
              <div className="flex items-center gap-2">
                {parsedResult.valid && (
                  <>
                    <button
                      type="button"
                      onClick={() => setInput(parsedResult.pretty)}
                      className="text-[12px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
                    >
                      Prettify
                    </button>
                    <span className="text-light-outline-variant dark:text-dark-outline-variant">·</span>
                    <button
                      type="button"
                      onClick={() => setInput(parsedResult.minified)}
                      className="text-[12px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
                    >
                      Minify
                    </button>
                  </>
                )}
              </div>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              className="flex-1 min-h-[320px] rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed focus:border-light-on-surface dark:focus:border-electric focus:outline-none resize-y"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {mode === 'yaml' ? 'Converted YAML Output' : 'Formatted JSON Output'}
              </span>
              {parsedResult.valid && (
                <button
                  type="button"
                  onClick={() =>
                    copyOutput(mode === 'yaml' ? parsedResult.yaml : parsedResult.pretty)
                  }
                  className="inline-flex items-center gap-1.5 text-[12px] font-label font-semibold studio-accent-text hover:underline cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy output'}</span>
                </button>
              )}
            </div>
            <pre className="flex-1 min-h-[320px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-4 font-mono text-[12px] leading-relaxed overflow-auto">
              {parsedResult.valid
                ? mode === 'yaml'
                  ? parsedResult.yaml
                  : parsedResult.pretty
                : 'Resolve JSON syntax error to generate output.'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
