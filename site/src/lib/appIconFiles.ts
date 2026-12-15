'use client';

// Draws a theme's app icon and stores it (see appIcon).

import { createClient } from '@/lib/supabase/client';
import { ICON_RANGES, ICON_SIZES, IconLook } from '@/lib/appIcon';

const BUCKET = 'half-off-images';
const FOLDER = 'theme-icons';

function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  return img.decode().then(() => img);
}

const POINTS = [[32, 4], [56.249, 18], [56.249, 46], [32, 60], [7.751, 46], [7.751, 18]];

/** Draws the icon, the same way the built-in icons are drawn. */
export async function drawIcon(look: IconLook, size: number): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  if (look.picture) {
    const img = await loadImage(look.picture);
    const zoom = (look.zoom ?? ICON_RANGES.zoom.default) / 100;
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight) * zoom;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.fillStyle = look.bg;
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return canvas;
  }
  if (look.bg2) {
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, look.bg);
    g.addColorStop(1, look.bg2);
    ctx.fillStyle = g;
  } else ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, size, size);

  // The hexagon from the logo, in a 64×64 box around the middle
  const glyph = (size * (look.size ?? ICON_RANGES.size.default)) / 100;
  const k = glyph / 64;
  const lift = look.label ? size * 0.05 : 0;
  const hexagon = (dx: number, dy: number) => {
    ctx.save();
    ctx.translate(size / 2 + dx, size / 2 - lift + dy);
    ctx.rotate(((look.rotate ?? 0) * Math.PI) / 180);
    ctx.beginPath();
    POINTS.forEach(([x, y], i) => (i ? ctx.lineTo((x - 32) * k, (y - 32) * k) : ctx.moveTo((x - 32) * k, (y - 32) * k)));
    ctx.closePath();
    ctx.restore();
  };
  const paint = (a: string, b?: string) => {
    if (!b) return a;
    const g = ctx.createLinearGradient(size / 2 - glyph / 2, size / 2 - glyph / 2, size / 2 + glyph / 2, size / 2 + glyph / 2);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  ctx.lineWidth = (look.thickness ?? ICON_RANGES.thickness.default) * k;
  ctx.lineJoin = 'round';
  if (look.shadow) {
    hexagon(size * 0.04, size * 0.03);
    ctx.strokeStyle = look.shadow;
    ctx.stroke();
  }
  hexagon(0, 0);
  if (look.fill === 'solid') {
    ctx.fillStyle = look.fillColor ?? look.color;
    ctx.fill();
  } else if (look.fill === 'glass') {
    const g = ctx.createLinearGradient(size / 2 - glyph / 2, size / 2 - glyph / 2, size / 2 + glyph / 2, size / 2 + glyph / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.7)');
    g.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.strokeStyle = paint(look.color, look.color2);
  ctx.stroke();

  if (look.label) {
    const px = Math.round(size * 0.17);
    ctx.font = `900 ${px}px ${look.font ? `"${look.font}", ` : ''}system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = size * 0.86;
    if (look.labelBg) {
      const w = ctx.measureText(look.label).width + px * 0.5;
      ctx.fillStyle = look.labelBg;
      ctx.fillRect(size / 2 - w / 2, y - px * 0.62, w, px * 1.24);
    }
    ctx.fillStyle = look.labelColor ?? look.color;
    ctx.fillText(look.label, size / 2, y, size * 0.9);
  }
  return canvas;
}

export async function iconPreview(look: IconLook): Promise<string> {
  return (await drawIcon(look, 180)).toDataURL('image/png');
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the icon'))), 'image/png'));
}

/** Same look, same name: saving a theme again doesn't store copies. */
function lookId(look: IconLook): string {
  let h = 0;
  for (const ch of JSON.stringify(look)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

async function upload(path: string, blob: Blob): Promise<string> {
  const supabase = createClient();
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/png', cacheControl: '31536000', upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Admin only. Draws every size and stores them; returns their addresses. */
export async function saveIconFiles(look: IconLook): Promise<Record<string, string>> {
  const id = lookId(look);
  const urls: Record<string, string> = {};
  for (const size of ICON_SIZES) {
    urls[size] = await upload(`${FOLDER}/${id}-${size}.png`, await toBlob(await drawIcon(look, size)));
  }
  return urls;
}

/** Admin only. Stores a picture for an icon, cut to a square. */
export async function savePicture(file: Blob): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = await loadImage(src);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    canvas.getContext('2d')!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 512, 512);
    return await upload(`${FOLDER}/picture-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`, await toBlob(canvas));
  } finally {
    URL.revokeObjectURL(src);
  }
}
