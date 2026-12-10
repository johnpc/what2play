#!/usr/bin/env bash
# Lock the site behind a shared link key, or open it again (the default).
#
#   npm run set-key                    # production: generate a key, lock, print the invite link
#   npm run set-key -- preview         # same for preview
#   KEY=my-own-key npm run set-key     # choose the key yourself
#   npm run set-key -- production open # remove the key: the plain URL works again
#
# The key lives in private.settings (checked by every data function) and in the ACCESS_KEY
# secret (checked by the Steam proxy). Redeploy once after changing it so the proxy picks it up.
set -euo pipefail
ENV="${1:-production}"
MODE="${2:-lock}"
cd "$(dirname "$0")/.."

if [ "$MODE" = "open" ]; then
  aws amplifygen3 db query --env "$ENV" "delete from private.settings where name = 'access_key'" >/dev/null
  aws amplifygen3 var unset ACCESS_KEY --env "$ENV" >/dev/null 2>&1 || true
  echo "$ENV is open: no key needed. Redeploy once: npm run deploy:${ENV/production/prod}"
  exit 0
fi

KEY="${KEY:-$(LC_ALL=C tr -dc 'a-z0-9' < /dev/urandom | head -c 20)}"
aws amplifygen3 db query --env "$ENV" \
  "insert into private.settings (name, value) values ('access_key', '$KEY') on conflict (name) do update set value = excluded.value" >/dev/null
printf %s "$KEY" | aws amplifygen3 var set ACCESS_KEY --secret --env "$ENV" >/dev/null
echo "$ENV is locked. Redeploy once: npm run deploy:${ENV/production/prod}"
echo "Invite link: https://<host>/?k=$KEY   (what2play.jpc.io for production)"
