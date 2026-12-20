import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent,
} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crop,
  ImagePlus,
  Upload,
  ZoomIn,
} from 'lucide-react';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  formatBytes,
  MAX_IMAGE_UPLOAD_BYTES,
  sanitizeSvgMarkup,
} from '../../lib/mediaValidation';
import type { UploadMediaPayload } from '../../context/StudioContext';
import type { MediaAsset, MediaCategory, MediaSlotKey } from '../../types/studio';
import { ModalShell } from '../Modals';

interface AspectPreset {
  label: string;
  ratio: number | null; // null = free / original
}

const ASPECT_PRESETS: AspectPreset[] = [
  { label: 'Original', ratio: null },
  { label: '16:9', ratio: 16 / 9 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '1:1', ratio: 1 },
];

const CATEGORY_OPTIONS: { value: Exclude<MediaCategory, 'all'>; label: string }[] = [
  { value: 'hero', label: 'Hero' },
  { value: 'about', label: 'About' },
  { value: 'discover', label: 'Discover' },
  { value: 'projects', label: 'Projects' },
  { value: 'tools', label: 'Tools' },
  { value: 'resources', label: 'Resources' },
  { value: 'updates', label: 'Updates' },
  { value: 'contact', label: 'Contact' },
  { value: 'branding', label: 'Branding & Logos' },
  { value: 'decorative', label: 'Decorative' },
];

interface MediaUploadCropModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'upload' | 'replace';
  replacingAsset?: MediaAsset | null;
  defaultCategory?: Exclude<MediaCategory, 'all'>;
  defaultAspect?: string;
  assignSlotKey?: MediaSlotKey;
  onComplete: (
    payload: UploadMediaPayload,
  ) => Promise<{ ok: boolean; asset?: MediaAsset; error?: string }>;
}

function parseAspectString(aspect?: string): number | null {
  if (!aspect) return null;
  if (aspect === '16:9') return 16 / 9;
  if (aspect === '4:3') return 4 / 3;
  if (aspect === '3:4') return 3 / 4;
  if (aspect === '1:1') return 1;
  return null;
}

