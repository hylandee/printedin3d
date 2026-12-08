'use client';

import { createClient } from '@/lib/supabase/client';

export interface FavoriteCustomer {
  id: string;
  name: string;
  discountPercent: number;
  imageUrl: string | null;
}

interface FavoriteRow {
  id: string;
  name: string;
  discount_percent: number;
  image_url: string | null;
}

const SELECT_COLUMNS = 'id, name, discount_percent, image_url';
const FAVORITE_IMAGE_BUCKET = 'half-off-images';

const toFavorite = (row: FavoriteRow): FavoriteCustomer => ({
  id: row.id,
  name: row.name,
  discountPercent: row.discount_percent,
  imageUrl: row.image_url ?? null,
});

export const normalizeName = (name: string): string => name.trim().toLowerCase();

// Price after half off (optional) and then the favorite discount, rounded up to a whole number.
export function applyDiscounts(price: number, opts: { halfOff?: boolean; favoritePercent?: number }): number {
  let result = price;
  if (opts.halfOff) result = result * 0.5;
  if (opts.favoritePercent && opts.favoritePercent > 0) {
    result = result * (1 - opts.favoritePercent / 100);
  }
  // Round to cents first so floating point noise never bumps the price up a dollar
  return Math.ceil(Math.round(result * 100) / 100);
}

export const favoriteCustomerService = {
  async getAll(): Promise<FavoriteCustomer[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('favorite_customers')
      .select(SELECT_COLUMNS)
      .order('created_at', { ascending: true });
    if (error) {
      console.error('Error fetching favorite customers:', error.message);
      return [];
    }
    return ((data ?? []) as FavoriteRow[]).map(toFavorite);
  },

  async findByName(name: string): Promise<FavoriteCustomer | null> {
    const key = normalizeName(name);
    if (!key) return null;
    const all = await favoriteCustomerService.getAll();
    return all.find((f) => normalizeName(f.name) === key) ?? null;
  },

  // Uploads an image file for a favorite customer and returns its public URL
  async uploadImage(file: Blob): Promise<{ url: string | null; error: string | null }> {
    const supabase = createClient();
    const contentType = file.type || 'image/png';
    const ext = contentType === 'image/gif' ? 'gif' : 'png';
    const path = `favorite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from(FAVORITE_IMAGE_BUCKET)
      .upload(path, file, { contentType, cacheControl: '31536000' });
    if (error) return { url: null, error: error.message };
    const { data } = supabase.storage.from(FAVORITE_IMAGE_BUCKET).getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  async add(
    name: string,
    discountPercent: number,
    imageUrl: string | null = null,
  ): Promise<{ favorite: FavoriteCustomer | null; error: string | null }> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('favorite_customers')
      .insert({ name: name.trim(), discount_percent: discountPercent, image_url: imageUrl })
      .select(SELECT_COLUMNS)
      .single();
    if (error) {
      const message = error.code === '23505' ? 'That name is already a favorite.' : error.message;
      return { favorite: null, error: message };
    }
    return { favorite: toFavorite(data as FavoriteRow), error: null };
  },

  async updateDiscount(id: string, discountPercent: number): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('favorite_customers')
      .update({ discount_percent: discountPercent })
      .eq('id', id);
    if (error) {
      console.error('Error updating favorite discount:', error.message);
      return false;
    }
    return true;
  },

  async updateImage(id: string, imageUrl: string | null): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('favorite_customers')
      .update({ image_url: imageUrl })
      .eq('id', id);
    if (error) {
      console.error('Error updating favorite image:', error.message);
      return false;
    }
    return true;
  },

  async remove(id: string): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('favorite_customers').delete().eq('id', id);
    if (error) {
      console.error('Error removing favorite customer:', error.message);
      return false;
    }
    return true;
  },
};
