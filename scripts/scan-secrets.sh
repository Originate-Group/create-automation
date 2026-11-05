#!/usr/bin/env bash
# Looks for things that look like keys before you push code. Prints file and line only, never the match.
# Usage: scan-secrets.sh [folder]
set -uo pipefail
dir="${1:-.}"; self="$(basename "$0")"
patterns='sk-or-[A-Za-z0-9-]{16,}|sk-ant-[A-Za-z0-9_-]{16,}|\bre_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,}|cfut_[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|xox[abprs]-[A-Za-z0-9-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(_KEY|_TOKEN|_SECRET|PASSWORD)["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"']?[A-Za-z0-9_/+.-]{20,}|^[A-Z_]*(account_id|ACCOUNT_ID)[A-Z_]*[=:][[:space:]]*["'"'"']?[0-9a-f]{32}'
hits=$(grep -rInE --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.wrangler --exclude="$self" "$patterns" "$dir" 2>/dev/null | cut -d: -f1,2)
files=$(find "$dir" \( -name node_modules -o -name .git \) -prune -o -type f \( -name '.env' -o -name '.env.*' -o -name '.dev.vars' -o -name 'keys.env' \) -print 2>/dev/null | grep -v '\.example$' || true)
if [ -n "$hits" ] || [ -n "$files" ]; then
  echo "Do not push yet. Check these:"
  [ -n "$hits" ] && echo "$hits" | sed 's/^/  possible key: /'
  [ -n "$files" ] && echo "$files" | sed 's/^/  keys file in project: /'
  exit 1
fi
echo "Nothing that looks like a key."
