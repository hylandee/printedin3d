'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { containsNaughtyWord } from '@/lib/supabase/client';
import { reviewService, UserReview, REVIEWS_CHANGED_EVENT } from '@/lib/services/reviewService';
import { useDesign, useWords } from '@/components/DesignShell';
import { createClient } from '@/lib/supabase/client';
import { useDialog } from '@/lib/useDialog';

const BASE_SHOP_ITEMS = ['Small Hexagon', 'Large Hexagon', 'Shifting Cube'];

async function fetchCurrentShopItems(): Promise<string[]> {
  try {
    const supabase = createClient();
    const { data } = await supabase.from('product_states').select('id, values');
    const rows = (data ?? []) as { id: string; values: string[] }[];
    const items: string[] = [...BASE_SHOP_ITEMS];
    const seasonal = rows.find((r) => r.id === 'seasonal')?.values?.[0];
    if (seasonal) items.push(seasonal);
    const customRow = rows.find((r) => r.id === 'custom_menu_items');
    if (customRow?.values?.[0]) {
      try {
        const custom = JSON.parse(customRow.values[0]) as { name?: string }[];
        custom?.forEach?.((c) => { if (c?.name) items.push(c.name); });
      } catch {}
    }
    return Array.from(new Set(items));
  } catch {
    return [...BASE_SHOP_ITEMS];
  }
}

interface Review {
  name: string;
  text: string;
  unverified?: boolean;
  item?: string;
  rating?: number;
  createdAt?: number;
}

const REVIEWS: Review[] = [
  { name: 'Quandale Dingle', text: 'So Majestic.' },
  { name: 'Bingleton Snorf', text: 'Truly something.' },
  { name: 'Goobert Von Sploosh', text: 'Wow. Just wow.' },
  { name: 'Barnaby Jones-Smythe', text: 'Quite splendid.' },
  { name: 'Skibidi McGhee', text: 'Absolutely unreal.' },
  { name: 'Gigglesnort', text: 'Big vibes.' },
  { name: 'Cornelius Ticklebottom', text: 'Simply magnificent.' },
  { name: 'Boingus McSploink', text: 'Very nice.' },
  { name: 'JibJab Flimflam', text: 'Pure magic.' },
  { name: 'Wumbus Bungle', text: 'Top tier.' },
  { name: 'Snorkelberry Finn', text: 'Everything.' },
  { name: 'Doinkus Von Doink', text: 'So good.' },
  { name: 'Fartolomew', text: 'Legendary.' },
  { name: 'Bungus Humungus', text: 'Mighty fine.' },
  { name: 'Sploinky D. Loinky', text: 'Oh my.' },
  { name: 'Zingus Khan', text: 'Grand.' },
  { name: 'Blorbo Baggins', text: 'Delightful.' },
  { name: 'Dingleberry Jones', text: 'Wonderful.' },
  { name: 'Quagmire Plop', text: 'Peak.' },
  { name: 'Gloopert Shmoopert', text: 'Glorious.' },
];

const STAR_PATH = 'M10 1.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L10 14.9l-5.25 2.8 1-5.85L1.5 7.7l5.9-.9L10 1.5z';

