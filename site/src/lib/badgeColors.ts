export interface BadgeColorOption {
  label: string;
  value: string;
}

// Every class is written out in full so Tailwind generates it.
export const BADGE_COLOR_OPTIONS: BadgeColorOption[] = [
  // Brand + basics
  { label: 'Yellow', value: 'bg-hex-yellow text-hex-dark' },
  { label: 'Green', value: 'bg-hex-green text-white' },
  { label: 'Purple', value: 'bg-hex-purple text-white' },
  { label: 'Blue', value: 'bg-blue-500 text-white' },
  { label: 'Red', value: 'bg-red-500 text-white' },
  { label: 'Orange', value: 'bg-orange-500 text-white' },
  // Pinks & reds
  { label: 'Pink', value: 'bg-pink-500 text-white' },
  { label: 'Light Pink', value: 'bg-pink-200 text-hex-dark' },
  { label: 'Hot Pink', value: 'bg-fuchsia-500 text-white' },
  { label: 'Rose', value: 'bg-rose-500 text-white' },
  { label: 'Crimson', value: 'bg-red-700 text-white' },
  { label: 'Maroon', value: 'bg-rose-900 text-white' },
  { label: 'Coral', value: 'bg-orange-400 text-white' },
  { label: 'Peach', value: 'bg-orange-200 text-hex-dark' },
  // Yellows
  { label: 'Amber', value: 'bg-amber-500 text-hex-dark' },
  { label: 'Gold', value: 'bg-yellow-400 text-hex-dark' },
  { label: 'Lemon', value: 'bg-yellow-200 text-hex-dark' },
  // Greens
  { label: 'Lime', value: 'bg-lime-500 text-hex-dark' },
  { label: 'Light Green', value: 'bg-green-300 text-hex-dark' },
  { label: 'Mint', value: 'bg-emerald-200 text-hex-dark' },
  { label: 'Emerald', value: 'bg-emerald-500 text-white' },
  { label: 'Forest', value: 'bg-green-800 text-white' },
  { label: 'Teal', value: 'bg-teal-500 text-white' },
  // Blues
  { label: 'Cyan', value: 'bg-cyan-500 text-white' },
  { label: 'Sky', value: 'bg-sky-400 text-white' },
  { label: 'Light Blue', value: 'bg-sky-200 text-hex-dark' },
  { label: 'Royal Blue', value: 'bg-blue-700 text-white' },
  { label: 'Navy', value: 'bg-blue-900 text-white' },
  { label: 'Indigo', value: 'bg-indigo-500 text-white' },
  // Purples
  { label: 'Violet', value: 'bg-violet-500 text-white' },
  { label: 'Lavender', value: 'bg-purple-300 text-hex-dark' },
  { label: 'Deep Purple', value: 'bg-purple-800 text-white' },
  // Neutrals
  { label: 'Brown', value: 'bg-amber-800 text-white' },
  { label: 'Tan', value: 'bg-amber-200 text-hex-dark' },
  { label: 'Black', value: 'bg-black text-white' },
  { label: 'Dark Gray', value: 'bg-gray-700 text-white' },
  { label: 'Gray', value: 'bg-gray-400 text-white' },
  { label: 'Silver', value: 'bg-gray-200 text-hex-dark' },
  { label: 'White', value: 'bg-white text-hex-dark border border-gray-300' },
  // Gradients
  { label: 'Gradient Sunset', value: 'bg-gradient-to-r from-orange-500 to-pink-500 text-white' },
  { label: 'Gradient Ocean', value: 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white' },
  { label: 'Gradient Berry', value: 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' },
  { label: 'Gradient Forest', value: 'bg-gradient-to-r from-lime-500 to-emerald-600 text-white' },
  { label: 'Gradient Fire', value: 'bg-gradient-to-r from-yellow-400 to-red-600 text-white' },
  // Fades (soft two-color fades)
  { label: 'Fade Red to Orange', value: 'bg-gradient-to-r from-red-500 to-orange-400 text-white' },
  { label: 'Fade Orange to Yellow', value: 'bg-gradient-to-r from-orange-500 to-yellow-300 text-hex-dark' },
  { label: 'Fade Yellow to Green', value: 'bg-gradient-to-r from-yellow-300 to-green-500 text-hex-dark' },
  { label: 'Fade Green to Blue', value: 'bg-gradient-to-r from-green-500 to-blue-500 text-white' },
  { label: 'Fade Blue to Purple', value: 'bg-gradient-to-r from-blue-500 to-purple-600 text-white' },
  { label: 'Fade Purple to Pink', value: 'bg-gradient-to-r from-purple-600 to-pink-400 text-white' },
  { label: 'Fade Pink to Red', value: 'bg-gradient-to-r from-pink-400 to-red-600 text-white' },
  { label: 'Fade Pink to Orange', value: 'bg-gradient-to-r from-pink-400 to-orange-400 text-white' },
  { label: 'Fade Teal to Lime', value: 'bg-gradient-to-r from-teal-500 to-lime-400 text-hex-dark' },
  { label: 'Fade Cyan to Purple', value: 'bg-gradient-to-r from-cyan-400 to-purple-600 text-white' },
  { label: 'Fade Indigo to Pink', value: 'bg-gradient-to-r from-indigo-600 to-pink-400 text-white' },
  { label: 'Fade Sky to Mint', value: 'bg-gradient-to-r from-sky-300 to-emerald-300 text-hex-dark' },
  { label: 'Fade Lavender to Pink', value: 'bg-gradient-to-r from-purple-300 to-pink-300 text-hex-dark' },
  { label: 'Fade Peach to Rose', value: 'bg-gradient-to-r from-orange-200 to-rose-400 text-hex-dark' },
  { label: 'Fade Gold to Amber', value: 'bg-gradient-to-r from-yellow-300 to-amber-600 text-hex-dark' },
  { label: 'Fade Black to Gray', value: 'bg-gradient-to-r from-black to-gray-500 text-white' },
  { label: 'Fade Navy to Cyan', value: 'bg-gradient-to-r from-blue-900 to-cyan-400 text-white' },
  { label: 'Fade Maroon to Red', value: 'bg-gradient-to-r from-rose-900 to-red-500 text-white' },
  { label: 'Fade White to Sky', value: 'bg-gradient-to-r from-white to-sky-300 text-hex-dark border border-gray-300' },
  { label: 'Fade Lime to Teal to Blue', value: 'bg-gradient-to-r from-lime-400 via-teal-500 to-blue-600 text-white' },
  { label: 'Rainbow', value: 'bg-gradient-to-r from-red-500 via-yellow-400 via-green-500 via-blue-500 to-purple-600 text-white' },
  { label: 'Sunset Sky', value: 'bg-gradient-to-r from-purple-700 via-pink-500 to-yellow-300 text-white' },
  { label: 'Aurora', value: 'bg-gradient-to-r from-green-400 via-cyan-500 to-purple-600 text-white' },
  { label: 'Cotton Candy', value: 'bg-gradient-to-r from-pink-300 via-purple-300 to-sky-300 text-hex-dark' },
  { label: 'Fade Down Purple', value: 'bg-gradient-to-b from-purple-400 to-purple-800 text-white' },
  { label: 'Fade Down Blue', value: 'bg-gradient-to-b from-sky-300 to-blue-700 text-white' },
  { label: 'Fade Down Green', value: 'bg-gradient-to-b from-lime-300 to-green-700 text-white' },
  { label: 'Fade Down Fire', value: 'bg-gradient-to-b from-yellow-300 to-red-600 text-white' },
];
