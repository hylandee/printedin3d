import React from 'react';
import type { Metadata, Viewport } from 'next';
import '../styles/tailwind.css';
import SecretDot from '../components/SecretDot';
import AppIconSync from '../components/AppIconSync';
import JumpscarePlayer from '../components/JumpscarePlayer';
import { Toaster } from 'react-hot-toast';

// Fonts used by the built-in designs; a theme's own fonts load with the theme
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=JetBrains+Mono:wght@400;600&family=Fraunces:opsz,wght@9..144,600;9..144,800;9..144,900&family=DM+Sans:wght@400;500;700&family=Outfit:wght@500;600;700;800;900&family=Figtree:wght@400;500;600;700&display=swap';

// The built pages contain the 1.2 design. If this visitor should see another
// theme, or it isn't known yet (first visit), keep the page blank until the
// theme is ready (themeStore.ts), for 1.2 seconds at most.
// Runs before the page shows. Hides it briefly if a theme other than 1.2 is
// coming (so 1.2 doesn't flash first), and puts the theme in the address
// right away: iPhones can save the address for a home screen app as soon as
// the page loads, and the theme in it is what the app opens on.
const THEME_WAIT_SCRIPT = `try{sessionStorage.getItem('pi3d-launch')||sessionStorage.setItem('pi3d-launch',location.pathname+location.search)}catch(e){}try{if(!(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))){var m=document.createElement('link');m.rel='manifest';m.href='/manifest.webmanifest';document.head.appendChild(m)}}catch(e){}try{var l=localStorage,c=l.getItem('pi3d-themes-cache'),s=null;try{s=c?JSON.parse(c):null}catch(e){}var v=l.getItem('pi3d-design-version')||(l.getItem('pi3d-design')==='old'?'1.0':c===null?'':(s&&s.start)||'1.2');if(/^\\/(homepage|products)/.test(location.pathname)){if(v!=='1.2'){var h=document.documentElement;h.classList.add('pi3d-wait');setTimeout(function(){h.classList.remove('pi3d-wait')},1200)}var q=new URLSearchParams(location.search);if(c!==null&&!q.get('theme')){var t=v||(s&&s.start)||'1.2',f=s&&s.themes&&s.themes.filter(function(x){return x.version===t})[0];if(f&&f.hidden)t=(s&&s.start)||'1.2';q.set('theme',t);sessionStorage.setItem('pi3d-auto-theme',t);history.replaceState(history.state,'',location.pathname+'?'+q+location.hash)}}}catch(e){}`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Printed In 3D — 3D Printed Fidget Hexagons',
  description: 'Satisfying 3D printed hexagon fidget toys, made to order. Choose your size, pick your color, and get one delivered in days.',
  icons: {
    icon: [
      { url: '/favicon.svg?v=2', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.svg?v=2',
    apple: [
      { url: '/icon-v3/180-1.2.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    title: 'Printed In 3D',
    statusBarStyle: 'black-translucent',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The script below may add a class before React starts
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_WAIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS_HREF} />
      </head>
      <body>
        {children}
        <SecretDot />
        <AppIconSync />
        <JumpscarePlayer />
        <Toaster position="top-center" /></body>
    </html>
  );
}