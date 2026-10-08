#!/usr/bin/env bash
# Starts dart_services on loopback and Caddy on $PORT; if either exits, the container exits.
set -euo pipefail

# Fail closed: the token is substituted into the Caddyfile before parsing, and
# Caddy's header matcher treats * as a wildcard, so only allow plain characters.
if ! [[ "${COMPILE_SERVICE_TOKEN:-}" =~ ^[A-Za-z0-9_-]{16,}$ ]]; then
  echo "compile-entrypoint: COMPILE_SERVICE_TOKEN must be 16+ characters of [A-Za-z0-9_-]" >&2
  exit 1
fi

cd /pkgs/dart_services
# The compiler: unprivileged user, fresh minimal environment (no token, no secrets).
env -i   PATH="/opt/flutter/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"   HOME=/home/dartpad FLUTTER_ROOT=/opt/flutter BOT=true BUILD_SHA="${BUILD_SHA:-}"   setpriv --reuid=dartpad --regid=dartpad --init-groups   bin/server --port 8082 &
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
