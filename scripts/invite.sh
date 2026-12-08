#!/usr/bin/env bash
# Invite a friend: creates their account with a random password nobody sees.
# They then open https://what2play.jpc.io/reset, enter their email, and set their own password.
#
#   npm run invite -- josh@example.com            # production (default)
#   npm run invite -- josh@example.com preview    # the preview environment
set -euo pipefail
EMAIL="${1:?usage: invite.sh <email> [env]}"
ENV="${2:-production}"
cd "$(dirname "$0")/.."
printf %s "$(openssl rand -base64 24)" \
  | aws amplifygen3 backend user create --env "$ENV" --email "$EMAIL" --email-verified
echo
echo "Invited $EMAIL to $ENV. Tell them: open the app, click 'Set a password', and expect an email from what2play."
