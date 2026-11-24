import {
  fromRawChecksToChecks, fromRawItemToItem, fromRawListToComments, fromRawListToFiles, fromRawListToItems, fromRawPullToHead,
  fromRawSearchToItems, toBaseUrlFromInput, toCiFromChecks, toRefFromInput, toRepoFromInput, toReposFromSetting, toSearchTextFromInput,
  toStringFromRef, toWebHostFromBase,
} from './github.mappers.js';
import type { CliToken } from './github.cli.js';
import type { GithubConn, GithubRepository } from './github.repository.js';
import type {
  GhChecksResult, GhFilesResult, GhFilterType, GhItem, GhItemResult, GhListResult, GhRef, GhStatus,
} from './github.types.js';

const NO_TOKEN = 'Set your GitHub token in Settings → Plugins → GitHub, or log in with the GitHub CLI: gh auth login.';
const NO_KEY = 'Set your GitHub token in Settings → Plugins → GitHub, or switch the plugin to the GitHub CLI login.';
const NO_CLI = 'The GitHub CLI is not signed in for this host. Run gh auth login, or switch the plugin to a token.';
/** The sign-in method the user picked (`ctx.auth.method()`); undefined when the host does not declare one. */
export type AuthMethod = () => 'key' | 'cli' | 'mcp' | undefined;
const PAGE_SIZE = 30;
const MAX_LIST_PAGE = 30;
const MAX_COMMENT_PAGES = 5;
const MAX_FILE_PAGES = 5;
const MAX_CHECK_PAGES = 3;
const MAX_DIFF = 200_000;
const CI_TTL_MS = 60_000;
const CI_CACHE_MAX = 300;
const REPO_CONCURRENCY = 4;

type Settings = Record<string, string | number | boolean | undefined>;
export type AuthCheck = { state: 'ok' | 'warn' | 'error' | 'off'; title: string; detail?: string; host?: string; reason?: 'ok' | 'not-installed' | 'not-signed-in' | 'not-set' | 'rejected' | 'not-configured' | 'error' };
export type ListOptions = { repo?: string; type?: GhFilterType; q?: string; page?: number };

/** Runs `fn` over `items` with at most `limit` in flight; results keep the input order. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i]); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Reads GitHub issues and pull requests. `getSettings` is read on every call, so a saved change applies at once.
 * The method the user picked decides where the token comes from: `key` the token setting, `cli` the `gh` login.
 * Without a picked method (older host) a token in the settings wins and the `gh` login is the fallback.
 */
