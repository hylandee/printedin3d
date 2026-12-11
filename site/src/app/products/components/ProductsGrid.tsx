'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useWords } from '@/components/DesignShell';
import AppImage from '@/components/ui/AppImage';
import { waitingListService, AVATAR_PICTURES } from '@/lib/services/waitingListService';
import { favoriteCustomerService, applyDiscounts } from '@/lib/services/favoriteCustomerService';
import { subscribeOutOfStock, getOutOfStock, OutOfStockState, subscribeRibbons, getRibbons, RibbonState, subscribeCustomItems, CustomMenuItem, initCustomItems, subscribeItemBadges, getItemBadges, ItemBadge } from '@/components/SecretDot';
import { createClient, containsNaughtyWord } from '@/lib/supabase/client';

const BADGE_BLOCKED_PRODUCTS = ['Large Hexagon', 'Shifting Cube'];

/** Removes badges for blocked products from the map. If any were removed, persists the cleaned map back to DB. */
async function cleanAndPersistBadges(raw: Record<string, ItemBadge>): Promise<Record<string, ItemBadge>> {
  const hadBadge = BADGE_BLOCKED_PRODUCTS.some((name) => name in raw);
  if (!hadBadge) return raw;
  const cleaned = { ...raw };
  BADGE_BLOCKED_PRODUCTS.forEach((name) => delete cleaned[name]);
  // Persist cleaned badges back to DB so they're gone for good
  const supabase = createClient();
  await supabase
    .from('product_states')
    .upsert({ id: 'item_badges', values: [JSON.stringify(cleaned)], updated_at: new Date().toISOString() });
  return cleaned;
}

/** Removes ribbons for blocked products from the map. If any were removed, persists the cleaned map back to DB. */
async function cleanAndPersistRibbons(raw: RibbonState): Promise<RibbonState> {
  const hadRibbon = BADGE_BLOCKED_PRODUCTS.some((name) => name in raw);
  if (!hadRibbon) return raw;
  const cleaned = { ...raw };
  BADGE_BLOCKED_PRODUCTS.forEach((name) => delete cleaned[name]);
  // Persist cleaned ribbons back to DB
  const supabase = createClient();
  const values = Object.entries(cleaned).map(([product, ribbon]) => `${product}::${ribbon}`);
  await supabase
    .from('product_states')
    .upsert({ id: 'ribbons', values, updated_at: new Date().toISOString() });
  return cleaned;
}

// function containsBadWord(text: string): boolean {
//   const lower = text.toLowerCase();
//   return BAD_WORDS.some((word) => lower.includes(word));
// }

// Holiday → card background color mapping
const HOLIDAY_COLORS: Record<string, string> = {
  'Rock-in-the-box': '#cdcdcdff', // light gray
  'Dwayne the Walk Johnson': '#cdcdcdff', // light gray
  'Dwaynedeer': '#cdcdcdff', // light gray
  'Dwayne the Arocknid Johnson': '#cdcdcdff', // light gray
  'Rocktuple-T': '#cdcdcdff', // light gray
  'Pet Rock': '#cdcdcdff', // light gray
  // no holiday = light orange (mystery-card default)
};

// Holiday → seasonal product overrides
const HOLIDAY_SEASONAL: Record<string, { name: string; description: string; tagline: string; image: string; price: string; priceNum: number }> = {
  'Pet Rock': {
    name: 'Pet Rock',
    description: 'A perfect pet that never bites.',
    tagline: 'A perfect pet that never bites.',
    image: '/assets/images/2025-04-11_d0153aa2c7285-removebg-preview-1775170351035.png',
    price: '$4',
    priceNum: 4,
  },
  'Rock-in-the-box': {
    name: 'Rock-in-the-box',
    description: 'A box that has a wonderful surprise inside.',
    tagline: 'A box that has a wonderful surprise inside.',
    image: '/assets/images/rockinabox-removebg-preview-1775613012897.png',
    price: '$10',
    priceNum: 10,
  },
  'Dwaynedeer': {
    name: 'Dwaynedeer',
    description: "He's the most magical reindeer of all.",
    tagline: "He's the most magical reindeer of all.",
    image: '/assets/images/2024-11-30_c0e1c130d5a1e-removebg-preview-1775171668848.png',
    price: '$5',
    priceNum: 5,
  },
  "Dwayne the Walk Johnson": {
    name: 'Dwayne the Walk Johnson',
    description: "He loves to walk with his long legs.",
    tagline: "He loves to walk with his long legs.",
    image: '/assets/images/2024-12-10_c19a7eb64d66a-removebg-preview-1775172515545.png',
    price: '$6',
    priceNum: 6,
  },
  'Rocktuple-T': {
    name: 'Rocktuple-T',
    description: "Don't look at him for too long, or he might attack.",
    tagline: "Don't look at him for too long, or he might attack.",
    image: '/assets/images/2025-05-24_e283df3258f6e8-removebg-preview-1775173102603.png',
    price: '$8',
    priceNum: 8,
  },
  'Dwayne the Arocknid Johnson': {
    name: 'Dwayne the Arocknid Johnson',
    description: "He's a small spider with big dreams.",
    tagline: "He's a small spider with big dreams.",
    image: '/assets/images/2025-11-01_5f67e62f92c07-removebg-preview-1775174426604.png',
    price: '$3',
    priceNum: 3,
  },
};

interface Product {
  id: string;
  name: string;
  tagline: string;
  description: string;
  price: string;
  priceNum: number | null;
  color: string;
  colorHex: string;
  waitTime: string;
  badge: string | null;
  badgeColor: string;
  specs: { label: string; value: string }[];
  isMystery?: boolean;
  image?: string;
}

const COLOR_OPTIONS = [
  { name: 'Red', hex: '#E53E3E', upcharge: 0 },
  { name: 'Blue', hex: '#3182CE', upcharge: 0 },
  { name: 'Orange', hex: '#DD6B20', upcharge: 0 },
  { name: 'Green', hex: '#38A169', upcharge: 0 },
  { name: 'Purple', hex: '#805AD5', upcharge: 0 },
  { name: 'Pink', hex: '#F9A8D4', upcharge: 0 },
  { name: 'White', hex: '#E2E8F0', upcharge: 0 },
  { name: 'Black', hex: '#1A202C', upcharge: 0 },
  { name: 'Gray', hex: '#718096', upcharge: 0 },
  { name: 'Beige', hex: '#edd2bd', upcharge: 0 },
  { name: 'Purple Fade', hex: 'linear-gradient(135deg, #6366F1, #EC4899)', upcharge: 2, isGradient: true },
  { name: 'Gold', hex: '#D4AF37', upcharge: 2 },
  { name: 'Galactic', hex: '#0D9488', upcharge: 2, isSpecial: true },
  { name: 'Glow', hex: '#CCFFCC', upcharge: 2 },
  { name: 'Clear', hex: '#E8F4FD', upcharge: 2 },
  { name: 'Green Fade', hex: 'linear-gradient(135deg, #4ab60fff, #964B00)', upcharge: 2, isGradient: true },
    { name: 'Gold Fade', hex: 'linear-gradient(135deg, #D4AF37, #EC4899)', upcharge: 2, isGradient: true },
    { name: 'Red Fade', hex: 'linear-gradient(135deg, #E53E3E, #000)', upcharge: 2, isGradient: true },
];

