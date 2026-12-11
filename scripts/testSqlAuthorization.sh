#!/usr/bin/env bash
# Standalone role/RLS regression fixture. Never accepts a DSN or hosted credentials.
set -euo pipefail
cd "$(dirname "$0")/.."
container="faith-sql-ci-$$"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
# No published ports or external network; all SQL goes through docker exec/stdin.
docker run --detach --name "$container" --network none \
  -e POSTGRES_PASSWORD=local_fixture_only postgres:17 >/dev/null
for attempt in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then break; fi
  if [[ "$attempt" == 60 ]]; then docker logs "$container"; exit 1; fi
  sleep 1
done
for sql in supabase/tests/bootstrap.sql \
  supabase/migrations/202611050001_quiet_presence_health.sql \
  supabase/migrations/202611050002_quiet_corner.sql \
  supabase/tests/phase_B.sql supabase/tests/phase_C.sql; do
  echo "Running isolated fixture: $sql"
  docker exec -i -u postgres "$container" psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres < "$sql"
done
echo 'Standalone SQL authorization fixtures passed; no hosted Auth, Realtime or scheduler verification.'
