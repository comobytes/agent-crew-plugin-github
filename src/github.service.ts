import {
  fromRawReviewCommentsToText, fromRawPullToSummary, fromRawUserToAccount, toCountsFromChecks, toReviewFromReviews, toTextFromChecks,
  fromRawChecksToChecks, fromRawItemToItem, fromRawListToComments, fromRawListToFiles, fromRawListToItems, fromRawPullToHead,
  fromRawSearchToItems, fromRawGroupedSearchToResult, fromRawListToOrgOwners, fromRawListToOrgs, fromRawListToRepoInfos, toOrgsFromSetting, toBaseUrlFromInput, toCiFromChecks, toRefFromInput, toRepoFromInput, toReposFromSetting, toSearchTextFromInput,
  toStringFromRef, toWebHostFromBase, type GhRepoInfo,
} from './github.mappers.js';
import { createGithubCache, toCacheIdentity } from './github.cache.js';
import type { CliToken } from './github.cli.js';
import type { GithubConn, GithubRepository } from './github.repository.js';
import type {
  GhAccount, GhChecksResult, GhFilesResult, GhFilterType, GhItem, GhItemResult, GhListResult, GhPrSummary, GhPrsResult, GhRate, GhRef,
  GhStatus, GhTaskContext, GhTaskKind,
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
const PR_CONCURRENCY = 4;
const MAX_PR_BATCH = 40;
const LIST_TTL_MS = 60_000;
const LOOKUP_TTL_MS = 10 * 60_000;
const MAX_LOOKUP_PAGES = 10;
/** Searching several repositories at once. Each PR row needs more requests, so a page stays moderate. */
const GROUP_PAGE_SIZE = 50;
const SEARCH_RESULT_LIMIT = 1_000;
const MAX_GROUP_PAGE = SEARCH_RESULT_LIMIT / GROUP_PAGE_SIZE;
/** `repo:` / `org:` / `user:` per search, and searches per page. Search allows about 30 requests a minute. */
const QUALIFIERS_PER_SEARCH = 30;
const MAX_SEARCHES = 6;

type Settings = Record<string, string | number | boolean | undefined>;
export type AuthCheck = { state: 'ok' | 'warn' | 'error' | 'off'; title: string; detail?: string; host?: string; reason?: 'ok' | 'not-installed' | 'not-signed-in' | 'not-set' | 'rejected' | 'not-configured' | 'error' };
export type ListOptions = { repo?: string; type?: GhFilterType; q?: string; page?: number };

type RepoFailure = GhListResult['errors'][number];
/**
 * The repositories the tab, the picker and the agent search cover. `explicit` is the Repositories setting alone, read one
 * repository at a time. Otherwise they are searched together with `qualifiers`.
 */
type Scope = { explicit: boolean; repos: string[]; qualifiers: string[]; complete: boolean; errors: RepoFailure[]; notes: string[] };
type Listed = { items: GhItem[]; errors: RepoFailure[]; next: boolean; notes: string[]; checkedAt: number[] };

const count = (n: number) => n.toLocaleString('en-US');
const uniqueByCase = (names: string[]) => [...new Map(names.map((n) => [n.toLowerCase(), n])).values()];
const chunk = <T>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const toOrgMessage = (message: string) => (/^Not found/.test(message)
  ? 'The organization does not exist, or the token cannot see it. A fine-grained token covers one owner, and single sign-on may need to authorize the token.'
  : message);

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
  rawRepo: GithubRepository, getSettings: () => Settings, now: () => number = Date.now,
  cliToken: CliToken = async () => undefined,
  getMethod: AuthMethod = () => undefined,
) {
  const ciCache = new Map<string, { at: number; value: GhChecksResult }>();
  const prCache = new Map<string, { at: number; value: Omit<GhPrSummary, 'task'> }>();
  /** The core rate limit last seen, and for whom: another account has its own. */
  let seen: { identity: string; rate: GhRate } | undefined;
  /** Every answer carries the rate limit headers; the last one seen is what the header of the tab shows. Search has a separate limit. */
  const repo: GithubRepository = {
    json: async (c, path, query, etag) => {
      const res = await rawRepo.json(c, path, query, etag);
      if (res.rate && path !== '/search/issues') seen = { identity: toCacheIdentity(c), rate: res.rate };
      return res;
    },
    text: (c, path, query, accept) => rawRepo.text(c, path, query, accept),
  };
  const cache = createGithubCache(repo, now);
  const rateOf = (c: GithubConn) => (seen?.identity === toCacheIdentity(c) ? seen.rate : undefined);
  const refKey = (c: GithubConn, r: GhRef) => `${toCacheIdentity(c)}|${toStringFromRef(r).toLowerCase()}`;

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
  const configuredOrgs = () => toOrgsFromSetting(getSettings().organizations);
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

  /** A lookup that follows its pages, cached for ten minutes. */
  const lookup = async <T>(c: GithubConn, path: string, query: Record<string, string | number>, toList: (data: unknown) => T[]) => {
    const all: T[] = [];
    let page = 1;
    for (;;) {
      const res = await cache.json(c, path, { ...query, per_page: 100, page }, LOOKUP_TTL_MS);
      all.push(...toList(res.data));
      if (!res.nextPage) return { all, truncated: false };
      if (page >= MAX_LOOKUP_PAGES) return { all, truncated: true };
      page = res.nextPage;
    }
  };

  /** Everything the sign-in can access: owned, collaborator and organization repositories. */
  const ownRepos = <T>(c: GithubConn, toList: (data: unknown) => T[]) => lookup(c, '/user/repos', { sort: 'pushed' }, toList);
  const memberOrgs = (c: GithubConn) => lookup(c, '/user/orgs', {}, fromRawListToOrgs);

  /** Who the token is. Best effort: a token that cannot read /user still lists. Cached, since it rarely changes. */
  const accountOf = async (c: GithubConn): Promise<GhAccount | undefined> => {
    try {
      return fromRawUserToAccount((await cache.json(c, '/user', {}, LOOKUP_TTL_MS)).data, toWebHostFromBase(c.baseUrl));
    } catch { return undefined; }
  };

  /** The repositories of the configured organizations, plus the configured repositories. An organization that fails reports itself. */
  const orgScope = async (c: GithubConn, orgs: string[], repos: string[]): Promise<Scope> => {
    const found = await mapLimit(orgs, REPO_CONCURRENCY, async (org) => {
      try {
        return { org, ...(await lookup(c, `/orgs/${org}/repos`, { type: 'all', sort: 'pushed' }, fromRawListToRepoInfos)) };
      } catch (e) { return { org, all: [] as GhRepoInfo[], truncated: false, error: toOrgMessage((e as Error).message) }; }
    });
    const read = found.filter((f) => f.error === undefined);
    const covered = new Set(read.map((f) => f.org.toLowerCase()));
    return {
      explicit: false,
      repos: uniqueByCase([...repos, ...read.flatMap((f) => f.all.map((r) => r.name))]),
      qualifiers: [...read.map((f) => `org:${f.org}`), ...repos.filter((r) => !covered.has(r.split('/')[0].toLowerCase())).map((r) => `repo:${r}`)],
      complete: read.every((f) => !f.truncated),
      errors: found.flatMap((f) => (f.error !== undefined ? [{ repo: f.org, message: f.error }] : [])),
      notes: read.filter((f) => f.truncated).map((f) => `Only the ${count(f.all.length)} most recently pushed repositories of ${f.org} are listed.`),
    };
  };

  /**
   * Every accessible repository. The user's own and those of their organizations are searched by owner. The rest
   * (shared by someone else) are named one by one, and only when they have something open.
   */
  const everythingScope = async (c: GithubConn): Promise<Scope> => {
    const [mine, account, orgs] = await Promise.all([
      ownRepos(c, fromRawListToRepoInfos), accountOf(c),
      // Some tokens may not list organizations; their repositories are then named one by one.
      memberOrgs(c).then((r) => r.all, () => [] as string[]),
    ]);
    const owners = new Map<string, string>(orgs.map((o) => [o.toLowerCase(), `org:${o}`]));
    if (account) owners.set(account.login.toLowerCase(), `user:${account.login}`);
    // A cut-off list cannot say which owners have repositories, so every owner is searched.
    const byOwner = new Set<string>(mine.truncated ? owners.values() : []);
    const single: string[] = [];
    for (const r of mine.all) {
      const owner = owners.get(r.owner.toLowerCase());
      if (owner) byOwner.add(owner);
      else if (r.openCount > 0) single.push(`repo:${r.name}`);
    }
    return {
      explicit: false, repos: mine.all.map((r) => r.name), qualifiers: [...byOwner, ...single], complete: !mine.truncated, errors: [],
      notes: mine.truncated ? [`Only the ${count(mine.all.length)} most recently pushed repositories are listed. Choose repositories or organizations in the settings to cover others.`] : [],
    };
  };

  const scopeOf = async (c: GithubConn): Promise<Scope> => {
    const repos = configuredRepos();
    const orgs = configuredOrgs();
    if (orgs.length) return orgScope(c, orgs, repos);
    if (repos.length) return { explicit: true, repos, qualifiers: [], complete: true, errors: [], notes: [] };
    return everythingScope(c);
  };

  const listOne = async (c: GithubConn, repoName: string, o: { type: GhFilterType; q: string; page: number }): Promise<{ items: GhItem[]; next: boolean; checkedAt: number }> => {
    const query = { per_page: PAGE_SIZE, page: o.page };
    if (o.q) {
      const kind = o.type === 'pr' ? ' is:pr' : o.type === 'issue' ? ' is:issue' : '';
      const res = await cache.json(c, '/search/issues', { ...query, q: `${o.q} repo:${repoName} is:open${kind}`, sort: 'updated', order: 'desc' }, LIST_TTL_MS);
      return { items: fromRawSearchToItems(res.data, repoName), next: !!res.nextPage, checkedAt: res.checkedAt };
    }
    const path = `/repos/${repoName}/${o.type === 'pr' ? 'pulls' : 'issues'}`;
    const res = await cache.json(c, path, { ...query, state: 'open', sort: 'updated', direction: 'desc' }, LIST_TTL_MS);
    const items = fromRawListToItems(res.data, repoName);
    return { items: o.type === 'issue' ? items.filter((i) => i.type === 'issue') : items, next: !!res.nextPage, checkedAt: res.checkedAt };
  };

  /** One request per repository, for the Repositories setting alone and for a single named repository. */
  const listEach = async (c: GithubConn, targets: string[], o: { type: GhFilterType; q: string; page: number }): Promise<Listed> => {
    const results = await mapLimit(targets, REPO_CONCURRENCY, async (r) => {
      try { return { repo: r, ...(await listOne(c, r, o)) }; } catch (e) { return { repo: r, error: (e as Error).message }; }
    });
    const out: Listed = { items: [], errors: [], next: false, notes: [], checkedAt: [] };
    for (const r of results) {
      if (r.error !== undefined) out.errors.push({ repo: r.repo, message: r.error });
      else { out.items.push(...r.items); out.next ||= r.next; out.checkedAt.push(r.checkedAt); }
    }
    return out;
  };

  /** Many repositories in a few searches. `allowed`, when given, drops results from repositories outside the scope. */
  const listTogether = async (c: GithubConn, qualifiers: string[], allowed: Set<string> | undefined, o: { type: GhFilterType; q: string; page: number }): Promise<Listed> => {
    const groups = chunk(qualifiers, QUALIFIERS_PER_SEARCH);
    const kind = o.type === 'pr' ? 'is:pr' : o.type === 'issue' ? 'is:issue' : '';
    const results = await mapLimit(groups.slice(0, MAX_SEARCHES), REPO_CONCURRENCY, async (group) => {
      try {
        const q = [o.q, ...group, 'is:open', kind].filter(Boolean).join(' ');
        const res = await cache.json(c, '/search/issues', { q, sort: 'updated', order: 'desc', per_page: GROUP_PAGE_SIZE, page: o.page }, LIST_TTL_MS);
        return { ...fromRawGroupedSearchToResult(res.data), next: !!res.nextPage, checkedAt: res.checkedAt };
      } catch (e) { return { error: (e as Error).message }; }
    });
    const out: Listed = { items: [], errors: [], next: false, notes: [], checkedAt: [] };
    const failed: string[] = [];
    for (const r of results) {
      if (r.error !== undefined) { failed.push(r.error); continue; }
      out.items.push(...r.items.filter((i) => !allowed || allowed.has(i.repo.toLowerCase())));
      out.next ||= r.next;
      out.checkedAt.push(r.checkedAt);
      if (r.total > SEARCH_RESULT_LIMIT) out.notes.push(`GitHub search returns at most ${count(SEARCH_RESULT_LIMIT)} results. Search or choose repositories to narrow the list.`);
      if (r.incomplete) out.notes.push('GitHub returned incomplete search results. Some items may be missing.');
    }
    // Nothing answered: fail as a whole, so the tab keeps the last list.
    if (failed.length && failed.length === results.length) throw new Error(failed[0]);
    out.errors.push(...[...new Set(failed)].map((message) => ({ repo: 'search', message })));
    if (groups.length > MAX_SEARCHES) out.notes.push('Too many repositories to search at once: the least recently pushed ones are left out. Choose repositories or organizations to cover them.');
    out.notes = [...new Set(out.notes)];
    return out;
  };

  const checks = async (input: unknown): Promise<GhChecksResult> => {
    const c = await conn();
    const r = refOf(input);
    const key = refKey(c, r);
    const hit = ciCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const head = fromRawPullToHead((await repo.json(c, `${base(r)}/pulls/${r.number}`)).data);
    const runs = await pages(c, `${base(r)}/commits/${head.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks);
    const value: GhChecksResult = { ci: toCiFromChecks(runs.all), checks: runs.all, draft: head.draft, truncated: runs.truncated };
    if (ciCache.size >= CI_CACHE_MAX) ciCache.clear();
    ciCache.set(key, { at: now(), value });
    return value;
  };

  /** One PR for a row: branch, size, checks and review. Cached for a minute; the checks come from the same cache as the detail. */
  const prSummary = async (r: GhRef): Promise<Omit<GhPrSummary, 'task'>> => {
    const c = await conn();
    const key = refKey(c, r);
    const hit = prCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const pull = (await repo.json(c, `${base(r)}/pulls/${r.number}`)).data;
    const info = fromRawPullToSummary(pull);
    const author = String(((pull as { user?: { login?: unknown } }).user?.login) ?? '');
    const [runs, reviews] = await Promise.all([
      pages(c, `${base(r)}/commits/${info.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks),
      repo.json(c, `${base(r)}/pulls/${r.number}/reviews`, { per_page: 100 }).then((x) => toReviewFromReviews(x.data, author)),
    ]);
    const value = {
      ref: toStringFromRef(r), ...info, ci: toCiFromChecks(runs.all), checks: toCountsFromChecks(runs.all), review: reviews,
    };
    if (prCache.size >= CI_CACHE_MAX) prCache.clear();
    prCache.set(key, { at: now(), value });
    ciCache.set(key, { at: now(), value: { ci: value.ci, checks: runs.all, draft: info.draft, truncated: runs.truncated } });
    return value;
  };

  const self = {
    /** Never throws: a problem with the setup is reported in `error` so the tab can explain it. */
    async status(): Promise<GhStatus> {
      let repos: string[] = [];
      try {
        repos = configuredRepos();
        configuredOrgs();
        toBaseUrlFromInput(getSettings().baseUrl);
      } catch (e) { return { configured: false, error: (e as Error).message, repos: [] }; }
      let c: GithubConn;
      try { c = await conn(); } catch (e) { return { configured: false, error: (e as Error).message, repos }; }
      const account = await accountOf(c);
      // A lookup that fails is not a setup problem: listing reports it.
      const scope = await scopeOf(c).catch(() => undefined);
      return { configured: true, repos: scope?.repos ?? repos, explicit: scope?.explicit ?? false, account, rate: rateOf(c) };
    },

    /**
     * Open issues and PRs of the repositories in scope, or of some of them. A repository or organization that fails is
     * reported in `errors`; the others still list. `anyRepo` lets the agent tool search a repository outside the scope.
     */
    async list(o: ListOptions = {}, anyRepo = false): Promise<GhListResult> {
      const c = await conn();
      const wanted = o.repo?.split(',').map((part) => {
        const name = toRepoFromInput(part);
        if (!name) throw new Error(`"${part}" is not a repository (owner/repo)`);
        return name;
      });
      const type = o.type ?? 'all';
      const q = toSearchTextFromInput(o.q);
      const toPage = (max: number) => Math.min(Math.max(Math.trunc(o.page ?? 1) || 1, 1), max);
      const configured = configuredRepos();
      const isConfigured = (name: string) => configured.some((r) => r.toLowerCase() === name.toLowerCase());
      // Naming any repository (the agent tool) needs no lookup of the scope.
      const scope = anyRepo && wanted && !wanted.every(isConfigured) ? undefined : await scopeOf(c);
      let targets = wanted ?? [];
      if (wanted && scope) {
        targets = wanted.map((name) => {
          const known = scope.repos.find((r) => r.toLowerCase() === name.toLowerCase());
          if (!known && !anyRepo) throw new Error(`${name} is not in the repository list of the GitHub plugin settings`);
          return known ?? name;
        });
      }
      const together = !!scope && !scope.explicit;
      const maxPage = together ? MAX_GROUP_PAGE : MAX_LIST_PAGE;
      const page = toPage(maxPage);
      const options = { type, q, page };
      let listed: Listed;
      if (!together) listed = await listEach(c, wanted ? targets : scope!.repos, options);
      else if (wanted) listed = await listTogether(c, targets.map((r) => `repo:${r}`), new Set(targets.map((r) => r.toLowerCase())), options);
      else listed = await listTogether(c, scope.qualifiers, scope.complete ? new Set(scope.repos.map((r) => r.toLowerCase())) : undefined, options);
      listed.items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return {
        items: listed.items,
        errors: [...(wanted ? [] : scope?.errors ?? []), ...listed.errors],
        nextPage: listed.next && page < maxPage ? page + 1 : undefined,
        rate: rateOf(c),
        notes: [...(wanted ? [] : scope?.notes ?? []), ...listed.notes],
        syncedAt: listed.checkedAt.length ? Math.min(...listed.checkedAt) : undefined,
      };
    },

    /** The choices of the Repositories and Organizations settings, from what the sign-in can see. */
    async settingOptions(key: string): Promise<{ options: { value: string }[]; truncated?: boolean }> {
      const c = await conn();
      const toResult = (names: string[], truncated: boolean) => ({
        options: uniqueByCase(names).sort((a, b) => a.localeCompare(b)).map((value) => ({ value })), ...(truncated ? { truncated } : {}),
      });
      if (key === 'repos') {
        const r = await ownRepos(c, fromRawListToRepoInfos);
        return toResult(r.all.map((x) => x.name), r.truncated);
      }
      if (key !== 'organizations') throw new Error(`There are no choices for "${key}"`);
      // Some tokens cannot list organizations, or only some; the owners of the repositories fill the gap.
      const [member, owners] = await Promise.allSettled([memberOrgs(c), ownRepos(c, fromRawListToOrgOwners)]);
      if (member.status === 'rejected' && owners.status === 'rejected') throw member.reason;
      const lists = [member, owners].flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      return toResult(lists.flatMap((l) => l.all), lists.some((l) => l.truncated));
    },

    /** Manual refresh: the next reads check GitHub again, including which account the `gh` login is. */
    async refresh(): Promise<void> {
      cache.expire();
      prCache.clear();
      ciCache.clear();
      if (getMethod() !== 'key') await cliToken(toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl)), true);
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

    /** Summaries for a batch of PR rows, a few at a time. A PR that fails reports its own error. */
    async prs(refs: unknown[]): Promise<GhPrsResult> {
      const parsed = refs.slice(0, MAX_PR_BATCH).map((x) => refOf(x));
      const out: GhPrsResult['prs'] = {};
      await mapLimit(parsed, PR_CONCURRENCY, async (r) => {
        try { out[toStringFromRef(r)] = await prSummary(r); } catch (e) { out[toStringFromRef(r)] = { error: (e as Error).message }; }
      });
      return { prs: out, rate: rateOf(await conn()) };
    },

    /** What a PR task is built from: the item, its branch and the context parts the user switched on. */
    async taskContext(input: unknown, kind: GhTaskKind, want: Partial<GhTaskContext>) {
      const r = refOf(input);
      const c = await conn();
      const { item, comments } = await self.item(input);
      const isPr = item.type === 'pr';
      const pr = isPr ? await prSummary(r) : undefined;
      const parts: { checks?: string; body?: string; diff?: string; comments?: string } = {};
      const notes: string[] = [];
      const attempt = async (what: string, fn: () => Promise<void>) => { try { await fn(); } catch (e) { notes.push(`${what}: ${(e as Error).message}`); } };
      if (isPr && want.checks) await attempt('check output', async () => { parts.checks = toTextFromChecks((await checks(input)).checks); });
      if (want.body) parts.body = item.body.trim();
      if (isPr && want.diff) await attempt('diff', async () => { parts.diff = await self.diff(input); });
      if (want.comments) {
        const conversation = comments.map((x) => `${x.author || 'unknown'}: ${x.body.trim()}`).join('\n\n');
        let inline = '';
        if (isPr) await attempt('review comments', async () => { inline = fromRawReviewCommentsToText((await pages(c, `${base(r)}/pulls/${r.number}/comments`, {}, MAX_COMMENT_PAGES, (d) => (Array.isArray(d) ? d : []))).all); });
        parts.comments = [inline, conversation].filter(Boolean).join('\n\n');
      }
      return { item, branch: pr?.branch, parts, notes };
    },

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
  return self;
}
export type GithubService = ReturnType<typeof createGithubService>;
