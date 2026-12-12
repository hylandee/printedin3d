'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { waitingListService, WaitlistEntry, getInitials, parseMultiColorParts } from '@/lib/services/waitingListService';
import { favoriteCustomerService, FavoriteCustomer, normalizeName, applyDiscounts } from '@/lib/services/favoriteCustomerService';
import { colorsUpcharge } from '@/lib/colors';
import { createClient } from '@/lib/supabase/client';
import { useDesign, useWords } from '@/components/DesignShell';

// Price lookup map for all products (regular + seasonal + secret)
const PRODUCT_PRICES: Record<string, number> = {
  'Small Hexagon': 3,
  'Large Hexagon': 4,
  'Large Tall Hexagon': 6,
  'Slide Ball': 5,
  'Shifting Cube': 5,
  'Pet Rock': 4,
  'Rock-in-the-box': 10,
  'Dwaynedeer': 5,
  'Dwayne the Walk Johnson': 6,
  'Rocktuple-T': 8,
  'Dwayne the Arocknid Johnson': 3,
  'Finger Chopsticks': 6,
  'Shrek Wazowski': 6,
  'The Loaf Lord': 6,
  'Gargantuan Shifting Hexagon': 20,
  'Rocktopus': 14,
  'Shrektopus': 14
};

const DISPLAY_COLORS = [
  '#C53030', '#C05621', '#B7791F', '#276749',
  '#2B6CB0', '#6B46C1', '#B83280', '#0987A0',
  '#C53070', '#2F855A', '#2B6CB0', '#805AD5',
  '#C05621', '#38A169', '#3182CE', '#9F7AEA',
  '#E53E3E', '#D69E2E', '#48BB78', '#63B3ED',
  '#D53F8C', '#DD6B20', '#68D391', '#4299E1',
];

/** The same color for an order every time it's shown. */
function displayColor(id: string): string {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return DISPLAY_COLORS[n % DISPLAY_COLORS.length];
}

async function loadCustomPricesFromSupabase(): Promise<Record<string, number>> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('product_states')
      .select('values')
      .eq('id', 'custom_menu_items')
      .single();
    if (error || !data?.values?.length) return {};
    const items: { name: string; priceNum: number }[] = JSON.parse(data.values[0]);
    const map: Record<string, number> = {};
    items.forEach((item) => { map[item.name] = item.priceNum; });
    return map;
  } catch { return {}; }
}

