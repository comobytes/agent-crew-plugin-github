import type {
  GhAccount, GhCheck, GhCi, GhComment, GhFile, GhItem, GhLabel, GhRate, GhRef, GhReview, GhState, GhTaskDraft, GhTaskKind,
} from './github.types.js';

export const DEFAULT_BASE_URL = 'https://api.github.com';
const MAX_QUERY = 200;
const MAX_PATCH = 20_000;
const MAX_COMMENT_TEXT = 4_000;
const MAX_AGENT_TEXT = 40_000;
const MAX_CHECK_TEXT = 6_000;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n… (truncated)` : s);

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const unexpected = (what: string) => new Error(`Unexpected response from GitHub (${what})`);

/** Only web links are ever rendered as links. */
export const toSafeUrl = (v: unknown): string => (/^https?:\/\//i.test(str(v)) ? str(v) : '');

const SEGMENT = /^[A-Za-z0-9_.-]+$/;
const isSegment = (s: string) => SEGMENT.test(s) && !/^\.+$/.test(s);

/** `owner/repo` or undefined. */
export const toRepoFromInput = (v: unknown): string | undefined => {
  const parts = String(v ?? '').trim().split('/');
  return parts.length === 2 && parts.every(isSegment) ? parts.join('/') : undefined;
};

/** "acme/web, acme/api" → ["acme/web", "acme/api"]. Throws on something that is not owner/repo. */
export const toReposFromSetting = (v: unknown): string[] => {
  const seen = new Map<string, string>();
  for (const part of String(v ?? '').split(/[\s,]+/).filter(Boolean)) {
    const repo = toRepoFromInput(part);
    if (!repo) throw new Error(`"${part}" is not a repository. Use owner/repo, separated by commas.`);
    if (!seen.has(repo.toLowerCase())) seen.set(repo.toLowerCase(), repo);
  }
  return [...seen.values()];
};

/** "acme, globex" → ["acme", "globex"]. Throws on something that is not an organization name. */
export const toOrgsFromSetting = (v: unknown): string[] => {
  const seen = new Map<string, string>();
  for (const part of String(v ?? '').split(/[\s,]+/).filter(Boolean)) {
    if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error(`"${part}" is not an organization. Use organization names, separated by commas.`);
    if (!seen.has(part.toLowerCase())) seen.set(part.toLowerCase(), part);
  }
  return [...seen.values()];
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** The API base URL without a trailing slash. HTTPS only (HTTP for localhost), no credentials in the URL. */
export const toBaseUrlFromInput = (v: unknown): string => {
  const raw = String(v ?? '').trim() || DEFAULT_BASE_URL;
  const bad = new Error('GitHub API base URL must be a https:// address, e.g. https://api.github.com or https://HOSTNAME/api/v3');
  let u: URL;
  try { u = new URL(raw); } catch { throw bad; }
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && LOCAL_HOSTS.has(u.hostname))) throw bad;
  if (u.username || u.password) throw new Error('GitHub API base URL must not contain a username or password. Put the token in the token setting.');
  return `${u.origin}${u.pathname}`.replace(/\/+$/, '');
};

/** github.com for api.github.com, HOST for https://HOST/api/v3. Used to recognise links and git remotes. */
export const toWebHostFromBase = (baseUrl: string): string => new URL(baseUrl).hostname.toLowerCase().replace(/^api\./, '');

/** `owner/repo#12` or a link to an issue / pull request on this GitHub. */
export const toRefFromInput = (input: unknown, webHost: string): GhRef => {
  const s = String(input ?? '').trim();
  const short = s.match(/^([^/#\s]+\/[^/#\s]+)#(\d+)$/);
  if (short) {
    const repo = toRepoFromInput(short[1]);
    if (repo) return { repo, number: Number(short[2]) };
  } else if (/^https?:\/\//i.test(s)) {
    let u: URL | undefined;
    try { u = new URL(s); } catch { /* falls through to the error */ }
    if (u && u.hostname.toLowerCase() !== webHost) throw new Error(`That link is not on ${webHost}`);
    const m = u?.pathname.match(/^\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)(?:\/|$)/);
    const repo = m ? toRepoFromInput(m[1]) : undefined;
    if (m && repo) return { repo, number: Number(m[2]) };
  }
  throw new Error('Enter owner/repo#123 or a link to a GitHub issue or pull request');
};

export const toStringFromRef = (r: GhRef) => `${r.repo}#${r.number}`;

/** Search text with the qualifiers we set ourselves removed, so a query cannot leave the configured repositories. */
export const toSearchTextFromInput = (q: unknown): string =>
  String(q ?? '').replace(/(^|\s)-?(repo|org|user|owner|is|state|type)\s*:\s*("[^"]*"|\S*)/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY);

const toLabel = (l: unknown): GhLabel | undefined => {
  if (typeof l === 'string') return { name: l, color: '' };
  return isRaw(l) && str(l.name) ? { name: str(l.name), color: /^[0-9a-f]{6}$/i.test(str(l.color)) ? str(l.color) : '' } : undefined;
};

const toLogins = (v: unknown): string[] => (Array.isArray(v) ? v.map((u) => (isRaw(u) ? str(u.login) : '')).filter(Boolean) : []);

/** One entry of `/issues`, `/pulls` or `/search/issues`. Anything else throws. */
export const fromRawItemToItem = (raw: unknown, repo: string): GhItem => {
  if (!isRaw(raw) || !num(raw.number) || typeof raw.title !== 'string') throw unexpected('item');
  const isPr = isRaw(raw.pull_request) || isRaw(raw.head);
  const merged = raw.merged === true || !!str(raw.merged_at) || (isRaw(raw.pull_request) && !!str(raw.pull_request.merged_at));
  const state: GhState = merged ? 'merged' : raw.state === 'closed' ? 'closed' : 'open';
  const number = num(raw.number);
  return {
    ref: `${repo}#${number}`, repo, number, type: isPr ? 'pr' : 'issue', title: raw.title,
    author: isRaw(raw.user) ? str(raw.user.login) : '',
    authorAvatar: isRaw(raw.user) ? toSafeUrl(raw.user.avatar_url) : '',
    assignees: toLogins(raw.assignees), reviewers: toLogins(raw.requested_reviewers),
    labels: (Array.isArray(raw.labels) ? raw.labels : []).map(toLabel).filter((l): l is GhLabel => !!l),
    state, draft: raw.draft === true, url: toSafeUrl(raw.html_url), comments: num(raw.comments),
    updatedAt: str(raw.updated_at), body: str(raw.body),
  };
};

export const fromRawListToItems = (raw: unknown, repo: string): GhItem[] => {
  if (!Array.isArray(raw)) throw unexpected('list');
  return raw.map((r) => fromRawItemToItem(r, repo));
};

export const fromRawSearchToItems = (raw: unknown, repo: string): GhItem[] => {
  if (!isRaw(raw) || !Array.isArray(raw.items)) throw unexpected('search');
  return raw.items.map((r) => fromRawItemToItem(r, repo));
};

/** A search over several repositories: each result says which one it is from. */
export const fromRawGroupedSearchToResult = (raw: unknown): { items: GhItem[]; total: number; incomplete: boolean } => {
  if (!isRaw(raw) || !Array.isArray(raw.items)) throw unexpected('search');
  const items = raw.items.map((r) => {
    const repo = toRepoFromInput(isRaw(r) ? str(r.repository_url).match(/\/repos\/([^/]+\/[^/]+)$/)?.[1] : '');
    if (!repo) throw unexpected('search result');
    return fromRawItemToItem(r, repo);
  });
  return { items, total: num(raw.total_count), incomplete: raw.incomplete_results === true };
};

/** A repository as the lookups see it. `openCount` counts open issues and pull requests together. */
export type GhRepoInfo = { name: string; owner: string; openCount: number };

export const fromRawListToRepoInfos = (raw: unknown): GhRepoInfo[] => {
  if (!Array.isArray(raw)) throw unexpected('repositories');
  return raw.map((r) => {
    const name = toRepoFromInput(isRaw(r) ? r.full_name : undefined);
    if (!name) throw unexpected('repository');
    return { name, owner: name.split('/')[0], openCount: num((r as Raw).open_issues_count) };
  });
};

/** The owners of the repositories that are organizations. */
export const fromRawListToOrgOwners = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) throw unexpected('repositories');
  return raw.flatMap((r) => (isRaw(r) && isRaw(r.owner) && r.owner.type === 'Organization' && str(r.owner.login) ? [str(r.owner.login)] : []));
};

export const fromRawListToOrgs = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) throw unexpected('organizations');
  return raw.map((o) => {
    if (!isRaw(o) || !str(o.login)) throw unexpected('organization');
    return str(o.login);
  });
};

