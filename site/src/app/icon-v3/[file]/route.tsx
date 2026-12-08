import { ImageResponse } from 'next/og';

// Pre-rendered at build time (static export): /icon-v3/<size>-<version>.png
export const dynamic = 'force-static';
export const dynamicParams = false;

const ALLOWED = [180, 192, 512];
const VERSIONS = ['0.9', '1.0', '1.1', '1.2'];
const POINTS = '32,4 56.249,18 56.249,46 32,60 7.751,46 7.751,18';

export function generateStaticParams() {
  return ALLOWED.flatMap((s) => VERSIONS.map((v) => ({ file: `${s}-${v}.png` })));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const [rawSize, rawVersion] = file.replace(/\.png$/i, '').split('-');
  const parsed = parseInt(rawSize, 10);
  const size = ALLOWED.includes(parsed) ? parsed : 180;
  const glyph = Math.round(size * 0.56);
  const offsetX = Math.round(size * 0.04);
  const offsetY = Math.round(size * 0.03);
  const pos = Math.round((size - glyph) / 2);

  const version = VERSIONS.includes(rawVersion) ? rawVersion : '1.2';

  const headers = { 'Content-Type': 'image/png' };

  const hex = (
    stroke: string,
    dx = 0,
    dy = 0,
    absolute = false
  ) => (
    <svg
      width={glyph}
      height={glyph}
      viewBox="0 0 64 64"
      style={
        absolute
          ? { position: 'absolute', left: pos + dx, top: pos + dy }
          : undefined
      }
    >
      <polygon
        points={POINTS}
        fill="none"
        stroke={stroke}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (version === '0.9') {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#F0C030',
            position: 'relative',
          }}
        >
          {hex('#1A1A1A', Math.round(size * 0.05), Math.round(size * 0.04), true)}
          {hex('#6A4C9C', 0, 0, true)}
          <div
            style={{
              position: 'absolute',
              left: Math.round(size * 0.06),
              bottom: Math.round(size * 0.05),
              display: 'flex',
              fontSize: Math.round(size * 0.2),
              fontWeight: 900,
              color: '#B02A2A',
              background: '#F1EADB',
              padding: `0 ${Math.round(size * 0.03)}px`,
            }}
          >
            BETA
          </div>
        </div>
      ),
      { width: size, height: size, headers }
    );
  }

  if (version === '1.0') {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#FFFFFF',
          }}
        >
          {hex('#7B5EA7')}
        </div>
      ),
      { width: size, height: size, headers }
    );
  }

  if (version === '1.1') {
    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#1E0F33',
            position: 'relative',
          }}
        >
          {hex('#B4E61D', offsetX, offsetY, true)}
          {hex('#A046A0', 0, 0, true)}
        </div>
      ),
      { width: size, height: size, headers }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background:
            'linear-gradient(135deg, #1E4369 0%, #1E4369 55%, #5A5290 100%)',
        }}
      >
        {hex('#FFFFFF')}
      </div>
    ),
    { width: size, height: size, headers }
  );
}
