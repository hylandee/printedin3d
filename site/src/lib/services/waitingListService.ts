'use client';

import { createClient } from '@/lib/supabase/client';
import { colorLook, storedHex } from '@/lib/colors';

export interface WaitlistEntry {
  id: string;
  name: string;
  product: string;
  avatarColor: string;
  colorName: string;
  colorHex: string;
  colorName2?: string;
  colorHex2?: string;
  joinedAt: string;
  expiresAt: string;
  orderReady: boolean;
  avatarPicture?: string | null;
  favoritePicture?: boolean;
}

/** A deleted waiting_list row, untouched. */
export type RemovedOrder = Record<string, unknown> & { id: string };

export const AVATAR_PICTURES = [
  '/assets/images/image-1794616892277.png',
  '/assets/images/image-1794616922911.png',
  '/assets/images/image-1794616960729.png',
  '/assets/images/image-1794617001456.png',
  '/assets/images/image-1794617066016.png',
  '/assets/images/image-1794625581739.png',
  '/assets/images/image-1794625984383.png',
  '/assets/images/image-1794626113985.png',
  '/assets/images/image-1794626269434.png',
  '/assets/images/image-1794626341885.png',
  '/assets/images/image-1794698820870.png',
  '/assets/images/image-1794698849347.png',
  '/assets/images/image-1794698971532.png',
  '/assets/images/image-1794699022795.png',
  '/assets/images/image-1794699046772.png',
  '/assets/images/image-1794700063430.png',
  '/assets/images/image-1794700095099.png',
  '/assets/images/image-1794700110705.png',
  '/assets/images/image-1794700117110.png',
  '/assets/images/image-1794700136098.png',
  '/assets/images/image-1794700286515.png',
  '/assets/images/image-1794700460600.png',
  '/assets/images/image-1794700476851.png',
  '/assets/images/image-1794700491024.png',
  '/assets/images/image-1794700526023.png',
  '/assets/images/image-1794700590644.png',
  '/assets/images/image-1794700625450.png',
  '/assets/images/image-1794700642587.png',
  '/assets/images/image-1794700721949.png',
  '/assets/images/image-1794700745672.png',
];

const PIC_PREFIX = 'pic:';
// Favorite customers' chosen image: shows the picture but is NOT a random half off order.
const FAV_PIC_PREFIX = 'fav:';

// Extra pool images added from the secret menu (stored in Supabase), appended after the built-in pictures
// so existing order indices never shift.
let extraPoolCache: string[] = [];
// Per-position replacement images (cropped versions) and hidden (deleted) positions.
let overridesCache: Record<number, string> = {};
let hiddenCache: number[] = [];
// Permanently deleted positions. Indices are kept (so past orders' pic:<index> never shift
// onto a different image), but these entries never appear in the pool or the manager.
let deletedCache: number[] = [];

function getFullPool(): string[] {
  const base = [...AVATAR_PICTURES, ...extraPoolCache];
  return base.map((url, i) => overridesCache[i] ?? url);
}

export interface PoolImage {
  index: number;
  url: string;
  original: string;
  builtIn: boolean;
  hidden: boolean;
}

export function getPoolImages(): PoolImage[] {
  const base = [...AVATAR_PICTURES, ...extraPoolCache];
  return base
    .map((original, i) => ({
      index: i,
      url: overridesCache[i] ?? original,
      original,
      builtIn: i < AVATAR_PICTURES.length,
      hidden: hiddenCache.includes(i),
    }))
    .filter((img) => !deletedCache.includes(img.index));
}

export async function fetchPoolState(): Promise<PoolImage[]> {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from('product_states')
      .select('id, values')
      .in('id', ['pool_extra', 'pool_overrides', 'pool_hidden', 'pool_deleted']);
    const rows = (data ?? []) as { id: string; values: string[] | null }[];
    const byId = (id: string) => rows.find((r) => r.id === id)?.values ?? [];
    extraPoolCache = byId('pool_extra').filter((v) => typeof v === 'string' && v.length > 0);
    const overrides: Record<number, string> = {};
    byId('pool_overrides').forEach((entry) => {
      const sep = entry.indexOf('|');
      if (sep === -1) return;
      const idx = parseInt(entry.slice(0, sep), 10);
      const url = entry.slice(sep + 1);
      if (!isNaN(idx) && url) overrides[idx] = url;
    });
    overridesCache = overrides;
    hiddenCache = byId('pool_hidden')
      .map((v) => parseInt(v, 10))
      .filter((n) => !isNaN(n));
    deletedCache = byId('pool_deleted')
      .map((v) => parseInt(v, 10))
      .filter((n) => !isNaN(n));
  } catch {
    // keep caches
  }
  return getPoolImages();
}

