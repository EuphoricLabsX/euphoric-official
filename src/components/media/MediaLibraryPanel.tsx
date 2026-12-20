import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { formatBytes, withCacheBust } from '../../lib/mediaValidation';
import type { MediaAsset, MediaCategory } from '../../types/studio';
import { ModalShell } from '../Modals';
import { StudioImage } from '../StudioImage';
import { MediaUploadCropModal } from './MediaUploadCropModal';

const FILTER_CATEGORIES: { id: MediaCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hero', label: 'Hero' },
  { id: 'about', label: 'About' },
  { id: 'discover', label: 'Discover' },
  { id: 'projects', label: 'Projects' },
  { id: 'tools', label: 'Tools' },
  { id: 'resources', label: 'Resources' },
  { id: 'updates', label: 'Updates' },
  { id: 'contact', label: 'Contact' },
  { id: 'branding', label: 'Branding' },
  { id: 'decorative', label: 'Decorative' },
];

export function MediaLibraryPanel({
  onToast,
}: {
  onToast: (msg: string) => void;
}) {
  const {
    state,
    uploadMediaAsset,
    replaceMediaAsset,
    updateMediaMetadata,
    deleteMediaAsset,
  } = useStudio();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MediaCategory>('all');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [replacingAsset, setReplacingAsset] = useState<MediaAsset | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingMeta, setSavingMeta] = useState(false);

  const [draftName, setDraftName] = useState('');
  const [draftAlt, setDraftAlt] = useState('');
  const [draftCategory, setDraftCategory] =
    useState<Exclude<MediaCategory, 'all'>>('decorative');

  const selectedAsset = useMemo(
    () => state.media.find((a) => a.id === selectedAssetId) ?? null,
    [state.media, selectedAssetId],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.media.filter((asset) => {
      if (categoryFilter !== 'all' && asset.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.filename.toLowerCase().includes(q) ||
        asset.alt.toLowerCase().includes(q) ||
        asset.category.toLowerCase().includes(q) ||
        asset.usedIn.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [state.media, search, categoryFilter]);

  const openDetail = (asset: MediaAsset) => {
    setSelectedAssetId(asset.id);
    setDraftName(asset.name);
    setDraftAlt(asset.alt);
    setDraftCategory(asset.category);
  };

  const handleCopyUrl = (asset: MediaAsset) => {
    const fullUrl = `${window.location.origin}${withCacheBust(asset.path, asset.version)}`;
    navigator.clipboard?.writeText(fullUrl).catch(() => {});
    setCopiedId(asset.id);
    onToast(`Copied URL for ${asset.name}.`);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSaveMeta = async () => {
    if (!selectedAsset) return;
    setSavingMeta(true);
    const res = await updateMediaMetadata(selectedAsset.id, {
      name: draftName,
      alt: draftAlt,
      category: draftCategory,
    });
    setSavingMeta(false);
    if (res.ok) {
      onToast('Image metadata saved.');
    } else {
      onToast(res.error ?? 'Could not save metadata.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const isUsed = deleteTarget.usedIn.length > 0;
    const res = await deleteMediaAsset(deleteTarget.id, isUsed);
    if (res.ok) {
      if (selectedAssetId === deleteTarget.id) setSelectedAssetId(null);
      onToast(
        isUsed
          ? `Removed "${deleteTarget.name}" and detached active references safely.`
          : `Deleted "${deleteTarget.name}".`,
      );
      setDeleteTarget(null);
    } else {
      onToast(res.error ?? 'Could not delete image.');
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-studio-enter">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
            Media Library
          </h1>
          <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Centralized image repository with usage tracking, cropping, and instant cache invalidation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2.5 font-label text-[14px] font-semibold cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Image</span>
        </button>
      </header>

      {/* Toolbar: Search + View Mode + Category Filters */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, filename, alt text, or usage..."
              className="w-full rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant pl-11 pr-4 py-2 font-body text-[14px] focus:outline-none focus:border-light-on-surface dark:focus:border-electric"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {filtered.length} asset{filtered.length === 1 ? '' : 's'}
            </span>

            <div className="inline-flex rounded-full p-1 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-electric text-on-electric'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'bg-electric text-on-electric'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3.5 py-1 rounded-full font-label text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-electric text-on-electric'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-on-surface dark:hover:border-electric'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Gallery + Detail Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={selectedAsset ? 'xl:col-span-8' : 'xl:col-span-12'}>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-12 text-center flex flex-col items-center gap-3">
              <span className="font-headline text-[18px] font-semibold">
                No matching images found
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                }}
                className="rounded-full bg-electric text-on-electric px-5 py-2 font-label text-[13px] font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((asset) => {
                const isSelected = asset.id === selectedAssetId;
                return (
                  <article
                    key={asset.id}
                    onClick={() => openDetail(asset)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openDetail(asset);
                      }
                    }}
                    className={`group rounded-xl overflow-hidden border transition-colors cursor-pointer flex flex-col bg-light-surface-container-low dark:bg-dark-surface-container-low ${
                      isSelected
                        ? 'border-electric ring-1 ring-electric'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-electric'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E0E11]">
                      <StudioImage
                        src={withCacheBust(asset.path, asset.version)}
                        alt={asset.alt || asset.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        fallbackLabel={asset.name}
                      />
                    </div>
                    <div className="p-4 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-title text-[14px] font-semibold truncate">
                            {asset.name}
                          </h2>
                          <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                            {asset.filename}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 tabular-nums">
                          v{asset.version}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant tabular-nums">
                        <span>
                          {asset.width && asset.height
                            ? `${asset.width}×${asset.height}`
                            : asset.aspect}{' '}
                          · {formatBytes(asset.fileSize)}
                        </span>
                        <span
                          className={
                            asset.usedIn.length > 0
                              ? 'studio-success-text font-semibold'
                              : 'opacity-70'
                          }
                        >
                          {asset.usedIn.length > 0
                            ? `${asset.usedIn.length} in use`
                            : 'Unused'}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Preview &amp; Asset
                    </th>
                    <th className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Category
                    </th>
                    <th className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Dimensions / Size
                    </th>
                    <th className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Usage
                    </th>
                    <th className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant">
                  {filtered.map((asset) => (
                    <tr
                      key={asset.id}
                      onClick={() => openDetail(asset)}
                      className={`cursor-pointer hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60 ${
                        asset.id === selectedAssetId
                          ? 'bg-light-surface-container/80 dark:bg-dark-surface-container/80'
                          : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded-md overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-[#0E0E11] shrink-0">
                            <StudioImage
                              src={withCacheBust(asset.path, asset.version)}
                              alt={asset.alt || asset.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-title text-[13px] font-semibold truncate">
                              {asset.name}
                            </div>
                            <div className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {asset.filename}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-label text-[12px] capitalize text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {asset.category}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {asset.width && asset.height
                          ? `${asset.width}×${asset.height}`
                          : asset.aspect}{' '}
                        · {formatBytes(asset.fileSize)}
                      </td>
                      <td className="px-4 py-3 font-label text-[12px]">
                        <span
                          className={
                            asset.usedIn.length > 0
                              ? 'studio-success-text font-semibold'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }
                        >
                          {asset.usedIn.length > 0
                            ? `${asset.usedIn.length} location${asset.usedIn.length === 1 ? '' : 's'}`
                            : 'Unused'}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(asset)}
                            aria-label={`Copy URL for ${asset.name}`}
                            className="p-1.5 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
                          >
                            {copiedId === asset.id ? (
                              <Check className="w-3.5 h-3.5 studio-success-text" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplacingAsset(asset)}
                            aria-label={`Replace ${asset.name}`}
                            className="p-1.5 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(asset)}
                            aria-label={`Delete ${asset.name}`}
                            className="p-1.5 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Image Detail & Usage Inspector Panel */}
        {selectedAsset && (
          <aside className="xl:col-span-4 rounded-xl bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/90 backdrop-blur-xl border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-5 xl:sticky xl:top-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[18px] font-semibold">
                Asset Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedAssetId(null)}
                className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-electric cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-[#0E0E11] aspect-[4/3]">
              <StudioImage
                src={withCacheBust(selectedAsset.path, selectedAsset.version)}
                alt={selectedAsset.alt || selectedAsset.name}
                className="w-full h-full object-contain"
                fallbackLabel={selectedAsset.name}
              />
              <button
                type="button"
                onClick={() => setPreviewAsset(selectedAsset)}
                className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-warm-ivory text-[11px] font-label cursor-pointer border border-white/15"
              >
                <Eye className="w-3 h-3" />
                <span>Full preview</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[12px] font-mono tabular-nums border-b border-light-outline-variant/60 dark:border-dark-outline-variant pb-4">
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  Dimensions
                </span>
                <span>
                  {selectedAsset.width && selectedAsset.height
                    ? `${selectedAsset.width} × ${selectedAsset.height}px`
                    : selectedAsset.aspect}
                </span>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  File Size
                </span>
                <span>{formatBytes(selectedAsset.fileSize)}</span>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  Format
                </span>
                <span>{selectedAsset.mimeType}</span>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  Revision
                </span>
                <span>v{selectedAsset.version}</span>
              </div>
            </div>

            {/* Editable Metadata */}
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold">
                  Display Name
                </span>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-body text-[13px] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold">
                  Category
                </span>
                <select
                  value={draftCategory}
                  onChange={(e) =>
                    setDraftCategory(
                      e.target.value as Exclude<MediaCategory, 'all'>,
                    )
                  }
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-body text-[13px] focus:outline-none"
                >
                  {FILTER_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold">
                  Alt Text
                </span>
                <textarea
                  rows={2}
                  value={draftAlt}
                  onChange={(e) => setDraftAlt(e.target.value)}
                  className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-body text-[13px] focus:outline-none"
                />
              </label>

              <button
                type="button"
                disabled={savingMeta}
                onClick={handleSaveMeta}
                className="self-start px-4 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
              >
                {savingMeta ? 'Saving...' : 'Save Metadata'}
              </button>
            </div>

            {/* Live Usage Tracking */}
            <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-2">
              <span className="font-label text-[12px] uppercase tracking-[0.06em] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Used In ({selectedAsset.usedIn.length})
              </span>
              {selectedAsset.usedIn.length === 0 ? (
                <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Not currently referenced on any public page. Safe to delete.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5 text-[13px]">
                  {selectedAsset.usedIn.map((loc) => (
                    <li
                      key={loc}
                      className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                      <span>{loc}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setReplacingAsset(selectedAsset)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-electric text-on-electric px-4 py-2 font-label text-[12px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Replace Image</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyUrl(selectedAsset)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 font-label text-[12px] font-semibold cursor-pointer"
              >
                {copiedId === selectedAsset.id ? (
                  <Check className="w-3.5 h-3.5 studio-success-text" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy URL</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedAsset)}
                aria-label="Delete image"
                className="inline-flex items-center justify-center rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-warning hover:text-warning cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Upload New */}
      <MediaUploadCropModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        mode="upload"
        defaultCategory={categoryFilter === 'all' ? 'decorative' : categoryFilter}
        onComplete={async (payload) => {
          const res = await uploadMediaAsset(payload);
          if (res.ok && res.asset) {
            openDetail(res.asset);
            onToast(`Uploaded "${res.asset.name}".`);
          }
          return res;
        }}
      />

      {/* Replace Existing */}
      <MediaUploadCropModal
        open={Boolean(replacingAsset)}
        onClose={() => setReplacingAsset(null)}
        mode="replace"
        replacingAsset={replacingAsset}
        onComplete={async (payload) => {
          if (!replacingAsset) return { ok: false, error: 'Missing asset.' };
          const res = await replaceMediaAsset(replacingAsset.id, payload);
          if (res.ok) {
            onToast(
              `Replaced "${replacingAsset.name}" live across ${replacingAsset.usedIn.length} location${replacingAsset.usedIn.length === 1 ? '' : 's'}.`,
            );
          }
          return res;
        }}
      />

      {/* Full Preview */}
      <ModalShell
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.name ?? ''}
        kicker={
          previewAsset
            ? `${previewAsset.filename} · ${previewAsset.width ?? '?'}×${previewAsset.height ?? '?'}px · ${formatBytes(previewAsset.fileSize)}`
            : undefined
        }
        maxWidthClass="max-w-4xl"
      >
        {previewAsset && (
          <div className="rounded-lg overflow-hidden bg-[#0E0E11] border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-4">
            <StudioImage
              src={withCacheBust(previewAsset.path, previewAsset.version)}
              alt={previewAsset.alt || previewAsset.name}
              className="max-h-[70vh] w-auto object-contain"
            />
          </div>
        )}
      </ModalShell>

      {/* Safe Delete Confirmation */}
      <ModalShell
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget && deleteTarget.usedIn.length > 0
            ? 'Image is currently in use'
            : 'Delete image permanently?'
        }
        kicker="Confirm Deletion"
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="flex flex-col gap-4">
            {deleteTarget.usedIn.length > 0 ? (
              <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 flex flex-col gap-2 text-[13px]">
                <div className="flex items-center gap-2 font-semibold studio-warning-text">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Active references detected</span>
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  <strong>{deleteTarget.name}</strong> is currently used in:
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-light-on-surface dark:text-dark-on-surface">
                  {deleteTarget.usedIn.map((loc) => (
                    <li key={loc}>{loc}</li>
                  ))}
                </ul>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                  Deleting it will safely clear those slots so public pages never show broken images.
                </p>
              </div>
            ) : (
              <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Remove <strong>{deleteTarget.name}</strong> from the Central Media Library? This action cannot be undone.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-electric text-on-electric font-label text-[13px] font-semibold cursor-pointer"
              >
                {deleteTarget.usedIn.length > 0
                  ? 'Detach & Delete'
                  : 'Delete Image'}
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
