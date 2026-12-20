import { useState } from 'react';
import {
  Eye,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { formatBytes, withCacheBust } from '../../lib/mediaValidation';
import type {
  MediaAsset,
  MediaCategory,
  MediaPageGroup,
  MediaSlot,
} from '../../types/studio';
import { ModalShell } from '../Modals';
import { StudioImage } from '../StudioImage';
import { MediaPickerModal } from './MediaPickerModal';
import { MediaUploadCropModal } from './MediaUploadCropModal';

const PAGE_TABS: { id: MediaPageGroup; label: string; category: Exclude<MediaCategory, 'all'> }[] = [
  { id: 'home', label: 'Home', category: 'hero' },
  { id: 'about', label: 'About', category: 'about' },
  { id: 'discover', label: 'Discover', category: 'discover' },
  { id: 'tools', label: 'Tools', category: 'tools' },
  { id: 'projects', label: 'Projects', category: 'projects' },
  { id: 'resources', label: 'Resources', category: 'resources' },
  { id: 'updates', label: 'Updates', category: 'updates' },
  { id: 'contact', label: 'Contact', category: 'contact' },
  { id: 'footer', label: 'Footer & Branding', category: 'branding' },
];

export function PageMediaManagerPanel({
  onToast,
}: {
  onToast: (msg: string) => void;
}) {
  const {
    state,
    updateHero,
    assignMediaSlot,
    uploadMediaAsset,
    replaceMediaAsset,
    resolveAsset,
    updateProject,
    updateAnnouncement,
    navigate,
  } = useStudio();

  const [activePage, setActivePage] = useState<MediaPageGroup>('home');
  const [pickingSlot, setPickingSlot] = useState<MediaSlot | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<MediaSlot | null>(null);
  const [replacingAsset, setReplacingAsset] = useState<MediaAsset | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const [pickingEntity, setPickingEntity] = useState<{
    type: 'project' | 'announcement';
    id: string;
    title: string;
    currentAssetId?: string | null;
  } | null>(null);

  const visibleSlots = state.mediaSlots.filter((slot) => {
    if (activePage === 'footer') {
      return slot.pageGroup === 'footer' || slot.pageGroup === 'branding';
    }
    return slot.pageGroup === activePage;
  });

  const activeTabMeta =
    PAGE_TABS.find((t) => t.id === activePage) ?? PAGE_TABS[0];

  return (
    <div className="flex flex-col gap-6 animate-studio-enter">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h1 className="font-headline font-semibold text-[28px] sm:text-[32px]">
            Page-Wise Media &amp; Content
          </h1>
          <p className="font-body text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Inspect and replace every image slot organized by public website page.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (activePage === 'tools') navigate({ view: 'tools' });
            else if (activePage === 'projects')
              navigate({ view: 'home', section: 'projects' });
            else if (activePage === 'about')
              navigate({ view: 'home', section: 'about' });
            else if (activePage === 'discover')
              navigate({ view: 'home', section: 'ecosystem' });
            else if (activePage === 'updates' || activePage === 'resources')
              navigate({ view: 'home', section: 'updates' });
            else if (activePage === 'contact')
              navigate({ view: 'home', section: 'contact' });
            else navigate({ view: 'home' });
          }}
          className="self-start sm:self-auto px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold hover:border-light-on-surface dark:hover:border-electric transition-colors cursor-pointer"
        >
          View Live {activeTabMeta.label} →
        </button>
      </header>

      {/* Page Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {PAGE_TABS.map((tab) => {
          const active = tab.id === activePage;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActivePage(tab.id)}
              className={`px-4 py-2 rounded-full font-label text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-electric text-on-electric'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-on-surface dark:hover:border-electric'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Associated Page Text Fields */}
      {activePage === 'home' && (
        <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Hero Kicker</span>
            <input
              type="text"
              value={state.hero.kicker}
              onChange={(e) => updateHero({ kicker: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Hero Italic Accent Word</span>
            <input
              type="text"
              value={state.hero.italicWord}
              onChange={(e) => updateHero({ italicWord: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
          <label className="md:col-span-2 flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Hero Subtitle</span>
            <textarea
              rows={2}
              value={state.hero.subtitle}
              onChange={(e) => updateHero({ subtitle: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
        </section>
      )}

      {activePage === 'about' && (
        <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Editorial Quote</span>
            <textarea
              rows={2}
              value={state.hero.aboutQuote}
              onChange={(e) => updateHero({ aboutQuote: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">About Body Copy</span>
            <textarea
              rows={3}
              value={state.hero.aboutBody}
              onChange={(e) => updateHero({ aboutBody: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
        </section>
      )}

      {activePage === 'footer' && (
        <section className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Footer Tagline</span>
            <input
              type="text"
              value={state.hero.footerTagline}
              onChange={(e) => updateHero({ footerTagline: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] font-semibold">Copyright Notice</span>
            <input
              type="text"
              value={state.hero.copyrightText}
              onChange={(e) => updateHero({ copyrightText: e.target.value })}
              className="rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2 text-[14px] focus:outline-none"
            />
          </label>
        </section>
      )}

      {/* Visual Slots for Selected Page */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleSlots.map((slot) => {
          const asset = resolveAsset(slot.assetId);
          return (
            <article
              key={slot.slotKey}
              className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] studio-accent-text">
                    {slot.slotKey}
                  </span>
                  <h2 className="font-headline text-[18px] font-semibold mt-0.5">
                    {slot.label}
                  </h2>
                  <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    {slot.description}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                  {slot.recommendedAspect}
                </span>
              </div>

              <div className="relative rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-[#0E0E11] aspect-video flex items-center justify-center">
                {asset ? (
                  <StudioImage
                    src={withCacheBust(asset.path, asset.version)}
                    alt={asset.alt || slot.label}
                    className={`w-full h-full ${
                      slot.recommendedAspect === '1:1' ? 'object-contain p-6' : 'object-cover'
                    }`}
                    fallbackLabel={asset.name}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-silver p-6 text-center">
                    <ImageIcon className="w-7 h-7 opacity-40" strokeWidth={1.5} />
                    <span className="font-body text-[12px]">
                      No image assigned (uses default architectural layout)
                    </span>
                  </div>
                )}
              </div>

              {asset && (
                <div className="flex items-center justify-between text-[12px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  <span className="truncate pr-2">{asset.filename}</span>
                  <span className="shrink-0">
                    {formatBytes(asset.fileSize)} · v{asset.version}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPickingSlot(slot)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-electric text-on-electric px-4 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{asset ? 'Change Image' : 'Assign Image'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadingSlot(slot)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload New</span>
                </button>

                {asset && (
                  <>
                    <button
                      type="button"
                      onClick={() => setReplacingAsset(asset)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold hover:border-light-on-surface dark:hover:border-electric cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await assignMediaSlot(slot.slotKey, null);
                        if (res.ok) onToast(`Cleared "${slot.label}".`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3 py-1.5 font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-warning hover:text-warning cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Individual Project Covers inside Projects Tab */}
      {activePage === 'projects' && (
        <section className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-[20px] font-semibold">
            Individual Project Cover Images
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {state.projects.map((proj) => {
              const asset = resolveAsset(proj.coverAssetId);
              return (
                <article
                  key={proj.id}
                  className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-title text-[16px] font-semibold">
                      {proj.title}
                    </h3>
                    <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {proj.status}
                    </span>
                  </div>
                  <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant aspect-video bg-[#0E0E11]">
                    <StudioImage
                      src={
                        asset
                          ? withCacheBust(asset.path, asset.version)
                          : proj.imageUrl
                      }
                      alt={proj.imageAlt}
                      className="w-full h-full object-cover"
                      fallbackLabel={proj.title}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPickingEntity({
                          type: 'project',
                          id: proj.id,
                          title: proj.title,
                          currentAssetId: proj.coverAssetId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-electric text-on-electric px-4 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Change Cover</span>
                    </button>
                    {asset && (
                      <button
                        type="button"
                        onClick={() => setReplacingAsset(asset)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Replace Asset</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Announcement Covers inside Updates Tab */}
      {activePage === 'updates' && (
        <section className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
          <h2 className="font-headline text-[20px] font-semibold">
            Announcement Cover Images
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {state.announcements.map((ann) => {
              const asset = resolveAsset(ann.coverAssetId);
              return (
                <article
                  key={ann.id}
                  className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3"
                >
                  <h3 className="font-title text-[15px] font-semibold">
                    {ann.title}
                  </h3>
                  <div className="rounded-lg overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant aspect-video bg-[#0E0E11] flex items-center justify-center">
                    {asset ? (
                      <StudioImage
                        src={withCacheBust(asset.path, asset.version)}
                        alt={asset.alt || ann.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-body text-[12px] text-muted-silver">
                        No cover image attached
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPickingEntity({
                          type: 'announcement',
                          id: ann.id,
                          title: ann.title,
                          currentAssetId: ann.coverAssetId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-electric text-on-electric px-4 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                    >
                      <span>{asset ? 'Change Image' : 'Attach Image'}</span>
                    </button>
                    {asset && (
                      <button
                        type="button"
                        onClick={() => {
                          updateAnnouncement(ann.id, { coverAssetId: null });
                          onToast('Removed announcement cover image.');
                        }}
                        className="rounded-full border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-[12px] font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Slot Picker */}
      <MediaPickerModal
        open={Boolean(pickingSlot)}
        onClose={() => setPickingSlot(null)}
        title={`Select image for ${pickingSlot?.label ?? ''}`}
        selectedAssetId={pickingSlot?.assetId}
        defaultCategory={activeTabMeta.category}
        recommendedAspect={pickingSlot?.recommendedAspect}
        assignSlotKey={pickingSlot?.slotKey}
        onSelect={async (asset) => {
          if (!pickingSlot) return;
          const res = await assignMediaSlot(pickingSlot.slotKey, asset.id);
          if (res.ok) {
            onToast(`Assigned "${asset.name}" to ${pickingSlot.label}.`);
          }
        }}
      />

      {/* Entity Cover Picker (Project / Announcement) */}
      <MediaPickerModal
        open={Boolean(pickingEntity)}
        onClose={() => setPickingEntity(null)}
        title={`Select cover for ${pickingEntity?.title ?? ''}`}
        selectedAssetId={pickingEntity?.currentAssetId}
        defaultCategory={
          pickingEntity?.type === 'project' ? 'projects' : 'updates'
        }
        recommendedAspect="16:9"
        onSelect={(asset) => {
          if (!pickingEntity) return;
          if (pickingEntity.type === 'project') {
            updateProject(pickingEntity.id, {
              coverAssetId: asset.id,
              imageUrl: withCacheBust(asset.path, asset.version),
              imageAlt: asset.alt || pickingEntity.title,
            });
          } else {
            updateAnnouncement(pickingEntity.id, { coverAssetId: asset.id });
          }
          onToast(`Updated cover image for "${pickingEntity.title}".`);
        }}
      />

      {/* Direct Upload to Slot */}
      <MediaUploadCropModal
        open={Boolean(uploadingSlot)}
        onClose={() => setUploadingSlot(null)}
        mode="upload"
        defaultCategory={activeTabMeta.category}
        defaultAspect={uploadingSlot?.recommendedAspect}
        assignSlotKey={uploadingSlot?.slotKey}
        onComplete={async (payload) => {
          const res = await uploadMediaAsset(payload);
          if (res.ok && uploadingSlot) {
            onToast(`Uploaded & assigned to "${uploadingSlot.label}".`);
          }
          return res;
        }}
      />

      {/* Replace Asset */}
      <MediaUploadCropModal
        open={Boolean(replacingAsset)}
        onClose={() => setReplacingAsset(null)}
        mode="replace"
        replacingAsset={replacingAsset}
        onComplete={async (payload) => {
          if (!replacingAsset) return { ok: false, error: 'Missing asset.' };
          const res = await replaceMediaAsset(replacingAsset.id, payload);
          if (res.ok) {
            onToast(`Replaced "${replacingAsset.name}" across all active slots.`);
          }
          return res;
        }}
      />

      {/* Full Preview */}
      <ModalShell
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.name ?? ''}
        kicker={previewAsset?.filename}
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
    </div>
  );
}