async function savePoolRow(id: string, values: string[]): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase
    .from('product_states')
    .upsert({ id, values, updated_at: new Date().toISOString() });
  if (error) {
    console.error('Error saving half off image pool:', error.message);
    return false;
  }
  return true;
}

export async function setPoolOverride(index: number, url: string): Promise<boolean> {
  const next = { ...overridesCache, [index]: url };
  const ok = await savePoolRow(
    'pool_overrides',
    Object.entries(next).map(([i, u]) => `${i}|${u}`),
  );
  if (ok) overridesCache = next;
  return ok;
}

export async function setPoolHidden(index: number, hidden: boolean): Promise<boolean> {
  const set = new Set(hiddenCache);
  if (hidden) set.add(index);
  else set.delete(index);
  const next = Array.from(set).sort((a, b) => a - b);
  const ok = await savePoolRow('pool_hidden', next.map(String));
  if (ok) hiddenCache = next;
  return ok;
}

const POOL_BUCKET = 'half-off-images';

function storagePathFromUrl(url: string): string | null {
  const marker = `/${POOL_BUCKET}/`;
  const i = url.indexOf(marker);
  if (i === -1) return null;
  return decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
}

// Permanently deletes an image from the pool (built-in or added). Its uploaded files are
// removed from storage and it no longer appears anywhere.
export async function deletePoolImage(index: number): Promise<boolean> {
  const base = [...AVATAR_PICTURES, ...extraPoolCache];
  const original = base[index];
  const override = overridesCache[index];

  const nextDeleted = Array.from(new Set([...deletedCache, index])).sort((a, b) => a - b);
  const ok = await savePoolRow('pool_deleted', nextDeleted.map(String));
  if (!ok) return false;
  deletedCache = nextDeleted;

  // Drop any crop override and hidden flag for this position
  if (override !== undefined) {
    const nextOverrides = { ...overridesCache };
    delete nextOverrides[index];
    const okO = await savePoolRow(
      'pool_overrides',
      Object.entries(nextOverrides).map(([i, u]) => `${i}|${u}`),
    );
    if (okO) overridesCache = nextOverrides;
  }
  if (hiddenCache.includes(index)) {
    const nextHidden = hiddenCache.filter((i) => i !== index);
    const okH = await savePoolRow('pool_hidden', nextHidden.map(String));
    if (okH) hiddenCache = nextHidden;
  }

  // Remove uploaded files from storage (built-in /assets files are not in the bucket)
  try {
    const paths = [original, override]
      .filter((u): u is string => typeof u === 'string')
      .map(storagePathFromUrl)
      .filter((p): p is string => !!p);
    if (paths.length > 0) {
      const supabase = createClient();
      await supabase.storage.from(POOL_BUCKET).remove(paths);
    }
  } catch {
    // storage cleanup is best-effort
  }
  return true;
}

export async function fetchExtraPool(): Promise<string[]> {
  await fetchPoolState();
  return extraPoolCache;
}

export async function saveExtraPool(urls: string[]): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase
    .from('product_states')
    .upsert({ id: 'pool_extra', values: urls, updated_at: new Date().toISOString() });
  if (error) {
    console.error('Error saving half off image pool:', error.message);
    return false;
  }
  extraPoolCache = urls;
  await fetchPoolState();
  return true;
}

// avatar_color is stored as "#hex" for letter orders or "pic:<index>|#hex" for picture orders.
// The decision is made once when the order is placed and never recomputed.
function parseAvatar(raw: string | null | undefined): { color: string; picture: string | null; favorite: boolean } {
  const value = raw ?? '#805AD5';
  const prefix = value.startsWith(PIC_PREFIX) ? PIC_PREFIX : value.startsWith(FAV_PIC_PREFIX) ? FAV_PIC_PREFIX : null;
  if (prefix) {
    const sep = value.indexOf('|');
    const idx = parseInt(value.slice(prefix.length, sep === -1 ? undefined : sep), 10);
    const color = sep === -1 ? '#805AD5' : value.slice(sep + 1) || '#805AD5';
    const picture = !isNaN(idx) ? getFullPool()[idx] ?? null : null;
    return { color, picture, favorite: prefix === FAV_PIC_PREFIX };
  }
  return { color: value, picture: null, favorite: false };
}

