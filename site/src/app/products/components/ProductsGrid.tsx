'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useWords } from '@/components/DesignShell';
import { onPopupPreview } from '@/lib/popupPreview';
import AppImage from '@/components/ui/AppImage';
import { waitingListService, AVATAR_PICTURES } from '@/lib/services/waitingListService';
import { favoriteCustomerService, applyDiscounts } from '@/lib/services/favoriteCustomerService';
import { subscribeOutOfStock, getOutOfStock, OutOfStockState, subscribeRibbons, getRibbons, RibbonState, subscribeCustomItems, CustomMenuItem, initCustomItems, subscribeItemBadges, getItemBadges, ItemBadge } from '@/components/SecretDot';
import { createClient, containsNaughtyWord } from '@/lib/supabase/client';
import { COLOR_OPTIONS, storedHexes } from '@/lib/colors';
import { useDialog } from '@/lib/useDialog';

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
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false); // blocks a second tap before React re-renders
  const [submitError, setSubmitError] = useState('');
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
  /** The popup was opened by the theme editor; nothing typed in it is saved. */
  const [isPreview, setIsPreview] = useState(false);
  const [customItems, setCustomItems] = useState<CustomMenuItem[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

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

  // Theme editor example popup only; real orders use useDialog below
  useEffect(() => {
    if (!isPreview) return;
    const handleKey = (e: KeyboardEvent) => {
      // While picking a part, Escape stops picking instead
      if (e.key === 'Escape' && !document.body.classList.contains('pi3d-picking')) closeModal();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isPreview]);

  const openProduct = (product: Product, isSeasonal?: boolean) => {
    setActiveProduct(product);
    setModalStep('detail');
    setSelectedColor(null);
    setSelectedColor2(null);
    setMultiColorStep(0);
    setSelectedMultiColors([]);
    setActiveMultiColors([]);
    setWaitlistName('');
    setSubmitError('');
    setSubmitted(false);
    setIsSeasonalModal(!!isSeasonal);
    setIsPreview(false);
  };

  const openCustomItem = (item: CustomMenuItem) => {
    const colorChoices = (item.multiColors ?? []).filter((c) => c.label.trim());
    openProduct({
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
      ],
      image: item.image ?? undefined,
    });
    if (colorChoices.length > 0) {
      setActiveMultiColors(colorChoices);
      setSelectedMultiColors(new Array(colorChoices.length).fill(null));
    }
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
    setSubmitError('');
    setSubmitted(false);
    setIsSeasonalModal(false);
    setIsPreview(false);
  };

  // Theme editor: show a step of the popup with an example product
  useEffect(() => onPopupPreview((step) => {
    if (!step) {
      closeModal();
      return;
    }
    openProduct(products[0]);
    setIsPreview(true);
    if (step !== 'detail') setSelectedColor(COLOR_OPTIONS[1]);
    setModalStep(step === 'done' ? 'waitlist' : step);
    setSubmitted(step === 'done');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  /** Marks a theme-editable part; the seasonal popup keeps its own look. */
  const part = (id: string) => (isSeasonalModal ? undefined : id);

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

  /** Every chosen color in words, e.g. "Gold" or "Cone 1: Gold / Cone 2: Glow". */
  const colorSummary = hasMultiColors
    ? selectedMultiColors.map((c, i) => `${activeMultiColors[i]?.label ?? `Color ${i + 1}`}: ${c?.name ?? '?'}`).join(' / ')
    : [selectedColor?.name, isRockInBox ? selectedColor2?.name : undefined].filter(Boolean).join(' / ');

  const placeOrder = async () => {
    let color1Name = selectedColor?.name ?? '';
    let color1Hex = selectedColor?.hex ?? '';
    let color2Name: string | undefined;
    let color2Hex: string | undefined;
    if (hasMultiColors) {
      // One "label: color" per part; parseMultiColorParts reads this back
      color1Name = selectedMultiColors
        .map((c, i) => `${activeMultiColors[i]?.label ?? `Color ${i + 1}`}: ${c?.name ?? '?'}`)
        .join(', ');
      color1Hex = storedHexes(selectedMultiColors.map((c) => c?.hex ?? '#cccccc'));
    } else if (isRockInBox && selectedColor2) {
      color2Name = selectedColor2.name;
      color2Hex = selectedColor2.hex;
    }
    // Favorite customers (matched by the typed name) have their own uploaded image for every order
    const favorite = await favoriteCustomerService.findByName(waitlistName);
    const entry = await waitingListService.add(
      waitlistName.trim(),
      activeProduct?.name ?? '',
      color1Name,
      color1Hex,
      color2Name,
      color2Hex,
      !!favorite?.imageUrl,
    );
    if (!entry) return false;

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
    return true;
  };

  const handleWaitlistSubmit = async () => {
    if (submittingRef.current || !waitlistName.trim() || containsNaughtyWord(waitlistName)) return;
    if (isPreview) {
      setSubmitted(true);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    let ok = false;
    try {
      ok = await placeOrder();
    } catch (e) {
      console.error('Error placing order:', e);
    }
    submittingRef.current = false;
    setSubmitting(false);
    if (!ok) setSubmitError('That didn’t work, so you’re not on the list yet. Check your internet and try again.');
  };

  const closeHalfOff = () => {
    setHalfOffPic(null);
    setHalfOffPrice(null);
    setFavoritePopup(pendingFavoritePopup);
    setPendingFavoritePopup(null);
  };

  // The theme editor's example popup leaves the keyboard to the editor. While a
  // bigger popup is on top of the order popup, only the top one listens.
  const bonusOpen = !!halfOffPic || !!favoritePopup;
  const modalRef = useDialog(!!activeProduct && !isPreview && !bonusOpen, closeModal);
  const halfOffRef = useDialog(!!halfOffPic, closeHalfOff);
  const favoriteRef = useDialog(!!favoritePopup, () => setFavoritePopup(null));

  // On phones the color list is longer than the screen: show the Next button
  // once a color is picked.
  const nextRef = useRef<HTMLButtonElement>(null);
  const showNext = () => {
    requestAnimationFrame(() => nextRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  return (
    <>
      {/* Page header */}
      <div className="pt-32 pb-12 px-5 md:px-8 hex-pattern">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] pointer-events-none opacity-20"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--color-purple) 25%, transparent) 0%, transparent 70%)',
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
                          aria-label={`${w('products.details')} ${displayProduct.name}`}
                          disabled={isOOS}
                          onClick={(e) => { e.stopPropagation(); openProduct(displayProduct, isSeasonalCard); }}
                        >
                          {w('products.details')}
                        </button>
                        {(!product.isMystery || holidayOverride) && !isOOS && (
                          <button
                            data-part="products.view"
                          className="btn-yellow text-sm"
                            aria-label={`${w('products.view')} ${displayProduct.name}`}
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
                onClick={() => { if (!isCustomOOS) openCustomItem(item); }}
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-56 flex-shrink-0 p-6">
                    <div className="aspect-square product-img-wrap">
                      {item.image ? (
                        <img
                          loading="lazy"
                          decoding="async"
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
                          aria-label={`${w('products.view')} ${item.name}`}
                          onClick={(e) => { e.stopPropagation(); openCustomItem(item); }}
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
                          aria-label={`Details ${displayProduct.name}`}
                          disabled={isOOS}
                          onClick={(e) => { e.stopPropagation(); openProduct(displayProduct, true); }}
                        >
                          Details
                        </button>
                        {holidayOverride && !isOOS && (
                          <button
                            className="btn-yellow text-sm"
                            aria-label={`View ${displayProduct.name}`}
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
          onClick={closeHalfOff}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            ref={halfOffRef}
            role="dialog"
            aria-modal="true"
            aria-label="Half off"
            tabIndex={-1}
            className="pi3d-popup relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center outline-none"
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
            <button className="btn-yellow px-8 py-3" onClick={closeHalfOff}>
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
            ref={favoriteRef}
            role="dialog"
            aria-modal="true"
            aria-label="Favorite customer"
            tabIndex={-1}
            className="pi3d-popup relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center outline-none"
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
            role="dialog"
            aria-modal={!isPreview}
            aria-label={activeProduct.name}
            tabIndex={-1}
            data-part={part('popup.panel')}
            className={`pi3d-popup relative w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl outline-none ${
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
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/10 flex items-center justify-center text-sm font-bold hover:bg-black/20 transition-colors"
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
                    <div data-part={part('popup.picture')} className="w-48 h-48 product-img-wrap">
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
                  <h2 data-part={part('popup.title')} className={`font-display text-3xl font-bold mb-2 ${activeProduct.isMystery ? 'text-hex-dark' : 'text-hex-dark'}`}>
                    {activeProduct.name}
                  </h2>
                  <p data-part={part('popup.text')} className={`text-sm leading-relaxed mb-6 ${activeProduct.isMystery ? 'text-hex-muted' : 'text-hex-muted'}`}>
                    {activeProduct.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {activeProduct.specs.filter((spec) => spec.label !== 'Color' && spec.label !== 'Size' && spec.label !== 'Color Option').map((spec) => (
                      <div
                        key={spec.label}
                        data-part={part('popup.info')}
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
                    <span data-part={part('popup.price')} className="price-badge text-xl">
                      {activeProduct.price}
                    </span>
                    {!activeProduct.isMystery && (
                      <button
                        data-part={part('popup.button')}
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
                        {w('popup.buy')}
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
                  data-part={part('popup.back')}
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => {
                    if (multiColorStep === 0) {
                      setModalStep('detail');
                    } else {
                      setMultiColorStep((s) => s - 1);
                    }
                  }}
                >
                  {w('popup.back')}
                </button>
                <div className="flex items-center gap-2 mb-1">
                  <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark">
                    Choose {activeMultiColors[multiColorStep]?.label}
                  </h2>
                </div>
                <p data-part={part('popup.text')} className="text-sm text-hex-muted mb-1">
                  Step {multiColorStep + 1} of {activeMultiColors.length}
                </p>
                <p data-part={part('popup.text')} className="text-sm text-hex-muted mb-6">
                  {w('popup.colorNote')}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    const currentSelection = selectedMultiColors[multiColorStep];
                    return (
                      <button
                        key={color.name}
                        onClick={() => {
                          const updated = [...selectedMultiColors];
                          updated[multiColorStep] = color;
                          setSelectedMultiColors(updated);
                          showNext();
                        }}
                        aria-pressed={currentSelection?.name === color.name}
                        disabled={isColorOOS}
                        data-part={part('popup.choice')}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                          isColorOOS
                            ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                            : currentSelection?.name === color.name
                            ? 'pi3d-chosen border-hex-dark bg-hex-dark/5' : 'border-transparent bg-gray-50 hover:border-gray-200'
                        }`}
                      >
                        <span
                          className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                          style={{ background: color.hex }}
                        />
                        <span data-part={part('popup.choiceName')} className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                          {color.name}
                          {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                        </span>
                        {!isColorOOS && color.upcharge > 0 && (
                          <span data-part={part('popup.extra')} className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  data-part={part('popup.button')}
                    className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  ref={nextRef}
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
                  {w('popup.next')}
                </button>
              </div>
            )}

            {/* ── STEP: COLOR SELECTION ── */}
            {modalStep === 'color' && (
              <div className="p-8">
                <button
                  data-part={part('popup.back')}
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep('detail')}
                >
                  {w('popup.back')}
                </button>
                <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark mb-1">
                  {isRockInBox ? 'Choose Head Color' : w('popup.colorTitle')}
                </h2>
                <p data-part={part('popup.text')} className="text-sm text-hex-muted mb-6">
                  {w('popup.colorNote')}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    return (
                    <button
                      key={color.name}
                      onClick={() => { setSelectedColor(color); showNext(); }}
                      aria-pressed={selectedColor?.name === color.name}
                      disabled={isColorOOS}
                      data-part={part('popup.choice')}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                        isColorOOS
                          ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                          : selectedColor?.name === color.name
                          ? 'pi3d-chosen border-hex-dark bg-hex-dark/5' : 'border-transparent bg-gray-50 hover:border-gray-200'
                      }`}
                    >
                      <span
                        className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                        style={{ background: color.hex }}
                      />
                      <span data-part={part('popup.choiceName')} className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                        {color.name}
                        {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                      </span>
                      {!isColorOOS && color.upcharge > 0 && (
                        <span data-part={part('popup.extra')} className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                      )}
                    </button>
                    );
                  })}
                </div>

                <button
                  data-part={part('popup.button')}
                    className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  ref={nextRef}
                  disabled={!selectedColor}
                  onClick={() => { if (selectedColor) setModalStep(isRockInBox ? 'color2' : 'confirm'); }}
                >
                  {w('popup.next')}
                </button>
              </div>
            )}

            {/* ── STEP: COLOR SELECTION 2 (Rock-in-the-box box color) ── */}
            {modalStep === 'color2' && (
              <div className="p-8">
                <button
                  data-part={part('popup.back')}
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep('color')}
                >
                  {w('popup.back')}
                </button>
                <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark mb-1">
                  Choose Box Color
                </h2>
                <p data-part={part('popup.text')} className="text-sm text-hex-muted mb-6">
                  {w('popup.colorNote')}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-8">
                  {COLOR_OPTIONS.map((color) => {
                    const isColorOOS = outOfStock.colors.includes(color.name);
                    return (
                    <button
                      key={color.name}
                      onClick={() => { setSelectedColor2(color); showNext(); }}
                      aria-pressed={selectedColor2?.name === color.name}
                      disabled={isColorOOS}
                      data-part={part('popup.choice')}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                        isColorOOS
                          ? 'border-gray-200 bg-gray-100 opacity-60 cursor-not-allowed'
                          : selectedColor2?.name === color.name
                          ? 'pi3d-chosen border-hex-dark bg-hex-dark/5' : 'border-transparent bg-gray-50 hover:border-gray-200'
                      }`}
                    >
                      <span
                        className="color-swatch w-7 h-7 rounded-full flex-shrink-0 border-2 border-white shadow"
                        style={{ background: color.hex }}
                      />
                      <span data-part={part('popup.choiceName')} className={`text-sm font-semibold ${isColorOOS ? 'text-red-400' : 'text-hex-dark'}`}>
                        {color.name}
                        {isColorOOS && <span className="block text-[10px] font-bold text-red-500">Out of Stock</span>}
                      </span>
                      {!isColorOOS && color.upcharge > 0 && (
                        <span data-part={part('popup.extra')} className="ml-auto text-xs font-bold text-hex-purple">+${color.upcharge}</span>
                      )}
                    </button>
                    );
                  })}
                </div>

                <button
                  data-part={part('popup.button')}
                    className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  ref={nextRef}
                  disabled={!selectedColor2}
                  onClick={() => { if (selectedColor2) setModalStep('confirm'); }}
                >
                  {w('popup.next')}
                </button>
              </div>
            )}

            {/* ── STEP: CONFIRM PRICE ── */}
            {modalStep === 'confirm' && (hasMultiColors ? selectedMultiColors.every(Boolean) : !!selectedColor) && (
              <div className="p-8 text-center">
                <button
                  data-part={part('popup.back')}
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep(hasMultiColors ? 'multicolor' : isRockInBox ? 'color2' : 'color')}
                >
                  {w('popup.back')}
                </button>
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
                <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark mb-3">
                  {w('popup.priceTitle')}
                </h2>
                <p data-part={part('popup.text')} className="text-hex-muted text-sm mb-2">
                  {activeProduct?.name} — {colorSummary}
                </p>
                <div className="my-6">
                  <span data-part={part('popup.price')} className="price-badge text-3xl">
                    ${totalPrice}
                  </span>
                  {(() => {
                    if (hasMultiColors) {
                      const upchargeTotal = selectedMultiColors.reduce((sum, c) => sum + (c?.upcharge ?? 0), 0);
                      if (upchargeTotal > 0) {
                        return (
                          <p data-part={part('popup.text')} className="text-xs text-hex-muted mt-2">
                            Base ${activeProduct?.priceNum} + ${upchargeTotal} color upcharge
                          </p>
                        );
                      }
                      return null;
                    }
                    if (selectedColor && (selectedColor.upcharge > 0 || (isRockInBox && selectedColor2 && selectedColor2.upcharge > 0))) {
                      return (
                        <p data-part={part('popup.text')} className="text-xs text-hex-muted mt-2">
                          Base ${activeProduct?.priceNum}{selectedColor.upcharge > 0 ? ` + $${selectedColor.upcharge} head color` : ''}{isRockInBox && selectedColor2 && selectedColor2.upcharge > 0 ? ` + $${selectedColor2.upcharge} box color` : ''}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>
                <div className="flex gap-3">
                  <button
                    data-part={part('popup.no')}
                    className="btn-ghost flex-1 text-base py-3"
                    onClick={() => setModalStep('rejected')}
                  >
                    {w('popup.no')}
                  </button>
                  <button
                    data-part={part('popup.button')}
                    className="btn-yellow flex-1 text-base py-3"
                    onClick={() => setModalStep('waitlist')}
                  >
                    {w('popup.yes')}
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
                    <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark mb-2">
                      {w('popup.doneTitle')}
                    </h2>
                    <p data-part={part('popup.text')} className="text-hex-muted text-sm mb-6">
                      We&apos;ll start printing your <strong>{activeProduct?.name}</strong> in <strong>{colorSummary}</strong> when it&apos;s your turn.
                    </p>
                    <button data-part={part('popup.button')}
                    className="btn-yellow px-8 py-3" onClick={closeModal}>
                      {w('popup.doneButton')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      data-part={part('popup.back')}
                      className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                      onClick={() => setModalStep('confirm')}
                    >
                      {w('popup.back')}
                    </button>
                    <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4 text-3xl">
                      📋
                    </div>
                    <h2 data-part={part('popup.title')} className="font-display text-2xl font-bold text-hex-dark mb-2">
                      {w('popup.nameTitle')}
                    </h2>
                    <p data-part={part('popup.text')} className="text-hex-muted text-sm mb-6">
                      {w('popup.nameNote')}
                    </p>
                    <input
                      type="text"
                      placeholder="Your name"
                      aria-label="Your name"
                      autoComplete="name"
                      maxLength={60}
                      autoFocus={!isPreview}
                      value={waitlistName}
                      onChange={(e) => setWaitlistName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleWaitlistSubmit(); }}
                      data-part={part('popup.field')}
                      className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm font-semibold text-hex-dark focus:outline-none focus:border-hex-dark mb-4"
                    />
                    {containsNaughtyWord(waitlistName) && (
                      <p className="text-red-600 font-black text-3xl uppercase tracking-widest mb-4">
                        POTTY MOUTH
                      </p>
                    )}
                    {submitError && (
                      <p role="alert" className="text-red-600 text-sm font-semibold mb-4">{submitError}</p>
                    )}
                    <button
                      data-part={part('popup.button')}
                    className="btn-yellow w-full text-base py-3 disabled:opacity-40 disabled:cursor-not-allowed"
                      disabled={submitting || !waitlistName.trim() || containsNaughtyWord(waitlistName)}
                      onClick={handleWaitlistSubmit}
                    >
                      {submitting ? 'Adding you…' : w('popup.add')}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* ── STEP: REJECTED ── */}
            {modalStep === 'rejected' && (
              <div className="p-8 text-center">
                <button
                  data-part={part('popup.back')}
                  className="text-xs font-semibold text-hex-muted hover:text-hex-dark mb-6 flex items-center gap-1"
                  onClick={() => setModalStep('confirm')}
                >
                  {w('popup.back')}
                </button>
                <h2 data-part={part('popup.title')} className="font-display text-3xl font-bold text-hex-dark mb-3">
                  {w('popup.noTitle')}
                </h2>
                <Link href="/homepage" data-part={part('popup.button')}
                    className="btn-yellow inline-block px-8 py-3 text-base">
                  {w('popup.noButton')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}