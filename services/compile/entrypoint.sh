#!/usr/bin/env bash
# Starts dart_services on loopback and Caddy on $PORT; if either exits, the container exits.
set -euo pipefail

# Fail closed: without a real token Caddy's header matcher would guard nothing useful.
if [ "${#COMPILE_SERVICE_TOKEN}" -lt 16 ]; then
  echo "compile-entrypoint: COMPILE_SERVICE_TOKEN is missing or shorter than 16 characters" >&2
  exit 1
fi

cd /pkgs/dart_services
bin/server --port 8082 &
server_pid=$!

caddy run --config /etc/caddy/Caddyfile --adapter caddyfile &
caddy_pid=$!

trap 'kill -TERM "$server_pid" "$caddy_pid" 2>/dev/null || true' TERM INT

set +e
wait -n "$server_pid" "$caddy_pid"
code=$?
kill -TERM "$server_pid" "$caddy_pid" 2>/dev/null
wait
exit "$code"
