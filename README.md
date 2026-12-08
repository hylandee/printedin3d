# printedin3d

Printed In 3D site, migrated off Rocket. A Next.js static export (`site/`) served from S3 + CloudFront (`cdk/`).

## Develop

```bash
cd site
cp .env.example .env.local   # fill in Supabase URL + anon key
npm install && npm run dev   # http://localhost:4028
```

## Deploy

```bash
./deploy.sh                  # domain from cdk/cdk.json ("domain")
./deploy.sh printedin3d.org  # or override
```

Builds `site/out` with `NEXT_PUBLIC_SITE_URL=https://<domain>`, then `cdk deploy`. The domain needs a Route 53 hosted zone in the account; the stack creates the ACM cert, CloudFront distribution and apex + www records.

Redirects (`/` → `/homepage/`, `/smolt` → `/buy/`, www → apex) live in the CloudFront function in `cdk/lib/printedin3d-stack.ts`.

Supabase is called only from the browser with the public anon key, so there is no backend to host. Schema history is in `site/supabase/migrations`.