export function createGithubService(
  repo: GithubRepository, getSettings: () => Settings, now: () => number = Date.now,
  cliToken: CliToken = async () => undefined,
  getMethod: AuthMethod = () => undefined,
) {
  const ciCache = new Map<string, { at: number; value: GhChecksResult }>();

  const NO_TOKEN_OF = { key: NO_KEY, cli: NO_CLI, mcp: NO_TOKEN, none: NO_TOKEN };
  const tokenFor = async (baseUrl: string): Promise<string | undefined> => {
    const method = getMethod();
    const setting = String(getSettings().token ?? '').trim() || undefined;
    if (method === 'key') return setting;
    if (method === 'cli') return cliToken(toWebHostFromBase(baseUrl));
    return setting ?? (await cliToken(toWebHostFromBase(baseUrl)));
  };

  const conn = async (): Promise<GithubConn> => {
    const baseUrl = toBaseUrlFromInput(getSettings().baseUrl);
    const token = await tokenFor(baseUrl);
    if (!token) throw new Error(NO_TOKEN_OF[getMethod() ?? 'none']);
    return { baseUrl, token };
  };
  const configuredRepos = () => toReposFromSetting(getSettings().repos);
  const refOf = (input: unknown): GhRef => toRefFromInput(input, toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl)));
  const base = (r: GhRef) => `/repos/${r.repo}`;

  /** Follows `rel="next"` up to `maxPages`; `truncated` says there was more. */
  const pages = async <T>(c: GithubConn, path: string, query: Record<string, string | number>, maxPages: number, toList: (data: unknown) => T[]) => {
    const all: T[] = [];
    let page = 1;
    for (;;) {
      const res = await repo.json(c, path, { ...query, per_page: 100, page });
      all.push(...toList(res.data));
      if (!res.nextPage) return { all, truncated: false };
      if (page >= maxPages) return { all, truncated: true };
      page = res.nextPage;
    }
  };

  const listOne = async (c: GithubConn, repoName: string, o: { type: GhFilterType; q: string; page: number }): Promise<{ items: GhItem[]; next: boolean }> => {
    const query = { per_page: PAGE_SIZE, page: o.page };
    if (o.q) {
      const kind = o.type === 'pr' ? ' is:pr' : o.type === 'issue' ? ' is:issue' : '';
      const res = await repo.json(c, '/search/issues', { ...query, q: `${o.q} repo:${repoName} is:open${kind}`, sort: 'updated', order: 'desc' });
      return { items: fromRawSearchToItems(res.data, repoName), next: !!res.nextPage };
    }
    const res = o.type === 'pr'
      ? await repo.json(c, `/repos/${repoName}/pulls`, { ...query, state: 'open', sort: 'updated', direction: 'desc' })
      : await repo.json(c, `/repos/${repoName}/issues`, { ...query, state: 'open', sort: 'updated', direction: 'desc' });
    const items = fromRawListToItems(res.data, repoName);
    return { items: o.type === 'issue' ? items.filter((i) => i.type === 'issue') : items, next: !!res.nextPage };
  };

  const checks = async (input: unknown): Promise<GhChecksResult> => {
    const c = await conn();
    const r = refOf(input);
    const key = `${c.baseUrl}|${toStringFromRef(r).toLowerCase()}`;
    const hit = ciCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const head = fromRawPullToHead((await repo.json(c, `${base(r)}/pulls/${r.number}`)).data);
    const runs = await pages(c, `${base(r)}/commits/${head.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks);
    const value: GhChecksResult = { ci: toCiFromChecks(runs.all), checks: runs.all, draft: head.draft, truncated: runs.truncated };
    if (ciCache.size >= CI_CACHE_MAX) ciCache.clear();
    ciCache.set(key, { at: now(), value });
    return value;
  };

  return {
    /** Never throws: a problem with the setup is reported in `error` so the tab can explain it. */
    async status(): Promise<GhStatus> {
      let repos: string[] = [];
      try {
        repos = configuredRepos();
        toBaseUrlFromInput(getSettings().baseUrl);
      } catch (e) { return { configured: false, error: (e as Error).message, repos: [] }; }
      try { await conn(); } catch (e) { return { configured: false, error: (e as Error).message, repos }; }
      return { configured: true, repos };
    },

    /**
     * Open issues and PRs of the configured repositories (or one of them). A repository that fails is reported in
     * `errors`; the others still list. `anyRepo` lets the agent tool search a repository that is not in the settings.
     */
    async list(o: ListOptions = {}, anyRepo = false): Promise<GhListResult> {
      const c = await conn();
      const configured = configuredRepos();
      let targets = configured;
      if (o.repo) {
        const wanted = toRepoFromInput(o.repo);
        if (!wanted) throw new Error(`"${o.repo}" is not a repository (owner/repo)`);
        const known = configured.find((r) => r.toLowerCase() === wanted.toLowerCase());
        if (!known && !anyRepo) throw new Error(`${wanted} is not in the repository list of the GitHub plugin settings`);
        targets = [known ?? wanted];
      }
      if (!targets.length) throw new Error('No repositories are set. Add owner/repo values in Settings → Plugins → GitHub.');
      const type = o.type ?? 'all';
      const page = Math.min(Math.max(Math.trunc(o.page ?? 1) || 1, 1), MAX_LIST_PAGE);
      const q = toSearchTextFromInput(o.q);
      const results = await mapLimit(targets, REPO_CONCURRENCY, async (r) => {
        try { return { repo: r, error: undefined as string | undefined, ...(await listOne(c, r, { type, q, page })) }; } catch (e) { return { repo: r, items: [] as GhItem[], next: false, error: (e as Error).message }; }
      });
      const items: GhItem[] = [];
      const errors: { repo: string; message: string }[] = [];
      let more = false;
      for (const r of results) {
        if (r.error !== undefined) errors.push({ repo: r.repo, message: r.error });
        else { items.push(...r.items); more ||= r.next; }
      }
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return { items, errors, nextPage: more && page < MAX_LIST_PAGE ? page + 1 : undefined };
    },

    /** The item with its body and comments. A failure to load comments is reported without losing the item. */
    async item(input: unknown): Promise<GhItemResult> {
      const c = await conn();
      const r = refOf(input);
      let item = fromRawItemToItem((await repo.json(c, `${base(r)}/issues/${r.number}`)).data, r.repo);
      if (item.type === 'pr') {
        const pull = (await repo.json(c, `${base(r)}/pulls/${r.number}`)).data as { draft?: unknown; merged?: unknown };
        item = { ...item, draft: pull.draft === true, state: pull.merged === true ? 'merged' : item.state };
      }
      try {
        const cs = await pages(c, `${base(r)}/issues/${r.number}/comments`, {}, MAX_COMMENT_PAGES, fromRawListToComments);
        return { item, comments: cs.all, commentsTruncated: cs.truncated };
      } catch (e) {
        return { item, comments: [], commentsTruncated: false, commentsError: (e as Error).message };
      }
    },

    async files(input: unknown): Promise<GhFilesResult> {
      const c = await conn();
      const r = refOf(input);
      const fs = await pages(c, `${base(r)}/pulls/${r.number}/files`, {}, MAX_FILE_PAGES, fromRawListToFiles);
      return { files: fs.all, truncated: fs.truncated };
    },

    checks,

    /** The unified diff of a PR as text, cut at a size an agent can read. */
    async diff(input: unknown): Promise<string> {
      const c = await conn();
      const r = refOf(input);
      const text = await repo.text(c, `${base(r)}/pulls/${r.number}`, {}, 'application/vnd.github.diff');
      return text.length > MAX_DIFF ? `${text.slice(0, MAX_DIFF)}\n… (diff truncated at ${MAX_DIFF} characters)` : text;
    },

    /** A real test of the picked method: one authenticated call to the API. Never throws. */
    async checkAuth(method: 'key' | 'cli'): Promise<AuthCheck> {
      let baseUrl: string;
      try { baseUrl = toBaseUrlFromInput(getSettings().baseUrl); } catch (e) { return { state: 'error', title: (e as Error).message, reason: 'not-configured' }; }
      const host = toWebHostFromBase(baseUrl);
      const token = method === 'key' ? String(getSettings().token ?? '').trim() || undefined : await cliToken(host);
      if (!token) {
        return method === 'key'
          ? { state: 'off', title: 'No token set', detail: NO_KEY, host, reason: 'not-set' }
          : { state: 'warn', title: 'GitHub CLI not signed in', detail: NO_CLI, host, reason: 'not-signed-in' };
      }
      try { await repo.json({ baseUrl, token }, '/rate_limit'); } catch (e) {
        const message = (e as Error).message;
        return { state: 'error', title: /rejected the token/.test(message) ? 'GitHub rejected the credentials' : 'GitHub could not be reached', detail: message, host, reason: /rejected the token/.test(message) ? 'rejected' : 'error' };
      }
      return { state: 'ok', title: method === 'key' ? 'Token accepted' : 'Signed in with the GitHub CLI', host, reason: 'ok' };
    },

    webHost: () => toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl)),
  };
}
export type GithubService = ReturnType<typeof createGithubService>;
