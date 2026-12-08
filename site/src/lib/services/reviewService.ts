'use client';

import { createClient } from '@/lib/supabase/client';

export interface UserReview {
  id: string;
  name: string;
  text: string;
  item: string;
  unverified: boolean;
  createdAt: number;
  rating?: number;
}

const ROW_ID = 'user_reviews';
const MAX_REVIEWS = 200;

export const REVIEWS_CHANGED_EVENT = 'user-reviews-changed';

export const reviewService = {
  async getAll(): Promise<UserReview[]> {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('product_states')
        .select('values')
        .eq('id', ROW_ID)
        .single();
      if (!data?.values?.length) return [];
      const parsed = JSON.parse(data.values[0]);
      return Array.isArray(parsed) ? (parsed as UserReview[]) : [];
    } catch {
      return [];
    }
  },

  async save(reviews: UserReview[]): Promise<boolean> {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('product_states')
        .upsert({
          id: ROW_ID,
          values: [JSON.stringify(reviews.slice(-MAX_REVIEWS))],
          updated_at: new Date().toISOString(),
        });
      if (error) {
        console.error('Error saving reviews:', error.message);
        return false;
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(REVIEWS_CHANGED_EVENT));
      }
      return true;
    } catch {
      return false;
    }
  },

  /** Public: appends one review via the add_review database function, which
   * also decides "verified" (name is on the waiting list). Direct writes to
   * the reviews row are admin-only. */
  async add(input: { name: string; text: string; item: string; rating?: number }): Promise<boolean> {
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('add_review', {
        p_name: input.name.trim(),
        p_text: input.text.trim(),
        p_item: input.item,
        p_rating: Math.min(5, Math.max(1, Math.round(input.rating ?? 5))),
      });
      if (error) {
        console.error('Error adding review:', error.message);
        return false;
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(REVIEWS_CHANGED_EVENT));
      }
      return true;
    } catch {
      return false;
    }
  },

  /** Admin only (enforced by RLS on product_states). */
  async remove(id: string): Promise<boolean> {
    const current = await reviewService.getAll();
    return reviewService.save(current.filter((r) => r.id !== id));
  },
};
