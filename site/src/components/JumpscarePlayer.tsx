'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { jumpscareService, Jumpscare, normalizeTrigger } from '@/lib/services/jumpscareService';

const CHANGED_EVENT = 'pi3d-jumpscares-changed';
const BUFFER_MAX = 60;
const FADE_OUT_MS = 120;
const FADE_IN_MS = 150;

export function notifyJumpscaresChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGED_EVENT));
}

type Phase = 'idle' | 'to-black' | 'reveal';

export default function JumpscarePlayer() {
  const [active, setActive] = useState<Jumpscare | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const itemsRef = useRef<Jumpscare[]>([]);
  const bufferRef = useRef('');
  const activeRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const load = useCallback(async () => {
    const data = await jumpscareService.getAll();
    itemsRef.current = data;
    // Warm the browser cache so the GIF shows instantly when triggered
    data.forEach((j) => {
      const img = new Image();
      img.src = j.gifUrl;
      if (j.soundUrl) {
        const a = new Audio();
        a.preload = 'auto';
        a.src = j.soundUrl;
      }
    });
  }, []);

  useEffect(() => {
    load();
    const onChanged = () => { load(); };
    window.addEventListener(CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(CHANGED_EVENT, onChanged);
  }, [load]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  const stopSound = () => {
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
      audioRef.current = null;
    }
  };

  const trigger = useCallback((j: Jumpscare) => {
    if (activeRef.current) return;
    activeRef.current = true;
    bufferRef.current = '';
    clearTimers();
    stopSound();
    if (j.soundUrl) {
      try {
        const a = new Audio(j.soundUrl);
        a.loop = true;
        audioRef.current = a;
        a.play().catch(() => {});
      } catch {
        audioRef.current = null;
      }
    }
    setActive(j);
    setPhase('to-black');
    // Fade to black very fast, then fade back in to reveal the GIF
    timersRef.current.push(setTimeout(() => setPhase('reveal'), FADE_OUT_MS + 30));
  }, []);

  const close = useCallback(() => {
    clearTimers();
    stopSound();
    activeRef.current = false;
    bufferRef.current = '';
    setActive(null);
    setPhase('idle');
  }, []);

  useEffect(() => () => { clearTimers(); stopSound(); }, []);

  // Beta version asks for a random jumpscare when a button is clicked
  useEffect(() => {
    const onRandom = () => {
      const list = itemsRef.current;
      if (!list.length || activeRef.current) return;
      trigger(list[Math.floor(Math.random() * list.length)]);
    };
    window.addEventListener('pi3d-jumpscare-random', onRandom);
    return () => window.removeEventListener('pi3d-jumpscare-random', onRandom);
  }, [trigger]);

  // Watch everything typed anywhere on the site
  useEffect(() => {
    const check = () => {
      const list = itemsRef.current;
      if (!list.length || activeRef.current) return;
      const buf = bufferRef.current;
      // Longest trigger word first so longer words win over shorter ones they contain
      const sorted = [...list].sort((a, b) => b.triggerWord.length - a.triggerWord.length);
      const hit = sorted.find((j) => {
        const w = normalizeTrigger(j.triggerWord);
        return w.length > 0 && buf.endsWith(w);
      });
      if (hit) trigger(hit);
    };

    const push = (text: string) => {
      bufferRef.current = (bufferRef.current + text.toLowerCase()).slice(-BUFFER_MAX);
      check();
    };

    const isIgnored = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return !!el && typeof el.closest === 'function' && !!el.closest('[data-jumpscare-ignore="true"]');
    };

    // Set when keydown already handled a real character, so the input event does not count it twice
    let keyHandled = false;
    const lastValues = new WeakMap<EventTarget, string>();

    const onKeyDown = (e: KeyboardEvent) => {
      keyHandled = false;
      if (isIgnored(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        bufferRef.current = bufferRef.current.slice(0, -1);
        return;
      }
      if (e.key === 'Enter') {
        bufferRef.current = '';
        return;
      }
      if (e.key.length === 1) {
        keyHandled = true;
        push(e.key);
      }
    };

    const onFocusIn = (e: Event) => {
      const t = e.target as HTMLInputElement | HTMLTextAreaElement | null;
      if (t && typeof t.value === 'string') lastValues.set(t, t.value);
    };

    // Soft keyboards report key as "Unidentified" on keydown, so read newly added text from the field value
    const onInput = (e: Event) => {
      const t = e.target as HTMLInputElement | HTMLTextAreaElement | null;
      if (!t || typeof t.value !== 'string') return;
      const prev = lastValues.get(t) ?? '';
      const next = t.value;
      lastValues.set(t, next);
      if (isIgnored(e.target)) return;
      if (keyHandled) {
        keyHandled = false;
        return;
      }
      if (next.length > prev.length && next.startsWith(prev)) {
        push(next.slice(prev.length));
      } else if (next.length < prev.length) {
        bufferRef.current = bufferRef.current.slice(0, Math.max(0, bufferRef.current.length - (prev.length - next.length)));
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('input', onInput, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('input', onInput, true);
    };
  }, [trigger]);

  if (!active) return null;

  return (
    <div
      role="button"
      aria-label="Close jumpscare"
      tabIndex={0}
      onClick={close}
      onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close(); }}
      className="fixed inset-0 z-[2147483647] cursor-pointer select-none"
      style={{
        backgroundColor: '#000',
        animation: phase === 'to-black' ? `jumpscareFadeToBlack ${FADE_OUT_MS}ms linear both` : undefined,
        touchAction: 'manipulation',
      }}
    >
      {phase === 'reveal' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={active.gifUrl}
          alt={`Jumpscare for ${active.triggerWord}`}
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ animation: `jumpscareFadeIn ${FADE_IN_MS}ms linear both` }}
        />
      )}
      <style>{`
        @keyframes jumpscareFadeToBlack { from { opacity: 0; } to { opacity: 1; } }
        @keyframes jumpscareFadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}
