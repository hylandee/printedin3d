# AGENTS.md

Guidance for coding agents working in this repo. Read `README.md` for setup, deploy, DNS and Supabase details; this file covers the rules and pitfalls.

## Shape of the system

- `site/`: Next.js 15 (App Router, React 19, Tailwind 3) built with `output: 'export'` into `site/out`. No Node server exists in production.
- `cdk/`: one stack, `PrintedIn3dStack` (us-east-1): S3 + CloudFront + ACM. `deploy.sh` builds and deploys.
- Backend is Supabase, called **only from the browser** with the public anon key. RLS policies in `site/supabase/migrations/` are the security boundary. Client-side checks (UI gates, naughty-word filters) are cosmetic.

## Rules

1. **Static export only.** These do not work and must not be added: API routes / route handlers that read the request, server actions, middleware, `cookies()`/`headers()`, `next.config` `redirects`/`rewrites`/`headers`, ISR/`revalidate`, Next image optimization (`images.unoptimized` is set).
   - Route handlers are allowed only as build-time file generators: `export const dynamic = 'force-static'`, plus `generateStaticParams` with `dynamicParams = false` for dynamic segments. The output path needs a file extension (e.g. `icon-v3/[file]` → `192-1.2.png`), because S3 sets Content-Type from the extension and the CloudFront function redirects extensionless paths to a trailing slash.
   - Redirects go in the CloudFront function in `cdk/lib/printedin3d-stack.ts` (`REDIRECTS` map).
   - Server-side work belongs in Supabase (RPC functions, RLS), not in Next.js.
2. **Never put secrets in `site/`.** Anything in `NEXT_PUBLIC_*` or source code ships to every visitor. Only the Supabase URL and anon key belong there. Never use the Supabase service-role key in this app.
3. **Every database change is a migration file** in `site/supabase/migrations/` (`npx supabase migration new <name>`), applied with `npx supabase db push --remote` (this CLI version targets a local Docker database without `--remote`). New tables must `ENABLE ROW LEVEL SECURITY` and get explicit policies: public read where needed, and writes gated by `(SELECT public.is_admin())` unless the public genuinely needs to write. Prefer a `SECURITY DEFINER` RPC (see `add_review`) for constrained public writes. Don't open a table to `public` for INSERT/UPDATE/DELETE with `USING (true)`.
4. **Admin UI must call real admin checks.** Use `useAdmin()` from `src/lib/supabase/admin.ts` (Supabase Auth session + `is_admin()` RPC). Don't reintroduce hardcoded access codes.
5. **The dev server talks to the production database.** Don't run destructive admin actions or test writes without asking the user. Read-only queries are fine: `npx supabase db query --remote --read-only "<sql>"`.
6. **Deploying and `supabase db push --remote` change production.** Ask the user before running them. If a code change depends on a migration, push the migration first and deploy right after.
7. **DNS is at Namecheap, not Route 53** (for email forwarding). Don't move it or add a Route 53 zone for printedin3d.org. Never suggest deleting the ACM validation CNAMEs or the MX/SPF records.

## Checks before handing back

```bash
cd site && NEXT_PUBLIC_SITE_URL=https://printedin3d.org npm run build   # must succeed; inspect site/out
cd cdk && npx tsc --noEmit && npx cdk synth -q                          # if cdk/ changed
```

`npm run type-check` has pre-existing errors in `src/components/SecretDot.tsx`; don't add new ones in files you touch.

## Code map

- `src/app/homepage`, `src/app/products`: shop pages. `/` → `/homepage/` (302) via CloudFront.
- `src/app/smolt`: games page with its own admin panel (`smolt_sites` table). `/buy` re-exports it; `/smolt` → `/buy/` (301).
- `src/components/SecretDot.tsx`: hidden admin panel (bottom-right dot): stock, badges, ribbons, waiting list, reviews, suggestions, images, favorites, jumpscares. Very large file.
- `src/lib/services/*`: Supabase data access per feature. Several features store JSON in `product_states` rows keyed by `id` (`oos_items`, `ribbons`, `item_badges`, `user_reviews`, `pool_*`, `pic_chance`, `seasonal`, `custom_menu_items`).
- `src/lib/supabase/client.ts`: browser client (cookie/localStorage session storage, profanity list).
- `src/components/AppIconSync.tsx` + `src/app/icon-v3`, `src/app/app-manifest`: per-"design version" home-screen icons and manifests, pre-rendered for versions 0.9–1.2.
- `src/contexts/AuthContext.tsx`: unused leftover.
