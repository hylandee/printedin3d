'use client';

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Reads a picture as a data URL, scaled down so it loads quickly. Product
 * pictures are saved inside the product list that every visitor downloads, so
 * their size matters. Moving GIFs, and anything that wouldn't get smaller, are
 * kept as they are. */
export async function shrinkImage(file: Blob, maxSide = 640): Promise<string> {
  const original = await readAsDataUrl(file);
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return original;
  try {
    const img = new Image();
    img.src = original;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return original;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // WebP keeps see-through backgrounds. Browsers that can't write it give a PNG.
    const small = canvas.toDataURL('image/webp', 0.85);
    return small.length < original.length ? small : original;
  } catch {
    return original;
  }
}
