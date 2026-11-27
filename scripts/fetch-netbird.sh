#!/usr/bin/env bash
set -euo pipefail

# Fetch a pinned official NetBird release.  This script deliberately queries the
# named release asset list instead of following a mutable "latest" URL.
version="${NETBIRD_VERSION:?NETBIRD_VERSION is required}"
target_arch="${TARGET_ARCH:?TARGET_ARCH is required (x86_64 or arm64)}"
destination="${1:?destination is required}"
case "$target_arch" in x86_64) release_arch=amd64 ;; arm64) release_arch=arm64 ;; *) exit 2 ;; esac
tag="v${version#v}"
api="https://api.github.com/repos/netbirdio/netbird/releases/tags/${tag}"
asset="netbird_${version#v}_linux_${release_arch}.tar.gz"
checksums="netbird_${version#v}_checksums.txt"
curl_args=(--fail --location --silent --show-error --retry 3 --retry-all-errors --user-agent "netbird-fnos-ci")
if [[ -n "${GITHUB_TOKEN:-}" ]]; then curl_args+=(--header "Authorization: Bearer ${GITHUB_TOKEN}"); fi
tmp="$(mktemp -d "${TMPDIR:-/tmp}/netbird-fnos-fetch.XXXXXXXX")"; trap 'rm -rf "$tmp"' EXIT
if [[ -n "${NETBIRD_RELEASE_DIR:-}" ]]; then
  # Cached release files still pass through the same checksum and architecture checks.
  cp "$NETBIRD_RELEASE_DIR/$checksums" "$tmp/checksums.txt"
  cp "$NETBIRD_RELEASE_DIR/$asset" "$tmp/$asset"
else
  metadata="$(curl "${curl_args[@]}" --header 'Accept: application/vnd.github+json' "$api")"
  asset_url="$(jq -r --arg name "$asset" '.assets[] | select(.name == $name) | .url' <<<"$metadata")"
  checksum_url="$(jq -r --arg name "$checksums" '.assets[] | select(.name == $name) | .url' <<<"$metadata")"
  test -n "$asset_url" && test -n "$checksum_url"
  curl "${curl_args[@]}" --header 'Accept: application/octet-stream' "$checksum_url" -o "$tmp/checksums.txt"
  curl "${curl_args[@]}" --header 'Accept: application/octet-stream' "$asset_url" -o "$tmp/$asset"
fi
grep -E "[[:space:]]${asset}$" "$tmp/checksums.txt" > "$tmp/expected.txt"
if command -v sha256sum >/dev/null; then
  (cd "$tmp" && sha256sum -c expected.txt)
else
  (cd "$tmp" && shasum -a 256 -c expected.txt)
fi
tar -xzf "$tmp/$asset" -C "$tmp"
binary="$(find "$tmp" -type f -name netbird -perm -u+x -print -quit)"
test -n "$binary"
file "$binary" | grep -Eq "(x86-64|aarch64|ARM aarch64)"
case "$target_arch" in x86_64) file "$binary" | grep -q 'x86-64' ;; arm64) file "$binary" | grep -Eq 'aarch64|ARM aarch64' ;; esac
if [ "$(uname -s)" = Linux ]; then
  if [ "$target_arch" = arm64 ] && [ "$(uname -m)" = x86_64 ]; then
    command -v qemu-aarch64-static >/dev/null
    qemu-aarch64-static "$binary" version
  else
    "$binary" version
  fi
else
  printf '%s\n' "Linux binary execution skipped on $(uname -s); architecture and checksum verified"
fi
mkdir -p "$(dirname "$destination")"
install -m 755 "$binary" "$destination"