export const fromRawListToComments = (raw: unknown): GhComment[] => {
  if (!Array.isArray(raw)) throw unexpected('comments');
  return raw.map((c) => {
    if (!isRaw(c)) throw unexpected('comment');
    return { id: num(c.id), author: isRaw(c.user) ? str(c.user.login) : '', body: str(c.body), createdAt: str(c.created_at), url: toSafeUrl(c.html_url) };
  });
};

export const fromRawListToFiles = (raw: unknown): GhFile[] => {
  if (!Array.isArray(raw)) throw unexpected('files');
  return raw.map((f) => {
    if (!isRaw(f) || !str(f.filename)) throw unexpected('file');
    const patch = str(f.patch);
    return {
      filename: str(f.filename), status: str(f.status), additions: num(f.additions), deletions: num(f.deletions),
      ...(patch ? { patch: patch.length > MAX_PATCH ? `${patch.slice(0, MAX_PATCH)}\n… (patch truncated)` : patch } : {}),
    };
  });
};

export const fromRawChecksToChecks = (raw: unknown): GhCheck[] => {
  if (!isRaw(raw) || !Array.isArray(raw.check_runs)) throw unexpected('checks');
  return raw.check_runs.map((c) => {
    if (!isRaw(c)) throw unexpected('check');
    const out = isRaw(c.output) ? c.output : {};
    return {
      name: str(c.name), status: str(c.status), conclusion: str(c.conclusion) || null, url: toSafeUrl(c.html_url),
      startedAt: str(c.started_at), completedAt: str(c.completed_at),
      title: clip(str(out.title), MAX_CHECK_TEXT), summary: clip(str(out.summary), MAX_CHECK_TEXT), text: clip(str(out.text), MAX_CHECK_TEXT),
    };
  });
};

