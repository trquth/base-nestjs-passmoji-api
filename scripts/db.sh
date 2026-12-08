#!/usr/bin/env bash
# Database tasks on the built app (dist/). Usage: scripts/db.sh <migrate|status|revert|generate|create|create-admin> [args]
#   migrate        run pending migrations
#   status         show which migrations ran
#   revert         undo the last migration
#   generate NAME  write a migration from entity changes (review it before committing)
#   create NAME    write an empty migration
#   create-admin   --name "Linh" --email linh@example.com [--role owner|admin] [--reset]
set -euo pipefail
cd "$(dirname "$0")/.."

# Read DATABASE_URL from .env without sourcing it (values may hold shell characters).
if [[ -z "${DATABASE_URL:-}" && -f .env ]]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' .env | tail -n1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
  export DATABASE_URL
fi
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required (environment or .env)." >&2
  exit 1
fi

host="$(node -e 'try{console.log(new URL(process.argv[1]).hostname)}catch{console.log("")}' "$DATABASE_URL")"
confirm_remote() {
  case "$host" in localhost|127.0.0.1|::1) return 0 ;; esac
  read -r -p "This writes to the database on $host. Continue? [y/N] " answer
  [[ "$answer" == "y" || "$answer" == "Y" ]] || { echo "Cancelled."; exit 1; }
}

cmd="${1:-}"; shift || true
typeorm=(node node_modules/typeorm/cli.js -d dist/database/data-source.js)

[[ -d dist ]] || pnpm build >/dev/null

case "$cmd" in
  migrate) confirm_remote; "${typeorm[@]}" migration:run ;;
  status) "${typeorm[@]}" migration:show ;;
  revert) confirm_remote; "${typeorm[@]}" migration:revert ;;
  generate) [[ -n "${1:-}" ]] || { echo "Name the migration." >&2; exit 1; }
    node node_modules/typeorm/cli.js migration:generate -d dist/database/data-source.js "src/database/migrations/$1" ;;
  create) [[ -n "${1:-}" ]] || { echo "Name the migration." >&2; exit 1; }
    node node_modules/typeorm/cli.js migration:create "src/database/migrations/$1" ;;
  create-admin) confirm_remote; node dist/database/create-admin.js "$@" ;;
  *) sed -n '2,9p' "$0"; exit 1 ;;
esac
