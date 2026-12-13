'use client';

import { createClient } from '@/lib/supabase/client';

export interface PrintSuggestion {
  id: string;
  suggestion: string;
  starred: boolean;
  createdAt: string;
}

interface SuggestionRow {
  id: string;
  suggestion: string;
  starred: boolean;
  created_at: string;
}

const toSuggestion = (row: SuggestionRow): PrintSuggestion => ({
  id: row.id,
  suggestion: row.suggestion,
  starred: row.starred,
  createdAt: row.created_at,
});

export const suggestionService = {
  async add(text: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('print_suggestions')
        .insert({ suggestion: text.trim() });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong' };
    }
  },

  async getAll(): Promise<PrintSuggestion[]> {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('print_suggestions')
        .select('id, suggestion, starred, created_at')
        .order('created_at', { ascending: false });
      if (error || !data) return [];
      return (data as SuggestionRow[]).map(toSuggestion);
    } catch {
      return [];
    }
  },

  async setStarred(id: string, starred: boolean): Promise<boolean> {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('print_suggestions')
        .update({ starred })
        .eq('id', id);
      return !error;
    } catch {
      return false;
    }
  },

  async remove(id: string): Promise<boolean> {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('print_suggestions')
        .delete()
        .eq('id', id)
        .select('id');
      // Signed out: the database removes nothing, without an error
      return !error && !!data?.length;
    } catch {
      return false;
    }
  },

  /** Admin only. Puts a removed suggestion back as it was. */
  async restore(s: PrintSuggestion): Promise<boolean> {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('print_suggestions')
        .upsert({ id: s.id, suggestion: s.suggestion, starred: s.starred, created_at: s.createdAt });
      return !error;
    } catch {
      return false;
    }
  },
};
