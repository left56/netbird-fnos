import { lstatSync, realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export function appendMissing(parent, path) {
  return join(parent, basename(path));
}

// Resolve real ancestors, including symlinks, without losing a component at root.
export function canonicalCandidate(path) {
  try {
    lstatSync(path);
    return realpathSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // A dangling symlink must not be treated as a missing path.
    try { lstatSync(path); } catch (statError) {
      if (statError.code !== 'ENOENT') throw statError;
      const parent = dirname(path);
      if (parent === path) throw error;
      return appendMissing(canonicalCandidate(parent), path);
    }
    throw error;
  }
}
