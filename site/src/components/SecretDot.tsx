'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { waitingListService, WaitlistEntry, parseMultiColorParts } from '@/lib/services/waitingListService';
import { COLOR_OPTIONS } from '@/lib/colors';
import { shrinkImage } from '@/lib/shrinkImage';
import { reviewService, UserReview } from '@/lib/services/reviewService';
import { initThemeStore, useThemeState } from '@/lib/themeStore';
import ThemeManager from '@/components/ThemeManager';
import BannedWordsManager from '@/components/BannedWordsManager';
import { suggestionService, PrintSuggestion } from '@/lib/services/suggestionService';
import { createClient, containsNaughtyWord } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import HalfOffImagesManager from '@/components/HalfOffImagesManager';
import FavoriteCustomersManager from '@/components/FavoriteCustomersManager';
import JumpscaresManager from '@/components/JumpscaresManager';
import { BADGE_COLOR_OPTIONS } from '@/lib/badgeColors';
import { ADMIN_CLASS, buildAdminCss } from '@/lib/themes';
import { useAdmin } from '@/lib/supabase/admin';

const PRODUCT_NAMES = [
  'Small Hexagon',
  'Large Hexagon',
  'Shifting Cube',
  'Special',
];

const COLOR_NAMES = [
  'Red',
  'Blue',
  'Orange',
  'Green',
  'Purple',
  'Pink',
  'White',
  'Black',
  'Gray',
  'Beige',
  'Purple Fade',
  'Gold',
  'Galactic',
  'Glow',
  'Clear',
  'Green Fade',
  'Gold Fade',
  'Red Fade',
];

const HOLIDAYS = [
  'Pet Rock',
  'Dwayne the Arocknid Johnson',
  'Dwaynedeer',
  "Dwayne the Walk Johnson",
  'Rock-in-the-box',
  'Rocktuple-T',
];


interface SecretProduct {
  name: string;
  description: string;
  price: string;
  priceNum: number;
  image: string | null;
}

const SECRET_PRODUCTS: SecretProduct[] = [
  {
    name: 'Finger Chopsticks',
    description: 'Small chopsticks you put on your fingers. They make snacking much less messy.',
    price: '$6',
    priceNum: 6,
    image: '/assets/images/2024-01-07_fd37ca4467059-removebg-preview-1775614660564.png',
  },
  {
    name: 'Shrek Wazowski',
    description: 'The face of Shrek, on the body of Mike Wazowski. Everybody loves him!',
    price: '$6',
    priceNum: 6,
    image: '/assets/images/2025-07-28_d1d7e72c77256-removebg-preview-1775615696628.png',
  },
  {
    name: 'The Loaf Lord',
    description: 'The mighty king of loaf. He has phenomenal power.',
    price: '$6',
    priceNum: 6,
    image: '/assets/images/2025-07-07_398f2cc6aa4b88-removebg-preview-1775616515534.png',
  },
  {
    name: 'Gargantuan Shifting Hexagon',
    description: "It's like an upgraded version of the Shifting Cube. It is extremely cool.",
    price: '$20',
    priceNum: 20,
    image: '/assets/images/IMG_1478-removebg-preview-1775682240320.png',
  },
];

const ULTRA_SECRET_PRODUCTS: SecretProduct[] = [
  {
    name: 'Rocktopus',
    description: 'One of the two ultra secret products. Only those in the know can get them.',
    price: '$14',
    priceNum: 14,
    image: '/assets/images/2025-02-09_fbe08563d7618-removebg-preview-1775684233298.png',
  },
  {
    name: 'Shrektopus',
    description: 'One of the two ultra secret products. Only those in the know can get them.',
    price: '$14',
    priceNum: 14,
    image: '/assets/images/4a30bf20-4727-11ef-bf0f-b307257bc261_1_-removebg-preview-1775684834777.png',
  },
];

export type OutOfStockState = {
  items: string[];
  colors: string[];
};

export type RibbonState = Record<string, 'new' | 'popular' | 'recommended' | 'none'>;

export interface CustomMenuItem {
  id: string;
  name: string;
  price: string;
  priceNum: number;
  waitTime: string;
  description: string;
  image: string | null;
  multiColors?: { label: string }[];
  badge?: string | null;
  badgeColor?: string;
}

// In-memory pub/sub so ProductsGrid (same tab) reacts instantly
let _outOfStock: OutOfStockState = { items: [], colors: [] };
let _listeners: Array<(s: OutOfStockState) => void> = [];

export function subscribeOutOfStock(fn: (s: OutOfStockState) => void) {
  _listeners.push(fn);
  return () => { _listeners = _listeners.filter((l) => l !== fn); };
}

function broadcastLocal(next: OutOfStockState) {
  _outOfStock = next;
  _listeners.forEach((fn) => fn(next));
}

export function getOutOfStock() {
  return _outOfStock;
}

// Ribbon pub/sub
let _ribbons: RibbonState = {};
let _ribbonListeners: Array<(r: RibbonState) => void> = [];

export function subscribeRibbons(fn: (r: RibbonState) => void) {
  _ribbonListeners.push(fn);
  return () => { _ribbonListeners = _ribbonListeners.filter((l) => l !== fn); };
}

function broadcastRibbons(next: RibbonState) {
  _ribbons = next;
  _ribbonListeners.forEach((fn) => fn(next));
}

export function getRibbons() {
  return _ribbons;
}

// Custom menu items pub/sub
let _customItems: CustomMenuItem[] = [];
let _customItemListeners: Array<(items: CustomMenuItem[]) => void> = [];

export function subscribeCustomItems(fn: (items: CustomMenuItem[]) => void) {
  _customItemListeners.push(fn);
  return () => { _customItemListeners = _customItemListeners.filter((l) => l !== fn); };
}

function broadcastCustomItems(items: CustomMenuItem[]) {
  _customItems = items;
  _customItemListeners.forEach((fn) => fn(items));
}

export function getCustomItems(): CustomMenuItem[] {
  return _customItems;
}

// Supabase helpers for custom items
async function fetchCustomItemsFromDB(): Promise<CustomMenuItem[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('product_states')
    .select('values')
    .eq('id', 'custom_menu_items')
    .single();
  if (!data?.values?.length) return [];
  try {
    return JSON.parse(data.values[0]) as CustomMenuItem[];
  } catch { return []; }
}

async function persistCustomItems(items: CustomMenuItem[]): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase
    .from('product_states')
    .upsert({ id: 'custom_menu_items', values: [JSON.stringify(items)], updated_at: new Date().toISOString() });
  return !error;
}

export async function initCustomItems() {
  const items = await fetchCustomItemsFromDB();
  _customItems = items;
  broadcastCustomItems(items);
}

// ── Supabase helpers ──────────────────────────────────────────────────────────

async function fetchOOSFromDB(): Promise<OutOfStockState> {
  const supabase = createClient();
  const { data } = await supabase
    .from('product_states')
    .select('id, values');
  if (!data) return { items: [], colors: [] };
  const itemsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_items');
  const colorsRow = data.find((r: { id: string; values: string[] }) => r.id === 'oos_colors');
  return {
    items: itemsRow?.values ?? [],
    colors: colorsRow?.values ?? [],
  };
}

async function persistOOS(next: OutOfStockState) {
  const supabase = createClient();
  await Promise.all([
    supabase
      .from('product_states')
      .upsert({ id: 'oos_items', values: next.items, updated_at: new Date().toISOString() }),
    supabase
      .from('product_states')
      .upsert({ id: 'oos_colors', values: next.colors, updated_at: new Date().toISOString() }),
  ]);
}

async function persistSeasonal(holiday: string) {
  const supabase = createClient();
  await supabase
    .from('product_states')
    .update({ values: [holiday], updated_at: new Date().toISOString() })
    .eq('id', 'seasonal');
}

async function persistRibbons(ribbons: RibbonState) {
  const supabase = createClient();
  const values = Object.entries(ribbons).map(([product, ribbon]) => `${product}::${ribbon}`);
  await supabase
    .from('product_states')
    .upsert({ id: 'ribbons', values, updated_at: new Date().toISOString() });
}

// ─────────────────────────────────────────────────────────────────────────────

type CreatorView =
  | 'menu' | 'oos-ask' | 'oos-items' | 'oos-colors' | 'restock-ask' | 'restock-items' | 'restock-colors' | 'move-names' | 'seasonal' | 'remove-names' | 'mark-ready' | 'secret-menu' | 'add-ribbon' | 'add-ribbon-pick' | 'add-badge' | 'add-badge-pick' | 'pic-chance' | 'remove-reviews' | 'reviews-toggle' | 'themes' | 'banned-words' | 'suggestions' | 'half-off-images' | 'favorite-customers' | 'jumpscares' | 'product-add' | 'product-manage';
type SecretBuyStep = 'color' | 'confirm' | 'waitlist' | 'done';

type UltraView = 'landing' | 'products' | 'admin' | 'admin-add' | 'admin-remove';

// Badge pub/sub (text badges for any item)
export interface ItemBadge { text: string; color: string; }
let _itemBadges: Record<string, ItemBadge> = {};
let _itemBadgeListeners: Array<(b: Record<string, ItemBadge>) => void> = [];

export function subscribeItemBadges(fn: (b: Record<string, ItemBadge>) => void) {
  _itemBadgeListeners.push(fn);
  return () => { _itemBadgeListeners = _itemBadgeListeners.filter((l) => l !== fn); };
}

function broadcastItemBadges(next: Record<string, ItemBadge>) {
  _itemBadges = next;
  _itemBadgeListeners.forEach((fn) => fn(next));
}

export function getItemBadges(): Record<string, ItemBadge> {
  return _itemBadges;
}

async function fetchItemBadgesFromDB(): Promise<Record<string, ItemBadge>> {
  const supabase = createClient();
  const { data } = await supabase
    .from('product_states')
    .select('values')
    .eq('id', 'item_badges')
    .single();
  if (!data?.values?.length) return {};
  try {
    return JSON.parse(data.values[0]) as Record<string, ItemBadge>;
  } catch { return {}; }
}

async function persistItemBadges(badges: Record<string, ItemBadge>) {
  const supabase = createClient();
  await supabase
    .from('product_states')
    .upsert({ id: 'item_badges', values: [JSON.stringify(badges)], updated_at: new Date().toISOString() });
}

async function persistPicChance(value: number) {
  const supabase = createClient();
  let history: { t: number; v: number }[] = [];
  try {
    const { data } = await supabase
      .from('product_states')
      .select('values')
      .eq('id', 'pic_chance')
      .single();
    const raw = data?.values?.[1];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) history = parsed;
    } else {
      const prev = parseFloat(data?.values?.[0] ?? '');
      history = [{ t: 0, v: isNaN(prev) ? 2 : prev }];
    }
  } catch {
    history = [{ t: 0, v: 2 }];
  }
  history.push({ t: Date.now(), v: value });
  history = history.slice(-200);
  await supabase
    .from('product_states')
    .upsert({ id: 'pic_chance', values: [String(value), JSON.stringify(history)], updated_at: new Date().toISOString() });
  return history;
}

function WaitlistColorDisplay({ entry, size = 'sm' }: { entry: WaitlistEntry; size?: 'sm' | 'md' }) {
  if (!entry.colorName) return null;
  const dot = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const multiParts = parseMultiColorParts(entry.colorName, entry.colorHex);
  if (multiParts) {
    return (
      <span className="flex flex-col gap-0.5 flex-shrink-0 min-w-0">
        {multiParts.map((part, i) => (
          <span key={i} className="flex items-center gap-1 min-w-0">
            <span className={`${dot} rounded-full border border-gray-300 flex-shrink-0`} style={{ background: part.hex }} />
            <span className="text-xs text-gray-500 break-words">{part.label}: {part.name}</span>
          </span>
        ))}
      </span>
    );
  }
  const label = entry.colorName2 ? `${entry.colorName} / ${entry.colorName2}` : entry.colorName;
  return (
    <span className="flex items-center gap-1 flex-shrink-0" title={label}>
      <span className={`${dot} rounded-full border border-gray-300 flex-shrink-0`} style={{ background: entry.colorHex }} />
      {entry.colorHex2 && <span className={`${dot} rounded-full border border-gray-300 flex-shrink-0`} style={{ background: entry.colorHex2 }} />}
      <span className="text-xs text-gray-500">{label}</span>
    </span>
  );
}

/** One change in the admin menu that can be taken back. */
interface UndoStep {
  label: string;
  /** Takes the change back; false if it didn't save. */
  run: () => Promise<boolean>;
}