/** What a pull request's head needs: its commit and whether it is a draft. */
export const fromRawPullToHead = (raw: unknown): { sha: string; draft: boolean } => {
  const head = isRaw(raw) ? raw.head : undefined;
  const sha = isRaw(head) ? str(head.sha) : '';
  if (!/^[0-9a-f]{40,64}$/i.test(sha)) throw unexpected('pull request');
  return { sha, draft: (raw as Raw).draft === true };
};

const FAILING = new Set(['failure', 'timed_out', 'cancelled', 'action_required']);
const PASSING = new Set(['success', 'neutral', 'skipped']);

/** One CI answer from check runs. Failing wins over pending, pending over passing. */
export const toCiFromChecks = (checks: GhCheck[]): GhCi => {
  if (!checks.length) return 'none';
  if (checks.some((c) => c.status === 'completed' && c.conclusion && FAILING.has(c.conclusion))) return 'failing';
  if (checks.some((c) => c.status !== 'completed' || !c.conclusion || !PASSING.has(c.conclusion))) return 'pending';
  return 'passing';
};

/** `git@host:o/r.git`, `https://host/o/r.git`, `ssh://git@host:22/o/r` → { host, repo } in lower case. */
export const toRemoteFromUrl = (url: string): { host: string; repo: string } | undefined => {
  const s = url.trim();
  const scp = s.match(/^(?:[^@/\s]+@)?([^:/\s]+):(?!\/\/)([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/);
  let host: string | undefined;
  let path: string | undefined;
  if (scp) [, host, path] = scp;
  else {
    try { const u = new URL(s); host = u.hostname; path = u.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/, ''); } catch { return undefined; }
  }
  const repo = toRepoFromInput(path);
  return host && repo ? { host: host.toLowerCase(), repo: repo.toLowerCase() } : undefined;
};

const kind = (i: GhItem) => (i.type === 'pr' ? 'pull request' : 'issue');

/** Text for the New Task form. */
export const toDraftFromItem = (item: GhItem): GhTaskDraft => ({
  title: `${item.repo}#${item.number}: ${item.title}`,
  problem: [
    `GitHub ${kind(item)} ${item.ref}: ${item.title}`, ...(item.url ? [item.url] : []), '', item.body.trim() || '(no description)',
    ...(item.comments ? ['', `${item.comments} comment${item.comments === 1 ? '' : 's'} on GitHub${item.url ? `: ${item.url}` : ''}`] : []),
  ].join('\n'),
  link: { label: item.ref, url: item.url || undefined },
});

/** What an agent reads for one item: header, body and comments. */
export const toTextFromItem = (item: GhItem, comments: GhComment[], note?: string): string => {
  const head = [
    `${item.ref}: ${item.title}`,
    `Type: ${kind(item)}${item.draft ? ' (draft)' : ''} · State: ${item.state} · Author: ${item.author || 'unknown'}`,
    ...(item.labels.length ? [`Labels: ${item.labels.map((l) => l.name).join(', ')}`] : []),
    ...(item.url ? [item.url] : []),
    '',
    item.body.trim() || '(no description)',
  ];
  const rest = comments.map((c) => `\n--- ${c.author || 'unknown'} · ${c.createdAt}\n${clip(c.body.trim(), MAX_COMMENT_TEXT)}`);
  if (note) rest.push(`\n[${note}]`);
  return clip([...head, ...rest].join('\n'), MAX_AGENT_TEXT);
};

/** One line per result for the agent's search tool. */
export const toLineFromItem = (i: GhItem): string =>
  `${i.ref} [${i.type === 'pr' ? 'PR' : 'issue'}${i.draft ? ' draft' : ''}, ${i.state}] ${i.title}${i.author ? ` (@${i.author})` : ''}${i.labels.length ? ` {${i.labels.map((l) => l.name).join(', ')}}` : ''} ${i.url}`.trim();

/** The facts of a PR the list needs, from `/pulls/{n}`. */
export const fromRawPullToSummary = (raw: unknown) => {
  if (!isRaw(raw)) throw unexpected('pull request');
  const { sha, draft } = fromRawPullToHead(raw);
  const head = raw.head as Raw;
  const base = isRaw(raw.base) ? raw.base : {};
  return {
    sha, draft, branch: str(head.ref), base: str(base.ref),
    additions: num(raw.additions), deletions: num(raw.deletions), changedFiles: num(raw.changed_files),
    comments: num(raw.comments), reviewComments: num(raw.review_comments),
  };
};

/**
 * The review state from a PR's reviews: the latest decision of each reviewer counts.
 * GitHub's own `reviewDecision` also depends on branch protection, which a read-only token cannot see, so this is derived.
 */
export const toReviewFromReviews = (raw: unknown, author: string): GhReview => {
  if (!Array.isArray(raw)) throw unexpected('reviews');
  const latest = new Map<string, string>();
  for (const r of raw) {
    if (!isRaw(r)) continue;
    const who = isRaw(r.user) ? str(r.user.login) : '';
    const state = str(r.state).toUpperCase();
    if (!who || who === author || !['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(state)) continue;
    if (state === 'DISMISSED') latest.delete(who); else latest.set(who, state);
  }
  const states = [...latest.values()];
  if (states.includes('CHANGES_REQUESTED')) return 'changes_requested';
  return states.includes('APPROVED') ? 'approved' : 'review_required';
};

export const toCountsFromChecks = (checks: GhCheck[]) => {
  const failing = checks.filter((c) => c.status === 'completed' && c.conclusion && FAILING.has(c.conclusion));
  const running = checks.filter((c) => c.status !== 'completed').length;
  return {
    total: checks.length, failed: failing.length, running, passed: checks.length - failing.length - running,
    failing: failing.map((c) => c.name),
  };
};

/** `x-ratelimit-*` headers, or undefined when GitHub did not send them. */
export const toRateFromHeaders = (h: Headers): GhRate | undefined => {
  const limit = Number(h.get('x-ratelimit-limit'));
  const remaining = Number(h.get('x-ratelimit-remaining'));
  const reset = Number(h.get('x-ratelimit-reset'));
  return h.get('x-ratelimit-remaining') !== null && Number.isFinite(limit) && Number.isFinite(remaining) && reset > 0
    ? { limit, remaining, resetAt: reset * 1000 } : undefined;
};

export const fromRawUserToAccount = (raw: unknown, host: string): GhAccount => {
  if (!isRaw(raw) || !str(raw.login)) throw unexpected('user');
  return { login: str(raw.login), avatar: toSafeUrl(raw.avatar_url), host };
};

export const fromRawReviewCommentsToText = (raw: unknown): string => {
  if (!Array.isArray(raw)) throw unexpected('review comments');
  return raw.filter(isRaw).map((c) => `${str(c.path)}${num(c.line) ? `:${num(c.line)}` : ''} (${isRaw(c.user) ? str(c.user.login) : 'unknown'})\n${clip(str(c.body).trim(), MAX_COMMENT_TEXT)}`).join('\n\n');
};

export const toTextFromChecks = (checks: GhCheck[]): string =>
  checks.filter((c) => c.status === 'completed' && c.conclusion && FAILING.has(c.conclusion))
    .map((c) => [`## ${c.name}: ${c.conclusion}`, c.url, c.title, c.summary, c.text].filter(Boolean).join('\n')).join('\n\n');

const TASK_TEXT: Record<GhTaskKind, string> = {
  fix_checks: 'Fix the failing checks of this pull request. Read the check output below, find the cause, fix it on the PR branch and make the checks pass.',
  address_review: 'Address the open review comments on this pull request. Work through each thread on the PR branch.',
  review: 'Review this pull request: read the diff and write a review report. Do not post anything to GitHub.',
  continue: 'Continue the work of this pull request on its branch.',
  new: 'Start a new task from this pull request, on a new branch.',
  issue: 'Work on this issue.',
};

export const toKindTitle = (kind: GhTaskKind): string => ({
  fix_checks: 'Fix checks', address_review: 'Address review', review: 'Review', continue: 'Continue', new: '', issue: '',
}[kind]);

/** The New Task draft for a PR task. `parts` is the context the user chose; an empty part is left out. */
export const toDraftFromTask = (
  item: GhItem, kind: GhTaskKind, branch: string | undefined,
  parts: { checks?: string; body?: string; diff?: string; comments?: string },
): GhTaskDraft => {
  const prefix = toKindTitle(kind);
  const onBranch = kind !== 'new' && kind !== 'issue' && !!branch;
  const sections = [
    ['Failing checks', parts.checks], ['PR description', parts.body], ['Review comments', parts.comments], ['Diff', parts.diff],
  ].filter(([, t]) => t?.trim()).map(([h, t]) => `## ${h}\n${t}`);
  return {
    title: `${prefix ? `${prefix}: ` : ''}${item.repo}#${item.number}: ${item.title}`,
    problem: [
      `${TASK_TEXT[kind]}${onBranch ? ` Work on branch \`${branch}\` (check out the existing PR branch, do not create a new one).` : ''}`,
      '', `GitHub ${kind === 'issue' ? 'issue' : 'pull request'} ${item.ref}: ${item.title}`, ...(item.url ? [item.url] : []), '', ...sections,
    ].join('\n').trim(),
    link: { label: item.ref, url: item.url || undefined },
    ...(onBranch ? { branch, existingBranch: true } : {}),
  };
};
