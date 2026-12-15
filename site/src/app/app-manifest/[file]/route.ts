// Pre-rendered at build time (static export): /app-manifest/<version>.webmanifest
export const dynamic = 'force-static';
export const dynamicParams = false;

const VERSIONS = ['0.9', '1.0', '1.1', '1.2'];

export function generateStaticParams() {
  return VERSIONS.map((v) => ({ file: `${v}.webmanifest` }));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const v = file.replace(/\.webmanifest$/, '');
  const version = VERSIONS.includes(v) ? v : '1.2';

  const colors: Record<string, string> = {
    '0.9': '#F0C030',
    '1.0': '#FFFFFF',
    '1.1': '#1E0F33',
    '1.2': '#1E4369',
  };
  const color = colors[version];
  
  const manifest = {
    id: `/homepage?v=3&iv=${version}`,
    name: version === '0.9' ? 'Printed In 3D Beta' : 'Printed In 3D',
    short_name: version === '0.9' ? 'PI3D Beta' : 'Printed In 3D',
    description: '3D printed fidget hexagons, made to order.',
    // No start_url: phones then open the app at the address it was added
    // from, which names the theme (see AppIconSync).
    scope: '/',
    display: 'standalone',
    background_color: color,
    theme_color: color,
    icons: [
      { src: `/icon-v3/192-${version}.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icon-v3/512-${version}.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icon-v3/192-${version}.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: `/icon-v3/512-${version}.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };

  return new Response(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json',
    },
  });
}