export default function WaitingList() {
  const { design } = useDesign();
  const w = useWords();
  const isOld = design === 'old';
  const [list, setList] = useState<WaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [favorites, setFavorites] = useState<FavoriteCustomer[]>([]);

  const fetchList = useCallback(async () => {
    const data = await waitingListService.load();
    // After a failed refresh, keep showing the list we already have
    if (data) setList(data);
    setFailed(!data);
    setLoading(false);
  }, []);

  const fetchFavorites = useCallback(async () => {
    setFavorites(await favoriteCustomerService.getAll());
  }, []);

  useEffect(() => {
    fetchList();
    fetchFavorites();
    loadCustomPricesFromSupabase().then(setCustomPrices);

    // Real-time subscription so all visitors see live updates
    const supabase = createClient();
    const channel = supabase
      .channel('waiting_list_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waiting_list' },
        () => {
          fetchList();
          fetchFavorites();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'favorite_customers' },
        () => {
          fetchList();
          fetchFavorites();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchList, fetchFavorites]);

  const couldNotLoad = failed && list.length === 0;
  const countLine = loading
    ? 'Loading…'
    : couldNotLoad
    ? ''
    : w('waitlist.count').replace(/\{count\}/g, `${list.length} ${list.length === 1 ? 'person' : 'people'}`);

  return (
    <section id="waitlist" className={isOld ? 'py-16 px-5 md:px-8' : 'py-24 px-5 md:px-8'}>
      <div className={isOld ? 'max-w-3xl mx-auto' : 'max-w-4xl mx-auto'}>
        {/* Header */}
        {isOld ? (
          <div className="text-center mb-12">
            <p data-part="waitlist.label" className="text-xs font-bold uppercase tracking-[0.35em] text-hex-purple mb-3">
              {w('waitlist.label')}
            </p>
            <h2 data-part="waitlist.title" className="font-display text-5xl font-bold tracking-tight text-hex-dark leading-none mb-4">
              {w('waitlist.title')}
            </h2>
            <p data-part="waitlist.count" className="text-hex-muted text-base max-w-sm mx-auto">
              {countLine}
            </p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-hex-border">
            <div>
              <p data-part="waitlist.label" className="h-mono text-xs uppercase tracking-[0.3em] text-hex-purple mb-4">
                {w('waitlist.label')}
              </p>
              <h2 data-part="waitlist.title" className="font-display text-6xl md:text-7xl font-extrabold tracking-tighter text-hex-dark leading-[0.9]">
                {w('waitlist.title')}
              </h2>
            </div>
            <p data-part="waitlist.count" className="text-hex-muted text-base max-w-xs md:text-right">
              {countLine}
            </p>
          </div>
        )}

        {/* List */}
        <div className="flex flex-col gap-3">
          {loading && (
            <div className="text-center py-16 text-hex-muted text-sm">
              {w('waitlist.loading')}
            </div>
          )}
          {!loading && couldNotLoad && (
            <div className="text-center py-16 text-hex-muted text-sm flex flex-col items-center gap-4">
              The waiting list didn’t load. Check your internet and try again.
              <button type="button" className="btn-ghost" onClick={fetchList}>Try again</button>
            </div>
          )}
          {!loading && !failed && list.length === 0 && (
            <div className="text-center py-16 text-hex-muted text-sm">
              {w('waitlist.empty')}
            </div>
          )}
          {list.map((entry, idx) => {
            const hasTwoColors = !!(entry.colorHex2 && entry.colorName2);
            const multiParts = parseMultiColorParts(entry.colorName, entry.colorHex);
            // Look up price from static map first, then fall back to custom items map
            const basePrice = PRODUCT_PRICES[entry.product] ?? customPrices[entry.product] ?? null;
            // Same total the customer agreed to: every special color counts
            const productPrice = basePrice === null ? null : basePrice + colorsUpcharge(entry.colorName, entry.colorName2);
            const avatarBg = displayColor(entry.id);
            const favorite = favorites.find((f) => normalizeName(f.name) === normalizeName(entry.name) && f.discountPercent > 0) ?? null;
            const anyFavorite = favorites.find((f) => normalizeName(f.name) === normalizeName(entry.name)) ?? null;
            // A favorite's own uploaded image always overwrites a random half off image
            const favoriteChosenPic = anyFavorite?.imageUrl ?? null;
            const avatarPic = favoriteChosenPic ?? entry.avatarPicture ?? null;
            const halfPrice = productPrice !== null ? applyDiscounts(productPrice, { halfOff: true }) : null;
            const hasHalfOff = !!entry.avatarPicture && !entry.favoritePicture;
            const favoritePrice = productPrice !== null && favorite
              ? applyDiscounts(productPrice, { halfOff: hasHalfOff, favoritePercent: favorite.discountPercent })
              : null;
            return (
              <div key={entry.id} data-part={anyFavorite ? undefined : 'waitlist.row'} className={`waitlist-item${anyFavorite ? ' wl-favorite' : ''}`}>
                <div className="wl-row">
                  {/* Position */}
                  <div className="wl-rank">
                    <span data-part="waitlist.number" className="text-xs font-bold text-hex-muted">{idx + 1}</span>
                  </div>
                  {/* Avatar */}
                  <div className="wl-avatar">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white overflow-hidden${anyFavorite ? ' wl-favorite-avatar' : ''}`}
                      style={{ background: avatarBg }}
                    >
                      {avatarPic ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarPic}
                          loading="lazy"
                          decoding="async"
                          alt={`${entry.name} profile picture`}
                          className="w-full h-full object-cover rounded-full"
                        />
                      ) : (
                        getInitials(entry.name)
                      )}
                    </div>
                  </div>
                  {/* Name + product */}
                  <div className="wl-info">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p data-part={anyFavorite ? undefined : 'waitlist.name'} className={`text-sm font-semibold text-hex-dark truncate${anyFavorite ? ' wl-favorite-name' : ''}`}>
                        {entry.name}
                      </p>
                      {anyFavorite && (
                        <span className="text-sm text-yellow-500 flex-shrink-0" aria-hidden="true">★</span>
                      )}
                      {productPrice !== null && (
                        favorite && favoritePrice !== null ? (
                          <span data-part="waitlist.price" className="text-xs font-bold text-hex-purple flex-shrink-0 flex items-center gap-1 flex-wrap">
                            <span className="line-through opacity-70">${productPrice}</span>
                            {hasHalfOff && <span>half off +</span>}
                            <span>{favorite.discountPercent}% off!</span>
                            <span>${favoritePrice}</span>
                          </span>
                        ) : hasHalfOff && halfPrice !== null ? (
                          <span data-part="waitlist.price" className="text-xs font-bold text-hex-purple flex-shrink-0 flex items-center gap-1">
                            <span className="line-through opacity-70">${productPrice}</span>
                            <span>half off!</span>
                            <span>${halfPrice}</span>
                          </span>
                        ) : (
                          <span data-part="waitlist.price" className="text-xs font-bold text-hex-purple flex-shrink-0">
                            ${productPrice}
                          </span>
                        )
                      )}
                    </div>
                    <p data-part="waitlist.product" className="text-xs text-hex-muted truncate">
                      {entry.product}
                    </p>
                  </div>
                  {/* Color + order ready */}
                  {(entry.colorName || entry.orderReady) && (
                    <div className="wl-meta">
                      {entry.colorName && multiParts && (
                        <div className="flex flex-col gap-1 max-w-full">
                          {multiParts.map((part, pi) => (
                            <div key={pi} className="flex items-center gap-1.5 max-w-full">
                              <span
                                className="w-4 h-4 rounded-full border border-gray-200 shadow-sm flex-shrink-0"
                                style={{ background: part.hex }}
                              />
                              <span className="text-xs text-hex-muted whitespace-nowrap">{part.label}:</span>
                              <span className="text-xs font-semibold text-hex-dark break-words">{part.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {entry.colorName && !multiParts && (
                        <div className="flex items-center gap-1.5 max-w-full">
                          {hasTwoColors ? (
                            <div
                              className="w-4 h-4 rounded-full border border-gray-200 shadow-sm flex-shrink-0 overflow-hidden relative"
                              title={`Head: ${entry.colorName} / Box: ${entry.colorName2}`}
                            >
                              <div
                                className="absolute inset-0 w-1/2 left-0"
                                style={{ background: entry.colorHex }}
                              />
                              <div
                                className="absolute inset-0 w-1/2 right-0 left-auto"
                                style={{ background: entry.colorHex2 }}
                              />
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-px h-full bg-white/70" />
                              </div>
                            </div>
                          ) : (
                            <span
                              className="w-4 h-4 rounded-full border border-gray-200 shadow-sm flex-shrink-0"
                              style={{ background: entry.colorHex }}
                            />
                          )}
                          <span className="text-xs font-semibold text-hex-dark break-words">
                            {hasTwoColors ? `${entry.colorName} / ${entry.colorName2}` : entry.colorName}
                          </span>
                        </div>
                      )}
                      {entry.orderReady && (
                        <div className="flex items-center gap-1">
                          <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <span className="text-xs font-bold text-green-600 whitespace-nowrap">Order Ready</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {list.length > 0 && (
          <p data-part="waitlist.note" className="text-center text-xs text-hex-muted mt-6">
            {w('waitlist.note')}
          </p>
        )}
      </div>
    </section>
  );
}