'use client';

import { createClient } from '@/lib/supabase/client';

export interface Jumpscare {
  id: string;
  triggerWord: string;
  gifUrl: string;
  soundUrl: string | null;
}

interface JumpscareRow {
  id: string;
  trigger_word: string;
  gif_url: string;
  sound_url: string | null;
}

const SELECT_COLUMNS = 'id, trigger_word, gif_url, sound_url';
const BUCKET = 'jumpscares';
const MAX_GIF_BYTES = 15 * 1024 * 1024;
const MAX_SOUND_BYTES = 15 * 1024 * 1024;

const toJumpscare = (row: JumpscareRow): Jumpscare => ({
  id: row.id,
  triggerWord: row.trigger_word,
  gifUrl: row.gif_url,
  soundUrl: row.sound_url ?? null,
});

export const normalizeTrigger = (word: string): string => word.trim().toLowerCase();

const pathFromUrl = (url: string): string | null => {
  const marker = `/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx < 0) return null;
  return decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
};

const SOUND_TYPES: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/aac': 'aac',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
};

const EXT_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
};

export const jumpscareService = {
  async getAll(): Promise<Jumpscare[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('jumpscares')
      .select(SELECT_COLUMNS)
      .order('created_at', { ascending: true });
    if (error) {
      if (error.message?.includes('sound_url')) {
        const fallback = await supabase
          .from('jumpscares')
          .select('id, trigger_word, gif_url')
          .order('created_at', { ascending: true });
        if (!fallback.error) {
          return ((fallback.data ?? []) as Omit<JumpscareRow, 'sound_url'>[]).map((row) =>
            toJumpscare({ ...row, sound_url: null }),
          );
        }
      }
      console.error('Error fetching jumpscares:', error.message);
      return [];
    }
    return ((data ?? []) as JumpscareRow[]).map(toJumpscare);
  },

  async uploadGif(file: File): Promise<{ url: string | null; error: string | null }> {
    if (file.type !== 'image/gif') return { url: null, error: 'Please choose a .gif file.' };
    if (file.size > MAX_GIF_BYTES) return { url: null, error: 'That GIF is over 15MB. Please use a smaller one.' };
    const supabase = createClient();
    const path = `jumpscare-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.gif`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: 'image/gif', cacheControl: '31536000' });
    if (error) return { url: null, error: error.message };
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  async uploadSound(file: File): Promise<{ url: string | null; error: string | null }> {
    const nameExt = file.name.split('.').pop()?.toLowerCase() ?? '';
    const ext = SOUND_TYPES[file.type] ?? (EXT_TYPES[nameExt] ? nameExt : '');
    if (!ext) return { url: null, error: 'Please choose an audio file (mp3, wav, ogg, m4a or aac).' };
    if (file.size > MAX_SOUND_BYTES) return { url: null, error: 'That sound is over 15MB. Please use a smaller one.' };
    const contentType = SOUND_TYPES[file.type] ? file.type : EXT_TYPES[ext];
    const supabase = createClient();
    const path = `jumpscare-sound-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType, cacheControl: '31536000' });
    if (error) return { url: null, error: error.message };
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  },

  async removeGifFile(url: string): Promise<void> {
    const path = pathFromUrl(url);
    if (!path) return;
    const supabase = createClient();
    await supabase.storage.from(BUCKET).remove([path]);
  },

  async removeSoundFile(url: string): Promise<void> {
    await jumpscareService.removeGifFile(url);
  },

  async add(
    triggerWord: string,
    gifUrl: string,
    soundUrl?: string | null,
  ): Promise<{ jumpscare: Jumpscare | null; error: string | null }> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('jumpscares')
      .insert({
        trigger_word: normalizeTrigger(triggerWord),
        gif_url: gifUrl,
        sound_url: soundUrl ?? null,
      })
      .select(SELECT_COLUMNS)
      .single();
    if (error) {
      const message = error.code === '23505' ? 'That trigger word already exists.' : error.message;
      return { jumpscare: null, error: message };
    }
    return { jumpscare: toJumpscare(data as JumpscareRow), error: null };
  },

  async update(
    id: string,
    changes: { triggerWord?: string; gifUrl?: string; soundUrl?: string | null },
  ): Promise<{ ok: boolean; error: string | null }> {
    const supabase = createClient();
    const payload: Record<string, string | null> = {};
    if (changes.triggerWord !== undefined) payload.trigger_word = normalizeTrigger(changes.triggerWord);
    if (changes.gifUrl !== undefined) payload.gif_url = changes.gifUrl;
    if (changes.soundUrl !== undefined) payload.sound_url = changes.soundUrl;
    const { error } = await supabase.from('jumpscares').update(payload).eq('id', id);
    if (error) {
      const message = error.code === '23505' ? 'That trigger word already exists.' : error.message;
      return { ok: false, error: message };
    }
    return { ok: true, error: null };
  },

  async remove(jumpscare: Jumpscare): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('jumpscares').delete().eq('id', jumpscare.id);
    if (error) {
      console.error('Error removing jumpscare:', error.message);
      return false;
    }
    await jumpscareService.removeGifFile(jumpscare.gifUrl);
    if (jumpscare.soundUrl) await jumpscareService.removeSoundFile(jumpscare.soundUrl);
    return true;
  },
};