export function MediaUploadCropModal({
  open,
  onClose,
  mode,
  replacingAsset,
  defaultCategory = 'decorative',
  defaultAspect,
  assignSlotKey,
  onComplete,
}: MediaUploadCropModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);

  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isSvg, setIsSvg] = useState(false);
  const [svgRawText, setSvgRawText] = useState('');
  const [natSize, setNatSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [name, setName] = useState('');
  const [alt, setAlt] = useState('');
  const [category, setCategory] = useState<Exclude<MediaCategory, 'all'>>(defaultCategory);

  const [cropRatio, setCropRatio] = useState<number | null>(() =>
    parseAspectString(defaultAspect),
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const [progress, setProgress] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setProgress(0);
    setSubmitting(false);
    setSelectedFile(null);
    setPreviewUrl('');
    setIsSvg(false);
    setSvgRawText('');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setName(replacingAsset?.name ?? '');
    setAlt(replacingAsset?.alt ?? '');
    setCategory(replacingAsset?.category ?? defaultCategory);
    setCropRatio(parseAspectString(defaultAspect ?? replacingAsset?.aspect));
  }, [open, replacingAsset, defaultCategory, defaultAspect]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) {
        setError('Unsupported file format. Choose JPG, JPEG, PNG, WEBP, or SVG.');
        return;
      }
    }

    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      setError(`File size (${formatBytes(file.size)}) exceeds the 5 MB limit.`);
      return;
    }

    const lowerSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    if (lowerSvg) {
      const raw = await file.text();
      const check = sanitizeSvgMarkup(raw);
      if (!check.ok) {
        setError(check.error ?? 'SVG failed security validation.');
        return;
      }
      setIsSvg(true);
      setSvgRawText(check.sanitized);
      setSelectedFile(file);
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(check.sanitized)}`;
      setPreviewUrl(url);
      if (!name) setName(file.name.replace(/\.[^.]+$/, ''));
      setNatSize({ w: 512, h: 512 });
      return;
    }

    setIsSvg(false);
    setSvgRawText('');
    setSelectedFile(file);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    if (!name) setName(file.name.replace(/\.[^.]+$/, ''));
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isSvg || !previewUrl) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: Math.max(-240, Math.min(240, dragStartRef.current.px + dx)),
      y: Math.max(-240, Math.min(240, dragStartRef.current.py + dy)),
    });
  };

  const onPointerUp = () => {
    dragStartRef.current = null;
  };

  const exportCroppedBase64 = async (): Promise<{
    dataBase64: string;
    width: number;
    height: number;
    filename: string;
  }> => {
    if (!selectedFile) throw new Error('Select an image first.');

    if (isSvg) {
      const encoded = btoa(unescape(encodeURIComponent(svgRawText)));
      return {
        dataBase64: `data:image/svg+xml;base64,${encoded}`,
        width: natSize.w || 512,
        height: natSize.h || 512,
        filename: selectedFile.name,
      };
    }

    const img = imgRef.current;
    const box = cropBoxRef.current;
    if (!img || !box || natSize.w === 0 || natSize.h === 0) {
      const fallbackData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(selectedFile);
      });
      return {
        dataBase64: fallbackData,
        width: natSize.w,
        height: natSize.h,
        filename: selectedFile.name,
      };
    }

    // If unmodified original aspect and zoom=1, upload original bytes to preserve maximum fidelity
    if (cropRatio === null && zoom === 1 && pan.x === 0 && pan.y === 0) {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(selectedFile);
      });
      return {
        dataBase64: rawDataUrl,
        width: natSize.w,
        height: natSize.h,
        filename: selectedFile.name,
      };
    }

    const boxRect = box.getBoundingClientRect();
    const outRatio = cropRatio ?? natSize.w / natSize.h;
    const targetMax = 1600;
    const outW = outRatio >= 1 ? Math.min(targetMax, Math.max(800, natSize.w)) : Math.round(Math.min(targetMax, Math.max(800, natSize.h)) * outRatio);
    const outH = Math.round(outW / outRatio);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas cropping is unavailable.');

    const isPng = selectedFile.type === 'image/png';
    const isWebp = selectedFile.type === 'image/webp';
    const outMime = isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg';

    if (!isPng) {
      ctx.fillStyle = '#131316';
      ctx.fillRect(0, 0, outW, outH);
    }

    // Map rendered cover scale + zoom + pan into canvas coordinates
    const scaleBase = Math.max(boxRect.width / natSize.w, boxRect.height / natSize.h);
    const drawnW = natSize.w * scaleBase * zoom;
    const drawnH = natSize.h * scaleBase * zoom;
    const drawX = (boxRect.width - drawnW) / 2 + pan.x;
    const drawY = (boxRect.height - drawnH) / 2 + pan.y;

    const factorX = outW / boxRect.width;
    const factorY = outH / boxRect.height;

    ctx.drawImage(
      img,
      drawX * factorX,
      drawY * factorY,
      drawnW * factorX,
      drawnH * factorY,
    );

    const dataBase64 = canvas.toDataURL(outMime, 0.92);
    return {
      dataBase64,
      width: outW,
      height: outH,
      filename: selectedFile.name,
    };
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setError('Please choose an image file before saving.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setProgress(22);

    try {
      const cropped = await exportCroppedBase64();
      setProgress(60);

      const res = await onComplete({
        name: name.trim() || cropped.filename.replace(/\.[^.]+$/, ''),
        filename: cropped.filename,
        category,
        alt: alt.trim() || name.trim() || 'EUPHORIC studio image',
        width: cropped.width || null,
        height: cropped.height || null,
        dataBase64: cropped.dataBase64,
        assignSlotKey,
      });

      if (!res.ok) {
        setError(res.error ?? 'Upload failed.');
        setProgress(0);
        setSubmitting(false);
        return;
      }

      setProgress(100);
      window.setTimeout(() => {
        setSubmitting(false);
        onClose();
      }, 280);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected upload error.');
      setProgress(0);
      setSubmitting(false);
    }
  };

  const activeBoxAspect = cropRatio ?? (natSize.w && natSize.h ? natSize.w / natSize.h : 16 / 9);

  return (
    <ModalShell
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={
        mode === 'replace'
          ? `Replace "${replacingAsset?.name ?? 'Image'}"`
          : 'Upload New Image'
      }
      kicker={
        mode === 'replace'
          ? 'Atomic Replacement · Original preserved until save succeeds'
          : 'Central Media Library · JPG, PNG, WEBP, SVG (max 5 MB)'
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="flex flex-col gap-6">
        {!previewUrl ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-10 sm:p-14 flex flex-col items-center justify-center gap-4 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-electric bg-electric/10'
                : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-electric bg-light-surface-container-low/60 dark:bg-dark-surface-container/40'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center">
              <ImagePlus className="w-6 h-6 studio-accent-text" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-[18px] font-semibold">
                Drop an image here or click to browse
              </span>
              <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Supports JPG, JPEG, PNG, WEBP, and sanitized SVG up to 5 MB
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg,image/jpeg,image/png,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive Crop / Preview Stage */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <Crop className="w-3.5 h-3.5" />
                  <span>{isSvg ? 'Sanitized SVG Preview' : 'Drag to reposition crop'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl('');
                  }}
                  className="font-label text-[12px] font-semibold studio-accent-text hover:underline cursor-pointer"
                >
                  Choose another file
                </button>
              </div>

              <div className="rounded-xl bg-[#0E0E11] border border-light-outline-variant dark:border-dark-outline-variant p-4 flex items-center justify-center overflow-hidden min-h-[260px]">
                <div
                  ref={cropBoxRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  className={`relative w-full max-h-[340px] overflow-hidden rounded-lg border border-white/20 ${
                    isSvg ? 'bg-black/20 flex items-center justify-center p-6' : 'cursor-grab active:cursor-grabbing'
                  }`}
                  style={{
                    aspectRatio: isSvg ? '1 / 1' : String(activeBoxAspect),
                    maxWidth: isSvg ? '260px' : '100%',
                  }}
                >
                  {isSvg ? (
                    <img
                      src={previewUrl}
                      alt="Sanitized SVG preview"
                      className="max-w-full max-h-full object-contain pointer-events-none"
                    />
                  ) : (
                    <img
                      ref={imgRef}
                      src={previewUrl}
                      alt="Crop preview"
                      draggable={false}
                      onLoad={(e) => {
                        const target = e.currentTarget;
                        setNatSize({
                          w: target.naturalWidth,
                          h: target.naturalHeight,
                        });
                      }}
                      className="w-full h-full object-cover select-none pointer-events-none"
                      style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  )}
                </div>
              </div>

              {!isSvg && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ASPECT_PRESETS.map((preset) => {
                      const active = cropRatio === preset.ratio;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setCropRatio(preset.ratio);
                            setPan({ x: 0, y: 0 });
                          }}
                          className={`px-3 py-1 rounded-full font-label text-[12px] font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'bg-electric text-on-electric'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex items-center gap-3 text-[12px] font-label font-semibold">
                    <ZoomIn className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="studio-range flex-1"
                    />
                    <span className="tabular-nums w-10 text-right">
                      {zoom.toFixed(1)}×
                    </span>
                  </label>
                </div>
              )}

              <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {selectedFile?.name} · {formatBytes(selectedFile?.size ?? 0)}
                {natSize.w > 0 ? ` · ${natSize.w}×${natSize.h}px` : ''}
              </p>
            </div>

            {/* Metadata Fields */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold">
                  Asset Title
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Homepage Hero Visual"
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none focus:border-light-on-surface dark:focus:border-electric"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold">
                  Category
                </span>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as Exclude<MediaCategory, 'all'>)
                  }
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[14px] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] font-semibold">
                  Alt Text (Accessibility)
                </span>
                <textarea
                  rows={3}
                  value={alt}
                  onChange={(e) => setAlt(e.target.value)}
                  placeholder="Describe the image clearly for screen readers and SEO..."
                  className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-body text-[13px] focus:outline-none"
                />
              </label>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 flex items-center gap-2.5 text-[13px] studio-warning-text">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {submitting && (
          <div className="flex flex-col gap-1.5">
            <div className="h-1.5 w-full rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
              <div
                className="h-full bg-electric transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
              {progress === 100 && <CheckCircle2 className="w-3.5 h-3.5 studio-success-text" />}
              {progress === 100
                ? 'Saved to database and cache invalidated.'
                : 'Validating and uploading image...'}
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedFile || submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>
              {mode === 'replace' ? 'Replace & Save' : 'Upload to Library'}
            </span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
