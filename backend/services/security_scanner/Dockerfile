# The security scanner: what a project's code, packages, secrets and configuration are scanned with, in a sandbox of its own.
#
# Every tool is pinned to a release and its published SHA-256, and the build fails on any other: a scanner reads
# every customer's code, which makes it a supply-chain target. Upgrading one is a reviewed change to this file.
# Nothing here runs the repository's own code. The container idles; the backend runs each step in it.
#
# KICS publishes no release binaries, only its image: its static binary and its queries are copied out of that image,
# pinned by the digest of its v2.2.1 index (amd64 and arm64).
ARG KICS_VERSION=2.2.1
FROM checkmarx/kics:v2.2.1@sha256:49ccc54b6ae7f5d5fc95e96f8f95c18c57f3bba047ab611a03d80792bdff6757 AS kics

FROM debian:bookworm-slim
ARG KICS_VERSION

ARG TARGETARCH
ARG OSV_SCANNER_VERSION=2.7.1
ARG OSV_SCANNER_SHA256_AMD64=fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8
ARG OSV_SCANNER_SHA256_ARM64=983d22fbad9724514e3fcc6acc83b5fa64c5ffa6b0d9f510028f22c1b223ff81
ARG GITLEAKS_VERSION=8.30.1
ARG GITLEAKS_SHA256_AMD64=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
ARG GITLEAKS_SHA256_ARM64=e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080

RUN apt-get update \
    && apt-get install -y --no-install-recommends git curl ca-certificates coreutils \
    && rm -rf /var/lib/apt/lists/*

RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) osv_sum=$OSV_SCANNER_SHA256_AMD64; leaks_arch=x64; leaks_sum=$GITLEAKS_SHA256_AMD64 ;; \
      arm64) osv_sum=$OSV_SCANNER_SHA256_ARM64; leaks_arch=arm64; leaks_sum=$GITLEAKS_SHA256_ARM64 ;; \
      *) echo "no pinned scanners for $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    curl -fsSL -o /usr/local/bin/osv-scanner \
      "https://github.com/google/osv-scanner/releases/download/v${OSV_SCANNER_VERSION}/osv-scanner_linux_${TARGETARCH}"; \
    echo "$osv_sum  /usr/local/bin/osv-scanner" | sha256sum -c -; \
    chmod 0755 /usr/local/bin/osv-scanner; \
    curl -fsSL -o /tmp/gitleaks.tar.gz \
      "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_${leaks_arch}.tar.gz"; \
    echo "$leaks_sum  /tmp/gitleaks.tar.gz" | sha256sum -c -; \
    tar -xzf /tmp/gitleaks.tar.gz -C /usr/local/bin gitleaks; \
    rm /tmp/gitleaks.tar.gz

COPY --from=kics /app/bin/kics /opt/kics/kics
COPY --from=kics /app/bin/assets /opt/kics/assets

# What the backend reads to record which versions a scan used.
RUN printf 'osv-scanner %s\ngitleaks %s\nkics %s\n' "$OSV_SCANNER_VERSION" "$GITLEAKS_VERSION" "$KICS_VERSION" > /etc/scanner-versions

RUN useradd --create-home --uid 10001 scanner && mkdir -p /scan && chown scanner /scan
USER scanner
WORKDIR /scan

CMD ["sleep", "infinity"]
