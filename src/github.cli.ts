import { execFile } from 'node:child_process';

/** Returns the token of the host's `gh` login, or undefined when gh is missing or not logged in to that host. `fresh` asks gh again. */
export type CliToken = (host: string, fresh?: boolean) => Promise<string | undefined>;

const TIMEOUT_MS = 5_000;
const TTL_MS = 30_000;
const cache = new Map<string, { at: number; token: string | undefined }>();

const run = (host: string): Promise<string | undefined> =>
  new Promise((resolve) => {
    execFile('gh', ['auth', 'token', '--hostname', host], { timeout: TIMEOUT_MS, windowsHide: true }, (err, stdout) => {
      const token = err ? '' : String(stdout).trim();
      resolve(token || undefined);
    });
  });

/** Asks `gh auth token` for the token it already holds, so no token needs to be pasted into the settings. Cached briefly. */
export const ghCliToken: CliToken = async (host, fresh = false) => {
  const hit = fresh ? undefined : cache.get(host);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.token;
  const token = await run(host);
  cache.set(host, { at: Date.now(), token });
  return token;
};