export default function SecretDot() {
  const router = useRouter();
  const [showPrompt, setShowPrompt] = useState(false);
  const [showChoice, setShowChoice] = useState(false);
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('');
  // Admin = signed in to Supabase as a user in public.admins. The database enforces it.
  const { isAdmin: accessGranted, signIn: adminSignIn, signOut: adminSignOut } = useAdmin();
  const [emailInput, setEmailInput] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [showCreatorMenu, setShowCreatorMenu] = useState(false);
  const [creatorView, setCreatorView] = useState<CreatorView>('menu');
  const [localOOS, setLocalOOS] = useState<OutOfStockState>({ items: [], colors: [] });
  const [selectedHoliday, setSelectedHoliday] = useState<string | null>(null);
  const [localRibbons, setLocalRibbons] = useState<RibbonState>({});
  const [ribbonPickProduct, setRibbonPickProduct] = useState<string | null>(null);
  const [localItemBadges, setLocalItemBadges] = useState<Record<string, ItemBadge>>({});
  const [badgePickProduct, setBadgePickProduct] = useState<string | null>(null);
  const [badgePickText, setBadgePickText] = useState('');
  const [badgePickColor, setBadgePickColor] = useState('bg-hex-yellow text-hex-dark');
  const [picChance, setPicChance] = useState(2);
  const picChanceTimer = useRef<NodeJS.Timeout | null>(null);

  // Design version (the secret dot lives outside DesignShell, so read the theme store directly).
  // The menu gets the base design's look plus the theme's own colors, fonts
  // and corners (buildAdminCss keeps the text readable whatever the theme).
  const { active: activeDesign } = useThemeState();
  useEffect(() => {
    initThemeStore();
  }, []);
  const designVersion = activeDesign.base;
  const adminCss = buildAdminCss(activeDesign);
  const secretThemeClass = `${adminCss ? `${ADMIN_CLASS} ` : ''}${
    designVersion === '1.0' ? 'secret-theme' : designVersion === '1.2' ? 'secret-theme home-dark home-glass' : 'secret-theme home-dark'}`;

  // Undo: the changes made since the menu was opened, newest last. Closing the
  // menu forgets them.
  const [undoStack, setUndoStack] = useState<UndoStep[]>([]);
  const [undoing, setUndoing] = useState(false);
  const [undoNotice, setUndoNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const addUndo = (step: UndoStep) => {
    setActionError('');
    setUndoNotice('');
    setUndoStack((prev) => [...prev.slice(-19), step]);
  };
  const clearUndo = () => {
    setUndoStack([]);
    setUndoNotice('');
    setActionError('');
  };
  const NOT_SAVED = 'That didn’t save. Check your internet and that you’re still signed in, then try again.';

  // Reviews removal state
  const [reviewList, setReviewList] = useState<UserReview[]>([]);
  const [reviewListLoading, setReviewListLoading] = useState(false);
  const fetchReviewList = useCallback(async () => {
    setReviewListLoading(true);
    const data = await reviewService.getAll();
    setReviewList(data);
    setReviewListLoading(false);
  }, []);
  useEffect(() => {
    if (creatorView === 'remove-reviews') fetchReviewList();
  }, [creatorView, fetchReviewList]);
  // Reviews on/off setting (null = not loaded yet)
  const [reviewsEnabled, setReviewsEnabled] = useState<boolean | null>(null);
  const [reviewsToggleSaving, setReviewsToggleSaving] = useState(false);
  const [reviewsToggleError, setReviewsToggleError] = useState('');
  const handleToggleReviews = async () => {
    if (reviewsEnabled === null || reviewsToggleSaving) return;
    const next = !reviewsEnabled;
    setReviewsToggleSaving(true);
    setReviewsToggleError('');
    const ok = await reviewService.setEnabled(next);
    setReviewsToggleSaving(false);
    if (ok) setReviewsEnabled(next);
    else setReviewsToggleError('Could not save. Check you are signed in and try again.');
  };
  const handleRemoveReview = async (id: string) => {
    const index = reviewList.findIndex((r) => r.id === id);
    const review = reviewList[index];
    if (!review) return;
    setReviewList((prev) => prev.filter((r) => r.id !== id));
    if (!(await reviewService.remove(id))) {
      setActionError(NOT_SAVED);
      fetchReviewList();
      return;
    }
    addUndo({
      label: `Removed the review by ${review.name}`,
      run: async () => {
        const ok = await reviewService.restore(review, index);
        await fetchReviewList();
        return ok;
      },
    });
  };

  // Print suggestions state
  const [suggestionList, setSuggestionList] = useState<PrintSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const fetchSuggestions = useCallback(async () => {
    setSuggestionsLoading(true);
    const data = await suggestionService.getAll();
    setSuggestionList(data);
    setSuggestionsLoading(false);
  }, []);
  useEffect(() => {
    if (creatorView === 'suggestions') fetchSuggestions();
  }, [creatorView, fetchSuggestions]);
  const handleToggleStar = async (id: string, starred: boolean) => {
    setSuggestionList((prev) => prev.map((s) => (s.id === id ? { ...s, starred } : s)));
    const ok = await suggestionService.setStarred(id, starred);
    if (!ok) setSuggestionList((prev) => prev.map((s) => (s.id === id ? { ...s, starred: !starred } : s)));
  };
  const handleDeleteSuggestion = async (id: string) => {
    const suggestion = suggestionList.find((s) => s.id === id);
    if (!suggestion) return;
    setSuggestionList((prev) => prev.filter((s) => s.id !== id));
    if (!(await suggestionService.remove(id))) {
      setActionError(NOT_SAVED);
      fetchSuggestions();
      return;
    }
    addUndo({
      label: `Deleted the suggestion “${suggestion.suggestion.length > 40 ? `${suggestion.suggestion.slice(0, 40)}…` : suggestion.suggestion}”`,
      run: async () => {
        const ok = await suggestionService.restore(suggestion);
        await fetchSuggestions();
        return ok;
      },
    });
  };

  // Ultra secret dot state
  const [showUltraPrompt, setShowUltraPrompt] = useState(false);
  const [ultraInput, setUltraInput] = useState('');
  const [ultraMessage, setUltraMessage] = useState('');
  const [ultraGranted, setUltraGranted] = useState(false);
  const [ultraView, setUltraView] = useState<UltraView>('landing');

  // Admin second code gate
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [adminCodeMessage, setAdminCodeMessage] = useState('');
  const [adminCodeGranted, setAdminCodeGranted] = useState(false);
  const [showAdminCodePrompt, setShowAdminCodePrompt] = useState(false);

  // Admin state
  const [customItems, setCustomItems] = useState<CustomMenuItem[]>([]);
  const customItemsRef = useRef(customItems);
  customItemsRef.current = customItems;
  const [adminAddName, setAdminAddName] = useState('');
  const [adminAddPrice, setAdminAddPrice] = useState('');
  const [adminAddWait, setAdminAddWait] = useState('');
  const [adminAddDesc, setAdminAddDesc] = useState('');
  const [adminAddImage, setAdminAddImage] = useState<string | null>(null);
  const [adminAddError, setAdminAddError] = useState('');
  const [adminAddSuccess, setAdminAddSuccess] = useState(false);
  const [adminAddMultiColors, setAdminAddMultiColors] = useState<{ label: string }[]>([]);
  const [adminEditingId, setAdminEditingId] = useState<string | null>(null);
  const [adminDragId, setAdminDragId] = useState<string | null>(null);
  const [adminDragOverId, setAdminDragOverId] = useState<string | null>(null);
  const adminFileRef = useRef<HTMLInputElement>(null);

  // Ultra secret buy flow
  const [ultraBuyingProduct, setUltraBuyingProduct] = useState<SecretProduct | null>(null);
  const [ultraBuyStep, setUltraBuyStep] = useState<SecretBuyStep>('color');
  const [ultraBuyColor, setUltraBuyColor] = useState<typeof COLOR_OPTIONS[0] | null>(null);
  const [ultraBuyName, setUltraBuyName] = useState('');
  const [ultraBuySubmitted, setUltraBuySubmitted] = useState(false);

  // Secret menu buy flow
  const [buyingProduct, setBuyingProduct] = useState<SecretProduct | null>(null);
  const [buyStep, setBuyStep] = useState<SecretBuyStep>('color');
  const [buyColor, setBuyColor] = useState<typeof COLOR_OPTIONS[0] | null>(null);
  const [buyName, setBuyName] = useState('');
  const [buySubmitted, setBuySubmitted] = useState(false);

  // Waiting list state
  const [waitList, setWaitList] = useState<WaitlistEntry[]>([]);
  const [waitListLoading, setWaitListLoading] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);

  // Remove names state
  const [removeSelectedEntry, setRemoveSelectedEntry] = useState<WaitlistEntry | null>(null);
  const [removeConfirming, setRemoveConfirming] = useState(false);

  // Move names by position input state
  const [moveTargetInputs, setMoveTargetInputs] = useState<Record<string, string>>({});
  const [moveErrors, setMoveErrors] = useState<Record<string, string>>({});

  const fetchWaitList = useCallback(async () => {
    setWaitListLoading(true);
    const data = await waitingListService.getAll();
    setWaitList(data);
    setWaitListLoading(false);
  }, []);

  useEffect(() => {
    if (creatorView === 'move-names' || creatorView === 'remove-names' || creatorView === 'mark-ready') {
      fetchWaitList();
    }
  }, [creatorView, fetchWaitList]);

  useEffect(() => {
    if (creatorView === 'seasonal') {
      const supabase = createClient();
      supabase
        .from('product_states')
        .select('values')
        .eq('id', 'seasonal')
        .single()
        .then(({ data }) => {
          if (data?.values?.[0]) setSelectedHoliday(data.values[0]);
        });
    }
  }, [creatorView]);

  // Load custom items on mount
  useEffect(() => {
    fetchCustomItemsFromDB().then((items) => {
      _customItems = items;
      setCustomItems(items);
      broadcastCustomItems(items);
    });
    // Load OOS state on mount
    fetchOOSFromDB().then((oos) => {
      setLocalOOS(oos);
      broadcastLocal(oos);
    });
    // Load item badges on mount
    fetchItemBadgesFromDB().then((badges) => {
      _itemBadges = badges;
      setLocalItemBadges(badges);
      broadcastItemBadges(badges);
    });
    // Load picture chance on mount
    createClient()
      .from('product_states')
      .select('values')
      .eq('id', 'pic_chance')
      .single()
      .then(({ data }: { data: { values: string[] } | null }) => {
        const v = parseFloat(data?.values?.[0] ?? '');
        if (!isNaN(v)) setPicChance(Math.min(100, Math.max(0, v)));
      });
  }, []);

  // ── Menu organisation: groups, search, counts, breadcrumbs ──────────────────
  const [openGroup, setOpenGroup] = useState<string | null>('orders');
  const [listSearch, setListSearch] = useState('');
  const [menuCounts, setMenuCounts] = useState<{ waiting: number; notReady: number; suggestions: number; newSuggestions: number; reviews: number }>({
    waiting: 0, notReady: 0, suggestions: 0, newSuggestions: 0, reviews: 0,
  });

  const refreshMenuCounts = useCallback(async () => {
    const [wl, sg, rv, reviewsOn] = await Promise.all([
      waitingListService.getAll(),
      suggestionService.getAll(),
      reviewService.getAll(),
      reviewService.isEnabled(),
    ]);
    setReviewsEnabled(reviewsOn);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    setMenuCounts({
      waiting: wl.length,
      notReady: wl.filter((e) => !e.orderReady).length,
      suggestions: sg.length,
      newSuggestions: sg.filter((s) => new Date(s.createdAt).getTime() > weekAgo).length,
      reviews: rv.length,
    });
  }, []);

  useEffect(() => {
    if (showCreatorMenu && creatorView === 'menu') refreshMenuCounts();
  }, [showCreatorMenu, creatorView, refreshMenuCounts]);

  // Clear the search box whenever the user moves to a different screen of the menu
  useEffect(() => {
    setListSearch('');
  }, [creatorView]);

  const VIEW_INFO: Record<string, { label: string; group: string; parent?: CreatorView }> = {
    'oos-ask': { label: 'Mark out of stock', group: 'Products' },
    'oos-items': { label: 'Items', group: 'Products', parent: 'oos-ask' },
    'oos-colors': { label: 'Colors', group: 'Products', parent: 'oos-ask' },
    'restock-ask': { label: 'Restock', group: 'Products' },
    'restock-items': { label: 'Items', group: 'Products', parent: 'restock-ask' },
    'restock-colors': { label: 'Colors', group: 'Products', parent: 'restock-ask' },
    'move-names': { label: 'Move names on list', group: 'Orders' },
    'remove-names': { label: 'Remove names from list', group: 'Orders' },
    'mark-ready': { label: 'Mark orders as ready', group: 'Orders' },
    'remove-reviews': { label: 'Remove reviews', group: 'Orders' },
    'suggestions': { label: 'Suggested prints', group: 'Orders' },
    'add-badge': { label: 'Text badge on item', group: 'Products' },
    'add-badge-pick': { label: 'Edit badge', group: 'Products', parent: 'add-badge' },
    'add-ribbon': { label: 'Ribbon on item', group: 'Products' },
    'add-ribbon-pick': { label: 'Pick ribbon', group: 'Products', parent: 'add-ribbon' },
    'pic-chance': { label: 'Half off image rarity', group: 'Images' },
    'half-off-images': { label: 'Half off images', group: 'Images' },
    'favorite-customers': { label: 'Favorite customers', group: 'Orders' },
    'jumpscares': { label: 'Jumpscares', group: 'Images' },
    'product-add': { label: 'Add a product', group: 'Products' },
    'product-manage': { label: 'Edit, reorder or remove products', group: 'Products' },
    'seasonal': { label: 'Change special product', group: 'Settings' },
    'reviews-toggle': { label: 'Reviews on homepage', group: 'Settings' },
    'themes': { label: 'Themes', group: 'Settings' },
    'banned-words': { label: 'Blocked words', group: 'Settings' },
    'secret-menu': { label: 'View Secret Menu', group: 'Settings' },
  };

  const matchesSearch = (...parts: Array<string | null | undefined>) => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return true;
    return parts.some((p) => (p ?? '').toLowerCase().includes(q));
  };

  const visibleWaitList = waitList
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => matchesSearch(entry.name, entry.product, entry.colorName, entry.colorName2));

  const sortedSuggestions = [...suggestionList]
    .sort((a, b) => {
      if (a.starred !== b.starred) return a.starred ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .filter((s) => matchesSearch(s.suggestion));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    const error = await adminSignIn(emailInput, input);
    setSigningIn(false);
    setInput('');
    setMessage(error ?? 'Access granted.');
  };

  const handleClose = () => {
    setShowPrompt(false);
    setShowChoice(false);
    setMessage('');
    setInput('');
    clearUndo();
  };

  const handleUndo = async () => {
    const step = undoStack[undoStack.length - 1];
    if (!step || undoing) return;
    setUndoing(true);
    setActionError('');
    setUndoNotice('');
    let ok = false;
    try {
      ok = await step.run();
    } catch (e) {
      console.error('Error undoing:', e);
    }
    setUndoing(false);
    if (!ok) {
      setActionError('Couldn’t undo that. Check your internet and that you’re still signed in, then try again.');
      return;
    }
    setUndoStack((prev) => prev.filter((s) => s !== step));
    setUndoNotice(`Undone: ${step.label}`);
    refreshMenuCounts();
  };


  // const containsBadWord = (text: string) => BAD_WORDS.some((w) => text.toLowerCase().includes(w));

  // ── Ultra buy flow helpers ──────────────────────────────────────────────────

  const openUltraBuy = (product: SecretProduct) => {
    setUltraBuyingProduct(product);
    setUltraBuyStep('color');
    setUltraBuyColor(null);
    setUltraBuyName('');
    setUltraBuySubmitted(false);
  };

  const closeUltraBuy = () => {
    setUltraBuyingProduct(null);
    setUltraBuyStep('color');
    setUltraBuyColor(null);
    setUltraBuyName('');
    setUltraBuySubmitted(false);
    setUltraView('products');
  };

  const openBuy = (product: SecretProduct) => {
    setBuyingProduct(product);
    setBuyStep('color');
    setBuyColor(null);
    setBuyName('');
    setBuySubmitted(false);
  };

  const closeBuy = () => {
    setBuyingProduct(null);
    setBuyStep('color');
    setBuyColor(null);
    setBuyName('');
    setBuySubmitted(false);
  };

  const handleUltraBuyWaitlistSubmit = async () => {
    if (!ultraBuyingProduct || !ultraBuyName.trim() || !ultraBuyColor) return;
    const entry = await waitingListService.add(
      ultraBuyName.trim(),
      ultraBuyingProduct.name,
      ultraBuyColor.name,
      ultraBuyColor.hex,
    );
    if (entry) {
      setUltraBuySubmitted(true);
      setUltraBuyStep('done');
    }
  };

  const handleBuyWaitlistSubmit = async () => {
    if (!buyingProduct || !buyName.trim() || !buyColor) return;
    const entry = await waitingListService.add(
      buyName.trim(),
      buyingProduct.name,
      buyColor.name,
      buyColor.hex,
    );
    if (entry) {
      setBuySubmitted(true);
      setBuyStep('done');
    }
  };

  const ultraTotalBuyPrice = ultraBuyingProduct && ultraBuyColor
    ? ultraBuyingProduct.priceNum + ultraBuyColor.upcharge
    : ultraBuyingProduct?.priceNum ?? null;

  // ── Move by position handler ────────────────────────────────────────────────

  const handleMoveByPosition = async (entryId: string, currentIdx: number) => {
    const inputVal = moveTargetInputs[entryId];
    if (!inputVal) return;
    const targetPos = parseInt(inputVal, 10);

    if (isNaN(targetPos) || targetPos <= 0) {
      setMoveErrors((prev) => ({ ...prev, [entryId]: 'Error: position must be 1 or higher' }));
      return;
    }
    if (targetPos > waitList.length) {
      setMoveErrors((prev) => ({ ...prev, [entryId]: `Error: max position is ${waitList.length}` }));
      return;
    }
    if (targetPos === currentIdx + 1) {
      setMoveErrors((prev) => ({ ...prev, [entryId]: 'Error: already at that position' }));
      return;
    }

    setMoveErrors((prev) => { let next = { ...prev }; delete next[entryId]; return next; });

    const dropIdx = targetPos - 1;
    setMovingId(entryId);

    // Build the new order, then re-stamp joined_at so the order is unambiguous
    // (keeps the original earliest time, spaced 1 second apart, only updating changed rows).
    const reordered = [...waitList];
    const [moved] = reordered.splice(currentIdx, 1);
    reordered.splice(dropIdx, 0, moved);
    const baseTime = Math.min(...waitList.map((e) => new Date(e.joinedAt).getTime()));
    const updates = reordered
      .map((e, i) => ({ id: e.id, joinedAt: new Date(baseTime + i * 1000).toISOString(), before: e.joinedAt }))
      .filter((u) => new Date(u.before).toISOString() !== u.joinedAt);
    const problem = await waitingListService.setJoinedTimes(updates);
    if (problem) {
      setMoveErrors((prev) => ({ ...prev, [entryId]: `Error: ${problem}` }));
    }
    // Even after a problem, some rows may have moved
    addUndo({
      label: `Moved ${moved.name || 'a name'} from ${currentIdx + 1} to ${targetPos}`,
      run: async () => {
        const failed = await waitingListService.setJoinedTimes(updates.map((u) => ({ id: u.id, joinedAt: u.before })));
        await fetchWaitList();
        return !failed;
      },
    });

    setMoveTargetInputs((prev) => { let next = { ...prev }; delete next[entryId]; return next; });
    await fetchWaitList();
    setMovingId(null);
  };

  // ── Mark order ready ────────────────────────────────────────────────────────

  const handleToggleReady = async (entry: WaitlistEntry) => {
    const newReady = !entry.orderReady;
    setWaitList((prev) => prev.map((e) => e.id === entry.id ? { ...e, orderReady: newReady } : e));
    if (!(await waitingListService.markReady(entry.id, newReady))) {
      setActionError(NOT_SAVED);
      fetchWaitList();
      return;
    }
    addUndo({
      label: `Marked ${entry.name}’s order ${newReady ? 'ready' : 'not ready'}`,
      run: async () => {
        const ok = await waitingListService.markReady(entry.id, !newReady);
        await fetchWaitList();
        return ok;
      },
    });
  };

  // ── Remove names ────────────────────────────────────────────────────────────

  const handleRemoveConfirm = async () => {
    if (!removeSelectedEntry) return;
    const removed = await waitingListService.remove(removeSelectedEntry.id);
    setRemoveSelectedEntry(null);
    setRemoveConfirming(false);
    if (removed) {
      addUndo({
        label: `Removed ${removeSelectedEntry.name} from the list`,
        run: async () => {
          const ok = await waitingListService.restore(removed);
          await fetchWaitList();
          return ok;
        },
      });
    } else {
      setActionError(NOT_SAVED);
    }
    await fetchWaitList();
  };

  const totalBuyPrice = buyingProduct && buyColor
    ? buyingProduct.priceNum + buyColor.upcharge
    : buyingProduct?.priceNum ?? null;

  // Admin helpers
  const handleAdminImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readAdminImageFile(file);
  };

  const readAdminImageFile = (file: Blob) => {
    shrinkImage(file).then(setAdminAddImage).catch(() => {});
  };

  // Paste an image (Ctrl/Cmd+V) while the admin add/edit form is showing
  useEffect(() => {
    if (!(showCreatorMenu && creatorView === 'product-add')) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            readAdminImageFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [showCreatorMenu, creatorView]);

  const handleAdminPasteButton = async () => {
    setAdminAddError('');
    try {
      if (!navigator.clipboard?.read) {
        setAdminAddError('Your browser blocks button paste. Press Ctrl+V (or Cmd+V) instead.');
        return;
      }
      const clipItems = await navigator.clipboard.read();
      for (const item of clipItems) {
        const type = item.types.find((t) => t.startsWith('image/'));
        if (type) {
          const blob = await item.getType(type);
          readAdminImageFile(blob);
          return;
        }
      }
      setAdminAddError('No image found on the clipboard.');
    } catch {
      setAdminAddError('Could not read the clipboard. Press Ctrl+V (or Cmd+V) instead.');
    }
  };

  const resetAdminForm = () => {
    setAdminAddName('');
    setAdminAddPrice('');
    setAdminAddWait('');
    setAdminAddDesc('');
    setAdminAddImage(null);
    setAdminAddMultiColors([]);
    setAdminEditingId(null);
    if (adminFileRef.current) adminFileRef.current.value = '';
  };

  const startAdminEdit = (item: CustomMenuItem) => {
    setAdminAddError('');
    setAdminAddSuccess(false);
    setAdminAddName(item.name);
    setAdminAddPrice(String(item.priceNum));
    setAdminAddWait(item.waitTime);
    setAdminAddDesc(item.description);
    setAdminAddImage(item.image);
    setAdminAddMultiColors((item.multiColors ?? []).map((c) => ({ label: c.label })));
    setAdminEditingId(item.id);
    setCreatorView('product-add');
  };

  const startAdminDuplicate = (item: CustomMenuItem) => {
    startAdminEdit(item);
    setAdminAddName(`${item.name} (copy)`);
    setAdminEditingId(null);
  };

  const handleAdminAddItem = async () => {
    setAdminAddError('');
    if (!adminAddName.trim()) { setAdminAddError('Name is required.'); return; }
    const priceNum = parseFloat(adminAddPrice);
    if (isNaN(priceNum) || priceNum < 0) { setAdminAddError('Enter a valid price.'); return; }
    if (!adminAddWait.trim()) { setAdminAddError('Wait time is required.'); return; }
    if (!adminAddDesc.trim()) { setAdminAddError('Description is required.'); return; }

    const cleanedColors = adminAddMultiColors.filter((c) => c.label.trim()).map((c) => ({ label: c.label.trim() }));
    const latest = await fetchCustomItemsFromDB();
    const base = latest.length >= customItems.length ? latest : customItems;
    let updated: CustomMenuItem[];
    if (adminEditingId) {
      updated = base.map((it) =>
        it.id === adminEditingId
          ? {
              ...it,
              name: adminAddName.trim(),
              price: `$${priceNum}`,
              priceNum,
              waitTime: adminAddWait.trim(),
              description: adminAddDesc.trim(),
              image: adminAddImage,
              multiColors: cleanedColors.length > 0 ? cleanedColors : undefined,
            }
          : it
      );
    } else {
      const newItem: CustomMenuItem = {
        id: `custom-${Date.now()}`,
        name: adminAddName.trim(),
        price: `$${priceNum}`,
        priceNum,
        waitTime: adminAddWait.trim(),
        description: adminAddDesc.trim(),
        image: adminAddImage,
        multiColors: cleanedColors.length > 0 ? cleanedColors : undefined,
      };
      updated = [...base.filter((it) => it.id !== newItem.id), newItem];
    }
    setCustomItems(updated);
    broadcastCustomItems(updated);
    await persistCustomItems(updated);
    const wasEditing = !!adminEditingId;
    resetAdminForm();
    if (wasEditing) {
      setCreatorView('product-manage');
      return;
    }
    setAdminAddSuccess(true);
    setTimeout(() => setAdminAddSuccess(false), 2000);
  };

  const handleAdminRemoveItem = async (id: string) => {
    const latest = await fetchCustomItemsFromDB();
    const base = latest.length >= customItems.length ? latest : customItems;
    const index = base.findIndex((item) => item.id === id);
    const item = base[index];
    if (!item) return;
    const updated = base.filter((it) => it.id !== id);
    setCustomItems(updated);
    broadcastCustomItems(updated);
    if (!(await persistCustomItems(updated))) {
      setCustomItems(base);
      broadcastCustomItems(base);
      setActionError(NOT_SAVED);
      return;
    }
    addUndo({
      label: `Removed ${item.name} from the shop`,
      run: async () => {
        const now = await fetchCustomItemsFromDB();
        // A failed read comes back empty; don't save that over the products
        const current = now.length >= customItemsRef.current.length ? now : customItemsRef.current;
        if (current.some((it) => it.id === id)) return true;
        const restored = [...current.slice(0, index), item, ...current.slice(index)];
        if (!(await persistCustomItems(restored))) return false;
        setCustomItems(restored);
        broadcastCustomItems(restored);
        return true;
      },
    });
  };

  const moveAdminItem = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const list = [...customItems];
    const fromIdx = list.findIndex((it) => it.id === fromId);
    const toIdx = list.findIndex((it) => it.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setCustomItems(list);
    broadcastCustomItems(list);
    await persistCustomItems(list);
  };

  const nudgeAdminItem = async (id: string, dir: -1 | 1) => {
    const idx = customItems.findIndex((it) => it.id === id);
    const target = customItems[idx + dir];
    if (idx < 0 || !target) return;
    await moveAdminItem(id, target.id);
  };

  // ── OOS helpers ─────────────────────────────────────────────────────────────

  const markItemOOS = async (name: string) => {
    let next: OutOfStockState = { ...localOOS, items: [...localOOS.items, name] };
    setLocalOOS(next);
    broadcastLocal(next);
    await persistOOS(next);
  };

  const markColorOOS = async (name: string) => {
    let next: OutOfStockState = { ...localOOS, colors: [...localOOS.colors, name] };
    setLocalOOS(next);
    broadcastLocal(next);
    await persistOOS(next);
  };

  const restockItem = async (name: string) => {
    let next: OutOfStockState = { ...localOOS, items: localOOS.items.filter((i) => i !== name) };
    setLocalOOS(next);
    broadcastLocal(next);
    await persistOOS(next);
  };

  const restockColor = async (name: string) => {
    let next: OutOfStockState = { ...localOOS, colors: localOOS.colors.filter((c) => c !== name) };
    setLocalOOS(next);
    broadcastLocal(next);
    await persistOOS(next);
  };

  return (
    <div className={secretThemeClass}>
      {adminCss && <style>{adminCss}</style>}
      {/* Hard-to-see dot */}
      <button
        onClick={() => setShowChoice(true)}
        aria-label="hidden"
        className="fixed bottom-3 right-3 w-2 h-2 rounded-full bg-gray-300 opacity-10 hover:opacity-15 transition-opacity z-50 cursor-default"
      />

      {/* Choice modal: Sign in or Go to Smolt */}
      {showChoice && !showPrompt && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40"
          onClick={() => setShowChoice(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl p-6 w-72 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-gray-700 font-semibold text-center text-sm">What would you like to do?</p>
            <button
              onClick={() => { setShowPrompt(true); setShowChoice(false); }}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-lg py-2 text-sm font-medium transition-colors"
            >
              Sign in
            </button>
            <button
              onClick={() => {
                setShowChoice(false);
                router.push('/smolt');
              }}
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-lg py-2 text-sm font-bold transition-colors"
            >
              Go to Smolt
            </button>
          </div>
        </div>
      )}

      {/* Normal secret dot modal */}
      {showPrompt && (
        <div
          className="secret-overlay fixed inset-0 z-[60] flex items-start sm:items-center justify-center bg-black/40 overflow-y-auto overscroll-contain p-3"
          onClick={handleClose}
        >
          <div
            className="secret-panel relative bg-white rounded-xl shadow-xl p-6 w-80 max-h-[92vh] overflow-y-auto overscroll-contain flex flex-col gap-4 my-auto"
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-gray-800 font-medium text-center">{accessGranted ? 'Admin' : 'Admin sign in'}</p>
            {!accessGranted && (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email"
                  autoComplete="username"
                  autoFocus
                  required
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <input
                  type="password"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  required
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                <button
                  type="submit"
                  disabled={signingIn}
                  className="bg-purple-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-60 transition-colors"
                >
                  {signingIn ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
            )}
            {message && (
              <p className={`text-center text-sm font-bold ${message === 'Access granted.' ? 'text-green-600' : 'text-red-500'}`}>
                {message}
              </p>
            )}
            {accessGranted && (
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => { setShowCreatorMenu((prev) => !prev); setCreatorView('menu'); }}
                  className="w-full flex items-center justify-between bg-purple-50 border border-purple-200 text-purple-700 rounded-lg px-4 py-3.5 text-base font-semibold hover:bg-purple-100 hover:text-purple-700 transition-colors"
                >
                  <span>Show Creator Options</span>
                  <svg
                    className={`w-4 h-4 transition-transform ${showCreatorMenu ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showCreatorMenu && (
                  <div className="flex flex-col gap-1 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                    <h2 className="text-center text-lg font-black text-purple-800 bg-purple-100 border-b border-purple-200 py-3 px-2">Secret Dot Menu</h2>
                    {creatorView !== 'menu' && (
                      <div className="flex flex-col gap-2 p-2 bg-purple-50 border-b border-purple-100">
                        <button
                          type="button"
                          onClick={() => {
                            const info = VIEW_INFO[creatorView];
                            if (info?.parent) setCreatorView(info.parent);
                            else setCreatorView('menu');
                          }}
                          className="w-full flex items-center gap-2 bg-purple-600 text-white rounded-lg px-4 py-3 text-base font-bold hover:bg-purple-700 transition-colors"
                        >
                          <span aria-hidden="true">←</span> Back
                        </button>
                        <nav aria-label="Breadcrumb" className="text-gray-900 flex flex-wrap items-center gap-1 text-base bg-white border border-purple-200 rounded-lg px-2 py-1.5">
                          <button type="button" onClick={() => setCreatorView('menu')} className="text-purple-800 font-bold underline underline-offset-2 py-1 px-1">Main menu</button>
                          {VIEW_INFO[creatorView] && (
                            <>
                              <span aria-hidden="true" className="text-gray-900 font-bold">›</span>
                              <button
                                type="button"
                                onClick={() => { setOpenGroup(VIEW_INFO[creatorView].group.toLowerCase()); setCreatorView('menu'); }}
                                className="text-purple-800 font-bold underline underline-offset-2 py-1 px-1"
                              >
                                {VIEW_INFO[creatorView].group}
                              </button>
                              {VIEW_INFO[creatorView].parent && (
                                <>
                                  <span aria-hidden="true" className="text-gray-900 font-bold">›</span>
                                  <button
                                    type="button"
                                    onClick={() => setCreatorView(VIEW_INFO[creatorView].parent as CreatorView)}
                                    className="text-purple-800 font-bold underline underline-offset-2 py-1 px-1"
                                  >
                                    {VIEW_INFO[VIEW_INFO[creatorView].parent as string]?.label}
                                  </button>
                                </>
                              )}
                              <span aria-hidden="true" className="text-gray-900 font-bold">›</span>
                              <span className="text-gray-900 font-extrabold py-1 px-1">{VIEW_INFO[creatorView].label}</span>
                            </>
                          )}
                        </nav>
                      </div>
                    )}
                    {/* The theme editor has its own Undo */}
                    {creatorView !== 'themes' && (undoStack.length > 0 || undoNotice || actionError) && (
                      <div className="flex flex-col gap-2 p-2 bg-purple-50 border-b border-purple-100">
                        {undoStack.length > 0 && (
                          <button
                            type="button"
                            onClick={handleUndo}
                            disabled={undoing}
                            className="w-full flex items-center gap-3 text-left bg-white border-2 border-purple-400 text-purple-800 rounded-lg px-3 py-2.5 hover:bg-purple-50 transition-colors disabled:opacity-60"
                          >
                            <span className="flex-shrink-0 text-base font-bold">{undoing ? 'Undoing…' : '↶ Undo'}</span>
                            <span className="min-w-0 flex-1 text-xs text-gray-700 break-words">{undoStack[undoStack.length - 1].label}</span>
                            {undoStack.length > 1 && <span className="flex-shrink-0 text-xs font-bold text-purple-700">{undoStack.length} left</span>}
                          </button>
                        )}
                        {undoNotice && <p role="status" className="text-sm font-semibold text-green-700 break-words">✓ {undoNotice}</p>}
                        {actionError && <p role="alert" className="bg-red-600 text-white rounded-lg px-3 py-2 text-sm font-semibold">{actionError}</p>}
                      </div>
                    )}
                    {creatorView === 'menu' && (
                      <div className="flex flex-col gap-2 p-2">
                        {(() => {
                          const optionClass = 'w-full flex items-center justify-between gap-2 text-left px-4 py-3.5 text-base text-gray-800 bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:text-purple-700 transition-colors';
                          const Badge = ({ n, tone = 'purple' }: { n: number; tone?: 'purple' | 'red' | 'amber' }) =>
                            n > 0 ? (
                              <span className={`flex-shrink-0 min-w-[1.5rem] text-center text-xs font-bold rounded-full px-2 py-0.5 text-white ${tone === 'red' ? 'bg-red-500' : tone === 'amber' ? 'bg-amber-500' : 'bg-purple-600'}`}>{n}</span>
                            ) : null;
                          const groups: Array<{
                            key: string;
                            title: string;
                            badge?: React.ReactNode;
                            options: Array<{ label: string; onClick: () => void; badge?: React.ReactNode }>;
                          }> = [
                            {
                              key: 'orders',
                              title: 'Orders',
                              badge: <Badge n={menuCounts.waiting} tone="red" />,
                              options: [
                                { label: 'Mark orders as ready', onClick: () => setCreatorView('mark-ready'), badge: <Badge n={menuCounts.notReady} tone="red" /> },
                                { label: 'Move names on list', onClick: () => setCreatorView('move-names'), badge: <Badge n={menuCounts.waiting} /> },
                                { label: 'Remove names from list', onClick: () => { setRemoveSelectedEntry(null); setRemoveConfirming(false); setCreatorView('remove-names'); } },
                                { label: 'Suggested prints', onClick: () => setCreatorView('suggestions'), badge: <Badge n={menuCounts.newSuggestions} tone="amber" /> },
                                { label: 'Remove reviews', onClick: () => setCreatorView('remove-reviews'), badge: <Badge n={menuCounts.reviews} /> },
                                { label: '★ Favorite customers', onClick: () => setCreatorView('favorite-customers') },
                              ],
                            },
                            {
                              key: 'products',
                              title: 'Products',
                              options: [
                                { label: 'Add a product', onClick: () => { resetAdminForm(); setAdminAddError(''); setAdminAddSuccess(false); setCreatorView('product-add'); } },
                                { label: 'Edit, reorder or remove products', onClick: () => setCreatorView('product-manage'), badge: <Badge n={customItems.length} /> },
                                { label: 'Mark item or color as out of stock', onClick: () => setCreatorView('oos-ask'), badge: <Badge n={localOOS.items.length + localOOS.colors.length} tone="red" /> },
                                { label: 'Restock item or color', onClick: () => setCreatorView('restock-ask') },
                                { label: 'Add text badge to item', onClick: () => { setBadgePickProduct(null); setBadgePickText(''); setBadgePickColor('bg-hex-yellow text-hex-dark'); setCreatorView('add-badge'); } },
                              ],
                            },
                            {
                              key: 'images',
                              title: 'Images',
                              options: [
                                { label: 'Half off images', onClick: () => setCreatorView('half-off-images') },
                                { label: 'Half off image rarity slider', onClick: () => setCreatorView('pic-chance') },
                                { label: 'Jumpscares', onClick: () => setCreatorView('jumpscares') },
                              ],
                            },
                            {
                              key: 'settings',
                              title: 'Settings',
                              options: [
                                { label: 'Change special product', onClick: () => setCreatorView('seasonal') },
                                { label: 'Add or edit themes', onClick: () => setCreatorView('themes') },
                                { label: 'Blocked words', onClick: () => setCreatorView('banned-words') },
                                {
                                  label: 'Reviews on homepage',
                                  onClick: () => { setReviewsToggleError(''); setCreatorView('reviews-toggle'); },
                                  badge: reviewsEnabled === null ? null : (
                                    <span className={`flex-shrink-0 text-center text-xs font-bold rounded-full px-2 py-0.5 text-white ${reviewsEnabled ? 'bg-green-600' : 'bg-gray-500'}`}>{reviewsEnabled ? 'ON' : 'OFF'}</span>
                                  ),
                                },
                                { label: 'View Secret Menu', onClick: () => setCreatorView('secret-menu') },
                              ],
                            },
                          ];
                          return groups.map((g) => {
                            const isOpen = openGroup === g.key;
                            return (
                              <div key={g.key} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                                <button
                                  type="button"
                                  aria-expanded={isOpen}
                                  onClick={() => setOpenGroup(isOpen ? null : g.key)}
                                  className={`w-full flex items-center justify-between gap-2 px-4 py-4 text-base font-bold uppercase tracking-wide transition-colors ${isOpen ? 'bg-purple-600 text-white' : 'bg-white text-purple-800 hover:bg-purple-50'}`}
                                >
                                  <span className="flex items-center gap-2">
                                    {g.title}
                                    {g.badge}
                                  </span>
                                  <svg className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                                {isOpen && (
                                  <div className="flex flex-col gap-2 p-2 bg-gray-50">
                                    {g.options.map((o) => (
                                      <button key={o.label} type="button" className={optionClass} onClick={o.onClick}>
                                        <span>{o.label}</span>
                                        {o.badge}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                    {creatorView === 'oos-ask' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600 mb-1">What do you want to mark out of stock?</p>
                        <button className="w-full text-left px-4 py-3.5 text-base bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:text-purple-700 transition-colors" onClick={() => setCreatorView('oos-items')}>An item</button>
                        <button className="w-full text-left px-4 py-3.5 text-base bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:text-purple-700 transition-colors" onClick={() => setCreatorView('oos-colors')}>A color</button>
                      </div>
                    )}
                    {creatorView === 'oos-items' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap an item to mark it out of stock:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search products..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {[...PRODUCT_NAMES, ...customItems.map((ci) => ci.name)].filter((n) => matchesSearch(n)).map((name) => {
                            const isOOS = localOOS.items.includes(name);
                            return (
                              <button key={name} onClick={() => markItemOOS(name)} disabled={isOOS} className={`w-full text-left px-4 py-3 text-base rounded-lg border transition-colors flex items-center justify-between ${isOOS ? 'bg-red-50 border-red-300 text-red-600 cursor-not-allowed opacity-70' : 'bg-white border-gray-200 text-gray-700 hover:bg-purple-50 hover:text-purple-700'}`}>
                                <span>{name}</span>
                                {isOOS && <span className="text-xs font-bold">Out of Stock</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {creatorView === 'oos-colors' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap a color to mark it out of stock:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search colors..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {COLOR_NAMES.filter((n) => matchesSearch(n)).map((name) => {
                            const isOOS = localOOS.colors.includes(name);
                            return (
                              <button key={name} onClick={() => markColorOOS(name)} disabled={isOOS} className={`w-full text-left px-4 py-3 text-base rounded-lg border transition-colors flex items-center justify-between ${isOOS ? 'bg-red-50 border-red-300 text-red-600 cursor-not-allowed opacity-70' : 'bg-white border-gray-200 text-gray-700 hover:bg-purple-50 hover:text-purple-700'}`}>
                                <span>{name}</span>
                                {isOOS && <span className="text-xs font-bold">Out of Stock</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {creatorView === 'restock-ask' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600 mb-1">What do you want to restock?</p>
                        <button className="w-full text-left px-4 py-3.5 text-base bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:text-purple-700 transition-colors" onClick={() => setCreatorView('restock-items')}>An item</button>
                        <button className="w-full text-left px-4 py-3.5 text-base bg-white border border-gray-200 rounded-lg hover:bg-purple-50 hover:text-purple-700 transition-colors" onClick={() => setCreatorView('restock-colors')}>A color</button>
                      </div>
                    )}
                    {creatorView === 'restock-items' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap an item to restock it:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search products..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {localOOS.items.length === 0 && <p className="text-sm text-gray-400 italic">No items currently out of stock.</p>}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {localOOS.items.filter((n) => matchesSearch(n)).map((name) => (
                            <button key={name} onClick={() => restockItem(name)} className="w-full text-left px-4 py-3 text-base rounded-lg border bg-white border-gray-200 text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors flex items-center justify-between">
                              <span>{name}</span>
                              <span className="text-xs font-bold text-green-600">Restock</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {creatorView === 'restock-colors' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap a color to restock it:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search colors..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {localOOS.colors.length === 0 && <p className="text-sm text-gray-400 italic">No colors currently out of stock.</p>}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {localOOS.colors.filter((n) => matchesSearch(n)).map((name) => (
                            <button key={name} onClick={() => restockColor(name)} className="w-full text-left px-4 py-3 text-base rounded-lg border bg-white border-gray-200 text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors flex items-center justify-between">
                              <span>{name}</span>
                              <span className="text-xs font-bold text-green-600">Restock</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {creatorView === 'product-add' && (
                      <div className="p-3 flex flex-col gap-3">
                        <p className="text-base font-black text-purple-800 text-center">{adminEditingId ? 'Edit Product' : 'Add New Product'}</p>
                        <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
                          <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Product Name *</label>
                            <input type="text" value={adminAddName} onChange={(e) => setAdminAddName(e.target.value)} placeholder="e.g. Mystery Cube" className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Price ($) *</label>
                            <input type="number" min="0" step="0.01" value={adminAddPrice} onChange={(e) => setAdminAddPrice(e.target.value)} placeholder="e.g. 8" className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Wait Time *</label>
                            <input type="text" value={adminAddWait} onChange={(e) => setAdminAddWait(e.target.value)} placeholder="e.g. 2–4 days" className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Description *</label>
                            <textarea value={adminAddDesc} onChange={(e) => setAdminAddDesc(e.target.value)} placeholder="Describe the product..." rows={2} className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400 bg-white resize-none" />
                          </div>
                          <div className="flex flex-col gap-1 border border-gray-200 rounded-lg p-2 bg-white">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Multicolor Options</label>
                              <button type="button" onClick={() => setAdminAddMultiColors((prev) => [...prev, { label: '' }])} className="text-xs bg-purple-600 text-white rounded px-2 py-1 font-bold hover:bg-purple-700 transition-colors">+ Add Color</button>
                            </div>
                            {adminAddMultiColors.length === 0 && (
                              <p className="text-xs text-gray-400 italic">No multicolor options. Click &quot;+ Add Color&quot; to add one.</p>
                            )}
                            {adminAddMultiColors.map((entry, idx) => (
                              <div key={idx} className="flex items-center gap-2 mt-1">
                                <input
                                  type="text"
                                  value={entry.label}
                                  onChange={(e) => {
                                    let updated = [...adminAddMultiColors];
                                    updated[idx] = { label: e.target.value };
                                    setAdminAddMultiColors(updated);
                                  }}
                                  placeholder="Color name (e.g. Red, Blue, Body Color)"
                                  className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-purple-400 bg-white"
                                />
                                <button type="button" onClick={() => setAdminAddMultiColors((prev) => prev.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600 text-sm font-bold flex-shrink-0 px-1">✕</button>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs font-bold text-purple-700 uppercase tracking-wide">Image (optional)</label>
                            <button type="button" onClick={handleAdminPasteButton} className="text-sm font-bold bg-purple-600 text-white rounded-lg px-3 py-2 hover:bg-purple-700 transition-colors">Paste image</button>
                            <input
                              ref={adminFileRef}
                              type="file"
                              accept="image/*"
                              onChange={handleAdminImageUpload}
                              className="text-xs text-gray-600 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-bold file:bg-purple-100 file:text-purple-800 hover:file:bg-purple-200 cursor-pointer"
                            />
                            <p className="text-[11px] text-gray-500">Tip: copy an image, then press Ctrl+V (Cmd+V) here to paste it in.</p>
                            {adminAddImage && (
                              <div className="mt-1 flex items-center gap-2">
                                <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-300 bg-gray-50">
                                  <img src={adminAddImage} alt="preview" className="w-full h-full object-contain p-1" />
                                </div>
                                <button type="button" onClick={() => { setAdminAddImage(null); if (adminFileRef.current) adminFileRef.current.value = ''; }} className="text-xs text-red-500 hover:text-red-700 font-bold">Clear image</button>
                              </div>
                            )}
                          </div>
                        </div>
                        {adminAddError && <p className="text-sm text-red-600 font-bold text-center">{adminAddError}</p>}
                        {adminAddSuccess && <p className="text-sm text-green-600 font-bold text-center">✓ Product added!</p>}
                        <button onClick={handleAdminAddItem} className="w-full bg-purple-600 text-white rounded-lg py-3 text-base font-bold hover:bg-purple-700 transition-colors">{adminEditingId ? 'Save Changes' : 'Add Product'}</button>
                      </div>
                    )}
                    {creatorView === 'product-manage' && (
                      <div className="p-3 flex flex-col gap-3">
                        <div className="text-center">
                          <p className="text-base font-black text-purple-800">Manage Products</p>
                          <p className="text-[11px] text-gray-500">Drag ⠿ (or use ▲▼) to change the order shown in the shop.</p>
                        </div>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search products..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {customItems.length === 0 ? (
                          <p className="text-sm text-gray-400 italic text-center py-2">No custom products added yet.</p>
                        ) : (
                          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                            {customItems.map((item, idx) => ({ item, idx })).filter(({ item }) => matchesSearch(item.name, item.description)).map(({ item, idx }) => (
                              <div
                                key={item.id}
                                draggable
                                onDragStart={() => setAdminDragId(item.id)}
                                onDragOver={(e) => { e.preventDefault(); if (adminDragOverId !== item.id) setAdminDragOverId(item.id); }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  if (adminDragId) moveAdminItem(adminDragId, item.id);
                                  setAdminDragId(null);
                                  setAdminDragOverId(null);
                                }}
                                onDragEnd={() => { setAdminDragId(null); setAdminDragOverId(null); }}
                                className={`flex flex-col gap-2 bg-white border rounded-lg px-3 py-2 ${adminDragOverId === item.id && adminDragId !== item.id ? 'border-purple-500 ring-2 ring-purple-300' : 'border-gray-200'} ${adminDragId === item.id ? 'opacity-50' : ''}`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="cursor-grab text-purple-500 text-lg select-none flex-shrink-0" title="Drag to reorder">⠿</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-gray-800 truncate">{item.name}</p>
                                    <p className="text-xs text-gray-500">{item.price} · {item.waitTime}</p>
                                  </div>
                                  <div className="flex flex-col flex-shrink-0">
                                    <button onClick={() => nudgeAdminItem(item.id, -1)} disabled={idx === 0} className="text-xs leading-none px-1.5 py-1 text-purple-700 disabled:opacity-30" aria-label="Move up">▲</button>
                                    <button onClick={() => nudgeAdminItem(item.id, 1)} disabled={idx === customItems.length - 1} className="text-xs leading-none px-1.5 py-1 text-purple-700 disabled:opacity-30" aria-label="Move down">▼</button>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={() => startAdminEdit(item)} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-2 py-2 text-sm font-bold transition-colors">Edit</button>
                                  <button onClick={() => startAdminDuplicate(item)} className="flex-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-lg px-2 py-2 text-sm font-bold transition-colors">Duplicate</button>
                                  <button onClick={() => handleAdminRemoveItem(item.id)} className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-lg px-2 py-2 text-sm font-bold transition-colors">Remove</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {creatorView === 'pic-chance' && (
                      <div className="p-3 flex flex-col gap-3">
                        <p className="text-sm font-semibold text-gray-600">Chance of a picture in an order circle:</p>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={picChance}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setPicChance(v);
                              if (picChanceTimer.current) clearTimeout(picChanceTimer.current);
                              picChanceTimer.current = setTimeout(() => {
                                persistPicChance(v).then((history) => {
                                  window.dispatchEvent(new CustomEvent('pic-chance-changed', { detail: history }));
                                });
                              }, 400);
                            }}
                            className="flex-1 accent-purple-600"
                          />
                          <span className="text-base font-bold text-purple-700 w-14 text-right">{picChance}%</span>
                        </div>
                      </div>
                    )}
                    {creatorView === 'half-off-images' && (
                      <HalfOffImagesManager onBack={() => setCreatorView('menu')} />
                    )}
                    {creatorView === 'favorite-customers' && <FavoriteCustomersManager />}
                    {creatorView === 'jumpscares' && <JumpscaresManager />}
                    {creatorView === 'seasonal' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Select special product:</p>
                        {HOLIDAYS.map((h) => (
                          <button key={h} onClick={async () => { setSelectedHoliday(h); await persistSeasonal(h); }} className={`w-full text-left px-4 py-3.5 text-base rounded-lg border transition-colors ${selectedHoliday === h ? 'bg-purple-100 border-purple-400 text-purple-700 font-semibold' : 'bg-white border-gray-200 text-gray-700 hover:bg-purple-50 hover:text-purple-700'}`}>{h}</button>
                        ))}
                      </div>
                    )}
                    {creatorView === 'move-names' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Type a position, then tap Move:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search name, product or color..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {waitListLoading && <p className="text-sm text-gray-400 italic">Loading...</p>}
                        {!waitListLoading && visibleWaitList.length === 0 && <p className="text-sm text-gray-400 italic">No matching names.</p>}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {visibleWaitList.map(({ entry, idx }) => (
                            <div
                              key={entry.id}
                              className="flex flex-col gap-0.5"
                            >
                              <div className={`flex flex-col gap-1 px-3 py-2 text-sm rounded-lg border bg-white border-gray-200 ${movingId === entry.id ? 'opacity-50' : ''}`}
                            >
                                <div className="flex items-center gap-2 w-full">
                                  <span className="font-bold text-gray-500 w-6 text-right flex-shrink-0">{idx + 1}.</span>
                                  <span className="font-medium text-gray-800 flex-1 min-w-[4rem] break-words">{entry.name || '(no name)'}</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={waitList.length}
                                    value={moveTargetInputs[entry.id] ?? ''}
                                    onChange={(e) => setMoveTargetInputs((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleMoveByPosition(entry.id, idx); }}
                                    placeholder="#"
                                    disabled={movingId !== null}
                                    className="w-14 flex-shrink-0 border border-gray-300 rounded-md px-1 py-2 text-sm text-gray-800 text-center focus:outline-none focus:ring-2 focus:ring-purple-400"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleMoveByPosition(entry.id, idx)}
                                    disabled={movingId !== null || !moveTargetInputs[entry.id]}
                                    className="flex-shrink-0 text-sm font-bold bg-purple-600 text-white rounded-md px-3 py-2 hover:bg-purple-700 transition-colors disabled:opacity-40"
                                  >
                                    Move
                                  </button>
                                </div>
                                <div className="pl-8 flex flex-col gap-0.5 min-w-0">
                                  {entry.product && <span title={entry.product} className="text-xs text-gray-500 break-words line-clamp-2">{entry.product}</span>}
                                  <WaitlistColorDisplay entry={entry} />
                                </div>
                              </div>
                              {moveErrors[entry.id] && (
                                <p className="text-xs text-red-500 px-3">{moveErrors[entry.id]}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {creatorView === 'remove-names' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap a name to remove it:</p>
                        {!removeConfirming && (
                          <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search name, product or color..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        )}
                        {waitListLoading && <p className="text-sm text-gray-400 italic">Loading...</p>}
                        {!removeConfirming && (
                          <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                            {!waitListLoading && visibleWaitList.length === 0 && <p className="text-sm text-gray-400 italic">No matching names.</p>}
                            {visibleWaitList.map(({ entry }) => (
                              <button key={entry.id} onClick={() => { setRemoveSelectedEntry(entry); setRemoveConfirming(true); }} className="w-full text-left px-4 py-3 text-base rounded-lg border bg-white border-gray-200 text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors flex flex-col gap-1 min-w-0">
                                <span className="min-w-0 flex flex-col gap-0.5">
                                  <span className="font-semibold break-words">{entry.name}</span>
                                  {entry.product && <span title={entry.product} className="text-xs font-normal opacity-80 break-words line-clamp-2">{entry.product}</span>}
                                </span>
                                <WaitlistColorDisplay entry={entry} />
                              </button>
                            ))}
                          </div>
                        )}
                        {removeConfirming && removeSelectedEntry && (
                          <div className="flex flex-col gap-2">
                            <p className="text-base text-gray-700">Remove <strong>{removeSelectedEntry.name}</strong>?</p>
                            {removeSelectedEntry.colorName && (
                              <div className="flex items-center gap-2 text-xs text-gray-600">
                                <span>{removeSelectedEntry.product}</span>
                                <WaitlistColorDisplay entry={removeSelectedEntry} size="md" />
                              </div>
                            )}
                            <div className="flex gap-2">
                              <button onClick={handleRemoveConfirm} className="flex-1 bg-red-500 text-white rounded-lg py-3 text-base font-medium hover:bg-red-600 transition-colors">Remove</button>
                              <button onClick={() => { setRemoveConfirming(false); setRemoveSelectedEntry(null); }} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-3 text-base font-medium hover:bg-gray-200 transition-colors">Cancel</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {creatorView === 'mark-ready' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap an order to mark it ready (or not ready):</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search name, product or color..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {waitListLoading && <p className="text-sm text-gray-400 italic">Loading...</p>}
                        {!waitListLoading && visibleWaitList.length === 0 && <p className="text-sm text-gray-400 italic">No matching names.</p>}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {visibleWaitList.map(({ entry }) => {
                            const multiParts = parseMultiColorParts(entry.colorName ?? '', entry.colorHex ?? '');
                            return (
                            <button key={entry.id} onClick={() => handleToggleReady(entry)} className={`w-full text-left px-4 py-3 text-base rounded-lg border transition-colors flex items-start justify-between gap-3 ${entry.orderReady ? 'bg-green-50 border-green-300 text-green-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-green-50 hover:text-green-700'}`}>
                              <span className="min-w-0 flex-1 flex flex-col gap-1">
                                <span className="font-semibold break-words">{entry.name}</span>
                                {entry.product && <span title={entry.product} className="text-xs font-normal opacity-80 break-words line-clamp-2">{entry.product}</span>}
                                {multiParts ? (
                                  <span className="mt-1 flex flex-col gap-1 rounded-md bg-gray-50 border border-gray-200 px-2 py-1.5">
                                    {multiParts.map((part, i) => (
                                      <span key={i} className="flex items-start gap-2 min-w-0">
                                        <span className="w-4 h-4 mt-0.5 rounded-full border border-gray-300 flex-shrink-0" style={{ background: part.hex }} />
                                        <span className="text-xs font-normal text-gray-700 break-words min-w-0">
                                          <span className="font-semibold">{part.label}:</span> {part.name}
                                        </span>
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="mt-0.5"><WaitlistColorDisplay entry={entry} /></span>
                                )}
                              </span>
                              <span className={`flex-shrink-0 text-xs font-bold rounded-full px-3 py-1 whitespace-nowrap ${entry.orderReady ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700'}`}>{entry.orderReady ? 'Ready' : 'Mark Ready'}</span>
                            </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {creatorView === 'remove-reviews' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Tap Remove on a review to delete it:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search reviews..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {reviewListLoading && <p className="text-sm text-gray-400 italic">Loading...</p>}
                        {!reviewListLoading && reviewList.length === 0 && (
                          <p className="text-sm text-gray-400 italic">No customer reviews yet.</p>
                        )}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {reviewList.filter((r) => matchesSearch(r.text, r.name, r.item)).map((r) => (
                            <div key={r.id} className="w-full px-3 py-2 text-sm rounded-lg border bg-white border-gray-200 text-gray-700 flex items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="break-words">&ldquo;{r.text}&rdquo;</p>
                                <p className="text-xs text-gray-500 break-words">— {r.name}{r.item ? ` · ${r.item}` : ''}{r.unverified ? ' · unverified purchase' : ''}</p>
                                {r.createdAt ? <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleString('en-US')}</p> : null}
                              </div>
                              <button onClick={() => handleRemoveReview(r.id)} className="flex-shrink-0 text-sm font-bold bg-red-500 text-white rounded-lg px-3 py-2 hover:bg-red-600 transition-colors">Remove</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {creatorView === 'themes' && <ThemeManager />}
                    {creatorView === 'banned-words' && <BannedWordsManager />}
                    {creatorView === 'reviews-toggle' && (
                      <div className="p-3 flex flex-col gap-3">
                        <p className="text-sm font-semibold text-gray-600">
                          When reviews are off, the whole reviews section (and its &ldquo;Leave a review&rdquo; button) disappears from the homepage. Existing reviews are kept and come back when you turn reviews on again.
                        </p>
                        {reviewsEnabled === null ? (
                          <p className="text-sm text-gray-400 italic">Loading...</p>
                        ) : (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={reviewsEnabled}
                            onClick={handleToggleReviews}
                            disabled={reviewsToggleSaving}
                            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors disabled:opacity-60"
                          >
                            <span className="text-base font-bold text-gray-800">
                              Reviews are {reviewsEnabled ? 'ON' : 'OFF'}
                            </span>
                            <span className={`relative inline-flex h-7 w-12 flex-shrink-0 rounded-full transition-colors ${reviewsEnabled ? 'bg-green-600' : 'bg-gray-300'}`}>
                              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${reviewsEnabled ? 'left-6' : 'left-1'}`} />
                            </span>
                          </button>
                        )}
                        {reviewsToggleSaving && <p className="text-sm text-gray-400 italic">Saving...</p>}
                        {reviewsToggleError && <p className="text-sm font-semibold text-red-600">{reviewsToggleError}</p>}
                      </div>
                    )}
                    {creatorView === 'suggestions' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Starred suggestions show first, then newest:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search suggestions..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        {suggestionsLoading && <p className="text-sm text-gray-400 italic">Loading...</p>}
                        {!suggestionsLoading && suggestionList.length === 0 && (
                          <p className="text-sm text-gray-400 italic">No suggestions yet.</p>
                        )}
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {sortedSuggestions.map((s) => (
                            <div key={s.id} className={`w-full px-3 py-2 text-sm rounded-lg border text-gray-700 flex items-start gap-2 ${s.starred ? 'bg-yellow-50 border-yellow-300' : 'bg-white border-gray-200'}`}>
                              <div className="flex-1 min-w-0">
                                <p className="break-words">{s.suggestion}</p>
                                <p className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleString('en-US')}</p>
                              </div>
                              <button
                                onClick={() => handleToggleStar(s.id, !s.starred)}
                                aria-label={s.starred ? 'Unstar suggestion' : 'Star suggestion'}
                                className={`flex-shrink-0 text-2xl leading-none px-1 transition-colors ${s.starred ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-400'}`}
                              >
                                {s.starred ? '\u2605' : '\u2606'}
                              </button>
                              <button onClick={() => handleDeleteSuggestion(s.id)} className="flex-shrink-0 text-sm font-bold bg-red-500 text-white rounded-lg px-3 py-2 hover:bg-red-600 transition-colors">Delete</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {creatorView === 'secret-menu' && (
                      <div className="p-3 flex flex-col gap-3 relative">
                        <p className="text-sm font-semibold text-gray-600">Secret Menu</p>
                        <div className="flex flex-col gap-3">
                          {SECRET_PRODUCTS.map((product) => {
                            const isOOS = localOOS.items.includes('Special') || localOOS.items.includes(product.name);
                            return (
                              <div key={product.name} className="flex gap-3 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                                {product.image && (
                                  <div className="w-20 h-20 flex-shrink-0 bg-gray-50 flex items-center justify-center overflow-hidden rounded-tl-xl rounded-br-xl">
                                    <img src={product.image} alt={product.name} className="w-full h-full object-contain p-2" />
                                  </div>
                                )}
                                <div className="flex flex-col justify-center gap-1 py-2 pr-3 min-w-0 flex-1">
                                  <p className="text-sm font-bold text-gray-800 leading-tight">{product.name}</p>
                                  <p className="text-xs text-gray-500 leading-snug line-clamp-2">{product.description}</p>
                                  <div className="flex items-center justify-between mt-1">
                                    <span className="text-sm font-bold text-purple-600">{product.price}</span>
                                    {isOOS ? (
                                      <span className="text-xs font-semibold text-red-500">Out of Stock</span>
                                    ) : (
                                      <button onClick={() => openBuy(product)} className="text-sm bg-purple-600 text-white rounded-lg px-4 py-2 font-medium hover:bg-purple-700 transition-colors">Buy</button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {creatorView === 'add-ribbon' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Pick a product to add a ribbon to:</p>
                        {(['Small Hexagon', 'Large Hexagon', 'Shifting Cube', ...customItems.map((ci) => ci.name)] as const).map((name) => {
                          const current = localRibbons[name];
                          return (
                            <button
                              key={name}
                              onClick={() => { setRibbonPickProduct(name); setCreatorView('add-ribbon-pick'); }}
                              className="w-full text-left px-4 py-3 text-base rounded-lg border bg-white border-gray-200 text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors flex items-center justify-between"
                            >
                              <span>{name}</span>
                              {current && current !== 'none' && (
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor: current === 'new' ? '#5BAD6F' : current === 'popular' ? '#F5C842' : '#6699CC',
                                    color: current === 'popular' ? '#1A1A1A' : '#ffffff',
                                  }}
                                >
                                  {current === 'new' ? 'New' : current === 'popular' ? 'Popular' : 'Recommended'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {creatorView === 'add-ribbon-pick' && ribbonPickProduct && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">
                          Ribbon for <span className="text-purple-700">{ribbonPickProduct}</span>:
                        </p>
                        {([
                          { key: 'new', label: 'New', bg: '#5BAD6F', text: '#ffffff' },
                          { key: 'popular', label: 'Most Popular', bg: '#F5C842', text: '#1A1A1A' },
                          { key: 'recommended', label: 'Recommended', bg: '#6699CC', text: '#ffffff' },
                          { key: 'none', label: 'None', bg: '#e5e7eb', text: '#374151' },
                        ] as const).map(({ key, label, bg, text }) => {
                          const currentVal = localRibbons[ribbonPickProduct];
                          const isActive = key === 'none' ? !currentVal || currentVal === 'none' : currentVal === key;
                          return (
                            <button
                              key={key}
                              onClick={async () => {
                                let next: RibbonState;
                                if (key === 'none') {
                                  // Remove the badge entirely
                                  next = { ...localRibbons };
                                  delete next[ribbonPickProduct];
                                } else {
                                  next = { ...localRibbons, [ribbonPickProduct]: key };
                                }
                                setLocalRibbons(next);
                                broadcastRibbons(next);
                                await persistRibbons(next);
                                setCreatorView('add-ribbon');
                              }}
                              className={`w-full text-left px-4 py-3 text-base rounded-lg border transition-colors flex items-center justify-between ${isActive ? 'border-purple-400 bg-purple-50' : 'border-gray-200 bg-white hover:bg-purple-50 hover:text-purple-700'}`}
                            >
                              <span>{label}</span>
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: bg, color: text }}
                              >
                                {label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {creatorView === 'add-badge' && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">Pick an item to add a text badge to:</p>
                        <input type="search" value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search products..." className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400" />
                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                          {(['Small Hexagon', 'Large Hexagon', 'Shifting Cube', 'Special', ...customItems.map((ci) => ci.name)] as const).filter((n) => matchesSearch(n)).map((name) => {
                            const current = localItemBadges[name];
                            return (
                              <button
                                key={name}
                                onClick={() => {
                                  setBadgePickProduct(name);
                                  setBadgePickText(current?.text ?? '');
                                  setBadgePickColor(current?.color ?? 'bg-hex-yellow text-hex-dark');
                                  setCreatorView('add-badge-pick');
                                }}
                                className="w-full text-left px-4 py-3 text-base rounded-lg border bg-white border-gray-200 text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors flex items-center justify-between"
                              >
                                <span>{name}</span>
                                {current?.text && (
                                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${current.color}`}>
                                    {current.text}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {creatorView === 'add-badge-pick' && badgePickProduct && (
                      <div className="p-3 flex flex-col gap-2">
                        <p className="text-sm font-semibold text-gray-600">
                          Badge for <span className="text-purple-700">{badgePickProduct}</span>:
                        </p>
                        <input
                          type="text"
                          value={badgePickText}
                          onChange={(e) => setBadgePickText(e.target.value)}
                          placeholder="e.g. New, Hot, Limited..."
                          className="border border-gray-300 rounded-lg px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-400"
                        />
                        {badgePickText.trim() && (
                          <div className="flex flex-col gap-1">
                            <p className="text-xs font-semibold text-gray-500">Badge style:</p>
                            <div className="flex flex-wrap gap-1 max-h-48 overflow-y-auto overscroll-contain pr-1">
                              {BADGE_COLOR_OPTIONS.map((style) => (
                                <button
                                  key={style.value}
                                  type="button"
                                  onClick={() => setBadgePickColor(style.value)}
                                  className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border-2 transition-all ${badgePickColor === style.value ? 'border-purple-500 scale-105' : 'border-transparent opacity-70'} ${style.value}`}
                                >
                                  {badgePickText || style.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={async () => {
                              let next = { ...localItemBadges };
                              delete next[badgePickProduct];
                              setLocalItemBadges(next);
                              broadcastItemBadges(next);
                              await persistItemBadges(next);
                              // Also remove badge from custom item if applicable
                              const ci = customItems.find((c) => c.name === badgePickProduct);
                              if (ci) {
                                let updated = customItems.map((c) => c.name === badgePickProduct ? { ...c, badge: null, badgeColor: undefined } : c);
                                setCustomItems(updated);
                                broadcastCustomItems(updated);
                                await persistCustomItems(updated);
                              }
                              setCreatorView('add-badge');
                            }}
                            className="flex-1 bg-gray-100 text-gray-600 rounded-lg py-3 text-base font-medium hover:bg-gray-200 transition-colors"
                          >
                            Remove Badge
                          </button>
                          <button
                            onClick={async () => {
                              if (!badgePickText.trim()) return;
                              const badge: ItemBadge = { text: badgePickText.trim(), color: badgePickColor };
                              let next = { ...localItemBadges, [badgePickProduct]: badge };
                              setLocalItemBadges(next);
                              broadcastItemBadges(next);
                              await persistItemBadges(next);
                              // Also update custom item badge if applicable
                              const ci = customItems.find((c) => c.name === badgePickProduct);
                              if (ci) {
                                let updated = customItems.map((c) => c.name === badgePickProduct ? { ...c, badge: badge.text, badgeColor: badge.color } : c);
                                setCustomItems(updated);
                                broadcastCustomItems(updated);
                                await persistCustomItems(updated);
                              }
                              setCreatorView('add-badge');
                            }}
                            disabled={!badgePickText.trim()}
                            className="flex-1 bg-purple-600 text-white rounded-lg py-3 text-base font-bold hover:bg-purple-700 transition-colors disabled:opacity-40"
                          >
                            Save Badge
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <button onClick={handleClose} className="text-sm text-gray-500 hover:text-gray-700 transition-colors text-center py-2">Close</button>
            {accessGranted && (
              <button
                type="button"
                onClick={() => { adminSignOut(); setShowCreatorMenu(false); setMessage(''); clearUndo(); }}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-center"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      )}

      {/* Secret buy flow modal */}
      {false && showUltraPrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => { if (!ultraBuyingProduct) { setShowUltraPrompt(false); setUltraInput(''); setUltraMessage(''); setUltraGranted(false); setUltraView('landing'); } }}>
          <div className="bg-white rounded-xl shadow-2xl p-6 w-80 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            {/* Ultra buy flow */}
            {ultraGranted && ultraBuyingProduct ? (
              <>
                {ultraBuyStep === 'color' && (
                  <>
                    <p className="text-amber-700 font-bold text-center text-sm uppercase tracking-widest">
                      {ultraBuyingProduct.name}
                    </p>
                    <p className="text-xs text-center text-amber-600 font-medium">Choose your color</p>
                    <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c.name}
                          onClick={() => setUltraBuyColor(c)}
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${ultraBuyColor?.name === c.name ? 'border-amber-500 bg-amber-50' : 'border-gray-200 hover:border-amber-300'}`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-gray-200"
                            style={{ background: c.hex.startsWith('linear') ? c.hex : c.hex }}
                          />
                          <span className="text-xs text-gray-600 leading-tight text-center">{c.name}</span>
                          {c.upcharge > 0 && <span className="text-xs text-amber-600 font-bold">+${c.upcharge}</span>}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setUltraBuyStep('color')} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Back</button>
                      <button
                        onClick={() => ultraBuyColor && setUltraBuyStep('confirm')}
                        disabled={!ultraBuyColor}
                        className="flex-1 bg-amber-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-amber-600 transition-colors disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </>
                )}
                {ultraBuyStep === 'confirm' && (
                  <>
                    <p className="text-amber-700 font-bold text-center text-sm uppercase tracking-widest">Confirm Order</p>
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-col gap-1">
                      <p className="text-sm font-semibold text-gray-800">{ultraBuyingProduct.name}</p>
                      <p className="text-xs text-gray-500 flex items-center gap-1.5">
                        {ultraBuyColor && <span className="w-4 h-4 rounded-full border border-gray-300 inline-block" style={{ background: ultraBuyColor.hex }} />}
                        Color: {ultraBuyColor?.name}
                      </p>
                      <p className="text-sm font-bold text-amber-600">Total: ${ultraTotalBuyPrice}</p>
                    </div>
                    <p className="text-xs text-center text-gray-500">Ready to reserve your spot?</p>
                    <div className="flex gap-2">
                      <button onClick={() => setUltraBuyStep('color')} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Back</button>
                      <button onClick={() => setUltraBuyStep('waitlist')} className="flex-1 bg-amber-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-amber-600 transition-colors">Yes</button>
                    </div>
                  </>
                )}
                {ultraBuyStep === 'waitlist' && (
                  <>
                    <p className="text-amber-700 font-bold text-center text-sm uppercase tracking-widest">Join the List</p>
                    {!ultraBuySubmitted ? (
                      <>
                        <input
                          type="text"
                          placeholder="Your name"
                          value={ultraBuyName}
                          onChange={(e) => setUltraBuyName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleUltraBuyWaitlistSubmit(); }}
                          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                        />
                        {containsNaughtyWord(ultraBuyName) && (
                          <p className="text-red-600 font-black text-center text-lg tracking-widest uppercase">FOUL LANGUAGE DETECTED</p>
                        )}
                        <div className="flex gap-2">
                          <button onClick={() => setUltraBuyStep('confirm')} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Back</button>
                          <button
                            onClick={handleUltraBuyWaitlistSubmit}
                            disabled={!ultraBuyName.trim()}
                            className="flex-1 bg-amber-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-amber-600 transition-colors disabled:opacity-40"
                          >
                            Confirm
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-center text-sm font-bold text-green-600">You are on the list!</p>
                    )}
                  </>
                )}
                {ultraBuyStep === 'done' && (
                  <>
                    <p className="text-center text-sm font-bold text-green-600">You are on the list!</p>
                    <button onClick={closeUltraBuy} className="bg-amber-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-amber-600 transition-colors">Back to Ultra Menu</button>
                  </>
                )}
              </>
            ) : ultraGranted && ultraView === 'landing' ? (
              /* Ultra secret landing — two options */
              <div className="flex flex-col gap-4">
                <p className="text-amber-700 font-bold text-center text-sm uppercase tracking-widest border-b border-amber-200 pb-3">
                  ✦ Ultra Secret ✦
                </p>
                <button
                  onClick={() => setUltraView('products')}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3 px-4 text-sm font-bold transition-colors shadow-md"
                >
                  🛒 Buy Ultra Secret Products
                </button>
                <button
                  onClick={() => {
                    if (adminCodeGranted) {
                      setUltraView('admin');
                    } else {
                      setAdminCodeInput('');
                      setAdminCodeMessage('');
                      setShowAdminCodePrompt(true);
                    }
                  }}
                  className="w-full border-2 border-amber-400 hover:bg-amber-100 text-amber-800 rounded-xl py-3 px-4 text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <span className="text-base">✕</span> View Admin Page
                </button>
                <button
                  onClick={() => { setShowUltraPrompt(false); setUltraInput(''); setUltraMessage(''); setUltraGranted(false); setUltraView('landing'); }}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-center"
                >
                  Close
                </button>
              </div>
            ) : ultraGranted && ultraView === 'products' ? (
              /* Ultra secret products list */
              <>
                <p className="text-amber-700 font-bold text-center text-sm uppercase tracking-widest border-b border-amber-200 pb-3">
                  Ultra Secret Menu
                </p>
                <div className="flex flex-col gap-3">
                  {ULTRA_SECRET_PRODUCTS.map((product) => (
                    <div key={product.name} className="flex gap-3 bg-amber-50 border border-amber-200 rounded-xl overflow-hidden shadow-sm">
                      {product.image ? (
                        <div className="w-20 h-20 flex-shrink-0 bg-amber-100 flex items-center justify-center overflow-hidden rounded-tl-xl rounded-br-xl">
                          <img src={product.image} alt={product.name} className="w-full h-full object-contain p-2" />
                        </div>
                      ) : (
                        <div className="w-20 h-20 flex-shrink-0 bg-amber-100 flex items-center justify-center overflow-hidden rounded-tl-xl rounded-br-xl">
                          <span className="text-3xl font-black text-amber-400">?</span>
                        </div>
                      )}
                      <div className="flex flex-col justify-center gap-1 py-2 pr-3 min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">Ultra Top Secret</span>
                        </div>
                        <p className="text-sm font-bold text-gray-800 leading-tight">{product.name}</p>
                        <p className="text-xs text-gray-500 leading-snug line-clamp-2">{product.description}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm font-bold text-amber-600">{product.price}</span>
                          <button onClick={() => openUltraBuy(product)} className="text-xs bg-amber-500 text-white rounded-lg px-3 py-1 font-medium hover:bg-amber-600 transition-colors">Buy</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button onClick={() => setUltraView('landing')} className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-center">← Back</button>
              </>
            ) : ultraGranted && ultraView === 'admin' ? (
              /* Admin page — gold themed */
              <div className="flex flex-col gap-3" style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', borderRadius: '0.75rem', margin: '-1.5rem', padding: '1.5rem' }}>
                <div className="text-center border-b border-amber-300 pb-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-500 mb-0.5">✦ Admin Panel ✦</p>
                  <p className="text-lg font-black text-amber-800">Menu Manager</p>
                </div>
                <button
                  onClick={() => { resetAdminForm(); setAdminAddError(''); setAdminAddSuccess(false); setUltraView('admin-add'); }}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-3 px-4 text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-2"
                >
                  <span className="text-base">＋</span> Add Item to Menu
                </button>
                <button
                  onClick={() => setUltraView('admin-remove')}
                  className="w-full border-2 border-amber-400 hover:bg-amber-100 text-amber-800 rounded-xl py-3 px-4 text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <span className="text-base">✎</span> Edit, Reorder or Remove Items
                </button>
                <button onClick={() => setUltraView('landing')} className="text-xs text-amber-500 hover:text-amber-700 transition-colors text-center">← Back</button>
              </div>
            ) : ultraGranted && ultraView === 'admin-add' ? (
              /* Admin add item form */
              <div className="flex flex-col gap-3" style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', borderRadius: '0.75rem', margin: '-1.5rem', padding: '1.5rem' }}>
                <div className="text-center border-b border-amber-300 pb-2">
                  <p className="text-base font-black text-amber-800">{adminEditingId ? 'Edit Item' : 'Add New Item'}</p>
                </div>
                <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Item Name *</label>
                    <input
                      type="text"
                      value={adminAddName}
                      onChange={(e) => setAdminAddName(e.target.value)}
                      placeholder="e.g. Mystery Cube"
                      className="border border-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Price ($) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={adminAddPrice}
                      onChange={(e) => setAdminAddPrice(e.target.value)}
                      placeholder="e.g. 8"
                      className="border border-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Wait Time *</label>
                    <input
                      type="text"
                      value={adminAddWait}
                      onChange={(e) => setAdminAddWait(e.target.value)}
                      placeholder="e.g. 2–4 days"
                      className="border border-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Description *</label>
                    <textarea
                      value={adminAddDesc}
                      onChange={(e) => setAdminAddDesc(e.target.value)}
                      placeholder="Describe the item..."
                      rows={2}
                      className="border border-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white resize-none"
                    />
                  </div>

                  {/* Multicolor section */}
                  <div className="flex flex-col gap-1 border border-amber-200 rounded-lg p-2 bg-white/60">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Multicolor Options</label>
                      <button
                        type="button"
                        onClick={() => setAdminAddMultiColors((prev) => [...prev, { label: '' }])}
                        className="text-xs bg-amber-500 text-white rounded px-2 py-0.5 font-bold hover:bg-amber-600 transition-colors"
                      >
                        + Add Color
                      </button>
                    </div>
                    {adminAddMultiColors.length === 0 && (
                      <p className="text-xs text-amber-500 italic">No multicolor options. Click &quot;+ Add Color&quot; to add one.</p>
                    )}
                    {adminAddMultiColors.map((entry, idx) => (
                      <div key={idx} className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          value={entry.label}
                          onChange={(e) => {
                            let updated = [...adminAddMultiColors];
                            updated[idx] = { label: e.target.value };
                            setAdminAddMultiColors(updated);
                          }}
                          placeholder="Color name (e.g. Red, Blue, Body Color)"
                          className="flex-1 border border-amber-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setAdminAddMultiColors((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-400 hover:text-red-600 text-xs font-bold flex-shrink-0"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-amber-700 uppercase tracking-wide">Image (optional)</label>
                    <button
                      type="button"
                      onClick={handleAdminPasteButton}
                      className="text-xs font-bold bg-purple-600 text-white rounded-lg px-3 py-1.5 hover:bg-purple-700 transition-colors"
                    >
                      Paste image
                    </button>
                    <input
                      ref={adminFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAdminImageUpload}
                      className="text-xs text-amber-700 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-bold file:bg-amber-200 file:text-amber-800 hover:file:bg-amber-300 cursor-pointer"
                    />
                    <p className="text-[11px] text-amber-600">Tip: copy an image, then press Ctrl+V (Cmd+V) here to paste it in.</p>
                    {adminAddImage && (
                      <div className="mt-1 flex items-center gap-2">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-amber-300 bg-amber-50">
                          <img src={adminAddImage} alt="preview" className="w-full h-full object-contain p-1" />
                        </div>
                        <button type="button" onClick={() => { setAdminAddImage(null); if (adminFileRef.current) adminFileRef.current.value = ''; }} className="text-xs text-red-500 hover:text-red-700 font-bold">Clear image</button>
                      </div>
                    )}
                  </div>
                </div>
                {adminAddError && <p className="text-xs text-red-600 font-bold text-center">{adminAddError}</p>}
                {adminAddSuccess && <p className="text-xs text-green-600 font-bold text-center">✓ Item added!</p>}
                <div className="flex gap-2 mt-1">
                  <button onClick={() => { const wasEditing = !!adminEditingId; resetAdminForm(); setUltraView(wasEditing ? 'admin-remove' : 'admin'); }} className="flex-1 bg-amber-100 text-amber-800 rounded-lg py-2 text-sm font-medium hover:bg-amber-200 transition-colors">Back</button>
                  <button onClick={handleAdminAddItem} className="flex-1 bg-amber-500 text-white rounded-lg py-2 text-sm font-bold hover:bg-amber-600 transition-colors">{adminEditingId ? 'Save Changes' : 'Add Item'}</button>
                </div>
              </div>
            ) : ultraGranted && ultraView === 'admin-remove' ? (
              /* Admin manage items: edit, duplicate, reorder, remove */
              <div className="flex flex-col gap-3" style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', borderRadius: '0.75rem', margin: '-1.5rem', padding: '1.5rem' }}>
                <div className="text-center border-b border-amber-300 pb-2">
                  <p className="text-base font-black text-amber-800">Manage Items</p>
                  <p className="text-[11px] text-amber-600">Drag ⠿ (or use ▲▼) to change the order shown in the shop.</p>
                </div>
                {customItems.length === 0 ? (
                  <p className="text-xs text-amber-600 italic text-center py-2">No custom items added yet.</p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                    {customItems.map((item, idx) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setAdminDragId(item.id)}
                        onDragOver={(e) => { e.preventDefault(); if (adminDragOverId !== item.id) setAdminDragOverId(item.id); }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (adminDragId) moveAdminItem(adminDragId, item.id);
                          setAdminDragId(null);
                          setAdminDragOverId(null);
                        }}
                        onDragEnd={() => { setAdminDragId(null); setAdminDragOverId(null); }}
                        className={`flex flex-col gap-2 bg-white border rounded-lg px-3 py-2 ${adminDragOverId === item.id && adminDragId !== item.id ? 'border-amber-500 ring-2 ring-amber-300' : 'border-amber-200'} ${adminDragId === item.id ? 'opacity-50' : ''}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="cursor-grab text-amber-500 text-lg select-none flex-shrink-0" title="Drag to reorder">⠿</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-amber-800 truncate">{item.name}</p>
                            <p className="text-xs text-amber-600">{item.price} · {item.waitTime}</p>
                          </div>
                          <div className="flex flex-col flex-shrink-0">
                            <button onClick={() => nudgeAdminItem(item.id, -1)} disabled={idx === 0} className="text-[10px] leading-none px-1 py-0.5 text-amber-700 disabled:opacity-30" aria-label="Move up">▲</button>
                            <button onClick={() => nudgeAdminItem(item.id, 1)} disabled={idx === customItems.length - 1} className="text-[10px] leading-none px-1 py-0.5 text-amber-700 disabled:opacity-30" aria-label="Move down">▼</button>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => startAdminEdit(item)} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg px-2 py-1 text-xs font-bold transition-colors">Edit</button>
                          <button onClick={() => startAdminDuplicate(item)} className="flex-1 bg-purple-500 hover:bg-purple-600 text-white rounded-lg px-2 py-1 text-xs font-bold transition-colors">Duplicate</button>
                          <button
                            onClick={() => handleAdminRemoveItem(item.id)}
                            className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-lg px-2 py-1 text-xs font-bold transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={() => setUltraView('admin')} className="text-xs text-amber-500 hover:text-amber-700 transition-colors text-center">← Back</button>
              </div>
            ) : (
              /* Ultra code entry */
              <>
                <p className="text-gray-800 font-bold text-center text-sm uppercase tracking-widest">
                  ULTRA TOP SECRET ACCESS CODE
                </p>
                <form onSubmit={(e) => { e.preventDefault(); if (false) { setUltraMessage('ULTRA ACCESS GRANTED.'); setUltraGranted(true); setUltraView('landing'); } else { setUltraMessage('WRONG. Try again.'); } }} className="flex flex-col gap-3">
                  <input type="password" value={ultraInput} onChange={(e) => setUltraInput(e.target.value)} placeholder="Enter ultra top secret code" autoFocus className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                  <button type="submit" className="bg-yellow-400 hover:bg-yellow-500 text-gray-900 rounded-lg py-2 text-sm font-bold transition-colors">
                    Submit
                  </button>
                </form>
                {ultraMessage && (
                  <p className={`text-center text-sm font-bold ${ultraMessage.includes('GRANTED') ? 'text-green-600' : 'text-red-500'}`}>
                    {ultraMessage}
                  </p>
                )}
                <button onClick={() => { setShowUltraPrompt(false); setUltraInput(''); setUltraMessage(''); }} className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-center">Close</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Admin second code prompt */}
      {false && showAdminCodePrompt && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { setShowAdminCodePrompt(false); setAdminCodeInput(''); setAdminCodeMessage(''); }}>
          <div className="bg-white rounded-xl shadow-2xl p-6 w-80 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-amber-800 font-bold text-center text-sm uppercase tracking-widest">Admin Access Code</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (false) {
                  setAdminCodeGranted(true);
                  setAdminCodeMessage('Access granted.');
                  setShowAdminCodePrompt(false);
                  setAdminCodeInput('');
                  setAdminCodeMessage('');
                  setUltraView('admin');
                } else {
                  setAdminCodeMessage('Wrong code.');
                  setAdminCodeInput('');
                }
              }}
              className="flex flex-col gap-3"
            >
              <input
                type="password"
                value={adminCodeInput}
                onChange={(e) => setAdminCodeInput(e.target.value)}
                placeholder="Enter admin code"
                autoFocus
                className="border border-amber-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button type="submit" className="bg-amber-500 hover:bg-amber-600 text-white rounded-lg py-2 text-sm font-bold transition-colors">
                Submit
              </button>
            </form>
            {adminCodeMessage && (
              <p className={`text-center text-sm font-bold ${adminCodeMessage === 'Access granted.' ? 'text-green-600' : 'text-red-500'}`}>
                {adminCodeMessage}
              </p>
            )}
            <button onClick={() => { setShowAdminCodePrompt(false); setAdminCodeInput(''); setAdminCodeMessage(''); }} className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-center">Cancel</button>
          </div>
        </div>
      )}

      {/* Secret buy flow modal */}
      {buyingProduct && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => { if (buyStep !== 'done') closeBuy(); }}>
          <div className="bg-white rounded-xl shadow-2xl p-6 w-80 flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            {buyStep === 'color' && (
              <>
                <p className="text-purple-700 font-bold text-center text-sm uppercase tracking-widest">{buyingProduct.name}</p>
                <p className="text-xs text-center text-purple-600 font-medium">Choose your color</p>
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.name}
                      onClick={() => setBuyColor(c)}
                      className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${buyColor?.name === c.name ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-gray-200"
                        style={{ background: c.hex.startsWith('linear') ? c.hex : c.hex }}
                      />
                      <span className="text-xs text-gray-600 leading-tight text-center">{c.name}</span>
                      {c.upcharge > 0 && <span className="text-xs text-purple-600 font-bold">+${c.upcharge}</span>}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button onClick={closeBuy} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Cancel</button>
                  <button onClick={() => buyColor && setBuyStep('confirm')} disabled={!buyColor} className="flex-1 bg-purple-600 text-white rounded-lg py-2 text-sm font-bold hover:bg-purple-700 transition-colors disabled:opacity-40">Next</button>
                </div>
              </>
            )}
            {buyStep === 'confirm' && (
              <>
                <p className="text-purple-700 font-bold text-center text-sm uppercase tracking-widest">Confirm Order</p>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 flex flex-col gap-1">
                  <p className="text-sm font-semibold text-gray-800">{buyingProduct.name}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    {buyColor && <span className="w-4 h-4 rounded-full border border-gray-300 inline-block" style={{ background: buyColor.hex }} />}
                    Color: {buyColor?.name}
                  </p>
                  <p className="text-sm font-bold text-purple-600">Total: ${totalBuyPrice}</p>
                </div>
                <p className="text-xs text-center text-gray-500">Ready to reserve your spot?</p>
                <div className="flex gap-2">
                  <button onClick={() => setBuyStep('color')} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Back</button>
                  <button onClick={() => setBuyStep('waitlist')} className="flex-1 bg-purple-600 text-white rounded-lg py-2 text-sm font-bold hover:bg-purple-700 transition-colors">Yes</button>
                </div>
              </>
            )}
            {buyStep === 'waitlist' && (
              <>
                <p className="text-purple-700 font-bold text-center text-sm uppercase tracking-widest">Join the List</p>
                {!buySubmitted ? (
                  <>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={buyName}
                      onChange={(e) => setBuyName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleBuyWaitlistSubmit(); }}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                    {containsNaughtyWord(buyName) && (
                      <p className="text-red-600 font-black text-center text-lg tracking-widest uppercase">FOUL LANGUAGE DETECTED</p>
                    )}
                    <div className="flex gap-2">
                      <button onClick={() => setBuyStep('confirm')} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-200 transition-colors">Back</button>
                      <button onClick={handleBuyWaitlistSubmit} disabled={!buyName.trim()} className="flex-1 bg-purple-600 text-white rounded-lg py-2 text-sm font-bold hover:bg-purple-700 transition-colors disabled:opacity-40">Confirm</button>
                    </div>
                  </>
                ) : (
                  <p className="text-center text-sm font-bold text-green-600">You are on the list!</p>
                )}
              </>
            )}
            {buyStep === 'done' && (
              <>
                <p className="text-center text-sm font-bold text-green-600">You are on the list!</p>
                <button onClick={closeBuy} className="bg-purple-600 text-white rounded-lg py-2 text-sm font-bold hover:bg-purple-700 transition-colors">Back to Secret Menu</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}