// Returns the current URL of a pool image (or null if it no longer exists)
export async function getPoolImageUrl(index: number | null | undefined): Promise<string | null> {
  if (index === null || index === undefined) return null;
  await fetchPoolState();
  const found = getPoolImages().find((img) => img.index === index);
  return found ? found.url : null;
}

// Synchronous lookup from the already-loaded pool cache (call after getAll/fetchPoolState).
export function resolvePoolImageUrl(index: number | null | undefined): string | null {
  if (index === null || index === undefined) return null;
  if (deletedCache.includes(index)) return null;
  return getFullPool()[index] ?? null;
}

async function rollAvatarValue(isFavoriteOrder?: boolean): Promise<string> {
  const color = randomAvatarColor();
  // Favorite customers' orders never roll a random half off image; their own uploaded image is used instead.
  if (isFavoriteOrder) return `${FAV_PIC_PREFIX}x|${color}`;
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from('product_states').select('values').eq('id', 'pic_chance')
      .single();
    const chance = parseFloat(data?.values?.[0] ?? '');
    if (!isNaN(chance) && chance > 0 && Math.random() * 100 < chance) {
      await fetchExtraPool();
      const pool = getFullPool();
      const live = pool.map((_, i) => i).filter((i) => !deletedCache.includes(i));
      const visible = live.filter((i) => !hiddenCache.includes(i));
      const candidates = visible.length > 0 ? visible : live;
      if (candidates.length === 0) return color;
      const idx = candidates[Math.floor(Math.random() * candidates.length)];
      return `${PIC_PREFIX}${idx}|${color}`;
    }
  } catch {
    // fall through to letter avatar
  }
  return color;
}

const AVATAR_COLORS = [
  '#E53E3E', '#3182CE', '#DD6B20', '#38A169',
  '#805AD5', '#F9A8D4', '#D4AF37', '#0D9488',
  '#E91E8C', '#00BCD4', '#FF5722', '#8BC34A',
  '#9C27B0', '#FF9800', '#607D8B', '#F44336',
  '#2196F3', '#4CAF50', '#FF4081', '#7C4DFF',
  '#00E5FF', '#76FF03', '#FF6D00', '#AA00FF',
];

