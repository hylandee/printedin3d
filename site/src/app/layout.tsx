import React from 'react';
import type { Metadata, Viewport } from 'next';
import '../styles/tailwind.css';
import SecretDot from '../components/SecretDot';
import AppIconSync from '../components/AppIconSync';
import JumpscarePlayer from '../components/JumpscarePlayer';
import { Toaster } from 'react-hot-toast';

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
      <body>
        {children}
        <SecretDot />
        <AppIconSync />
        <JumpscarePlayer />
        <Toaster position="top-center" /></body>
    </html>
  );
}