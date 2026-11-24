#!/bin/sh
# The app connects as a non-superuser that owns only its own database.
set -eu

psql --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE ghazaly_app LOGIN PASSWORD :'app_password';
ALTER DATABASE ghazaly OWNER TO ghazaly_app;
ALTER SCHEMA public OWNER TO ghazaly_app;
REVOKE ALL ON DATABASE ghazaly FROM PUBLIC;
SQL
