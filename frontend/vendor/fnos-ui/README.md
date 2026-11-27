# Vendored Left FNUI

Normal development and production builds use `lib/` offline, without a sibling checkout or Git server. This snapshot was explicitly built from Left FNUI (`left-fnui`, formerly fnos-ui) at commit `552237b16e20ae13a23655b18ac3bd7657abf1e7`, package version 0.1.0. The directory remains `vendor/fnos-ui` so existing imports stay valid. NetBird itself stays version 0.3.3. `SOURCE.json` records a SHA-256 digest of the exact build inputs, the complete MIT license and generated files; it identifies content even when the selected source is not a Git repository. The MIT license is copied into `dist/licenses/fnos-ui-MIT.txt` and then into `app/www/licenses/` by the standard FPK frontend target.

Updates are explicit, never automatic. Choose the intended upstream source and review the target first:

```sh
cd frontend
node scripts/update-fnos-ui.mjs --source /path/to/fnos-ui --output /path/to/new-staging-directory
# After review, explicitly permit replacing the existing vendor output:
node scripts/update-fnos-ui.mjs --source /path/to/fnos-ui --force
```

`--force` authorizes replacement of the five managed library files, LICENSE and SOURCE.json in the target; other files are preserved. Without it, an existing output is rejected. Source and output must not overlap. The script stages a full replacement beside the target, rejects symlinks in the target and changes made while building, and rolls back if the final rename fails. It builds a private copy using `npm ci --ignore-scripts`; this update may require network access or an npm cache. If the selected source lacks LICENSE, `--license /path/to/LICENSE` is only for a legitimate MIT license granted by the same upstream project; it does not grant rights by itself. No Git checkout or pushed remote is required. Review changes and run the frontend build and tests after syncing.

A lock beside the canonical output serializes cooperating updater processes; an existing lock is never removed automatically. If a process crashes, inspect the lock and any `.fnos-ui-backup-*` directories before manually removing a stale lock. After the original target is renamed, its tree is checked again (names, contents, type, mode, ownership, device, inode, link count and modification time). Extended attributes, ACLs and metadata changes that leave these values unchanged are not checked. On a mismatch or installation failure the script attempts to restore it; if restoration fails, the error identifies the retained backup. Successful replacements also retain the previous tree in a reported backup directory for manual review and cleanup.

The lock does not stop editors or other programs that ignore it. Do not modify the output, its ancestors, the lock, staging or backup directories while syncing: an uncooperative writer can race path checks or continue writing through an open file descriptor even after the backup check. The script cannot provide an atomic no-replace rename against such writers. Run updates only when those paths are otherwise quiescent.

React bridges use the upstream Tabs and Select with Vue state; the Networks content remains Vue-owned within the selected React tabpanel. FnTable remains a Vue table using upstream CSS because the upstream table does not support the expanded colspan row. Upstream API and CSS changes can require bridge changes and must be tested.
