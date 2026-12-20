import { useMemo, useState } from 'react';
import { Check, Search, Upload } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { formatBytes, withCacheBust } from '../../lib/mediaValidation';
import type { MediaAsset, MediaCategory, MediaSlotKey } from '../../types/studio';
import { ModalShell } from '../Modals';
import { StudioImage } from '../StudioImage';
import { MediaUploadCropModal } from './MediaUploadCropModal';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  selectedAssetId?: string | null;
  defaultCategory?: Exclude<MediaCategory, 'all'>;
  recommendedAspect?: string;
  assignSlotKey?: MediaSlotKey;
  onSelect: (asset: MediaAsset) => void;
}

export function MediaPickerModal({
  open,
  onClose,
  title = 'Choose Image from Library',
  selectedAssetId,
  defaultCategory = 'decorative',
  recommendedAspect,
  assignSlotKey,
  onSelect,
}: MediaPickerModalProps) {
  const { state, uploadMediaAsset } = useStudio();
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.media.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.filename.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [state.media, search]);

  return (
    <>
      <ModalShell
        open={open && !uploadOpen}
        onClose={onClose}
        title={title}
        kicker={
          recommendedAspect
            ? `Recommended aspect ratio ${recommendedAspect}`
            : 'Central Media Library'
        }
        maxWidthClass="max-w-4xl"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search library assets..."
                className="w-full rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-4 py-2 font-body text-[14px] focus:outline-none focus:border-light-on-surface dark:focus:border-electric"
              />
            </div>

            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-electric text-on-electric px-5 py-2 font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Upload New Image</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 max-h-[52vh] overflow-y-auto pr-1">
            {filtered.map((asset) => {
              const selected = asset.id === selectedAssetId;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset);
                    onClose();
                  }}
                  className={`group text-left rounded-xl overflow-hidden border transition-colors cursor-pointer flex flex-col ${
                    selected
                      ? 'border-electric ring-1 ring-electric bg-light-surface-container dark:bg-dark-surface-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-electric bg-light-surface-container-low dark:bg-dark-surface-container-low'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E0E11]">
                    <StudioImage
                      src={withCacheBust(asset.path, asset.version)}
                      alt={asset.alt || asset.name}
                      className="w-full h-full object-cover"
                      fallbackLabel={asset.name}
                    />
                    {selected && (
                      <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-electric text-on-electric flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex flex-col gap-0.5">
                    <span className="font-title text-[12px] font-semibold truncate">
                      {asset.name}
                    </span>
                    <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums truncate">
                      {asset.aspect} · {formatBytes(asset.fileSize)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </ModalShell>

      <MediaUploadCropModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        mode="upload"
        defaultCategory={defaultCategory}
        defaultAspect={recommendedAspect}
        assignSlotKey={assignSlotKey}
        onComplete={async (payload) => {
          const res = await uploadMediaAsset(payload);
          if (res.ok && res.asset) {
            onSelect(res.asset);
            onClose();
          }
          return res;
        }}
      />
    </>
  );
}
