# 4RGE compile service: the pinned upstream dart_services image (ADR-003, built unmodified from
# dart-pad 8f0ff6e on Flutter 3.47.5) plus Caddy in front of it. See Caddyfile for what is exposed.
# BASE_IMAGE is built by .github/workflows/compile-image.yml (or locally per spikes/r0-compile/RESULTS.md).
ARG BASE_IMAGE=4rge/dart-services:8f0ff6e-3.47.5
ARG CADDY_IMAGE=caddy:2.10.2-alpine

FROM ${CADDY_IMAGE} AS caddy

FROM ${BASE_IMAGE}

COPY --from=caddy /usr/bin/caddy /usr/local/bin/caddy
COPY Caddyfile /etc/caddy/Caddyfile
COPY entrypoint.sh /usr/local/bin/compile-entrypoint
RUN chmod 0755 /usr/local/bin/compile-entrypoint && caddy version
# dart_services runs as this unprivileged user with a scrubbed environment: student
# code can make the compiler read files (e.g. `import 'file:///proc/self/environ'`
# echoes the file in the error), so the compiler must not be able to read the token,
# which only Caddy (root) holds. Linux only lets a uid read its own /proc/<pid>/environ.
RUN useradd --system --create-home --home-dir /home/dartpad --shell /usr/sbin/nologin dartpad &&     git config --system --add safe.directory /opt/flutter &&     chgrp dartpad /opt/flutter/bin/cache && chmod 1775 /opt/flutter/bin/cache &&     find /opt/flutter/bin/cache -maxdepth 1 -type f -exec chown dartpad {} +
# (The flutter tool rewrites a few stamp files in bin/cache; the sticky bit lets dartpad
# replace only files it owns. The rest of the SDK stays read-only to it.)
# Pre-compress the frame's static files so Caddy serves them without per-request CPU.
RUN cd /pkgs/dart_services/artifacts &&     gzip -k -9 ddc_module_loader.js dart_sdk_new.js flutter_web_new.js

# Upstream declares ARG BUILD_SHA before FROM, so its ENV ends up empty; set the pin here so
# /api/v3/version reports it (serverRevision) and the health check can assert it.
ENV BUILD_SHA=8f0ff6ee3599ab9b8e72a6fdca95e936b6ddbfa9
ENV PORT=8080
EXPOSE 8080

WORKDIR /pkgs/dart_services
ENTRYPOINT ["/usr/local/bin/compile-entrypoint"]
CMD []
