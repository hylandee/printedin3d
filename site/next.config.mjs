/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build to plain files in out/ for S3 + CloudFront (no Node server).
  output: 'export',
  // /products -> /products/index.html, matching the CloudFront index rewrite.
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // No image optimization server on S3; images are served as-is.
  images: {
    unoptimized: true,
  },
  // Redirects (/ -> /homepage, /smolt -> /buy) live in the CloudFront
  // function in cdk/lib/printedin3d-stack.ts: next.config redirects
  // don't apply to a static export.
};
export default nextConfig;
