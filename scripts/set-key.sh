#!/usr/bin/env bash
# Set (or rotate) the shared access key for an environment. The key lives in two places:
#   - private.settings in the database (checked by every data function)
#   - the ACCESS_KEY secret the Steam proxy route handlers compare against
# Prints the invite link to share. Rotating it logs every device out until they open the new link.
#
#   npm run set-key                    # production, generates a key
#   npm run set-key -- preview         # preview
#   KEY=my-own-key npm run set-key     # choose the key yourself
set -euo pipefail
ENV="${1:-production}"
KEY="${KEY:-$(LC_ALL=C tr -dc 'a-z0-9' < /dev/urandom | head -c 20)}"
cd "$(dirname "$0")/.."

aws amplifygen3 db query --env "$ENV" \
  "insert into private.settings (name, value) values ('access_key', '$KEY') on conflict (name) do update set value = excluded.value" >/dev/null
printf %s "$KEY" | aws amplifygen3 var set ACCESS_KEY --secret --env "$ENV" >/dev/null

HOST=$(aws amplifygen3 env get --env "$ENV" --output json | python3 -c 'import json,sys; d=json.load(sys.stdin); print((d.get("CustomDomains") or [{}])[0].get("DomainName") or d.get("Url") or d.get("Web",{}).get("Url",""))' 2>/dev/null || true)
echo "Key set for $ENV. Redeploy once so the Steam proxy sees the new secret: npm run deploy:${ENV/production/prod}"
echo "Invite link: https://${HOST#https://}/?k=$KEY"
