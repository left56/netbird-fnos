# Development

Requirements: Go 1.26, Node.js 22, npm, ShellCheck, and the official `fnpack` and `appcenter-cli` tools on an fnOS development environment.

Run `make test`, `make build`, `make frontend`, and `make fpk`. `make install-local` and `make uninstall-local` call the official `appcenter-cli`. fnOS starts the Go service through `cmd/main` and exposes it through its unified gateway on a Unix socket.

The command adapter is tested with a fake runner. Tests do not need an installed NetBird client.

NetBird 0.83.2 runs with `NB_DISABLE_PROFILE_OWNERSHIP=true` for this
single-package daemon, so existing profiles remain accessible without changing
their recorded owners. This makes the Unix socket permissions the security
boundary: both daemon sockets must remain accessible only to root and the
package API user, and the package group must not include unrelated users.
The log directory is setgid to the package group so NetBird's rotating logger
creates replacement logs with the group needed by the unprivileged API. The
rotation regression test uses the same timberjack version as NetBird 0.83.2.

Wrapper profile settings live in `profile-settings` under the package variable
directory, outside `NB_STATE_DIR`. NetBird 0.83.2 scans subdirectories of its
state directory for legacy profiles; putting wrapper JSON under `netbird/profiles`
can make it appear as a second daemon profile. On API startup, recognizable
wrapper files are moved from that legacy directory without overwriting different
existing settings. Unrecognized or unreadable files are left untouched; a
conflicting destination stops the API so neither copy is lost. Review any such
files manually before retrying. Socket access and migration still need validation
on an actual fnOS installation with its package user and filesystem.

Build separately with `make VERSION=0.3.4 TARGET_ARCH=x86_64 fpk` and
`make VERSION=0.3.4 TARGET_ARCH=arm64 fpk`. The resulting files are placed in
`dist/` with architecture-specific names. Builds use an isolated staging tree,
set the manifest platform and cross-compile the API for Linux. The official
client archive is pinned and SHA256-verified. On Linux, arm64 client execution
on x86_64 requires qemu-aarch64-static. Actual installation and daemon access
still require validation on each fnOS architecture.
