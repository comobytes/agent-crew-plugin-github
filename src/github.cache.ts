import { createHash } from 'node:crypto';
import type { GithubConn, GithubQuery, GithubRepository } from './github.repository.js';

const MAX_ENTRIES = 300;
/** Rough size limit of everything kept, measured as JSON text. */
const MAX_CHARS = 30_000_000;

type Entry = { at: number; checkedAt: number; data: unknown; nextPage?: number; etag?: string; chars: number };
export type GithubCached = { data: unknown; nextPage?: number; /** When GitHub last confirmed this answer. */ checkedAt: number };

/** Who is asking, and where: nothing cached for one address or token is ever read with another. The token itself is not kept. */
export const toCacheIdentity = (conn: GithubConn) => `${conn.baseUrl}|${createHash('sha256').update(conn.token).digest('hex')}`;

/**
 * A size-limited, in-memory cache of GitHub's JSON answers. Within `ttl` no request is made. After it, the answer is
 * rechecked with its ETag: GitHub answers 304 when nothing changed, which does not count against the primary rate limit.
 * Failed requests are not cached. The least recently used entries are dropped first.
 */
export function createGithubCache(repo: GithubRepository, now: () => number, maxEntries = MAX_ENTRIES, maxChars = MAX_CHARS) {
  const entries = new Map<string, Entry>();
  const pending = new Map<string, Promise<GithubCached>>();
  let chars = 0;
  /** Raised by `expire`, so an answer to a request made before it is not treated as new. */
  let generation = 0;

  const drop = (key: string) => { chars -= entries.get(key)?.chars ?? 0; entries.delete(key); };
  const keep = (key: string, entry: Entry) => {
    drop(key);
    if (entry.chars > maxChars) return;
    entries.set(key, entry);
    chars += entry.chars;
    for (const oldest of entries.keys()) {
      if (entries.size <= maxEntries && chars <= maxChars) break;
      drop(oldest);
    }
  };

  const fetchEntry = async (key: string, conn: GithubConn, path: string, query: GithubQuery, hit: Entry | undefined): Promise<GithubCached> => {
    const started = generation;
    const res = await repo.json(conn, path, query, hit?.etag);
    const checkedAt = now();
    const entry: Entry = res.notModified && hit
      ? { ...hit, checkedAt, at: checkedAt }
      : { data: res.data, nextPage: res.nextPage, etag: res.etag, chars: JSON.stringify(res.data ?? null).length, checkedAt, at: checkedAt };
    keep(key, started === generation ? entry : { ...entry, at: -Infinity });
    return entry;
  };

  return {
    async json(conn: GithubConn, path: string, query: GithubQuery, ttl: number): Promise<GithubCached> {
      const key = `${toCacheIdentity(conn)}|${path}|${JSON.stringify(query)}`;
      const hit = entries.get(key);
      if (hit && now() - hit.at < ttl) { keep(key, hit); return hit; }
      const running = pending.get(key);
      if (running) return running;
      const request = fetchEntry(key, conn, path, query, hit).finally(() => { if (pending.get(key) === request) pending.delete(key); });
      pending.set(key, request);
      return request;
    },
    /** Manual refresh: everything is rechecked with GitHub on its next use. ETags are kept, so unchanged answers stay cheap. */
    expire() {
      generation++;
      pending.clear();
      for (const e of entries.values()) e.at = -Infinity;
    },
  };
}
