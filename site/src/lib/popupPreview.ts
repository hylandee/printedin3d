// Lets the theme editor open the ordering popup on the products page at a
// chosen step, so it can be styled. Orders can't be placed from a preview.

export type PopupStep = 'detail' | 'color' | 'confirm' | 'waitlist' | 'done';

let wanted: PopupStep | null = null;
const listeners = new Set<(step: PopupStep | null) => void>();

/** Shows a step, or closes the preview with null. If the products page isn't
 * open yet, it shows the step once it loads. */
export function previewPopup(step: PopupStep | null) {
  wanted = listeners.size ? null : step;
  listeners.forEach((l) => l(step));
}

export function onPopupPreview(listener: (step: PopupStep | null) => void): () => void {
  listeners.add(listener);
  if (wanted) listener(wanted);
  wanted = null;
  return () => { listeners.delete(listener); };
}
