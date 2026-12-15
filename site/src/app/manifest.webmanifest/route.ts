export const dynamic = 'force-static';

// A plain file, not Next's manifest.ts: that adds a link to every page, and
// iPhones must not get one (layout.tsx adds it for other phones).
export function GET() {
  const manifest = {
    id: '/homepage?v=3',
    name: 'Printed In 3D',
    short_name: 'Printed In 3D',
    description: '3D printed fidget hexagons, made to order.',
    // No start_url: phones then open the app at the address it was added
    // from, which names the theme (see AppIconSync).
    scope: '/',
    display: 'standalone',
    background_color: '#1E4369',
    theme_color: '#1E4369',
    icons: [
      { src: '/icon-v3/192-1.2.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-v3/512-1.2.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-v3/192-1.2.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-v3/512-1.2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/manifest+json' } });
}
