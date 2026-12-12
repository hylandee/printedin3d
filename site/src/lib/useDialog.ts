'use client';

import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keyboard behavior for a popup: Escape closes it, Tab stays inside it, the
 * page behind it doesn't scroll, and closing returns to what was focused.
 * Put the returned ref and tabIndex={-1} on the popup's panel. */
export function useDialog<T extends HTMLElement = HTMLDivElement>(open: boolean, onClose: () => void) {
  const panelRef = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!panelRef.current?.contains(before)) panelRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      // While picking a part in the theme editor, Escape stops picking instead
      if (!panel || document.body.classList.contains('pi3d-picking')) return;
      const active = document.activeElement;
      // Typing somewhere on top of the popup, such as the theme editor
      if (active && active !== document.body && !panel.contains(active)) return;
      if (e.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const at = items.indexOf(active as HTMLElement);
      if (at === -1 || (e.shiftKey ? at === 0 : at === items.length - 1)) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return panelRef;
}
