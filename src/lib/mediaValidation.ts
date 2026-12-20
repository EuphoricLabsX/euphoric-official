export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFilename(name: string): string {
  const base = name.replace(/\\/g, '/').split('/').pop() ?? 'asset';
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^\.+/, '');
  return cleaned.slice(0, 120) || 'asset';
}

export function sanitizeSvgMarkup(rawSvg: string): {
  ok: boolean;
  sanitized: string;
  error?: string;
} {
  if (!rawSvg || rawSvg.trim().length === 0) {
    return { ok: false, sanitized: '', error: 'SVG file is empty.' };
  }

  let svg = rawSvg.trim();

  // Strip XML declarations, DOCTYPE (prevents entity expansion), and HTML comments
  svg = svg.replace(/<\?xml[\s\S]*?\?>/gi, '');
  svg = svg.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  svg = svg.replace(/<!--[\s\S]*?-->/g, '');

  if (!/<svg[\s>]/i.test(svg) || !/<\/svg>/i.test(svg)) {
    return {
      ok: false,
      sanitized: '',
      error: 'Uploaded file does not contain a valid <svg> root element.',
    };
  }

  // Reject dangerous embedded tags completely
  const forbiddenTagPatterns = [
    /<script[\s\S]*?<\/script>/gi,
    /<script[^>]*\/>/gi,
    /<foreignObject[\s\S]*?<\/foreignObject>/gi,
    /<iframe[\s\S]*?<\/iframe>/gi,
    /<object[\s\S]*?<\/object>/gi,
    /<embed[\s\S]*?<\/embed>/gi,
    /<embed[^>]*\/>/gi,
    /<applet[\s\S]*?<\/applet>/gi,
    /<meta[^>]*>/gi,
    /<link[^>]*>/gi,
    /<base[^>]*>/gi,
    /<animate[\s\S]*?<\/animate>/gi,
    /<set[^>]*>/gi,
  ];
  for (const pattern of forbiddenTagPatterns) {
    svg = svg.replace(pattern, '');
  }

  // Strip all inline event handlers (on*)
  svg = svg.replace(/\s+on[a-zA-Z-]+\s*=\s*"[^"]*"/gi, '');
  svg = svg.replace(/\s+on[a-zA-Z-]+\s*=\s*'[^']*'/gi, '');
  svg = svg.replace(/\s+on[a-zA-Z-]+\s*=\s*[^\s>]+/gi, '');

  // Strip dangerous URI schemes in href / xlink:href / src
  svg = svg.replace(
    /\s+(?:xlink:)?(?:href|src)\s*=\s*["']\s*(?:javascript:|vbscript:|data:(?!image\/(?:png|jpeg|webp);base64,))[^"']*["']/gi,
    '',
  );

  // Strip external @import or expression() in style tags / attributes
  svg = svg.replace(/@import[^;]+;?/gi, '');
  svg = svg.replace(/expression\s*\([^)]*\)/gi, '');
  svg = svg.replace(/url\s*\(\s*["']?\s*(?:https?:|javascript:|vbscript:|data:)[^)]*\)/gi, 'none');

  // Reject if script or javascript: somehow remains
  if (/<script\b|javascript:|vbscript:|<foreignObject\b/i.test(svg)) {
    return {
      ok: false,
      sanitized: '',
      error: 'SVG contains disallowed active content.',
    };
  }

  // Ensure xmlns attribute exists on root <svg>
  if (!/<svg[^>]*\sxmlns=/i.test(svg)) {
    svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return { ok: true, sanitized: svg.trim() };
}

export function withCacheBust(url: string, version?: number): string {
  if (!url) return '';
  if (!version || url.startsWith('data:') || url.startsWith('blob:')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${version}`;
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function detectMimeFromBytes(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 4) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  // SVG text check
  const sample = new TextDecoder('utf-8', { fatal: false }).decode(
    bytes.slice(0, Math.min(bytes.length, 512)),
  );
  if (/<svg[\s>]/i.test(sample) || /^<\?xml/i.test(sample.trim())) {
    return 'image/svg+xml';
  }
  return null;
}
