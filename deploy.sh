#!/usr/bin/env bash
# Build the Next.js static export and deploy it with CDK.
# Usage: ./deploy.sh            (domain from cdk/cdk.json)
#        ./deploy.sh printedin3d.org
set -euo pipefail
cd "$(dirname "$0")"

DOMAIN="${1:-$(node -p "require('./cdk/cdk.json').context.domain")}"
echo "Deploying to https://$DOMAIN"

(cd site && npm ci && NEXT_PUBLIC_SITE_URL="https://$DOMAIN" npm run build)
(cd cdk && npm ci && npx cdk deploy --require-approval never -c domain="$DOMAIN")
