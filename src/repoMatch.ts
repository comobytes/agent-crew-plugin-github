import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { toRemoteFromUrl } from './github.mappers.js';

/** The `origin` URL of a local checkout, or undefined when it is not a git checkout. */
export const readOriginUrl = (dir: string): Promise<string | undefined> =>
  new Promise((resolve) => {
    execFile('git', ['-C', dir, 'remote', 'get-url', 'origin'], { timeout: 5_000 }, (err, stdout) => resolve(err ? undefined : stdout.trim() || undefined));
  });

/**
 * Finds the local checkout of `repo` among the folders earlier runs used.
 * `repoPath` is set only when exactly one folder matches; two matches are ambiguous and the user chooses.
 */
export async function findLocalRepo(
  paths: string[],
  repo: string,
  webHost: string,
  readOrigin: (dir: string) => Promise<string | undefined> = readOriginUrl,
  exists: (dir: string) => boolean = fs.existsSync,
): Promise<{ repoPath?: string; matches: number }> {
  const want = repo.toLowerCase();
  const unique = [...new Set(paths.filter((p) => p && exists(p)))];
  const found = await Promise.all(unique.map(async (dir) => {
    const url = await readOrigin(dir);
    const remote = url ? toRemoteFromUrl(url) : undefined;
    return remote && remote.repo === want && remote.host === webHost ? dir : undefined;
  }));
  const matches = found.filter((d): d is string => !!d);
  return { repoPath: matches.length === 1 ? matches[0] : undefined, matches: matches.length };
}