export function randomAvatarColor(): string {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export function getInitials(name: string): string {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

export interface ColorPart {
  label: string;
  name: string;
  hex: string;
}

// Multicolor custom items store color_name as "Cone 1: Purple Fade, Cone 2: Glow"
// and color_hex as a comma-separated list "#aaaaaa,#bbbbbb" (one hex per part).
export function parseMultiColorParts(colorName: string, colorHex: string): ColorPart[] | null {
  if (!colorName) return null;
  const segments = colorName.split(', ').map((s) => s.trim()).filter(Boolean);
  if (segments.length < 2) return null;
  const parsed = segments.map((seg) => {
    const idx = seg.indexOf(': ');
    if (idx === -1) return null;
    return { label: seg.slice(0, idx).trim(), name: seg.slice(idx + 2).trim() };
  });
  if (parsed.some((p) => p === null)) return null;
  const rawHex = colorHex ?? '';
  let hexes: string[];
  if (rawHex.includes('|')) {
    hexes = rawHex.split('|').map((h) => h.trim());
  } else {
    // Legacy format: comma-separated, but only split on commas outside parentheses
    hexes = [];
    let depth = 0;
    let current = '';
    for (const ch of rawHex) {
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) {
        hexes.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    hexes.push(current.trim());
  }
  return (parsed as { label: string; name: string }[]).map((p, i) => ({
    label: p.label,
    name: p.name,
    hex: colorLook(p.name, hexes[i] || hexes[0] || '#cccccc'),
  }));
}

export function daysAgo(timestamp: string): number {
  return Math.floor((Date.now() - new Date(timestamp).getTime()) / (1000 * 60 * 60 * 24));
}

export const waitingListService = {
  async getAll(): Promise<WaitlistEntry[]> {
    return (await waitingListService.load()) ?? [];
  },

  /** Like getAll, but null when the list couldn't be loaded, so a network
   * problem isn't mistaken for an empty list. */
  async load(): Promise<WaitlistEntry[] | null> {
    await fetchExtraPool();
    const supabase = createClient();
    const { data, error } = await supabase
      .from('waiting_list')
      .select('*')
      .order('joined_at', { ascending: true });

    if (error) {
      console.error('Error fetching waiting list:', error.message);
      return null;
    }

    return (data || []).map((row) => {
      const avatar = parseAvatar(row.avatar_color);
      return {
        id: row.id,
        name: row.name,
        product: row.product,
        avatarColor: avatar.color,
        avatarPicture: avatar.picture,
        favoritePicture: avatar.favorite,
        colorName: row.color_name ?? '',
        colorHex: colorLook(row.color_name, row.color_hex ?? ''),
        colorName2: row.color_name2 ?? undefined,
        colorHex2: row.color_hex2 ? colorLook(row.color_name2, row.color_hex2) : undefined,
        joinedAt: row.joined_at,
        expiresAt: row.expires_at,
        orderReady: row.order_ready ?? false,
      };
    });
  },

  async add(name: string, product: string, colorName: string, colorHex: string, colorName2?: string, colorHex2?: string, isFavoriteOrder?: boolean): Promise<WaitlistEntry | null> {
    const supabase = createClient();
    const avatarValue = await rollAvatarValue(isFavoriteOrder);
    const { data, error } = await supabase
      .from('waiting_list')
      .insert({
        name: name.trim(),
        product,
        avatar_color: avatarValue,
        color_name: colorName,
        color_hex: storedHex(colorHex),
        color_name2: colorName2 ?? null,
        color_hex2: colorHex2 ? storedHex(colorHex2) : null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding to waiting list:', error.message);
      return null;
    }

    const avatar = parseAvatar(data.avatar_color);
    return {
      id: data.id,
      name: data.name,
      product: data.product,
      avatarColor: avatar.color,
      avatarPicture: avatar.picture,
      favoritePicture: avatar.favorite,
      colorName: data.color_name ?? '',
      colorHex: colorLook(data.color_name, data.color_hex ?? ''),
      colorName2: data.color_name2 ?? undefined,
      colorHex2: data.color_hex2 ? colorLook(data.color_name2, data.color_hex2) : undefined,
      joinedAt: data.joined_at,
      expiresAt: data.expires_at,
      orderReady: data.order_ready ?? false,
    };
  },

  /** Admin only. Returns the removed order exactly as it was saved, for
   * restore(), or null when nothing was removed. */
  async remove(id: string): Promise<RemovedOrder | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('waiting_list')
      .delete()
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error removing from waiting list:', error.message);
      return null;
    }

    return data;
  },

  /** Admin only. Puts a removed order back, in the same place in line. */
  async restore(order: RemovedOrder): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('waiting_list').upsert(order);
    if (error) {
      console.error('Error restoring order:', error.message);
      return false;
    }
    return true;
  },

  /** Admin only. Sets when each order joined, which decides the line's order. */
  async setJoinedTimes(times: { id: string; joinedAt: string }[]): Promise<string | null> {
    const supabase = createClient();
    const results = await Promise.all(
      times.map(({ id, joinedAt }) => supabase.from('waiting_list').update({ joined_at: joinedAt }).eq('id', id).select('id')),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return failed.error.message;
    // Signed out: the database changes nothing, without an error
    return times.length && results.every((r) => !r.data?.length) ? 'nothing was saved. Sign in again' : null;
  },

  async markReady(id: string, ready: boolean): Promise<boolean> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('waiting_list')
      .update({ order_ready: ready })
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('Error marking order ready:', error.message);
      return false;
    }
    // Signed out: the database changes nothing, without an error
    return !!data?.length;
  },

  async moveUp(id: string, currentJoinedAt: string, prevJoinedAt: string): Promise<boolean> {
    // Move entry above the one before it by setting joined_at slightly before the previous entry
    const supabase = createClient();
    const prevTime = new Date(prevJoinedAt).getTime();
    const newTime = new Date(prevTime - 1000); // 1 second before the previous entry
    const { error } = await supabase
      .from('waiting_list')
      .update({ joined_at: newTime.toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error moving entry up:', error.message);
      return false;
    }
    return true;
  },

  async moveDown(id: string, nextJoinedAt: string): Promise<boolean> {
    // Move entry below the one after it by setting joined_at slightly after the next entry
    const supabase = createClient();
    const nextTime = new Date(nextJoinedAt).getTime();
    const newTime = new Date(nextTime + 1000); // 1 second after the next entry
    const { error } = await supabase
      .from('waiting_list')
      .update({ joined_at: newTime.toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error moving entry down:', error.message);
      return false;
    }
    return true;
  },
};
