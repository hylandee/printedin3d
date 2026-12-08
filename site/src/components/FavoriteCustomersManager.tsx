'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { containsNaughtyWord } from '@/lib/supabase/client';
import { favoriteCustomerService, FavoriteCustomer } from '@/lib/services/favoriteCustomerService';

const DISCOUNT_STEPS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const CROP_SIZE = 240;
const OUTPUT_SIZE = 400;

// 'new' = image for the add form; otherwise the id of the favorite being changed
type CropTarget = 'new' | string;

export default function FavoriteCustomersManager() {
  const [favorites, setFavorites] = useState<FavoriteCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [percent, setPercent] = useState(10);
  const [newImageUrl, setNewImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Cropper state
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cropSaving, setCropSaving] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingTargetRef = useRef<CropTarget>('new');
  const originalFileRef = useRef<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFavorites(await favoriteCustomerService.getAll());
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
      const maxX = (imgEl.naturalWidth * s) / 2;
      const maxY = (imgEl.naturalHeight * s) / 2;
      return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
    },
    [imgEl],
  );

  const loadFileForCrop = useCallback((file: File, target: CropTarget) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    setError('');
    originalFileRef.current = file;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        setImgEl(img);
        setSrc(url);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setCropTarget(target);
      };
      img.onerror = () => setError('Could not load that image.');
      img.src = url;
    };
    reader.readAsDataURL(file);
  }, []);

  const chooseFile = (target: CropTarget) => {
    pendingTargetRef.current = target;
    fileRef.current?.click();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) loadFileForCrop(file, pendingTargetRef.current);
  };

  const cancelCrop = () => {
    setCropTarget(null);
    setSrc(null);
    setImgEl(null);
    originalFileRef.current = null;
    setError('');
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

  const saveCrop = async () => {
    if (!imgEl || !cropTarget) return;
    setCropSaving(true);
    setError('');
    try {
      let blob: Blob | null = null;
      const original = originalFileRef.current;
      if (original && original.type === 'image/gif') {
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
      if (!blob) throw new Error('Could not export the cropped image.');

      const { url, error: upErr } = await favoriteCustomerService.uploadImage(blob);
      if (upErr || !url) throw new Error(upErr ?? 'Upload failed.');

      if (cropTarget === 'new') {
        setNewImageUrl(url);
      } else {
        const ok = await favoriteCustomerService.updateImage(cropTarget, url);
        if (!ok) throw new Error('Image uploaded but could not be saved to that favorite.');
        setFavorites((prev) => prev.map((f) => (f.id === cropTarget ? { ...f, imageUrl: url } : f)));
      }
      cancelCrop();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong saving that image.');
    } finally {
      setCropSaving(false);
    }
  };

  const handleAdd = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (containsNaughtyWord(trimmed)) {
      setError('That name is not allowed.');
      return;
    }
    setSaving(true);
    setError('');
    const result = await favoriteCustomerService.add(trimmed, percent, newImageUrl);
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setName('');
    setNewImageUrl(null);
    await load();
  };

  const handleChange = async (fav: FavoriteCustomer, next: number) => {
    setError('');
    setFavorites((prev) => prev.map((f) => (f.id === fav.id ? { ...f, discountPercent: next } : f)));
    const ok = await favoriteCustomerService.updateDiscount(fav.id, next);
    if (!ok) {
      setError('Could not update that discount.');
      await load();
    }
  };

  const handleRemoveImage = async (fav: FavoriteCustomer) => {
    setError('');
    setFavorites((prev) => prev.map((f) => (f.id === fav.id ? { ...f, imageUrl: null } : f)));
    const ok = await favoriteCustomerService.updateImage(fav.id, null);
    if (!ok) {
      setError('Could not remove that image.');
      await load();
    }
  };

  const handleRemove = async (fav: FavoriteCustomer) => {
    setError('');
    const ok = await favoriteCustomerService.remove(fav.id);
    if (!ok) {
      setError('Could not remove that favorite.');
      return;
    }
    await load();
  };

  if (cropTarget && src && imgEl) {
    const w = imgEl.naturalWidth * scale;
    const h = imgEl.naturalHeight * scale;
    return (
      <div className="p-3 flex flex-col gap-3 items-center">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide self-start">
          Drag to position, slide to zoom:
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
            type="button"
            disabled={cropSaving}
            onClick={saveCrop}
            className="flex-1 text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            {cropSaving ? 'Saving...' : 'Save image'}
          </button>
          <button
            type="button"
            disabled={cropSaving}
            onClick={cancelCrop}
            className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 flex flex-col gap-3">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <p className="text-sm font-semibold text-gray-600">
        Favorite customers get a star on the waiting list, a discount, and their own uploaded image on every order when they order with this exact name:
      </p>

      <div className="flex flex-col gap-2 bg-white border border-gray-200 rounded-lg p-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Customer name"
          maxLength={40}
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400"
        />
        <div className="flex items-center gap-2">
          <label htmlFor="fav-discount" className="text-sm text-gray-600">Discount:</label>
          <select
            id="fav-discount"
            value={percent}
            onChange={(e) => setPercent(parseInt(e.target.value, 10))}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-base bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
          >
            {DISCOUNT_STEPS.map((p) => (
              <option key={p} value={p}>{p}% off</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Image:</span>
          {newImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={newImageUrl} alt="Uploaded image for this favorite" className="w-10 h-10 rounded-full object-cover border border-gray-200" />
          ) : (
            <span className="text-xs text-gray-400">None</span>
          )}
          <button
            type="button"
            onClick={() => chooseFile('new')}
            className="ml-auto text-sm font-semibold text-purple-600 hover:text-purple-800"
          >
            {newImageUrl ? 'Change file' : 'Upload file'}
          </button>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={saving || !name.trim()}
          className="w-full bg-purple-600 text-white rounded-lg py-3 text-base font-bold hover:bg-purple-700 transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving…' : '★ Add favorite'}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : favorites.length === 0 ? (
        <p className="text-sm text-gray-500">No favorite customers yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {favorites.map((fav) => (
            <div key={fav.id} className="flex flex-col gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-yellow-500" aria-hidden="true">★</span>
                <span className="flex-1 min-w-0 text-base text-gray-800 break-words">{fav.name}</span>
                <select
                  aria-label={`Discount for ${fav.name}`}
                  value={fav.discountPercent}
                  onChange={(e) => handleChange(fav, parseInt(e.target.value, 10))}
                  className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white"
                >
                  {[0, ...DISCOUNT_STEPS].map((p) => (
                    <option key={p} value={p}>{p}%</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleRemove(fav)}
                  className="text-sm text-red-600 hover:text-red-700 font-medium px-2"
                  aria-label={`Remove ${fav.name}`}
                >
                  Remove
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Image:</span>
                {fav.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fav.imageUrl} alt={`Uploaded image for ${fav.name}`} className="w-9 h-9 rounded-full object-cover border border-gray-200" />
                ) : (
                  <span className="text-xs text-gray-400">None</span>
                )}
                <div className="ml-auto flex items-center gap-3">
                  {fav.imageUrl && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(fav)}
                      className="text-xs text-gray-500 hover:text-gray-700 underline"
                    >
                      Remove image
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => chooseFile(fav.id)}
                    className="text-xs font-semibold text-purple-600 hover:text-purple-800"
                  >
                    {fav.imageUrl ? 'Change file' : 'Upload file'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