function Stars({ rating = 5 }: { rating?: number }) {
  const safe = Math.min(5, Math.max(1, Math.round(rating)));
  return (
    <div data-part="reviews.stars" className="flex gap-0.5 mb-3" role="img" aria-label={`${safe} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`w-4 h-4 ${i < safe ? 'star-on' : 'star-off'}`}
          style={{ color: i < safe ? '#FACC15' : '#D1D5DB' }}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d={STAR_PATH} />
        </svg>
      ))}
    </div>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-col gap-1 text-sm font-semibold text-hex-dark">
      Your rating
      <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n)}
            className="p-0.5 hover:scale-110 transition-transform"
          >
            <svg
              viewBox="0 0 20 20"
              className="w-8 h-8"
              style={{ color: n <= value ? '#FACC15' : '#D1D5DB' }}
              fill="currentColor"
              aria-hidden="true"
            >
              <path d={STAR_PATH} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

function ReviewCard({ review, repeat }: { review: Review; repeat?: boolean }) {
  const w = useWords();
  return (
    <div data-part="reviews.card" aria-hidden={repeat || undefined} className="review-card flex-shrink-0 w-72 mx-3 p-6">
      <Stars rating={review.rating ?? 5} />
      <p data-part="reviews.text" className="text-xl font-semibold tracking-tight leading-snug mb-4 break-words">&ldquo;{review.text}&rdquo;</p>
      <p data-part="reviews.name" className="h-mono text-xs opacity-60">— {review.name}</p>
      {review.item && <p data-part="reviews.name" className="h-mono text-[11px] opacity-50 mt-1">{review.item}</p>}
      {review.unverified && (
        <p data-part="reviews.name" className="h-mono text-[11px] mt-1 italic opacity-70">{w('reviews.unverified')}</p>
      )}
    </div>
  );
}

function ReviewModal({ onClose, themeClass }: { onClose: () => void; themeClass: string }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [item, setItem] = useState('');
  const [shopItems, setShopItems] = useState<string[]>(BASE_SHOP_ITEMS);
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchCurrentShopItems().then((list) => { if (active) setShopItems(list); });
    return () => { active = false; };
  }, []);

  const badName = containsNaughtyWord(name);
  const badText = containsNaughtyWord(text);
  const canSubmit = !!name.trim() && !!text.trim() && !!item && !badName && !badText && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError('');
    const ok = await reviewService.add({ name, text, item, rating });
    setSubmitting(false);
    if (ok) {
      setDone(true);
    } else {
      setError('Could not save your review. Please try again.');
    }
  };

  const panelRef = useDialog(true, onClose);

  const modal = (
    <div className={themeClass}>
      <div
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Leave a review"
          tabIndex={-1}
          className="pi3d-popup outline-none bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {!done ? (
            <>
              <h3 className="font-display text-2xl font-bold text-hex-dark">Leave a review</h3>
              <StarPicker value={rating} onChange={setRating} />
              <label className="flex flex-col gap-1 text-sm font-semibold text-hex-dark">
                What did you buy?
                <select
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm font-semibold text-hex-dark bg-white focus:outline-none focus:border-hex-dark"
                >
                  <option value="">Select an item</option>
                  {shopItems.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold text-hex-dark">
                Your name
                <input
                  type="text"
                  value={name}
                  maxLength={40}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm font-semibold text-hex-dark bg-white focus:outline-none focus:border-hex-dark"
                />
              </label>
              {badName && (
                <p className="text-red-600 font-black text-xl uppercase tracking-widest">POTTY MOUTH</p>
              )}
              <label className="flex flex-col gap-1 text-sm font-semibold text-hex-dark">
                Your review
                <textarea
                  value={text}
                  maxLength={140}
                  rows={3}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write your review"
                  className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm font-semibold text-hex-dark bg-white focus:outline-none focus:border-hex-dark resize-none"
                />
              </label>
              {badText && (
                <p className="text-red-600 font-black text-xl uppercase tracking-widest">POTTY MOUTH</p>
              )}
              {error && <p role="alert" className="text-red-600 text-sm font-semibold">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-gray-100 text-hex-dark rounded-xl py-3 text-sm font-semibold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className="btn-yellow flex-1 text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Posting…' : 'Post review'}
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 className="font-display text-2xl font-bold text-hex-dark">Thank you!</h3>
              <p className="text-sm text-hex-muted">Your review is now in the flow of reviews.</p>
              <button type="button" onClick={onClose} className="btn-yellow w-full text-base py-3">
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default function ReviewsMarquee() {
  const { themeClass, pieces } = useDesign();
  const zigzag = pieces.zigzag;
  const w = useWords();
  const [userReviews, setUserReviews] = useState<UserReview[]>([]);
  // null until the on/off setting has loaded; nothing renders until then.
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const load = useCallback(async () => {
    const [on, data] = await Promise.all([reviewService.isEnabled(), reviewService.getAll()]);
    setEnabled(on);
    setUserReviews(data);
  }, []);

  useEffect(() => {
    setMounted(true);
    load();
    const handler = () => { load(); };
    window.addEventListener(REVIEWS_CHANGED_EVENT, handler);
    return () => window.removeEventListener(REVIEWS_CHANGED_EVENT, handler);
  }, [load]);


  const allReviews: Review[] = useMemo(() => {
    const mine: Review[] = userReviews.map((r) => ({
      name: r.name,
      text: r.text,
      item: r.item || undefined,
      unverified: r.unverified,
      rating: r.rating ?? 5,
      createdAt: r.createdAt,
    }));
    // Each real review replaces one fake review (oldest fakes go first)
    const remainingFakes = REVIEWS.slice(Math.min(mine.length, REVIEWS.length));
    const newestFirst = [...mine].reverse();
    const merged: Review[] = [];
    let m = 0;
    let d = 0;
    // Interleave real reviews among remaining fake ones
    const total = remainingFakes.length + newestFirst.length;
    const step = remainingFakes.length > 0 && newestFirst.length > 0
      ? Math.max(1, Math.floor(remainingFakes.length / newestFirst.length))
      : 0;
    for (let i = 0; i < total; i++) {
      if (m < newestFirst.length && (d >= remainingFakes.length || (step > 0 && i % (step + 1) === 0) || step === 0)) {
        merged.push(newestFirst[m++]);
      } else if (d < remainingFakes.length) {
        merged.push(remainingFakes[d++]);
      }
    }
    return merged;
  }, [userReviews]);

  // Reviews switched off in the admin menu: no section at all.
  if (!enabled) return null;

  const trackItems = [...allReviews, ...allReviews];
  const duration = Math.max(70, allReviews.length * 3.5);

  return (
    <section className="py-20 overflow-hidden border-t border-hex-border" aria-label="Customer reviews">
      <style>{`
        @keyframes reviewsScrollLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .reviews-track {
          display: flex;
          width: max-content;
          animation: reviewsScrollLeft ${duration}s linear infinite;
        }
        .reviews-track:hover {
          animation-play-state: paused;
        }
        /* Less motion: no scrolling row, swipe or scroll it by hand instead */
        @media (prefers-reduced-motion: reduce) {
          .reviews-track { animation: none; width: auto; overflow-x: auto; }
        }
      `}</style>
      <div
        className={`reviews-track ${zigzag.on ? 'reviews-zigzag' : ''}`}
        style={zigzag.on ? ({ '--pi3d-zigzag': `${zigzag.size ?? 8}px` } as React.CSSProperties) : undefined}
      >
        {trackItems.map((review, idx) => (
          // The second half only repeats the first so the row can loop
          <ReviewCard key={`${review.name}-${idx}`} review={review} repeat={idx >= allReviews.length} />
        ))}
      </div>
      <div className="flex justify-center mt-12 px-5">
        <button type="button" data-part="reviews.button" className="btn-yellow text-sm" onClick={() => setOpen(true)}>
          {w('reviews.button')}
        </button>
      </div>
      {mounted && open && <ReviewModal onClose={() => setOpen(false)} themeClass={themeClass} />}
    </section>
  );
}
