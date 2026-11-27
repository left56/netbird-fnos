#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
arch="${TARGET_ARCH:?TARGET_ARCH is required}"
case "$arch" in x86_64) platform=x86 ;; arm64) platform=arm ;; *) echo "Unsupported architecture: $arch" >&2; exit 2 ;; esac
fnpack="$(command -v "${FPK:-fnpack}")"
case "$fnpack" in /*) ;; *) fnpack="$(cd "$(dirname "$fnpack")" && pwd)/$(basename "$fnpack")" ;; esac
tmp="$(mktemp -d "${TMPDIR:-/tmp}/netbird-fnos-build.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
# Build from a private copy so the two architectures cannot contaminate each
# other or replace existing working-tree binaries, web assets or manifests.
(cd "$root" && tar --exclude=node_modules --exclude=dist --exclude=app/bin/netbird --exclude=app/bin/netbird-fnos-api --exclude=app/www -cf - Makefile go.mod manifest ICON.PNG ICON_256.PNG app cmd config frontend internal scripts wizard) | (cd "$tmp" && tar -xf -)
mkdir -p "$tmp/app/www"
awk -v platform="$platform" '/^platform=/{print "platform=" platform; next} {print}' "$tmp/manifest" > "$tmp/manifest.new"
mv "$tmp/manifest.new" "$tmp/manifest"
make -C "$tmp" fpk-internal FPK="$fnpack" TARGET_ARCH="$arch" NETBIRD_VERSION="${NETBIRD_VERSION:?}" VERSION="${VERSION:?}" COMMIT="${COMMIT:?}" BUILD_TIME="${BUILD_TIME:?}"
mkdir -p "$root/dist"
cp "$tmp/netbird-fnos.fpk" "$root/dist/netbird-fnos-${VERSION}-${arch}.fpk"
