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
  manifest: '/manifest.webmanifest',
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
    <html lang="en">
      <head>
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