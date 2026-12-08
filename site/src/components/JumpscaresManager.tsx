'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { containsNaughtyWord } from '@/lib/supabase/client';
import { jumpscareService, Jumpscare, normalizeTrigger } from '@/lib/services/jumpscareService';
import { notifyJumpscaresChanged } from '@/components/JumpscarePlayer';

export default function JumpscaresManager() {
  const [items, setItems] = useState<Jumpscare[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Add form
  const [word, setWord] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [soundFile, setSoundFile] = useState<File | null>(null);
  const addFileRef = useRef<HTMLInputElement>(null);
  const addSoundRef = useRef<HTMLInputElement>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWord, setEditWord] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [editSoundFile, setEditSoundFile] = useState<File | null>(null);
  const [editRemoveSound, setEditRemoveSound] = useState(false);
  const editFileRef = useRef<HTMLInputElement>(null);
  const editSoundRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setItems(await jumpscareService.getAll());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!editFile) {
      setEditPreview(null);
      return;
    }
    const url = URL.createObjectURL(editFile);
    setEditPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editFile]);

  const validateWord = (value: string, ignoreId?: string): string | null => {
    const key = normalizeTrigger(value);
    if (!key) return 'Enter a trigger word.';
    if (key.length > 40) return 'Trigger word is too long (40 characters max).';
    if (containsNaughtyWord(key)) return 'That word is not allowed.';
    if (items.some((j) => j.id !== ignoreId && normalizeTrigger(j.triggerWord) === key)) {
      return 'That trigger word already exists.';
    }
    return null;
  };

  const handleAdd = async () => {
    setError('');
    const wordError = validateWord(word);
    if (wordError) { setError(wordError); return; }
    if (!file) { setError('Choose a GIF to upload.'); return; }
    setSaving(true);
    const up = await jumpscareService.uploadGif(file);
    if (!up.url) {
      setSaving(false);
      setError(up.error ?? 'Could not upload that GIF.');
      return;
    }
    let soundUrl: string | null = null;
    if (soundFile) {
      const snd = await jumpscareService.uploadSound(soundFile);
      if (!snd.url) {
        await jumpscareService.removeGifFile(up.url);
        setSaving(false);
        setError(snd.error ?? 'Could not upload that sound.');
        return;
      }
      soundUrl = snd.url;
    }
    const res = await jumpscareService.add(word, up.url, soundUrl);
    if (!res.jumpscare) {
      await jumpscareService.removeGifFile(up.url);
      if (soundUrl) await jumpscareService.removeSoundFile(soundUrl);
      setSaving(false);
      setError(res.error ?? 'Could not save the jumpscare.');
      return;
    }
    setWord('');
    setFile(null);
    setSoundFile(null);
    if (addFileRef.current) addFileRef.current.value = '';
    if (addSoundRef.current) addSoundRef.current.value = '';
    await load();
    notifyJumpscaresChanged();
    setSaving(false);
  };

  const startEdit = (j: Jumpscare) => {
    setError('');
    setEditingId(j.id);
    setEditWord(j.triggerWord);
    setEditFile(null);
    setEditSoundFile(null);
    setEditRemoveSound(false);
    if (editFileRef.current) editFileRef.current.value = '';
    if (editSoundRef.current) editSoundRef.current.value = '';
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditWord('');
    setEditFile(null);
    setEditSoundFile(null);
    setEditRemoveSound(false);
    setError('');
  };

  const handleSaveEdit = async (j: Jumpscare) => {
    setError('');
    const wordError = validateWord(editWord, j.id);
    if (wordError) { setError(wordError); return; }
    setSaving(true);
    let newUrl: string | undefined;
    if (editFile) {
      const up = await jumpscareService.uploadGif(editFile);
      if (!up.url) {
        setSaving(false);
        setError(up.error ?? 'Could not upload that GIF.');
        return;
      }
      newUrl = up.url;
    }
    let newSoundUrl: string | null | undefined;
    if (editSoundFile) {
      const snd = await jumpscareService.uploadSound(editSoundFile);
      if (!snd.url) {
        if (newUrl) await jumpscareService.removeGifFile(newUrl);
        setSaving(false);
        setError(snd.error ?? 'Could not upload that sound.');
        return;
      }
      newSoundUrl = snd.url;
    } else if (editRemoveSound && j.soundUrl) {
      newSoundUrl = null;
    }
    const res = await jumpscareService.update(j.id, {
      triggerWord: editWord,
      gifUrl: newUrl,
      soundUrl: newSoundUrl,
    });
    if (!res.ok) {
      if (newUrl) await jumpscareService.removeGifFile(newUrl);
      if (typeof newSoundUrl === 'string') await jumpscareService.removeSoundFile(newSoundUrl);
      setSaving(false);
      setError(res.error ?? 'Could not save changes.');
      return;
    }
    if (newUrl) await jumpscareService.removeGifFile(j.gifUrl);
    if (newSoundUrl !== undefined && j.soundUrl) await jumpscareService.removeSoundFile(j.soundUrl);
    cancelEdit();
    await load();
    notifyJumpscaresChanged();
    setSaving(false);
  };

  const handleDelete = async (j: Jumpscare) => {
    setError('');
    if (!window.confirm(`Delete the jumpscare for "${j.triggerWord}"? This cannot be undone.`)) return;
    const ok = await jumpscareService.remove(j);
    if (!ok) { setError('Could not delete that jumpscare.'); return; }
    if (editingId === j.id) cancelEdit();
    await load();
    notifyJumpscaresChanged();
  };

  return (
    <div className="p-3 flex flex-col gap-3">
      <p className="text-sm font-semibold text-gray-600">
        When a trigger word is typed anywhere on the site, its GIF plays full screen.
      </p>

      <div className="flex flex-col gap-2 bg-white border border-gray-200 rounded-lg p-3">
        <input
          type="text"
          data-jumpscare-ignore="true"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Trigger word"
          maxLength={40}
          autoComplete="off"
          autoCapitalize="none"
          className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400"
        />
        <input
          ref={addFileRef}
          type="file"
          accept="image/gif"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">GIF:</span>
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Selected GIF preview" className="w-12 h-12 rounded-lg object-cover border border-gray-200" />
          ) : (
            <span className="text-xs text-gray-400">None chosen</span>
          )}
          <button
            type="button"
            onClick={() => addFileRef.current?.click()}
            className="ml-auto text-sm font-semibold text-purple-600 hover:text-purple-800"
          >
            {file ? 'Change GIF' : 'Choose GIF'}
          </button>
        </div>
        <input
          ref={addSoundRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => setSoundFile(e.target.files?.[0] ?? null)}
        />
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Sound:</span>
          <span className="text-xs text-gray-500 truncate flex-1 min-w-0">
            {soundFile ? soundFile.name : 'None (optional)'}
          </span>
          {soundFile && (
            <button
              type="button"
              onClick={() => {
                setSoundFile(null);
                if (addSoundRef.current) addSoundRef.current.value = '';
              }}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Remove
            </button>
          )}
          <button
            type="button"
            onClick={() => addSoundRef.current?.click()}
            className="text-sm font-semibold text-purple-600 hover:text-purple-800"
          >
            {soundFile ? 'Change sound' : 'Choose sound'}
          </button>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          disabled={saving || !word.trim() || !file}
          className="w-full bg-purple-600 text-white rounded-lg py-3 text-base font-bold hover:bg-purple-700 transition-colors disabled:opacity-50"
        >
          {saving && editingId === null ? 'Saving…' : 'Add jumpscare'}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">No jumpscares yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((j) => {
            const isEditing = editingId === j.id;
            return (
              <div key={j.id} className="flex flex-col gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2.5">
                {isEditing ? (
                  <>
                    <input
                      type="text"
                      data-jumpscare-ignore="true"
                      value={editWord}
                      onChange={(e) => setEditWord(e.target.value)}
                      maxLength={40}
                      autoComplete="off"
                      autoCapitalize="none"
                      aria-label="Trigger word"
                      className="border border-gray-300 rounded-lg px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                    <input
                      ref={editFileRef}
                      type="file"
                      accept="image/gif"
                      className="hidden"
                      onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                    />
                    <input
                      ref={editSoundRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        setEditSoundFile(e.target.files?.[0] ?? null);
                        setEditRemoveSound(false);
                      }}
                    />
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={editPreview ?? j.gifUrl} alt={`GIF for ${j.triggerWord}`} className="w-14 h-14 rounded-lg object-cover border border-gray-200" />
                      <button
                        type="button"
                        onClick={() => editFileRef.current?.click()}
                        className="ml-auto text-sm font-semibold text-purple-600 hover:text-purple-800"
                      >
                        {editFile ? 'Change GIF again' : 'Replace GIF'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Sound:</span>
                      <span className="text-xs text-gray-500 truncate flex-1 min-w-0">
                        {editSoundFile
                          ? editSoundFile.name
                          : editRemoveSound
                            ? 'Will be removed'
                            : j.soundUrl
                              ? 'Sound attached' :'None'}
                      </span>
                      {(editSoundFile || (j.soundUrl && !editRemoveSound)) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditSoundFile(null);
                            setEditRemoveSound(true);
                            if (editSoundRef.current) editSoundRef.current.value = '';
                          }}
                          className="text-sm text-red-600 hover:text-red-700 font-medium"
                        >
                          Remove
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => editSoundRef.current?.click()}
                        className="text-sm font-semibold text-purple-600 hover:text-purple-800"
                      >
                        {editSoundFile || j.soundUrl ? 'Replace sound' : 'Add sound'}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEdit(j)}
                        className="flex-1 text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700 disabled:opacity-50 transition-colors"
                      >
                        {saving ? 'Saving…' : 'Save changes'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={cancelEdit}
                        className="text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={j.gifUrl} alt={`GIF for ${j.triggerWord}`} className="w-14 h-14 rounded-lg object-cover border border-gray-200 flex-shrink-0" />
                    <span className="flex-1 min-w-0 text-base font-semibold text-gray-800 break-words">
                      {j.triggerWord}
                      {j.soundUrl && <span className="ml-1.5 text-xs font-normal text-gray-500">🔊</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEdit(j)}
                      className="text-sm font-semibold text-purple-600 hover:text-purple-800 px-1"
                      aria-label={`Edit ${j.triggerWord}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(j)}
                      className="text-sm text-red-600 hover:text-red-700 font-medium px-1"
                      aria-label={`Delete ${j.triggerWord}`}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
