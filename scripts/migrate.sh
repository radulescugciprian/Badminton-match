#!/usr/bin/env bash
# Applies the database updates the live database is missing: every file in supabase/migrations dated after the
# database's own db_version(), in order, each in one transaction (a failed update changes nothing and stops the run).
# Needs SUPABASE_DB_URL (the "Session pooler" connection string from Supabase, with the password). Run by the deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SUPABASE_DB_URL:?not set}"
Q=(psql "$SUPABASE_DB_URL" -X -q -v ON_ERROR_STOP=1)
have=$("${Q[@]}" -At -c "select db_version()")   # fails on a database that was never set up: follow SETUP.md for that
[[ $have =~ ^[0-9]{8}$ ]] || { echo "unexpected db_version: $have" >&2; exit 1; }
for f in supabase/migrations/*.sql; do
  v=$(basename "$f" | cut -c1-8)
  if (( v > have )); then echo "applying $(basename "$f")"; "${Q[@]}" -1 -f "$f"; fi
done
echo "database at $("${Q[@]}" -At -c "select db_version()")"
