/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/badgeColors.ts',
  ],
  theme: {
    extend: {
      colors: {
        'hex-bg': '#F5F0E8',
        'hex-card': '#EDE8DC',
        'hex-card-hover': '#E5DFD0',
        'hex-yellow': '#F5C842',
        'hex-yellow-hover': '#E8B82E',
        'hex-purple': '#7B5EA7',
        'hex-purple-light': '#9B7EC8',
        'hex-blue': '#4A90D9',
        'hex-green': '#5BAD6F',
        'hex-dark': '#1A1A1A',
        'hex-mid': '#4A4440',
        'hex-muted': '#8A8078',
        'hex-border': '#D8D0C4',
      },
      fontFamily: {
        body: ['Glacial Indifference', 'sans-serif'],
        display: ['Glacial Indifference', 'sans-serif'],
      },
      borderRadius: {
        '3xl': '2rem',
        '4xl': '3rem',
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        twinkle: 'twinkle 3s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};