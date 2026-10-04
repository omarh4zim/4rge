# Flutter base image for dart_services, pinned to an exact stable release.
# Adapted from dart-lang/dart-pad .cloud_build/flutter/Dockerfile (BSD-3-Clause, see docs/THIRD_PARTY.md).
# Difference from upstream: upstream clones the moving `stable` branch; we reset it to a tag
# so the compiler, Dart SDK JS and Flutter engine assets always match (ADR-003).
# The local branch stays named `stable` (tracking origin/stable) because dart_services reads
# the channel from `flutter --version --machine` and only accepts stable/beta/main.

FROM debian:bookworm-slim

RUN apt-get update -y && \
    apt-get install -y git wget curl unzip lib32stdc++6 libglu1-mesa && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

ENV FLUTTER_ROOT="/opt/flutter"
ENV PATH="${FLUTTER_ROOT}/bin:${PATH}"

ARG FLUTTER_VERSION=3.47.5

# Shallow clone of the exact tag (the full history is >1 GB). Then recreate what a normal
# `stable` checkout looks like to the flutter tool: a local `stable` branch tracking
# origin/stable, with the release tag on HEAD so `git describe` reports ${FLUTTER_VERSION}.
RUN git clone --depth 1 --branch "${FLUTTER_VERSION}" https://github.com/flutter/flutter "${FLUTTER_ROOT}" && \
    cd "${FLUTTER_ROOT}" && \
    git config remote.origin.fetch '+refs/heads/*:refs/remotes/origin/*' && \
    git update-ref refs/remotes/origin/stable HEAD && \
    git checkout -B stable && \
    git config branch.stable.remote origin && \
    git config branch.stable.merge refs/heads/stable

# Mark the tool as running on a bot: skips the version-freshness check, which runs
# `git fetch --tags` on every command (flutter_tools version.dart:420). With the shallow clone
# above that fetch pulls the whole tag history. Also keeps the server from phoning home.
ENV BOT=true

# Optional build-time mirror for storage.googleapis.com (see spikes/r0-compile/storage-mirror.mjs). ARG, not ENV,
# so the final image never points at it. Empty = Flutter's default.
ARG FLUTTER_STORAGE_BASE_URL

RUN flutter config --disable-analytics
RUN flutter doctor -v
RUN flutter precache --web

ENTRYPOINT [ "flutter" ]
