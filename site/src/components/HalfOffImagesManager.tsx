'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  PoolImage,
  fetchPoolState,
  saveExtraPool,
  fetchExtraPool,
  deletePoolImage,
  setPoolOverride,
} from '@/lib/services/waitingListService';

const BUCKET = 'half-off-images';
const CROP_SIZE = 240;
const OUTPUT_SIZE = 400;

interface HalfOffImagesManagerProps {
  onBack: () => void;
}

type Mode = 'list' | 'crop';

// null = adding a brand new image; number = re-cropping the pool image at that index
type CropTarget = number | null;

export default function HalfOffImagesManager({ onBack }: HalfOffImagesManagerProps) {
  const [images, setImages] = useState<PoolImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('list');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [cropTarget, setCropTarget] = useState<CropTarget>(null);

  // Cropper state
  const [src, setSrc] = useState<string | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const originalFileRef = useRef<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setImages(await fetchPoolState());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const baseScale = imgEl ? CROP_SIZE / Math.min(imgEl.naturalWidth, imgEl.naturalHeight) : 1;
  const scale = baseScale * zoom;

  const clampOffset = useCallback(
    (x: number, y: number, z: number) => {
      if (!imgEl) return { x, y };
      const s = (CROP_SIZE / Math.min(imgEl.naturalWidth, imgEl.naturalHeight)) * z;
      // Free positioning: allow dragging until the image edge reaches the circle's center line,
      // so any part of the image can be brought into the circle.
      const maxX = (imgEl.naturalWidth * s) / 2;
      const maxY = (imgEl.naturalHeight * s) / 2;
      return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
    },
    [imgEl],
  );

  const openCropper = useCallback((url: string, target: CropTarget, crossOrigin: boolean) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImgEl(img);
      setSrc(url);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setCropTarget(target);
      setMode('crop');
    };
    img.onerror = () => setError('Could not load that image.');
    img.src = url;
  }, []);

  const loadFileForCrop = useCallback(
    (file: File, target: CropTarget) => {
      if (!file.type.startsWith('image/')) {
        setError('Please choose an image file.');
        return;
      }
      setError('');
      originalFileRef.current = file;
      const reader = new FileReader();
      reader.onload = () => openCropper(reader.result as string, target, false);
      reader.readAsDataURL(file);
    },
    [openCropper],
  );

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) loadFileForCrop(file, null);
  };

  // Paste an image from the clipboard (Ctrl/Cmd+V) while the list is showing
  useEffect(() => {
    if (mode !== 'list') return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            loadFileForCrop(file, null);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [mode, loadFileForCrop]);

  const pasteFromButton = async () => {
    setError('');
    try {
      if (!navigator.clipboard?.read) {
        setError('Your browser blocks button paste. Press Ctrl+V (or Cmd+V) instead.');
        return;
      }
      const clipItems = await navigator.clipboard.read();
      for (const item of clipItems) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) {
          let blob = await item.getType(type);
          loadFileForCrop(new File([blob], 'pasted.png', { type }), null);
          return;
        }
      }
      setError('No image found on your clipboard.');
    } catch {
      setError('Could not read the clipboard. Press Ctrl+V (or Cmd+V) instead.');
    }
  };

  const startRecrop = (img: PoolImage) => {
    setError('');
    originalFileRef.current = null;
    openCropper(img.url, img.index, true);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    setOffset(clampOffset(d.ox + (e.clientX - d.startX), d.oy + (e.clientY - d.startY), zoom));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const handleZoom = (z: number) => {
    setZoom(z);
    setOffset((o) => clampOffset(o.x, o.y, z));
  };

  const cancelCrop = () => {
    setMode('list');
    setSrc(null);
    setImgEl(null);
    setCropTarget(null);
    originalFileRef.current = null;
    setError('');
  };

  const saveCrop = async () => {
    if (!imgEl) return;
    setSaving(true);
    setError('');
    try {
      let blob: Blob | null = null;
      const original = originalFileRef.current;
      const isGif = !!original && original.type === 'image/gif';
      if (isGif && original) {
        // Upload the original GIF untouched so it keeps animating; the circle is applied via CSS
        blob = original;
      } else {
        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not supported');
        const ratio = OUTPUT_SIZE / CROP_SIZE;
        ctx.beginPath();
        ctx.arc(OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, OUTPUT_SIZE / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        const w = imgEl.naturalWidth * scale * ratio;
        const h = imgEl.naturalHeight * scale * ratio;
        const x = OUTPUT_SIZE / 2 + offset.x * ratio - w / 2;
        const y = OUTPUT_SIZE / 2 + offset.y * ratio - h / 2;
        ctx.drawImage(imgEl, x, y, w, h);

        blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      }
      if (!blob) throw new Error('Could not export the cropped image (the source may block editing).');

      const supabase = createClient();
      const ext = isGif ? 'gif' : 'png';
      const contentType = isGif ? 'image/gif' : 'image/png';
      const path = `pool-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType, cacheControl: '31536000' });
      if (upErr) throw new Error(upErr.message);

      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);

      if (cropTarget === null) {
        const extra = (await fetchExtraPool()) ?? [];
        const ok = await saveExtraPool([...extra, pub.publicUrl]);
        if (!ok) throw new Error('Image uploaded but the pool could not be saved.');
      } else {
        const ok = await setPoolOverride(cropTarget, pub.publicUrl);
        if (!ok) throw new Error('Image uploaded but the crop could not be saved.');
      }
      await load();
      cancelCrop();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. If this image will not crop, try adding it as a new image instead.',
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (img: PoolImage) => {
    setError('');
    if (!window.confirm('Delete this image permanently? This cannot be undone.')) return;
    const ok = await deletePoolImage(img.index);
    if (!ok) {
      setError('Could not delete that image.');
      return;
    }
    await load();
  };

  if (mode === 'crop' && src && imgEl) {
    const w = imgEl.naturalWidth * scale;
    const h = imgEl.naturalHeight * scale;
    return (
      <div className="p-3 flex flex-col gap-3 items-center">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide self-start">
          {cropTarget === null ? 'New image: drag to position, slide to zoom:' : 'Re-crop: drag to position, slide to zoom:'}
        </p>
        <div
          className="relative overflow-hidden rounded-full bg-gray-200 border-2 border-purple-500 touch-none cursor-grab active:cursor-grabbing"
          style={{ width: CROP_SIZE, height: CROP_SIZE }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Image being cropped into a circle"
            draggable={false}
            className="absolute max-w-none select-none pointer-events-none"
            style={{
              width: w,
              height: h,
              left: CROP_SIZE / 2 + offset.x - w / 2,
              top: CROP_SIZE / 2 + offset.y - h / 2,
            }}
          />
        </div>
        <input
          type="range"
          min={0.3}
          max={4}
          step={0.01}
          value={zoom}
          onChange={(e) => handleZoom(Number(e.target.value))}
          className="w-full accent-purple-600"
          aria-label="Zoom"
        />
        {error && <p className="text-xs text-red-500 self-start">{error}</p>}
        <div className="flex gap-2 w-full">
          <button
            disabled={saving}
            onClick={saveCrop}
            className="flex-1 text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : cropTarget === null ? 'Save to pool' : 'Save crop'}
          </button>
          <button
            disabled={saving}
            onClick={cancelCrop}
            className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const renderGrid = (list: PoolImage[]) => (
    <div className="grid grid-cols-4 gap-2">
      {list.map((img) => (
        <div key={img.index} className="flex flex-col items-center gap-1">
          <div className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={`Half off pool image ${img.index + 1}`}
              className="w-full aspect-square rounded-full object-cover border border-gray-200 bg-white"
            />
            <button
              onClick={() => deleteImage(img)}
              aria-label="Delete this image"
              className="absolute -top-1 -right-1 w-5 h-5 text-xs font-bold text-white rounded-full leading-none bg-red-500 hover:bg-red-600"
            >
              ×
            </button>
          </div>
          <button
            onClick={() => startRecrop(img)}
            className="text-[10px] font-semibold text-purple-600 hover:text-purple-800"
          >
            Crop
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="p-3 flex flex-col gap-3">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        Half off images ({images.length}):
      </p>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <div className="flex gap-2">
        <button
          onClick={pasteFromButton}
          className="flex-1 text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700 transition-colors"
        >
          Paste image
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 text-sm font-bold bg-white text-purple-600 border border-purple-300 rounded-lg px-3 py-2 hover:bg-purple-50 transition-colors"
        >
          Upload file
        </button>
      </div>
      <p className="text-[11px] text-gray-400">
        Tip: copy an image, then press Ctrl+V (Cmd+V) here to paste it in and crop it. × permanently deletes an image.
      </p>
      {error && <p className="text-xs text-red-500">{error}</p>}
      {loading && <p className="text-xs text-gray-400 italic">Loading...</p>}

      <div className="max-h-72 overflow-y-auto">{renderGrid(images)}</div>
      <button className="text-xs text-gray-400 hover:text-gray-600 mt-1 self-start" onClick={onBack}>Back</button>
    </div>
  );
}
