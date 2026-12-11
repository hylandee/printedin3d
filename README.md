# printedin3d

The Printed In 3D shop site: https://printedin3d.org

Originally built on Rocket (rocket.new, shut down 2026-12-31) and migrated to self-hosting in December 2026. It is a Next.js app exported to static files, served from S3 through CloudFront, with Supabase as the only backend.

```
site/      Next.js 15 app (static export), Tailwind, Supabase browser client
  supabase/migrations/   database schema and security rules (source of truth)
cdk/       AWS CDK stack: S3 bucket, CloudFront, ACM certificate
deploy.sh  build site/ and deploy cdk/ in one step
```

There is no application server. The browser talks to Supabase directly using the public anon key, so **Supabase row-level security (RLS) is the only thing protecting the data**. See [Supabase](#supabase).

## Setting up a new computer

You need Node 20+ and git. For deploys you also need AWS credentials for account `320326036945`.

```bash
git clone https://github.com/hylandee/printedin3d.git
cd printedin3d/site
cp .env.example .env.local
```

Fill in `.env.local` from the Supabase dashboard (project **printedin3d-db**) → Project Settings → API:

```
NEXT_PUBLIC_SUPABASE_URL=https://tfkpazeeyfongnvwfpom.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
NEXT_PUBLIC_SITE_URL=http://localhost:4028
```

For deploys, also create `site/.env.production.local` with the two `NEXT_PUBLIC_SUPABASE_*` lines; `deploy.sh` sets the site URL itself. All `.env*` files except `.env.example` are git-ignored.

```bash
npm install
npm run dev        # http://localhost:4028 (/ redirects to /homepage/ only in production)
```

Your dev server talks to the **production** Supabase database. There is no staging database, so be careful when testing admin actions.

### AWS credentials

CDK reads the standard AWS credential chain (`~/.aws/credentials`, `AWS_PROFILE`, SSO). The `aws` CLI itself isn't required. Check with `cd cdk && npm ci && npx cdk diff`.

### Supabase CLI (for database changes)

```bash
cd site
npx supabase login
npx supabase link --project-ref tfkpazeeyfongnvwfpom   # asks for the database password
npx supabase migration list --remote                   # local vs applied migrations
```

## Deploying

```bash
./deploy.sh                    # domain from cdk/cdk.json
./deploy.sh some-other-domain  # override
```

This runs `npm ci && npm run build` in `site/` (with `NEXT_PUBLIC_SITE_URL=https://<domain>`), then `cdk deploy` of `PrintedIn3dStack` in us-east-1. The stack uploads `site/out` to S3 and invalidates the CloudFront cache. A deploy with no infrastructure changes takes about 2 minutes.

Pages are cached at CloudFront, and the invalidation clears them, so changes are visible right after the deploy finishes. Files under `/_next/static/` have content hashes in their names and are cached for a year.

## Domain and DNS

| | |
|---|---|
| Domain | printedin3d.org |
| Registrar and DNS | **Namecheap** (not Route 53) |
| CloudFront distribution | `d2nxzbwmffe5yk.cloudfront.net` |

Namecheap → Domain List → printedin3d.org → Manage → Advanced DNS:

| Type | Host | Value | Why |
|---|---|---|---|
| ALIAS | `@` | `d2nxzbwmffe5yk.cloudfront.net` | the site |
| CNAME | `www` | `d2nxzbwmffe5yk.cloudfront.net` | redirects to the apex |
| CNAME | `_d323c7…` and `_8cd7a1….www` | `…acm-validations.aws.` | **keep forever**: AWS renews the TLS certificate with these |
| MX, TXT (`v=spf1 …`) | `@` | Namecheap email forwarding | **keep**: email to @printedin3d.org |

DNS stays at Namecheap because Namecheap email forwarding only works with Namecheap DNS. `cdk/cdk.json` lists the domain under `externalDnsDomains`, which tells the stack not to look for a Route 53 zone. For a domain that *does* have a Route 53 hosted zone in the account (e.g. dyleho.com, used for testing), leave it out of that list and the stack creates the certificate validation and alias records itself.

### Changing the domain

1. Set `"domain"` in `cdk/cdk.json` (and add it to `externalDnsDomains` if its DNS isn't in Route 53).
2. `./deploy.sh`. CloudFormation creates a new certificate and waits at that step until it is validated. For external DNS, find the validation CNAMEs in AWS Console → Certificate Manager (us-east-1) → the pending certificate → Domains, and add them at the DNS host. At Namecheap, the Host is the record name without the trailing `.printedin3d.org.`
3. After the deploy finishes, point the apex and www at the distribution.
4. Supabase dashboard → Authentication → URL Configuration: set the new Site URL.

## Supabase

Project **printedin3d-db** (ref `tfkpazeeyfongnvwfpom`, us-east-2).

| Table / bucket | Public | Admin only |
|---|---|---|
| `waiting_list` | read; join (length limits, `order_ready = false`, current `joined_at`) | reorder, mark ready, remove |
| `print_suggestions` | read; submit | star, delete |
| `product_states` | read | all writes (stock, badges, ribbons, seasonal, image pool, …) |
| reviews (`product_states` row `user_reviews`) | append one via `add_review()` | remove |
| `favorite_customers`, `jumpscares`, `smolt_sites` | read | all writes |
| storage `half-off-images`, `jumpscares` | read | upload, delete |

The rules live in `site/supabase/migrations/20261204000000_admin_only_writes.sql`. Before that migration, everything was writable by anyone.

**Admin access** is a Supabase Auth email/password login whose user ID is in the `public.admins` table, checked by the `is_admin()` function. To get in: the faint dot at the bottom right of any page → **Enter Code** → sign in. The `/smolt` page has its own admin panel with the same login. To add another admin, create the user under Authentication → Users, then run `insert into public.admins (user_id) values ('<uuid>');`. Public sign-ups should stay disabled (Authentication → Sign In / Providers).

### Changing the database

Always use a migration file, never the dashboard alone:

```bash
cd site
npx supabase migration new describe_the_change   # creates supabase/migrations/<timestamp>_describe_the_change.sql
# edit it; every new table needs ENABLE ROW LEVEL SECURITY and policies
npx supabase db push --remote                     # applies pending migrations to production (without --remote it targets a local Docker DB)
```

If the new site code depends on the change, push the migration first and deploy the site right after.

## Known issues

- `src/contexts/AuthContext.tsx` is unused leftover code. It reads a `user_profiles` table that doesn't exist and sends sign-up emails to `/auth/callback`, a page that doesn't exist.
- `npm run type-check` reports pre-existing errors in `SecretDot.tsx` (the disabled "ultra" flow). The build skips type checking (`ignoreBuildErrors`), as Rocket's setup did.
- The live `waiting_list` table has a `deleted` boolean column that no migration creates and no code uses.
