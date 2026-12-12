'use client';

import React, { useState } from 'react';
import { useWords } from '@/components/DesignShell';
import { suggestionService } from '@/lib/services/suggestionService';
import { containsNaughtyWord } from '@/lib/supabase/client';
import { useDialog } from '@/lib/useDialog';

const MAX_LENGTH = 500;

export default function SuggestPrint() {
  const [open, setOpen] = useState(false);
  const w = useWords();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const close = () => {
    setOpen(false);
    setText('');
    setError('');
    setSent(false);
  };

  const panelRef = useDialog(open, close);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const value = text.trim();
    if (!value) {
      setError('Please describe the print you want to suggest.');
      return;
    }
    if (containsNaughtyWord(value)) {
      setError('Please keep suggestions family friendly.');
      return;
    }
    setSubmitting(true);
    setError('');
    const result = await suggestionService.add(value);
    setSubmitting(false);
    if (result.ok) {
      setSent(true);
      setText('');
    } else {
      setError(result.error || 'Could not send your suggestion. Please try again.');
    }
  };

  return (
    <>
      <div className="w-full flex justify-end px-5 md:px-8 pb-8">
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-part="products.suggest"
          className="text-sm font-semibold rounded-full border border-current px-4 py-2 opacity-80 hover:opacity-100 transition-opacity"
        >
          {w('products.suggest')}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4"
          onClick={close}
        >
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Suggest a print"
            tabIndex={-1}
            className="pi3d-popup outline-none w-full max-w-md rounded-2xl bg-white text-gray-800 shadow-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold">Suggest a print</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="text-gray-400 hover:text-gray-600 text-xl leading-none"
              >
                &times;
              </button>
            </div>

            {sent ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm">Thanks! Your suggestion was sent.</p>
                <button
                  type="button"
                  onClick={close}
                  className="self-end text-sm font-semibold bg-purple-600 text-white rounded-lg px-4 py-2 hover:bg-purple-700 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, MAX_LENGTH))}
                  rows={4}
                  placeholder="What should I add to the shop?"
                  aria-label="Your suggestion"
                  autoFocus
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{text.length}/{MAX_LENGTH}</span>
                </div>
                {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={close}
                    className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="text-sm font-semibold bg-purple-600 text-white rounded-lg px-4 py-2 hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
