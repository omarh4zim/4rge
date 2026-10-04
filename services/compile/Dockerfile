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

# Upstream declares ARG BUILD_SHA before FROM, so its ENV ends up empty; set the pin here so
# /api/v3/version reports it (serverRevision) and the health check can assert it.
ENV BUILD_SHA=8f0ff6ee3599ab9b8e72a6fdca95e936b6ddbfa9
ENV PORT=8080
EXPOSE 8080

WORKDIR /pkgs/dart_services
ENTRYPOINT ["/usr/local/bin/compile-entrypoint"]
CMD []
