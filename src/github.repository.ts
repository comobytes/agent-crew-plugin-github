import { toRateFromHeaders } from './github.mappers.js';
import type { GhRate } from './github.types.js';

export type GithubConn = { baseUrl: string; token: string };
export type GithubQuery = Record<string, string | number>;
/** `notModified`: GitHub answered 304 to the given ETag; there is no data, the caller keeps what it has. */
export type GithubPage = { data: unknown; nextPage?: number; rate?: GhRate; etag?: string; notModified?: boolean };

export type GithubRepository = {
  /** GET a JSON endpoint. `nextPage` is the page number from the Link header, if there is one. `etag` makes it conditional. */
  json(conn: GithubConn, path: string, query?: GithubQuery, etag?: string): Promise<GithubPage>;
  /** GET an endpoint as text with the given media type (a PR diff). */
  text(conn: GithubConn, path: string, query: GithubQuery, accept: string): Promise<string>;
};

const TIMEOUT_MS = 20_000;
const SEG = '[A-Za-z0-9_.-]+';
/** Everything this plugin reads. Nothing else is ever requested, so a bad ref cannot reach another endpoint. */
const ALLOWED = [
  new RegExp(`^/repos/${SEG}/${SEG}/issues$`),
  new RegExp(`^/repos/${SEG}/${SEG}/issues/\\d+$`),
  new RegExp(`^/repos/${SEG}/${SEG}/issues/\\d+/comments$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+/files$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+/reviews$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+/comments$`),
  /^\/user$/,
  /^\/user\/repos$/,
  /^\/user\/orgs$/,
  /^\/orgs\/[A-Za-z0-9_-]+\/repos$/,
  new RegExp(`^/repos/${SEG}/${SEG}/commits/[0-9a-fA-F]{7,64}/check-runs$`),
  /^\/search\/issues$/,
  /^\/rate_limit$/,
];

const redact = (s: string, token: string) => (token ? s.split(token).join('***') : s);

/** The page number of `rel="next"` in a Link header. Only the number is used, so the token never follows a URL from GitHub. */
export const toNextPageFromLink = (link: string | null): number | undefined => {
  const m = link?.match(/<([^>]+)>\s*;\s*rel="next"/);
  if (!m) return undefined;
  try {
    const page = Number(new URL(m[1], 'https://github.invalid').searchParams.get('page'));
    return Number.isInteger(page) && page > 0 ? page : undefined;
  } catch { return undefined; }
};

const resetText = (h: Headers) => {
  const at = Number(h.get('x-ratelimit-reset'));
  const wait = Number(h.get('retry-after'));
  if (at > 0) return ` It resets at ${new Date(at * 1000).toLocaleTimeString()}.`;
  if (wait > 0) return ` Try again in ${wait} seconds.`;
  return ' Try again in a minute.';
};

const isRateLimit = (status: number, h: Headers, message: string) =>
  status === 429 || (status === 403 && (h.get('x-ratelimit-remaining') === '0' || h.has('retry-after') || /rate limit/i.test(message)));

/** Turns a failed response into a message a person can act on. */
export const toErrorFromResponse = (status: number, headers: Headers, apiMessage: string): Error => {
  if (isRateLimit(status, headers, apiMessage)) return new Error(`GitHub rate limit reached.${resetText(headers)}`);
  switch (status) {
    case 401: return new Error('GitHub rejected the token (bad credentials or expired). Check the token in Settings → Plugins → GitHub.');
    case 403: return new Error('The token is not allowed to read this. It needs read access to Issues, Pull requests, Contents and Checks.');
    case 404: return new Error('Not found: the repository or item does not exist, or the token cannot see it.');
    case 406: case 422: return new Error(`GitHub could not answer this request${apiMessage ? `: ${apiMessage}` : ''} (a diff may be too large, or the search is invalid).`);
    default: return new Error(`GitHub answered ${status}${apiMessage ? `: ${apiMessage}` : ''}`);
  }
};

async function get(conn: GithubConn, path: string, query: GithubQuery, accept: string, etag?: string): Promise<Response> {
  if (!ALLOWED.some((re) => re.test(path))) throw new Error(`Refusing to request ${path}`);
  const url = new URL(`${conn.baseUrl}${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  let res: Response;
  try {
    res = await globalThis.fetch(url, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${conn.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'agent-crew-github-plugin',
        ...(etag ? { 'If-None-Match': etag } : {}),
      },
    });
  } catch (e) {
    const timedOut = (e as Error).name === 'TimeoutError' || (e as Error).name === 'AbortError';
    throw new Error(redact(timedOut ? `GitHub did not answer within ${TIMEOUT_MS / 1000} seconds` : `Could not reach GitHub at ${url.host}: ${(e as Error).message}`, conn.token));
  }
  if (res.ok || (etag && res.status === 304)) return res;
  let message = '';
  try { message = String(((await res.json()) as { message?: unknown }).message ?? ''); } catch { /* not JSON */ }
  throw new Error(redact(toErrorFromResponse(res.status, res.headers, message).message, conn.token));
}

/** The only code that talks to GitHub: GET requests with the token, no decisions. */
export const githubRepository: GithubRepository = {
  async json(conn, path, query = {}, etag) {
    const res = await get(conn, path, query, 'application/vnd.github+json', etag);
    if (res.status === 304) return { data: undefined, notModified: true, rate: toRateFromHeaders(res.headers) };
    let data: unknown;
    try { data = await res.json(); } catch { throw new Error('Unexpected response from GitHub (not JSON). Is the API base URL right?'); }
    return { data, nextPage: toNextPageFromLink(res.headers.get('link')), rate: toRateFromHeaders(res.headers), etag: res.headers.get('etag') ?? undefined };
  },
  async text(conn, path, query, accept) {
    return (await get(conn, path, query, accept)).text();
  },
};