const products: Product[] = [
  {
    id: 'small-hex',
    name: 'Small Hexagon',
    tagline: 'Very small, but very flexible.',
    description: 'Very small, but very flexible.',
    price: '$3',
    priceNum: 3,
    color: 'Blue',
    colorHex: '#4A90D9',
    waitTime: '1–3 days',
    badge: null,
    badgeColor: 'bg-hex-yellow text-hex-dark',
    image: '/assets/images/IMG_1720-removebg-preview-1775097592798.png',
    specs: [
      { label: 'Size', value: 'Small' },
      { label: 'Color', value: 'Blue' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–3 days' },
    ],
  },
  {
    id: 'large-hex',
    name: 'Large Hexagon',
    tagline: 'The most basic hexagon. It\'s pretty cool.',
    description:
      'The most basic hexagon. It\'s pretty cool.',
    price: '$4',
    priceNum: 4,
    color: 'Blue',
    colorHex: '#4A90D9',
    waitTime: '1–7 days',
    badge: null,
    badgeColor: '',
    image: '/assets/images/67-removebg-preview-1775095746359.png',
    specs: [
      { label: 'Size', value: 'Large' },
      { label: 'Color', value: 'Blue' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–7 days' },
    ],
  },
  {
    id: 'shifting-cube',
    name: 'Shifting Cube',
    tagline: 'A cube that cascades. It\'s pretty cool.',
    description: 'A cube that cascades. It\'s pretty cool.',
    price: '$5',
    priceNum: 5,
    color: 'Purple',
    colorHex: '#805AD5',
    waitTime: '1–5 days',
    badge: null,
    badgeColor: 'bg-hex-green text-white',
    image: '/assets/images/2024-08-27_56bbc56d6551f-removebg-preview-1775166401326.png',
    specs: [
      { label: 'Size', value: 'Medium' },
      { label: 'Color', value: 'Purple' },
      { label: 'Material', value: 'PLA+ Filament' },
      { label: 'Wait', value: '1–5 days' },
    ],
  },
  {
    id: 'seasonal-mystery',
    name: 'Special',
    tagline: 'Limited release. Details withheld.',
    description:
      'A seasonal release only available around the holidays. Keep an eye out — it shows up near the holiday season.',
    price: '???',
    priceNum: null,
    color: 'Mystery',
    colorHex: '#7B5EA7',
    waitTime: 'Secret',
    badge: null,
    badgeColor: 'bg-hex-purple text-white',
    specs: [
      { label: 'Size', value: 'Secret' },
      { label: 'Color', value: 'Mystery' },
      { label: 'Material', value: 'Secret' },
      { label: 'Wait', value: 'Secret' },
    ],
    isMystery: true,
  },
];

type ModalStep = 'detail' | 'color' | 'color2' | 'multicolor' | 'confirm' | 'waitlist' | 'rejected';

export default function ProductsGrid() {
  const w = useWords();
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [modalStep, setModalStep] = useState<ModalStep>('detail');
  const [selectedColor, setSelectedColor] = useState<typeof COLOR_OPTIONS[0] | null>(null);
  const [selectedColor2, setSelectedColor2] = useState<typeof COLOR_OPTIONS[0] | null>(null);
  // For multicolor custom items: track which color option index we're on and all selections
  const [multiColorStep, setMultiColorStep] = useState(0);
  const [selectedMultiColors, setSelectedMultiColors] = useState<(typeof COLOR_OPTIONS[0] | null)[]>([]);
  // The active custom item's multiColors list (if any)
  const [activeMultiColors, setActiveMultiColors] = useState<{ label: string }[]>([]);
  const [waitlistName, setWaitlistName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [halfOffPic, setHalfOffPic] = useState<string | null>(null);
  const [halfOffPrice, setHalfOffPrice] = useState<{ original: number; half: number } | null>(null);
  const [favoritePopup, setFavoritePopup] = useState<{ name: string; percent: number; pic: string; original: number | null; final: number | null } | null>(null);
  const [pendingFavoritePopup, setPendingFavoritePopup] = useState<{ name: string; percent: number; pic: string; original: number | null; final: number | null } | null>(null);
  const [outOfStock, setOutOfStockState] = useState<OutOfStockState>(getOutOfStock());
  const [ribbons, setRibbons] = useState<RibbonState>(getRibbons());
  const [itemBadges, setItemBadges] = useState<Record<string, ItemBadge>>(getItemBadges());
  const [activeHoliday, setActiveHoliday] = useState<string | null>(null);
  const [isSeasonalModal, setIsSeasonalModal] = useState(false);
  const [customItems, setCustomItems] = useState<CustomMenuItem[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const modalRef = useRef<HTMLDivElement>(null);

  // Load initial OOS state from Supabase and subscribe to real-time changes
  useEffect(() => {
    // Init custom items from Supabase
    initCustomItems();
    const unsubCustom = subscribeCustomItems((items) => setCustomItems([...items]));

    const supabase = createClient();

    // Fetch current state on mount
    supabase
      .from('product_states')
      .select('id, values')
      .then(({ data }) => {
        if (!data) return;
        const itemsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_items');
        const colorsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_colors');
        const seasonalRow = data.find((r: { id: string; values: string[] }) => r.id === 'seasonal');
        const ribbonsRow = data.find((r: { id: string; values: string[] }) => r.id === 'ribbons');
        const customRow = data.find((r: { id: string; values: string[] }) => r.id === 'custom_menu_items');
        const itemBadgesRow = data.find((r: { id: string; values: string[] }) => r.id === 'item_badges');
        const state: OutOfStockState = {
          items: itemsRow?.values ?? [],
          colors: colorsRow?.values ?? [],
        };
        setOutOfStockState(state);
        if (seasonalRow?.values?.[0]) setActiveHoliday(seasonalRow.values[0]);
        if (ribbonsRow?.values) {
          try {
            const parsed: RibbonState = {};
            ribbonsRow.values.forEach((v: string) => {
              const [product, ribbon] = v.split('::');
              if (product && ribbon) parsed[product] = ribbon as RibbonState[string];
            });
            cleanAndPersistRibbons(parsed).then((cleaned) => setRibbons(cleaned));
          } catch {}
        }
        if (itemBadgesRow?.values?.length) {
          try {
            const loaded = JSON.parse(itemBadgesRow.values[0]) as Record<string, ItemBadge>;
            cleanAndPersistBadges(loaded).then((cleaned) => setItemBadges(cleaned));
          } catch {}
        }
        if (customRow?.values?.length) {
          try {
            const parsedCustom = JSON.parse(customRow.values[0]) as CustomMenuItem[];
            setCustomItems(parsedCustom);
          } catch {}
        }
      });

    // Subscribe to real-time updates from other users/tabs
    const channel = supabase
      .channel(`product_states_changes_${Math.random().toString(36).slice(2)}_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'product_states' },
        () => {
          // Re-fetch all rows whenever any changes
          supabase
            .from('product_states')
            .select('id, values')
            .then(({ data }) => {
              if (!data) return;
              const itemsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_items');
              const colorsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_colors');
              const seasonalRow = data.find((r: { id: string; values: string[] }) => r.id === 'seasonal');
              const ribbonsRow = data.find((r: { id: string; values: string[] }) => r.id === 'ribbons');
              const customRow = data.find((r: { id: string; values: string[] }) => r.id === 'custom_menu_items');
              const itemBadgesRow = data.find((r: { id: string; values: string[] }) => r.id === 'item_badges');
              setOutOfStockState({
                items: itemsRow?.values ?? [],
                colors: colorsRow?.values ?? [],
              });
              if (seasonalRow?.values?.[0]) setActiveHoliday(seasonalRow.values[0]);
              else setActiveHoliday(null);
              if (ribbonsRow?.values) {
                try {
                  const parsed: RibbonState = {};
                  ribbonsRow.values.forEach((v: string) => {
                    const [product, ribbon] = v.split('::');
                    if (product && ribbon) parsed[product] = ribbon as RibbonState[string];
                  });
                  cleanAndPersistRibbons(parsed).then((cleaned) => setRibbons(cleaned));
                } catch {}
              }
              if (itemBadgesRow?.values?.length) {
                try {
                  const loaded = JSON.parse(itemBadgesRow.values[0]) as Record<string, ItemBadge>;
                  cleanAndPersistBadges(loaded).then((cleaned) => setItemBadges(cleaned));
                } catch {}
              }
              if (customRow?.values?.length) {
                try {
                  const parsedCustom = JSON.parse(customRow.values[0]) as CustomMenuItem[];
                  setCustomItems(parsedCustom);
                } catch {}
              } else {
                setCustomItems([]);
              }
            });
        }
      )
      .subscribe();

    // Also keep in-memory pub/sub for same-tab instant updates
    const unsub = subscribeOutOfStock((s) => setOutOfStockState({ ...s }));
    const unsubRibbons = subscribeRibbons((r) => setRibbons({ ...r }));
    const unsubItemBadges = subscribeItemBadges((b) => setItemBadges({ ...b }));

    return () => {
      supabase.removeChannel(channel);
      unsub();
      unsubRibbons();
      unsubItemBadges();
      unsubCustom();
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add('visible');
        });
      },
      { threshold: 0.1 }
    );
    cardRefs.current.forEach((c) => {
      if (c) {
        // If already in viewport (e.g. OOS cards re-rendered after data load), mark visible immediately
        const rect = c.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          c.classList.add('visible');
        }
        observer.observe(c);
      }
    });
    return () => observer.disconnect();
  }, [outOfStock, customItems]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (activeProduct) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [activeProduct]);

  const openProduct = (product: Product, isSeasonal?: boolean) => {
    setActiveProduct(product);
    setModalStep('detail');
    setSelectedColor(null);
    setSelectedColor2(null);
    setMultiColorStep(0);
    setSelectedMultiColors([]);
    setActiveMultiColors([]);
    setWaitlistName('');
    setSubmitted(false);
    setIsSeasonalModal(!!isSeasonal);
  };

  const closeModal = () => {
    setActiveProduct(null);
    setModalStep('detail');
    setSelectedColor(null);
    setSelectedColor2(null);
    setMultiColorStep(0);
    setSelectedMultiColors([]);
    setActiveMultiColors([]);
    setWaitlistName('');
    setSubmitted(false);
    setIsSeasonalModal(false);
  };

  const isRockInBox = activeProduct?.name === 'Rock-in-the-box';

  // Helper: does the active product have multicolor options?
  const hasMultiColors = activeMultiColors.length > 0;

  const totalPrice = (() => {
    if (activeProduct?.priceNum == null) return null;
    let base = activeProduct.priceNum;
    if (hasMultiColors) {
      // Sum upcharges from all selected multicolors
      selectedMultiColors.forEach((c) => { if (c) base += c.upcharge; });
    } else if (selectedColor) {
      base += selectedColor.upcharge;
      if (isRockInBox && selectedColor2) base += selectedColor2.upcharge;
    }
    return base;
  })();

  const handleWaitlistSubmit = async () => {
    if (waitlistName.trim()) {
      if (containsNaughtyWord(waitlistName)) return;
      let color1Name = selectedColor?.name ?? '';
      let color1Hex = selectedColor?.hex ?? '';
      let color2Name: string | undefined;
      let color2Hex: string | undefined;
      if (hasMultiColors) {
        // Build a combined color string for multicolor items
        color1Name = selectedMultiColors
          .map((c, i) => `${activeMultiColors[i]?.label ?? `Color ${i + 1}`}: ${c?.name ?? '?'}`)
          .join(', ');
        color1Hex = selectedMultiColors.map((c) => c?.hex ?? '#cccccc').join('|');
      } else if (isRockInBox && selectedColor2) {
        color2Name = selectedColor2.name;
        color2Hex = selectedColor2.hex;
      }
      // Favorite customers (matched by the typed name) have their own uploaded image for every order
      const matchedFavorite = await favoriteCustomerService.findByName(waitlistName);
      const entry = await waitingListService.add(
        waitlistName.trim(),
        activeProduct?.name ?? '',
        color1Name,
        color1Hex,
        color2Name,
        color2Hex,
        !!matchedFavorite?.imageUrl,
      );
      if (entry) {
        setSubmitted(true);
        const originalPrice = totalPrice ?? activeProduct?.priceNum ?? null;
        const hasHalfOff = !!entry.avatarPicture && !entry.favoritePicture;
        if (hasHalfOff) {
          setHalfOffPrice(
            originalPrice != null
              ? { original: originalPrice, half: applyDiscounts(originalPrice, { halfOff: true }) }
              : null,
          );
          setHalfOffPic(entry.avatarPicture ?? null);
        }
        // Favorite customers get a second popup after the half off one
        const favorite = matchedFavorite;
        if (favorite && favorite.discountPercent > 0) {
          const pic = favorite.imageUrl ?? entry.avatarPicture ?? AVATAR_PICTURES[Math.floor(Math.random() * AVATAR_PICTURES.length)];
          const popup = {
            name: favorite.name,
            percent: favorite.discountPercent,
            pic,
            original: originalPrice,
            final: originalPrice != null
              ? applyDiscounts(originalPrice, { halfOff: hasHalfOff, favoritePercent: favorite.discountPercent })
              : null,
          };
          if (hasHalfOff) setPendingFavoritePopup(popup);
          else setFavoritePopup(popup);
        }
      }
    }
  };

  return (
    <>
      {/* Page header */}
      <div className="pt-32 pb-12 px-5 md:px-8 hex-pattern">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] pointer-events-none opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(123,94,167,0.25) 0%, transparent 70%)',
            filter: 'blur(50px)',
          }}
        />
        <div className="max-w-7xl mx-auto relative">
          <div className="flex items-center gap-2 mb-4">
            <Link
              href="/homepage"
              data-part="products.crumbs"
              className="text-xs font-semibold text-hex-muted hover:text-hex-dark transition-colors"
            >
              {w('nav.home')}
            </Link>
            <span data-part="products.crumbs" className="text-hex-muted text-xs">/</span>
            <span data-part="products.crumbs" className="text-xs font-semibold text-hex-dark">{w('nav.products')}</span>
          </div>
          <p data-part="products.label" className="text-xs font-bold uppercase tracking-[0.35em] text-hex-purple mb-4">
            {w('products.label')}
          </p>
          <h1 data-part="products.title" className="font-display text-6xl md:text-7xl font-bold tracking-tight text-hex-dark leading-none mb-5">
            {w('products.title')}
          </h1>
        </div>
      </div>

      {/* Products grid */}
      <section className="px-5 md:px-8 pb-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {products.filter((p) => !p.isMystery).map((product, i) => {
              const isItemOOS = outOfStock.items.includes(product.name);
              const isOOS = isItemOOS;

              // Determine seasonal card background
              const isSeasonalCard = product.isMystery;
              const seasonalBg = isSeasonalCard && activeHoliday
                ? HOLIDAY_COLORS[activeHoliday] ?? 'rgba(251,146,60,0.18)'
                : isSeasonalCard
                ? 'rgba(251,146,60,0.18)'
                : undefined;

              // Apply holiday overrides to seasonal product
              const holidayOverride = isSeasonalCard && activeHoliday ? HOLIDAY_SEASONAL[activeHoliday] : null;
              const displayProduct = holidayOverride
                ? { ...product, ...holidayOverride, isMystery: false }
                : product;

              return (
              <div
                key={product.id}
                ref={(el) => { cardRefs.current[i] = el; }}
                data-part="products.card"
                className={`reveal reveal-delay-${i + 1} card-hex overflow-hidden group ${
                  product.isMystery ? 'mystery-card' : ''
                } ${isOOS ? 'bg-gray-200 opacity-75' : 'cursor-pointer'}`}
                style={isSeasonalCard && !isOOS && seasonalBg ? { background: seasonalBg } : undefined}
                onClick={() => { if (!isOOS) openProduct(displayProduct, isSeasonalCard); }}
                role={isOOS ? undefined : 'button'}
                tabIndex={isOOS ? -1 : 0}
                onKeyDown={(e) => { if (e.key === 'Enter' && !isOOS) openProduct(displayProduct, isSeasonalCard); }}
                aria-label={isOOS ? undefined : `View details for ${displayProduct.name}`}
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Image */}
                  <div className="sm:w-56 flex-shrink-0 p-6">
                    {product.isMystery && !holidayOverride ? (
                      <div className="aspect-square relative rounded-2xl overflow-hidden flex items-center justify-center"
                        style={{ background: 'rgba(123,94,167,0.08)' }}>
                        <span className="text-6xl relative z-10" style={{ filter: 'grayscale(1) brightness(0)' }}>❓</span>
                      </div>
                    ) : (
                      <div className="aspect-square product-img-wrap">
                        <AppImage
                          src={displayProduct.image ?? '/assets/images/IMG_1714-1775094059596.png'}
                          alt={`${displayProduct.name} — ${displayProduct.color} 3D printed`}
                          width={220}
                          height={220}
                          className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-col justify-between p-6 pl-2 sm:pl-0 flex-1">
                    <div>
                      {/* Badge / Ribbon */}
                      {(() => {
                        const ribbonType = !product.isMystery && !BADGE_BLOCKED_PRODUCTS.includes(product.name) ? ribbons[product.name] : undefined;
                        if (isOOS) {
                          return (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block bg-gray-200 text-red-500">
                              Out of Stock
                            </span>
                          );
                        }
                        if (product.isMystery) {
                          return (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block bg-hex-purple text-white">
                              Limited
                            </span>
                          );
                        }
                        if (ribbonType && ribbonType !== 'none') {
                          const ribbonStyles: Record<string, { bg: string; text: string }> = {
                            new: { bg: '#5BAD6F', text: '#ffffff' },
                            popular: { bg: '#F5C842', text: '#1A1A1A' },
                            recommended: { bg: '#6699CC', text: '#ffffff' },
                          };
                          const rs = ribbonStyles[ribbonType];
                          return (
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block"
                              style={{ backgroundColor: rs.bg, color: rs.text }}
                            >
                              {ribbonType === 'new' ? 'New' : ribbonType === 'popular' ? 'Most Popular' : 'Recommended'}
                            </span>
                          );
                        }
                        if (product.badge) {
                          return (
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${product.badgeColor}`}>
                              {product.badge}
                            </span>
                          );
                        }
                        const itemBadge = itemBadges[product.name];
                        if (itemBadge?.text && product.name !== 'Large Hexagon' && product.name !== 'Shifting Cube') {
                          return (
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${itemBadge.color}`}>
                              {itemBadge.text}
                            </span>
                          );
                        }
                        return null;
                      })()}
                      <h2
                        data-part="products.name"
                        className={`font-display text-2xl font-bold tracking-tight mb-1 ${
                          isOOS ? 'text-gray-400' : product.isMystery ? 'text-hex-dark' : 'text-hex-dark'
                        }`}
                      >
                        {displayProduct.name}
                      </h2>
                      <p data-part="products.tagline" className={`text-sm mb-4 leading-relaxed ${isOOS ? 'text-gray-400' : product.isMystery ? 'text-hex-muted' : 'text-hex-muted'}`}>
                        {isOOS ? <span className="text-red-500 font-semibold">{w('products.outOfStock')}</span> : displayProduct.tagline}
                      </p>

                      {/* Specs row */}
                      <div className="flex flex-wrap gap-2 mb-4">
                        <span data-part="products.wait" className="wait-badge">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                          </svg>
                          {product.waitTime}{product.waitTime !== 'Secret' ? '*' : ''}
                        </span>
                      </div>
                    </div>

                    {/* Price + CTA */}
                    <div className="flex items-center justify-between">
                      <span data-part="products.price" className={`price-badge text-lg ${isOOS ? 'opacity-40' : ''}`}>
                        {displayProduct.price}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          data-part="products.details"
                          className={`text-xs font-semibold ${product.isMystery ? 'text-hex-muted' : 'text-hex-muted'} hover:underline`}
                          onClick={(e) => { e.stopPropagation(); if (!isOOS) { setActiveProduct(displayProduct); setIsSeasonalModal(isSeasonalCard); } }}
                        >
                          {w('products.details')}
                        </button>
                        {(!product.isMystery || holidayOverride) && !isOOS && (
                          <button
                            data-part="products.view"
                          className="btn-yellow text-sm"
                            onClick={(e) => { e.stopPropagation(); openProduct(displayProduct, isSeasonalCard); }}
                          >
                            {w('products.view')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              );
            })}

            {/* Custom admin-added items — second to last (after base products, before special) */}
            {customItems.map((item, ci) => {
              const isCustomOOS = outOfStock.items.includes(item.name);
              const ribbonType = ribbons[item.name];
              return (
              <div
                key={item.id}
                data-part="products.card"
                className={`card-hex overflow-hidden group ${isCustomOOS ? 'bg-gray-200 opacity-75' : 'cursor-pointer'}`}
                onClick={() => {
                  if (isCustomOOS) return;
                  const p: Product = {
                    id: item.id,
                    name: item.name,
                    tagline: item.description,
                    description: item.description,
                    price: item.price,
                    priceNum: item.priceNum,
                    color: 'Custom',
                    colorHex: '#D4AF37',
                    waitTime: item.waitTime,
                    badge: item.badge ?? null,
                    badgeColor: item.badgeColor ?? '',
                    specs: [
                      { label: 'Wait', value: item.waitTime },
                      { label: 'Material', value: 'PLA+ Filament' },
                      ...(item.multiColors && item.multiColors.length > 0
                        ? item.multiColors.map((mc) => ({ label: 'Color Option', value: mc.label }))
                        : []),
                    ],
                    image: item.image ?? undefined,
                  };
                  openProduct(p, false);
                  if (item.multiColors && item.multiColors.length > 0) {
                    setActiveMultiColors(item.multiColors.filter(c => c.label.trim()));
                    setSelectedMultiColors(new Array(item.multiColors.filter(c => c.label.trim()).length).fill(null));
                  }
                }}
                role={isCustomOOS ? undefined : 'button'}
                tabIndex={isCustomOOS ? -1 : 0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isCustomOOS) {
                    const p: Product = {
                      id: item.id,
                      name: item.name,
                      tagline: item.description,
                      description: item.description,
                      price: item.price,
                      priceNum: item.priceNum,
                      color: 'Custom',
                      colorHex: '#D4AF37',
                      waitTime: item.waitTime,
                      badge: item.badge ?? null,
                      badgeColor: item.badgeColor ?? '',
                      specs: [
                        { label: 'Wait', value: item.waitTime },
                        { label: 'Material', value: 'PLA+ Filament' },
                        ...(item.multiColors && item.multiColors.length > 0
                          ? item.multiColors.map((mc) => ({ label: 'Color Option', value: mc.label }))
                          : []),
                      ],
                      image: item.image ?? undefined,
                    };
                    openProduct(p, false);
                    if (item.multiColors && item.multiColors.length > 0) {
                      setActiveMultiColors(item.multiColors.filter(c => c.label.trim()));
                      setSelectedMultiColors(new Array(item.multiColors.filter(c => c.label.trim()).length).fill(null));
                    }
                  }
                }}
                aria-label={isCustomOOS ? undefined : `View details for ${item.name}`}
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-56 flex-shrink-0 p-6">
                    <div className="aspect-square product-img-wrap">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={`${item.name} product`}
                          className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center rounded-2xl" style={{ background: 'rgba(212,175,55,0.12)' }}>
                          <span className="text-4xl">📦</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col justify-between p-6 pl-2 sm:pl-0 flex-1">
                    <div>
                      {/* Badge / Ribbon for custom items */}
                      {(() => {
                        if (isCustomOOS) {
                          return (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block bg-gray-200 text-red-500">
                              Out of Stock
                            </span>
                          );
                        }
                        if (ribbonType && ribbonType !== 'none') {
                          const ribbonStyles: Record<string, { bg: string; text: string }> = {
                            new: { bg: '#5BAD6F', text: '#ffffff' },
                            popular: { bg: '#F5C842', text: '#1A1A1A' },
                            recommended: { bg: '#6699CC', text: '#ffffff' },
                          };
                          const rs = ribbonStyles[ribbonType];
                          return (
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block"
                              style={{ backgroundColor: rs.bg, color: rs.text }}
                            >
                              {ribbonType === 'new' ? 'New' : ribbonType === 'popular' ? 'Most Popular' : 'Recommended'}
                            </span>
                          );
                        }
                        if (item.badge) {
                          return (
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${item.badgeColor ?? ''}`}>
                              {item.badge}
                            </span>
                          );
                        }
                        const itemBadge = itemBadges[item.name];
                        if (itemBadge?.text) {
                          return (
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${itemBadge.color}`}>
                              {itemBadge.text}
                            </span>
                          );
                        }
                        return null;
                      })()}
                      <h2 data-part="products.name" className={`font-display text-2xl font-bold tracking-tight mb-1 ${isCustomOOS ? 'text-gray-400' : 'text-hex-dark'}`}>
                        {item.name}
                      </h2>
                      <p data-part="products.tagline" className={`text-sm mb-4 leading-relaxed ${isCustomOOS ? 'text-gray-400' : 'text-hex-muted'}`}>
                        {isCustomOOS ? <span className="text-red-500 font-semibold">{w('products.outOfStock')}</span> : item.description}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <span data-part="products.wait" className="wait-badge">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                          </svg>
                          {item.waitTime}*
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span data-part="products.price" className={`price-badge text-lg ${isCustomOOS ? 'opacity-40' : ''}`}>{item.price}</span>
                      {!isCustomOOS && (
                        <button
                          data-part="products.view"
                          className="btn-yellow text-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            const p: Product = {
                              id: item.id,
                              name: item.name,
                              tagline: item.description,
                              description: item.description,
                              price: item.price,
                              priceNum: item.priceNum,
                              color: 'Custom',
                              colorHex: '#D4AF37',
                              waitTime: item.waitTime,
                              badge: item.badge ?? null,
                              badgeColor: item.badgeColor ?? '',
                              specs: [
                                { label: 'Wait', value: item.waitTime },
                                { label: 'Material', value: 'PLA+ Filament' },
                                ...(item.multiColors && item.multiColors.length > 0
                                  ? item.multiColors.map((mc) => ({ label: 'Color Option', value: mc.label }))
                                  : []),
                              ],
                              image: item.image ?? undefined,
                            };
                            openProduct(p, false);
                            if (item.multiColors && item.multiColors.length > 0) {
                              setActiveMultiColors(item.multiColors.filter(c => c.label.trim()));
                              setSelectedMultiColors(new Array(item.multiColors.filter(c => c.label.trim()).length).fill(null));
                            }
                          }}
                        >
                          {w('products.view')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              );
            })}

            {/* Special/seasonal product — always last */}
            {products.filter((p) => p.isMystery).map((product, i) => {
              const isItemOOS = outOfStock.items.includes(product.name);
              const isOOS = isItemOOS;

              const isSeasonalCard = true;
              const seasonalBg = activeHoliday
                ? HOLIDAY_COLORS[activeHoliday] ?? 'rgba(251,146,60,0.18)'
                : 'rgba(251,146,60,0.18)';

              const holidayOverride = activeHoliday ? HOLIDAY_SEASONAL[activeHoliday] : null;
              const displayProduct = holidayOverride
                ? { ...product, ...holidayOverride, isMystery: false }
                : product;

              return (
              <div
                key={product.id}
                ref={(el) => { cardRefs.current[products.filter((p2) => !p2.isMystery).length + customItems.length + i] = el; }}
                className={`reveal card-hex overflow-hidden group mystery-card seasonal-card ${isOOS ? 'bg-gray-200 opacity-75' : 'cursor-pointer'}`}
                style={!isOOS && seasonalBg ? { background: seasonalBg } : undefined}
                onClick={() => { if (!isOOS) openProduct(displayProduct, true); }}
                role={isOOS ? undefined : 'button'}
                tabIndex={isOOS ? -1 : 0}
                onKeyDown={(e) => { if (e.key === 'Enter' && !isOOS) openProduct(displayProduct, true); }}
                aria-label={isOOS ? undefined : `View details for ${displayProduct.name}`}
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Image */}
                  <div className="sm:w-56 flex-shrink-0 p-6">
                    {!holidayOverride ? (
                      <div className="aspect-square relative rounded-2xl overflow-hidden flex items-center justify-center"
                        style={{ background: 'rgba(123,94,167,0.08)' }}>
                        <span className="text-6xl relative z-10" style={{ filter: 'grayscale(1) brightness(0)' }}>❓</span>
                      </div>
                    ) : (
                      <div className="aspect-square product-img-wrap">
                        <AppImage
                          src={displayProduct.image ?? '/assets/images/IMG_1714-1775094059596.png'}
                          alt={`${displayProduct.name} — seasonal 3D printed`}
                          width={220}
                          height={220}
                          className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-col justify-between p-6 pl-2 sm:pl-0 flex-1">
                    <div>
                      {isOOS ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block bg-gray-200 text-red-500">
                          Out of Stock
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block bg-hex-purple text-white">
                          Limited
                        </span>
                      )}
                      <h2 className={`font-display text-2xl font-bold tracking-tight mb-1 ${isOOS ? 'text-gray-400' : 'text-hex-dark'}`}>
                        {displayProduct.name}
                      </h2>
                      <p className={`text-sm mb-4 leading-relaxed ${isOOS ? 'text-gray-400' : 'text-hex-muted'}`}>
                        {isOOS ? <span className="text-red-500 font-semibold">Out of Stock</span> : displayProduct.tagline}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <span className="wait-badge">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                          </svg>
                          {product.waitTime}*
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`price-badge text-lg ${isOOS ? 'opacity-40' : ''}`}>
                        {displayProduct.price}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          className="text-xs font-semibold text-hex-muted hover:underline"
                          onClick={(e) => { e.stopPropagation(); if (!isOOS) { setActiveProduct(displayProduct); setIsSeasonalModal(true); } }}
                        >
                          Details
                        </button>
                        {holidayOverride && !isOOS && (
                          <button
                            className="btn-yellow text-sm"
                            onClick={(e) => { e.stopPropagation(); openProduct(displayProduct, true); }}
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              );
            })}

          </div>
          <p className="text-center text-xs text-hex-muted mt-10">
            *Wait time applies when you&apos;re in the top 3 of the queue.
          </p>
        </div>
      </section>

      {/* Half Off Popup */}
      {halfOffPic && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => { setHalfOffPic(null); setFavoritePopup(pendingFavoritePopup); setPendingFavoritePopup(null); }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-32 h-32 rounded-full overflow-hidden mx-auto mb-4 border-4 border-hex-purple bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={halfOffPic} alt="Your half off order picture" className="w-full h-full object-cover" />
            </div>
            <h2 className="font-display text-4xl font-black text-hex-purple mb-2">Half off!</h2>
            <p className="text-hex-muted text-sm mb-6">
              Your order was randomly chosen to be half off.
            </p>
            {halfOffPrice && (
              <div className="mb-6">
                <span className="text-hex-muted line-through mr-2">
                  ${halfOffPrice.original.toFixed(2).replace(/\.00$/, '')}
                </span>
                <span className="price-badge text-3xl">
                  ${halfOffPrice.half}
                </span>
              </div>
            )}
            <button className="btn-yellow px-8 py-3" onClick={() => { setHalfOffPic(null); setHalfOffPrice(null); setFavoritePopup(pendingFavoritePopup); setPendingFavoritePopup(null); }}>
              Awesome!
            </button>
          </div>
        </div>
      )}

      {/* Favorite Customer Popup */}
      {favoritePopup && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          onClick={() => setFavoritePopup(null)}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-32 h-32 rounded-full overflow-hidden mx-auto mb-4 border-4 border-hex-purple bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={favoritePopup.pic} alt="Your favorite customer picture" className="w-full h-full object-cover" />
            </div>
            <h2 className="font-display text-4xl font-black text-hex-purple mb-2">★ Favorite!</h2>
            <p className="text-hex-muted text-sm mb-6">
              Silas has chosen you, {favoritePopup.name}, to be one of his favorite customers! You get {favoritePopup.percent}% off.
            </p>
            {favoritePopup.original != null && favoritePopup.final != null && (
              <div className="mb-6">
                <span className="text-hex-muted line-through mr-2">
                  ${favoritePopup.original.toFixed(2).replace(/\.00$/, '')}
                </span>
                <span className="price-badge text-3xl">
                  ${favoritePopup.final}
                </span>
              </div>
            )}
            <button className="btn-yellow px-8 py-3" onClick={() => setFavoritePopup(null)}>
              Thanks Silas!
            </button>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={closeModal}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          <div
            ref={modalRef}
            className={`relative w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl ${
              activeProduct.isMystery ? 'mystery-card' : 'bg-white'
            } ${isSeasonalModal ? 'seasonal-popup' : ''}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxHeight: '90vh',
              overflowY: 'auto',
              ...(isSeasonalModal && activeHoliday && HOLIDAY_COLORS[activeHoliday]
                ? { background: HOLIDAY_COLORS[activeHoliday] }
                : {}),
            }}
          >
            {/* Close */}
            <button
              className="absolute top-4 right-4 z-10 w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold hover:bg-black/20 transition-colors"
              onClick={closeModal}
              aria-label="Close"
              style={{ color: activeProduct.isMystery ? 'white' : 'var(--color-dark)' }}
            >
              ✕
            </button>

            {/* ── STEP: DETAIL ── */}
            {modalStep === 'detail' && (
              <>
                <div className="p-8 pb-4 flex justify-center">
                  {activeProduct.isMystery && !activeProduct.image?.includes('2025-04-11') ? (
                    <div className="w-40 h-40 relative flex items-center justify-center">
                      <span className="text-7xl relative z-10" style={{ filter: 'grayscale(1) brightness(0)' }}>❓</span>
                    </div>
                  ) : (
                    <div className="w-48 h-48 product-img-wrap">
                      <AppImage
                        src={activeProduct.image ?? '/assets/images/IMG_1714-1775094059596.png'}
                        alt={`${activeProduct.name} detail view`}
                        width={200}
                        height={200}
                        className="w-full h-full object-contain p-4"
                      />
                    </div>
                  )}
                </div>

                <div className="px-8 pb-8">
                  {activeProduct.badge && (
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-3 inline-block ${activeProduct.badgeColor}`}>
                      {activeProduct.badge}
                    </span>
                  )}
                  <h2 className={`font-display text-3xl font-bold mb-2 ${activeProduct.isMystery ? 'text-hex-dark' : 'text-hex-dark'}`}>
                    {activeProduct.name}
                  </h2>
                  <p className={`text-sm leading-relaxed mb-6 ${activeProduct.isMystery ? 'text-hex-muted' : 'text-hex-muted'}`}>
                    {activeProduct.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {activeProduct.specs.filter((spec) => spec.label !== 'Color' && spec.label !== 'Size' && spec.label !== 'Color Option').map((spec) => (
                      <div
                        key={spec.label}
                        className="modal-spec-card rounded-2xl p-3"
                        style={{
                          background: 'var(--bg-card)',
                        }}
                      >
                        <p className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${activeProduct.isMystery ? 'text-hex-muted' : 'text-hex-muted'}`}>
                          {spec.label}
                        </p>
                        <p className={`text-sm font-semibold ${activeProduct.isMystery ? 'text-hex-dark' : 'text-hex-dark'}`}>
                          {spec.value}{spec.label === 'Wait' && spec.value !== 'Secret' ? '*' : ''}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="price-badge text-xl">
                      {activeProduct.price}
                    </span>
                    {!activeProduct.isMystery && (
                      <button
                        className="btn-yellow text-base py-3"
                        onClick={() => {
                          if (hasMultiColors) {
                            setMultiColorStep(0);
                            setModalStep('multicolor');
                          } else {
                            setModalStep('color');
                          }
                        }}
                      >
                        Buy
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* ── STEP: MULTICOLOR SELECTION (one page per named color option) ── */}
            {modalStep === 'multicolor' && activeMultiColors.length > 0 && (
              <div className="p-8">
                <button
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => {
                    if (multiColorStep === 0) {
                      setModalStep('detail');
                    } else {
                      setMultiColorStep((s) => s - 1);
                    }
                  }}
                >
                  ← Back
                </button>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-display text-2xl font-bold text-hex-dark">
                    Choose {activeMultiColors[multiColorStep]?.label}
                  </h2>
                </div>
                <p className="text-sm text-hex-muted mb-1">
                  Step {multiColorStep + 1} of {activeMultiColors.length}
                </p>
                <p className="text-sm text-hex-muted mb-6">
                  Special colors are +$2
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    const currentSelection = selectedMultiColors[multiColorStep];
                    return (
                      <button
                        key={color.name}
                        onClick={() => {
                          if (!isColorOOS) {
                            const updated = [...selectedMultiColors];
                            updated[multiColorStep] = color;
                            setSelectedMultiColors(updated);
                          }
                        }}
                        disabled={isColorOOS}
                        className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                          isColorOOS
                            ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                            : currentSelection?.name === color.name
                            ? 'border-hex-dark bg-hex-dark/5' :'border-transparent bg-gray-50 hover:border-gray-200'
                        }`}
                      >
                        <span
                          className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                          style={{ background: color.hex }}
                        />
                        <span className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                          {color.name}
                          {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                        </span>
                        {!isColorOOS && color.upcharge > 0 && (
                          <span className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  disabled={!selectedMultiColors[multiColorStep]}
                  onClick={() => {
                    if (!selectedMultiColors[multiColorStep]) return;
                    if (multiColorStep < activeMultiColors.length - 1) {
                      setMultiColorStep((s) => s + 1);
                    } else {
                      setModalStep('confirm');
                    }
                  }}
                >
                  {multiColorStep < activeMultiColors.length - 1 ? 'Next →' : 'Next →'}
                </button>
              </div>
            )}

            {/* ── STEP: COLOR SELECTION ── */}
            {modalStep === 'color' && (
              <div className="p-8">
                <button
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep('detail')}
                >
                  ← Back
                </button>
                <h2 className="font-display text-2xl font-bold text-hex-dark mb-1">
                  {isRockInBox ? 'Choose Head Color' : 'Choose Your Color'}
                </h2>
                <p className="text-sm text-hex-muted mb-6">
                  Special colors are +$2
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    return (
                    <button
                      key={color.name}
                      onClick={() => { if (!isColorOOS) setSelectedColor(color); }}
                      disabled={isColorOOS}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                        isColorOOS
                          ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                          : selectedColor?.name === color.name
                          ? 'border-hex-dark bg-hex-dark/5' :'border-transparent bg-gray-50 hover:border-gray-200'
                      }`}
                    >
                      <span
                        className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                        style={{ background: color.hex }}
                      />
                      <span className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                        {color.name}
                        {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                      </span>
                      {!isColorOOS && color.upcharge > 0 && (
                        <span className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                      )}
                    </button>
                    );
                  })}
                </div>

                <button
                  className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  disabled={!selectedColor}
                  onClick={() => { if (selectedColor) setModalStep(isRockInBox ? 'color2' : 'confirm'); }}
                >
                  Next →
                </button>
              </div>
            )}

            {/* ── STEP: COLOR SELECTION 2 (Rock-in-the-box box color) ── */}
            {modalStep === 'color2' && (
              <div className="p-8">
                <button
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep('color')}
                >
                  ← Back
                </button>
                <h2 className="font-display text-2xl font-bold text-hex-dark mb-1">
                  Choose Box Color
                </h2>
                <p className="text-sm text-hex-muted mb-6">
                  Special colors are +$2
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    return (
                    <button
                      key={color.name}
                      onClick={() => { if (!isColorOOS) setSelectedColor2(color); }}
                      disabled={isColorOOS}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                        isColorOOS
                          ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                          : selectedColor2?.name === color.name
                          ? 'border-hex-dark bg-hex-dark/5' :'border-transparent bg-gray-50 hover:border-gray-200'
                      }`}
                    >
                      <span
                        className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                        style={{ background: color.hex }}
                      />
                      <span className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                        {color.name}
                        {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                      </span>
                      {!isColorOOS && color.upcharge > 0 && (
                        <span className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                      )}
                    </button>
                    );
                  })}
                </div>

                <button
                  className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  disabled={!selectedColor2}
                  onClick={() => { if (selectedColor2) setModalStep('confirm'); }}
                >
                  Next →
                </button>
              </div>
            )}

            {/* ── STEP: CONFIRM PRICE ── */}
            {modalStep === 'confirm' && (hasMultiColors ? selectedMultiColors.every(Boolean) : !!selectedColor) && (
              <div className="p-8 text-center">
                <div className="color-swatch w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center overflow-hidden relative"
                  style={
                    hasMultiColors
                      ? { background: selectedMultiColors[0]?.hex ?? '#ccc' }
                      : isRockInBox && selectedColor2
                      ? {}
                      : { background: selectedColor?.hex ?? '#ccc' }
                  }>
                  {!hasMultiColors && isRockInBox && selectedColor2 ? (
                    <>
                      <div className="color-swatch absolute inset-0 w-1/2 left-0" style={{ background: selectedColor?.hex }} />
                      <div className="color-swatch absolute inset-0 w-1/2 right-0 left-auto" style={{ background: selectedColor2.hex }} />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-px h-full bg-white/70" />
                      </div>
                      <span className="text-2xl relative z-10">💰</span>
                    </>
                  ) : (
                    <span className="text-2xl">💰</span>
                  )}
                </div>
                <h2 className="font-display text-2xl font-bold text-hex-dark mb-3">
                  Are you willing to pay?
                </h2>
                <p className="text-hex-muted text-sm mb-2">
                  {activeProduct?.name} —{' '}
                  {hasMultiColors
                    ? selectedMultiColors.map((c, i) => `${activeMultiColors[i]?.label ?? `Color ${i + 1}`}: ${c?.name ?? '?'}`).join(' / ')
                    : `${selectedColor?.name}${isRockInBox && selectedColor2 ? ` / ${selectedColor2.name}` : ''}`}
                </p>
                <div className="my-6">
                  <span className="price-badge text-3xl">
                    ${totalPrice}
                  </span>
                  {(() => {
                    if (hasMultiColors) {
                      const upchargeTotal = selectedMultiColors.reduce((sum, c) => sum + (c?.upcharge ?? 0), 0);
                      if (upchargeTotal > 0) {
                        return (
                          <p className="text-xs text-hex-muted mt-2">
                            Base ${activeProduct?.priceNum} + ${upchargeTotal} color upcharge
                          </p>
                        );
                      }
                      return null;
                    }
                    if (selectedColor && (selectedColor.upcharge > 0 || (isRockInBox && selectedColor2 && selectedColor2.upcharge > 0))) {
                      return (
                        <p className="text-xs text-hex-muted mt-2">
                          Base ${activeProduct?.priceNum}{selectedColor.upcharge > 0 ? ` + $${selectedColor.upcharge} head color` : ''}{isRockInBox && selectedColor2 && selectedColor2.upcharge > 0 ? ` + $${selectedColor2.upcharge} box color` : ''}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>
                <div className="flex gap-3">
                  <button
                    className="btn-ghost flex-1 text-base py-3"
                    onClick={() => setModalStep('rejected')}
                  >
                    No
                  </button>
                  <button
                    className="btn-yellow flex-1 text-base py-3"
                    onClick={() => setModalStep('waitlist')}
                  >
                    Yes
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP: WAITLIST ── */}
            {modalStep === 'waitlist' && (
              <div className="p-8 text-center">
                {submitted ? (
                  <>
                    <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-hex-dark mb-2">
                      You&apos;re on the list!
                    </h2>
                    <p className="text-hex-muted text-sm mb-6">
                      We&apos;ll start printing your <strong>{activeProduct?.name}</strong> in{' '}
                      {hasMultiColors
                        ? selectedMultiColors.map((c, i) => `${activeMultiColors[i]?.label ?? `Color ${i + 1}`}: ${c?.name ?? '?'}`).join(', ')
                        : <strong>{selectedColor?.name}</strong>
                      }{' '}
                      when it&apos;s your turn.
                    </p>
                    <button className="btn-yellow px-8 py-3" onClick={closeModal}>
                      Back to Shop
                    </button>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 text-3xl">
                      📋
                    </div>
                    <h2 className="font-display text-2xl font-bold text-hex-dark mb-2">
                      Join the Waiting List
                    </h2>
                    <p className="text-hex-muted text-sm mb-6">
                      Enter your name to reserve your spot.
                    </p>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={waitlistName}
                      onChange={(e) => setWaitlistName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleWaitlistSubmit(); }}
                      className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm font-semibold text-hex-dark focus:outline-none focus:border-hex-dark mb-4"
                    />
                    {containsNaughtyWord(waitlistName) && (
                      <p className="text-red-600 font-black text-3xl uppercase tracking-widest mb-4">
                        POTTY MOUTH
                      </p>
                    )}
                    <button
                      className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                      disabled={!waitlistName.trim() || containsNaughtyWord(waitlistName)}
                      onClick={handleWaitlistSubmit}
                    >
                      Add Me to the List
                    </button>
                  </>
                )}
              </div>
            )}

            {/* ── STEP: REJECTED ── */}
            {modalStep === 'rejected' && (
              <div className="p-8 text-center">
                <h2 className="font-display text-3xl font-bold text-hex-dark mb-3">
                  Come back when you&apos;re ready
                </h2>
                <Link href="/homepage" className="btn-yellow inline-block px-8 py-3 text-base">
                  Back to Main Menu
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}