import { createRequire as __createRequire } from 'node:module';
const require = __createRequire(import.meta.url);

// ../../../Documents/comobytes/agent-crew/node_modules/@comobytes/agent-crew-sdk/dist/index.js
var definePlugin = (definition) => definition;

// ../agent-crew-plugin-github-20261128-f64c94/src/github.mappers.ts
var DEFAULT_BASE_URL = "https://api.github.com";
var MAX_QUERY = 200;
var MAX_PATCH = 2e4;
var MAX_COMMENT_TEXT = 4e3;
var MAX_AGENT_TEXT = 4e4;
var MAX_CHECK_TEXT = 6e3;
var clip = (s, n) => s.length > n ? `${s.slice(0, n)}
\u2026 (truncated)` : s;
var isRaw = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var str = (v) => typeof v === "string" ? v : "";
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : 0;
var unexpected = (what) => new Error(`Unexpected response from GitHub (${what})`);
var toSafeUrl = (v) => /^https?:\/\//i.test(str(v)) ? str(v) : "";
var SEGMENT = /^[A-Za-z0-9_.-]+$/;
var isSegment = (s) => SEGMENT.test(s) && !/^\.+$/.test(s);
var toRepoFromInput = (v) => {
  const parts = String(v ?? "").trim().split("/");
  return parts.length === 2 && parts.every(isSegment) ? parts.join("/") : void 0;
};
var toReposFromSetting = (v) => {
  const seen = /* @__PURE__ */ new Map();
  for (const part of String(v ?? "").split(/[\s,]+/).filter(Boolean)) {
    const repo = toRepoFromInput(part);
    if (!repo) throw new Error(`"${part}" is not a repository. Use owner/repo, separated by commas.`);
    if (!seen.has(repo.toLowerCase())) seen.set(repo.toLowerCase(), repo);
  }
  return [...seen.values()];
};
var toOrgsFromSetting = (v) => {
  const seen = /* @__PURE__ */ new Map();
  for (const part of String(v ?? "").split(/[\s,]+/).filter(Boolean)) {
    if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error(`"${part}" is not an organization. Use organization names, separated by commas.`);
    if (!seen.has(part.toLowerCase())) seen.set(part.toLowerCase(), part);
  }
  return [...seen.values()];
};
var LOCAL_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]"]);
var toBaseUrlFromInput = (v) => {
  const raw = String(v ?? "").trim() || DEFAULT_BASE_URL;
  const bad = new Error("GitHub API base URL must be a https:// address, e.g. https://api.github.com or https://HOSTNAME/api/v3");
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw bad;
  }
  if (u.protocol !== "https:" && !(u.protocol === "http:" && LOCAL_HOSTS.has(u.hostname))) throw bad;
  if (u.username || u.password) throw new Error("GitHub API base URL must not contain a username or password. Put the token in the token setting.");
  return `${u.origin}${u.pathname}`.replace(/\/+$/, "");
};
var toWebHostFromBase = (baseUrl) => new URL(baseUrl).hostname.toLowerCase().replace(/^api\./, "");
var toRefFromInput = (input, webHost) => {
  const s = String(input ?? "").trim();
  const short = s.match(/^([^/#\s]+\/[^/#\s]+)#(\d+)$/);
  if (short) {
    const repo = toRepoFromInput(short[1]);
    if (repo) return { repo, number: Number(short[2]) };
  } else if (/^https?:\/\//i.test(s)) {
    let u;
    try {
      u = new URL(s);
    } catch {
    }
    if (u && u.hostname.toLowerCase() !== webHost) throw new Error(`That link is not on ${webHost}`);
    const m = u?.pathname.match(/^\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)(?:\/|$)/);
    const repo = m ? toRepoFromInput(m[1]) : void 0;
    if (m && repo) return { repo, number: Number(m[2]) };
  }
  throw new Error("Enter owner/repo#123 or a link to a GitHub issue or pull request");
};
var toStringFromRef = (r) => `${r.repo}#${r.number}`;
var toSearchTextFromInput = (q) => String(q ?? "").replace(/(^|\s)-?(repo|org|user|owner|is|state|type)\s*:\s*("[^"]*"|\S*)/gi, " ").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY);
var toLabel = (l) => {
  if (typeof l === "string") return { name: l, color: "" };
  return isRaw(l) && str(l.name) ? { name: str(l.name), color: /^[0-9a-f]{6}$/i.test(str(l.color)) ? str(l.color) : "" } : void 0;
};
var toLogins = (v) => Array.isArray(v) ? v.map((u) => isRaw(u) ? str(u.login) : "").filter(Boolean) : [];
var fromRawItemToItem = (raw, repo) => {
  if (!isRaw(raw) || !num(raw.number) || typeof raw.title !== "string") throw unexpected("item");
  const isPr = isRaw(raw.pull_request) || isRaw(raw.head);
  const merged = raw.merged === true || !!str(raw.merged_at) || isRaw(raw.pull_request) && !!str(raw.pull_request.merged_at);
  const state = merged ? "merged" : raw.state === "closed" ? "closed" : "open";
  const number = num(raw.number);
  return {
    ref: `${repo}#${number}`,
    repo,
    number,
    type: isPr ? "pr" : "issue",
    title: raw.title,
    author: isRaw(raw.user) ? str(raw.user.login) : "",
    authorAvatar: isRaw(raw.user) ? toSafeUrl(raw.user.avatar_url) : "",
    assignees: toLogins(raw.assignees),
    reviewers: toLogins(raw.requested_reviewers),
    labels: (Array.isArray(raw.labels) ? raw.labels : []).map(toLabel).filter((l) => !!l),
    state,
    draft: raw.draft === true,
    url: toSafeUrl(raw.html_url),
    comments: num(raw.comments),
    updatedAt: str(raw.updated_at),
    body: str(raw.body)
  };
};
var fromRawListToItems = (raw, repo) => {
  if (!Array.isArray(raw)) throw unexpected("list");
  return raw.map((r) => fromRawItemToItem(r, repo));
};
var fromRawSearchToItems = (raw, repo) => {
  if (!isRaw(raw) || !Array.isArray(raw.items)) throw unexpected("search");
  return raw.items.map((r) => fromRawItemToItem(r, repo));
};
var fromRawGroupedSearchToResult = (raw) => {
  if (!isRaw(raw) || !Array.isArray(raw.items)) throw unexpected("search");
  const items = raw.items.map((r) => {
    const repo = toRepoFromInput(isRaw(r) ? str(r.repository_url).match(/\/repos\/([^/]+\/[^/]+)$/)?.[1] : "");
    if (!repo) throw unexpected("search result");
    return fromRawItemToItem(r, repo);
  });
  return { items, total: num(raw.total_count), incomplete: raw.incomplete_results === true };
};
var fromRawListToRepoInfos = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("repositories");
  return raw.map((r) => {
    const name = toRepoFromInput(isRaw(r) ? r.full_name : void 0);
    if (!name) throw unexpected("repository");
    return { name, owner: name.split("/")[0], openCount: num(r.open_issues_count) };
  });
};
var fromRawListToOrgOwners = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("repositories");
  return raw.flatMap((r) => isRaw(r) && isRaw(r.owner) && r.owner.type === "Organization" && str(r.owner.login) ? [str(r.owner.login)] : []);
};
var fromRawListToOrgs = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("organizations");
  return raw.map((o) => {
    if (!isRaw(o) || !str(o.login)) throw unexpected("organization");
    return str(o.login);
  });
};
var fromRawListToComments = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("comments");
  return raw.map((c) => {
    if (!isRaw(c)) throw unexpected("comment");
    return { id: num(c.id), author: isRaw(c.user) ? str(c.user.login) : "", body: str(c.body), createdAt: str(c.created_at), url: toSafeUrl(c.html_url) };
  });
};
var fromRawListToFiles = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("files");
  return raw.map((f) => {
    if (!isRaw(f) || !str(f.filename)) throw unexpected("file");
    const patch = str(f.patch);
    return {
      filename: str(f.filename),
      status: str(f.status),
      additions: num(f.additions),
      deletions: num(f.deletions),
      ...patch ? { patch: patch.length > MAX_PATCH ? `${patch.slice(0, MAX_PATCH)}
\u2026 (patch truncated)` : patch } : {}
    };
  });
};
var fromRawChecksToChecks = (raw) => {
  if (!isRaw(raw) || !Array.isArray(raw.check_runs)) throw unexpected("checks");
  return raw.check_runs.map((c) => {
    if (!isRaw(c)) throw unexpected("check");
    const out = isRaw(c.output) ? c.output : {};
    return {
      name: str(c.name),
      status: str(c.status),
      conclusion: str(c.conclusion) || null,
      url: toSafeUrl(c.html_url),
      startedAt: str(c.started_at),
      completedAt: str(c.completed_at),
      title: clip(str(out.title), MAX_CHECK_TEXT),
      summary: clip(str(out.summary), MAX_CHECK_TEXT),
      text: clip(str(out.text), MAX_CHECK_TEXT)
    };
  });
};
var fromRawPullToHead = (raw) => {
  const head = isRaw(raw) ? raw.head : void 0;
  const sha = isRaw(head) ? str(head.sha) : "";
  if (!/^[0-9a-f]{40,64}$/i.test(sha)) throw unexpected("pull request");
  return { sha, draft: raw.draft === true };
};
var FAILING = /* @__PURE__ */ new Set(["failure", "timed_out", "cancelled", "action_required"]);
var PASSING = /* @__PURE__ */ new Set(["success", "neutral", "skipped"]);
var toCiFromChecks = (checks) => {
  if (!checks.length) return "none";
  if (checks.some((c) => c.status === "completed" && c.conclusion && FAILING.has(c.conclusion))) return "failing";
  if (checks.some((c) => c.status !== "completed" || !c.conclusion || !PASSING.has(c.conclusion))) return "pending";
  return "passing";
};
var toRemoteFromUrl = (url) => {
  const s = url.trim();
  const scp = s.match(/^(?:[^@/\s]+@)?([^:/\s]+):(?!\/\/)([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/);
  let host;
  let path;
  if (scp) [, host, path] = scp;
  else {
    try {
      const u = new URL(s);
      host = u.hostname;
      path = u.pathname.replace(/^\/+|\/+$/g, "").replace(/\.git$/, "");
    } catch {
      return void 0;
    }
  }
  const repo = toRepoFromInput(path);
  return host && repo ? { host: host.toLowerCase(), repo: repo.toLowerCase() } : void 0;
};
var kind = (i) => i.type === "pr" ? "pull request" : "issue";
var toDraftFromItem = (item) => ({
  title: `${item.repo}#${item.number}: ${item.title}`,
  problem: [
    `GitHub ${kind(item)} ${item.ref}: ${item.title}`,
    ...item.url ? [item.url] : [],
    "",
    item.body.trim() || "(no description)",
    ...item.comments ? ["", `${item.comments} comment${item.comments === 1 ? "" : "s"} on GitHub${item.url ? `: ${item.url}` : ""}`] : []
  ].join("\n"),
  link: { label: item.ref, url: item.url || void 0 }
});
var toTextFromItem = (item, comments, note) => {
  const head = [
    `${item.ref}: ${item.title}`,
    `Type: ${kind(item)}${item.draft ? " (draft)" : ""} \xB7 State: ${item.state} \xB7 Author: ${item.author || "unknown"}`,
    ...item.labels.length ? [`Labels: ${item.labels.map((l) => l.name).join(", ")}`] : [],
    ...item.url ? [item.url] : [],
    "",
    item.body.trim() || "(no description)"
  ];
  const rest = comments.map((c) => `
--- ${c.author || "unknown"} \xB7 ${c.createdAt}
${clip(c.body.trim(), MAX_COMMENT_TEXT)}`);
  if (note) rest.push(`
[${note}]`);
  return clip([...head, ...rest].join("\n"), MAX_AGENT_TEXT);
};
var toLineFromItem = (i) => `${i.ref} [${i.type === "pr" ? "PR" : "issue"}${i.draft ? " draft" : ""}, ${i.state}] ${i.title}${i.author ? ` (@${i.author})` : ""}${i.labels.length ? ` {${i.labels.map((l) => l.name).join(", ")}}` : ""} ${i.url}`.trim();
var fromRawPullToSummary = (raw) => {
  if (!isRaw(raw)) throw unexpected("pull request");
  const { sha, draft } = fromRawPullToHead(raw);
  const head = raw.head;
  const base = isRaw(raw.base) ? raw.base : {};
  return {
    sha,
    draft,
    branch: str(head.ref),
    base: str(base.ref),
    additions: num(raw.additions),
    deletions: num(raw.deletions),
    changedFiles: num(raw.changed_files),
    comments: num(raw.comments),
    reviewComments: num(raw.review_comments)
  };
};
var toReviewFromReviews = (raw, author) => {
  if (!Array.isArray(raw)) throw unexpected("reviews");
  const latest = /* @__PURE__ */ new Map();
  for (const r of raw) {
    if (!isRaw(r)) continue;
    const who = isRaw(r.user) ? str(r.user.login) : "";
    const state = str(r.state).toUpperCase();
    if (!who || who === author || !["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(state)) continue;
    if (state === "DISMISSED") latest.delete(who);
    else latest.set(who, state);
  }
  const states = [...latest.values()];
  if (states.includes("CHANGES_REQUESTED")) return "changes_requested";
  return states.includes("APPROVED") ? "approved" : "review_required";
};
var toCountsFromChecks = (checks) => {
  const failing = checks.filter((c) => c.status === "completed" && c.conclusion && FAILING.has(c.conclusion));
  const running = checks.filter((c) => c.status !== "completed").length;
  return {
    total: checks.length,
    failed: failing.length,
    running,
    passed: checks.length - failing.length - running,
    failing: failing.map((c) => c.name)
  };
};
var toRateFromHeaders = (h) => {
  const limit = Number(h.get("x-ratelimit-limit"));
  const remaining = Number(h.get("x-ratelimit-remaining"));
  const reset = Number(h.get("x-ratelimit-reset"));
  return h.get("x-ratelimit-remaining") !== null && Number.isFinite(limit) && Number.isFinite(remaining) && reset > 0 ? { limit, remaining, resetAt: reset * 1e3 } : void 0;
};
var fromRawUserToAccount = (raw, host) => {
  if (!isRaw(raw) || !str(raw.login)) throw unexpected("user");
  return { login: str(raw.login), avatar: toSafeUrl(raw.avatar_url), host };
};
var fromRawReviewCommentsToText = (raw) => {
  if (!Array.isArray(raw)) throw unexpected("review comments");
  return raw.filter(isRaw).map((c) => `${str(c.path)}${num(c.line) ? `:${num(c.line)}` : ""} (${isRaw(c.user) ? str(c.user.login) : "unknown"})
${clip(str(c.body).trim(), MAX_COMMENT_TEXT)}`).join("\n\n");
};
var toTextFromChecks = (checks) => checks.filter((c) => c.status === "completed" && c.conclusion && FAILING.has(c.conclusion)).map((c) => [`## ${c.name}: ${c.conclusion}`, c.url, c.title, c.summary, c.text].filter(Boolean).join("\n")).join("\n\n");
var TASK_TEXT = {
  fix_checks: "Fix the failing checks of this pull request. Read the check output below, find the cause, fix it on the PR branch and make the checks pass.",
  address_review: "Address the open review comments on this pull request. Work through each thread on the PR branch.",
  review: "Review this pull request: read the diff and write a review report. Do not post anything to GitHub.",
  continue: "Continue the work of this pull request on its branch.",
  new: "Start a new task from this pull request, on a new branch.",
  issue: "Work on this issue."
};
var toKindTitle = (kind2) => ({
  fix_checks: "Fix checks",
  address_review: "Address review",
  review: "Review",
  continue: "Continue",
  new: "",
  issue: ""
})[kind2];
var toDraftFromTask = (item, kind2, branch, parts) => {
  const prefix = toKindTitle(kind2);
  const onBranch = kind2 !== "new" && kind2 !== "issue" && !!branch;
  const sections = [
    ["Failing checks", parts.checks],
    ["PR description", parts.body],
    ["Review comments", parts.comments],
    ["Diff", parts.diff]
  ].filter(([, t]) => t?.trim()).map(([h, t]) => `## ${h}
${t}`);
  return {
    title: `${prefix ? `${prefix}: ` : ""}${item.repo}#${item.number}: ${item.title}`,
    problem: [
      `${TASK_TEXT[kind2]}${onBranch ? ` Work on branch \`${branch}\` (check out the existing PR branch, do not create a new one).` : ""}`,
      "",
      `GitHub ${kind2 === "issue" ? "issue" : "pull request"} ${item.ref}: ${item.title}`,
      ...item.url ? [item.url] : [],
      "",
      ...sections
    ].join("\n").trim(),
    link: { label: item.ref, url: item.url || void 0 },
    ...onBranch ? { branch, existingBranch: true } : {}
  };
};

// ../agent-crew-plugin-github-20261128-f64c94/src/github.cli.ts
import { execFile } from "node:child_process";
var TIMEOUT_MS = 5e3;
var TTL_MS = 3e4;
var cache = /* @__PURE__ */ new Map();
var run = (host) => new Promise((resolve) => {
  execFile("gh", ["auth", "token", "--hostname", host], { timeout: TIMEOUT_MS, windowsHide: true }, (err, stdout) => {
    const token = err ? "" : String(stdout).trim();
    resolve(token || void 0);
  });
});
var ghCliToken = async (host, fresh = false) => {
  const hit = fresh ? void 0 : cache.get(host);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.token;
  const token = await run(host);
  cache.set(host, { at: Date.now(), token });
  return token;
};

// ../agent-crew-plugin-github-20261128-f64c94/src/github.repository.ts
var TIMEOUT_MS2 = 2e4;
var SEG = "[A-Za-z0-9_.-]+";
var ALLOWED = [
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
  /^\/rate_limit$/
];
var redact = (s, token) => token ? s.split(token).join("***") : s;
var toNextPageFromLink = (link) => {
  const m = link?.match(/<([^>]+)>\s*;\s*rel="next"/);
  if (!m) return void 0;
  try {
    const page = Number(new URL(m[1], "https://github.invalid").searchParams.get("page"));
    return Number.isInteger(page) && page > 0 ? page : void 0;
  } catch {
    return void 0;
  }
};
var resetText = (h) => {
  const at = Number(h.get("x-ratelimit-reset"));
  const wait = Number(h.get("retry-after"));
  if (at > 0) return ` It resets at ${new Date(at * 1e3).toLocaleTimeString()}.`;
  if (wait > 0) return ` Try again in ${wait} seconds.`;
  return " Try again in a minute.";
};
var isRateLimit = (status, h, message) => status === 429 || status === 403 && (h.get("x-ratelimit-remaining") === "0" || h.has("retry-after") || /rate limit/i.test(message));
var toErrorFromResponse = (status, headers, apiMessage) => {
  if (isRateLimit(status, headers, apiMessage)) return new Error(`GitHub rate limit reached.${resetText(headers)}`);
  switch (status) {
    case 401:
      return new Error("GitHub rejected the token (bad credentials or expired). Check the token in Settings \u2192 Plugins \u2192 GitHub.");
    case 403:
      return new Error("The token is not allowed to read this. It needs read access to Issues, Pull requests, Contents and Checks.");
    case 404:
      return new Error("Not found: the repository or item does not exist, or the token cannot see it.");
    case 406:
    case 422:
      return new Error(`GitHub could not answer this request${apiMessage ? `: ${apiMessage}` : ""} (a diff may be too large, or the search is invalid).`);
    default:
      return new Error(`GitHub answered ${status}${apiMessage ? `: ${apiMessage}` : ""}`);
  }
};
async function get(conn, path, query, accept, etag) {
  if (!ALLOWED.some((re) => re.test(path))) throw new Error(`Refusing to request ${path}`);
  const url = new URL(`${conn.baseUrl}${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  let res;
  try {
    res = await globalThis.fetch(url, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS2),
      headers: {
        Authorization: `Bearer ${conn.token}`,
        Accept: accept,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "agent-crew-github-plugin",
        ...etag ? { "If-None-Match": etag } : {}
      }
    });
  } catch (e) {
    const timedOut = e.name === "TimeoutError" || e.name === "AbortError";
    throw new Error(redact(timedOut ? `GitHub did not answer within ${TIMEOUT_MS2 / 1e3} seconds` : `Could not reach GitHub at ${url.host}: ${e.message}`, conn.token));
  }
  if (res.ok || etag && res.status === 304) return res;
  let message = "";
  try {
    message = String((await res.json()).message ?? "");
  } catch {
  }
  throw new Error(redact(toErrorFromResponse(res.status, res.headers, message).message, conn.token));
}
var githubRepository = {
  async json(conn, path, query = {}, etag) {
    const res = await get(conn, path, query, "application/vnd.github+json", etag);
    if (res.status === 304) return { data: void 0, notModified: true, rate: toRateFromHeaders(res.headers) };
    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error("Unexpected response from GitHub (not JSON). Is the API base URL right?");
    }
    return { data, nextPage: toNextPageFromLink(res.headers.get("link")), rate: toRateFromHeaders(res.headers), etag: res.headers.get("etag") ?? void 0 };
  },
  async text(conn, path, query, accept) {
    return (await get(conn, path, query, accept)).text();
  }
};

// ../agent-crew-plugin-github-20261128-f64c94/src/github.cache.ts
import { createHash } from "node:crypto";
var MAX_ENTRIES = 300;
var MAX_CHARS = 3e7;
var toCacheIdentity = (conn) => `${conn.baseUrl}|${createHash("sha256").update(conn.token).digest("hex")}`;
function createGithubCache(repo, now, maxEntries = MAX_ENTRIES, maxChars = MAX_CHARS) {
  const entries = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  let chars = 0;
  let generation = 0;
  const drop = (key) => {
    chars -= entries.get(key)?.chars ?? 0;
    entries.delete(key);
  };
  const keep = (key, entry) => {
    drop(key);
    if (entry.chars > maxChars) return;
    entries.set(key, entry);
    chars += entry.chars;
    for (const oldest of entries.keys()) {
      if (entries.size <= maxEntries && chars <= maxChars) break;
      drop(oldest);
    }
  };
  const fetchEntry = async (key, conn, path, query, hit) => {
    const started = generation;
    const res = await repo.json(conn, path, query, hit?.etag);
    const checkedAt = now();
    const entry = res.notModified && hit ? { ...hit, checkedAt, at: checkedAt } : { data: res.data, nextPage: res.nextPage, etag: res.etag, chars: JSON.stringify(res.data ?? null).length, checkedAt, at: checkedAt };
    keep(key, started === generation ? entry : { ...entry, at: -Infinity });
    return entry;
  };
  return {
    async json(conn, path, query, ttl) {
      const key = `${toCacheIdentity(conn)}|${path}|${JSON.stringify(query)}`;
      const hit = entries.get(key);
      if (hit && now() - hit.at < ttl) {
        keep(key, hit);
        return hit;
      }
      const running = pending.get(key);
      if (running) return running;
      const request = fetchEntry(key, conn, path, query, hit).finally(() => {
        if (pending.get(key) === request) pending.delete(key);
      });
      pending.set(key, request);
      return request;
    },
    /** Manual refresh: everything is rechecked with GitHub on its next use. ETags are kept, so unchanged answers stay cheap. */
    expire() {
      generation++;
      pending.clear();
      for (const e of entries.values()) e.at = -Infinity;
    }
  };
}

// ../agent-crew-plugin-github-20261128-f64c94/src/github.service.ts
var NO_TOKEN = "Set your GitHub token in Settings \u2192 Plugins \u2192 GitHub, or log in with the GitHub CLI: gh auth login.";
var NO_KEY = "Set your GitHub token in Settings \u2192 Plugins \u2192 GitHub, or switch the plugin to the GitHub CLI login.";
var NO_CLI = "The GitHub CLI is not signed in for this host. Run gh auth login, or switch the plugin to a token.";
var PAGE_SIZE = 30;
var MAX_LIST_PAGE = 30;
var MAX_COMMENT_PAGES = 5;
var MAX_FILE_PAGES = 5;
var MAX_CHECK_PAGES = 3;
var MAX_DIFF = 2e5;
var CI_TTL_MS = 6e4;
var CI_CACHE_MAX = 300;
var REPO_CONCURRENCY = 4;
var PR_CONCURRENCY = 4;
var MAX_PR_BATCH = 40;
var LIST_TTL_MS = 6e4;
var LOOKUP_TTL_MS = 10 * 6e4;
var MAX_LOOKUP_PAGES = 10;
var GROUP_PAGE_SIZE = 50;
var SEARCH_RESULT_LIMIT = 1e3;
var MAX_GROUP_PAGE = SEARCH_RESULT_LIMIT / GROUP_PAGE_SIZE;
var QUALIFIERS_PER_SEARCH = 30;
var MAX_SEARCHES = 6;
var count = (n) => n.toLocaleString("en-US");
var uniqueByCase = (names) => [...new Map(names.map((n) => [n.toLowerCase(), n])).values()];
var chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
var toOrgMessage = (message) => /^Not found/.test(message) ? "The organization does not exist, or the token cannot see it. A fine-grained token covers one owner, and single sign-on may need to authorize the token." : message;
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
function createGithubService(rawRepo, getSettings, now = Date.now, cliToken = async () => void 0, getMethod = () => void 0) {
  const ciCache = /* @__PURE__ */ new Map();
  const prCache = /* @__PURE__ */ new Map();
  let seen;
  const repo = {
    json: async (c, path, query, etag) => {
      const res = await rawRepo.json(c, path, query, etag);
      if (res.rate && path !== "/search/issues") seen = { identity: toCacheIdentity(c), rate: res.rate };
      return res;
    },
    text: (c, path, query, accept) => rawRepo.text(c, path, query, accept)
  };
  const cache2 = createGithubCache(repo, now);
  const rateOf = (c) => seen?.identity === toCacheIdentity(c) ? seen.rate : void 0;
  const refKey = (c, r) => `${toCacheIdentity(c)}|${toStringFromRef(r).toLowerCase()}`;
  const NO_TOKEN_OF = { key: NO_KEY, cli: NO_CLI, mcp: NO_TOKEN, none: NO_TOKEN };
  const tokenFor = async (baseUrl) => {
    const method = getMethod();
    const setting = String(getSettings().token ?? "").trim() || void 0;
    if (method === "key") return setting;
    if (method === "cli") return cliToken(toWebHostFromBase(baseUrl));
    return setting ?? await cliToken(toWebHostFromBase(baseUrl));
  };
  const conn = async () => {
    const baseUrl = toBaseUrlFromInput(getSettings().baseUrl);
    const token = await tokenFor(baseUrl);
    if (!token) throw new Error(NO_TOKEN_OF[getMethod() ?? "none"]);
    return { baseUrl, token };
  };
  const configuredRepos = () => toReposFromSetting(getSettings().repos);
  const configuredOrgs = () => toOrgsFromSetting(getSettings().organizations);
  const refOf = (input) => toRefFromInput(input, toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl)));
  const base = (r) => `/repos/${r.repo}`;
  const pages = async (c, path, query, maxPages, toList) => {
    const all = [];
    let page = 1;
    for (; ; ) {
      const res = await repo.json(c, path, { ...query, per_page: 100, page });
      all.push(...toList(res.data));
      if (!res.nextPage) return { all, truncated: false };
      if (page >= maxPages) return { all, truncated: true };
      page = res.nextPage;
    }
  };
  const lookup = async (c, path, query, toList) => {
    const all = [];
    let page = 1;
    for (; ; ) {
      const res = await cache2.json(c, path, { ...query, per_page: 100, page }, LOOKUP_TTL_MS);
      all.push(...toList(res.data));
      if (!res.nextPage) return { all, truncated: false };
      if (page >= MAX_LOOKUP_PAGES) return { all, truncated: true };
      page = res.nextPage;
    }
  };
  const ownRepos = (c, toList) => lookup(c, "/user/repos", { sort: "pushed" }, toList);
  const memberOrgs = (c) => lookup(c, "/user/orgs", {}, fromRawListToOrgs);
  const accountOf = async (c) => {
    try {
      return fromRawUserToAccount((await cache2.json(c, "/user", {}, LOOKUP_TTL_MS)).data, toWebHostFromBase(c.baseUrl));
    } catch {
      return void 0;
    }
  };
  const orgScope = async (c, orgs, repos) => {
    const found = await mapLimit(orgs, REPO_CONCURRENCY, async (org) => {
      try {
        return { org, ...await lookup(c, `/orgs/${org}/repos`, { type: "all", sort: "pushed" }, fromRawListToRepoInfos) };
      } catch (e) {
        return { org, all: [], truncated: false, error: toOrgMessage(e.message) };
      }
    });
    const read = found.filter((f) => f.error === void 0);
    const covered = new Set(read.map((f) => f.org.toLowerCase()));
    return {
      explicit: false,
      repos: uniqueByCase([...repos, ...read.flatMap((f) => f.all.map((r) => r.name))]),
      qualifiers: [...read.map((f) => `org:${f.org}`), ...repos.filter((r) => !covered.has(r.split("/")[0].toLowerCase())).map((r) => `repo:${r}`)],
      complete: read.every((f) => !f.truncated),
      errors: found.flatMap((f) => f.error !== void 0 ? [{ repo: f.org, message: f.error }] : []),
      notes: read.filter((f) => f.truncated).map((f) => `Only the ${count(f.all.length)} most recently pushed repositories of ${f.org} are listed.`)
    };
  };
  const everythingScope = async (c) => {
    const [mine, account, orgs] = await Promise.all([
      ownRepos(c, fromRawListToRepoInfos),
      accountOf(c),
      // Some tokens may not list organizations; their repositories are then named one by one.
      memberOrgs(c).then((r) => r.all, () => [])
    ]);
    const owners = new Map(orgs.map((o) => [o.toLowerCase(), `org:${o}`]));
    if (account) owners.set(account.login.toLowerCase(), `user:${account.login}`);
    const byOwner = new Set(mine.truncated ? owners.values() : []);
    const single = [];
    for (const r of mine.all) {
      const owner = owners.get(r.owner.toLowerCase());
      if (owner) byOwner.add(owner);
      else if (r.openCount > 0) single.push(`repo:${r.name}`);
    }
    return {
      explicit: false,
      repos: mine.all.map((r) => r.name),
      qualifiers: [...byOwner, ...single],
      complete: !mine.truncated,
      errors: [],
      notes: mine.truncated ? [`Only the ${count(mine.all.length)} most recently pushed repositories are listed. Choose repositories or organizations in the settings to cover others.`] : []
    };
  };
  const scopeOf = async (c) => {
    const repos = configuredRepos();
    const orgs = configuredOrgs();
    if (orgs.length) return orgScope(c, orgs, repos);
    if (repos.length) return { explicit: true, repos, qualifiers: [], complete: true, errors: [], notes: [] };
    return everythingScope(c);
  };
  const listOne = async (c, repoName, o) => {
    const query = { per_page: PAGE_SIZE, page: o.page };
    if (o.q) {
      const kind2 = o.type === "pr" ? " is:pr" : o.type === "issue" ? " is:issue" : "";
      const res2 = await cache2.json(c, "/search/issues", { ...query, q: `${o.q} repo:${repoName} is:open${kind2}`, sort: "updated", order: "desc" }, LIST_TTL_MS);
      return { items: fromRawSearchToItems(res2.data, repoName), next: !!res2.nextPage, checkedAt: res2.checkedAt };
    }
    const path = `/repos/${repoName}/${o.type === "pr" ? "pulls" : "issues"}`;
    const res = await cache2.json(c, path, { ...query, state: "open", sort: "updated", direction: "desc" }, LIST_TTL_MS);
    const items = fromRawListToItems(res.data, repoName);
    return { items: o.type === "issue" ? items.filter((i) => i.type === "issue") : items, next: !!res.nextPage, checkedAt: res.checkedAt };
  };
  const listEach = async (c, targets, o) => {
    const results = await mapLimit(targets, REPO_CONCURRENCY, async (r) => {
      try {
        return { repo: r, ...await listOne(c, r, o) };
      } catch (e) {
        return { repo: r, error: e.message };
      }
    });
    const out = { items: [], errors: [], next: false, notes: [], checkedAt: [] };
    for (const r of results) {
      if (r.error !== void 0) out.errors.push({ repo: r.repo, message: r.error });
      else {
        out.items.push(...r.items);
        out.next ||= r.next;
        out.checkedAt.push(r.checkedAt);
      }
    }
    return out;
  };
  const listTogether = async (c, qualifiers, allowed, o) => {
    const groups = chunk(qualifiers, QUALIFIERS_PER_SEARCH);
    const kind2 = o.type === "pr" ? "is:pr" : o.type === "issue" ? "is:issue" : "";
    const results = await mapLimit(groups.slice(0, MAX_SEARCHES), REPO_CONCURRENCY, async (group) => {
      try {
        const q = [o.q, ...group, "is:open", kind2].filter(Boolean).join(" ");
        const res = await cache2.json(c, "/search/issues", { q, sort: "updated", order: "desc", per_page: GROUP_PAGE_SIZE, page: o.page }, LIST_TTL_MS);
        return { ...fromRawGroupedSearchToResult(res.data), next: !!res.nextPage, checkedAt: res.checkedAt };
      } catch (e) {
        return { error: e.message };
      }
    });
    const out = { items: [], errors: [], next: false, notes: [], checkedAt: [] };
    const failed = [];
    for (const r of results) {
      if (r.error !== void 0) {
        failed.push(r.error);
        continue;
      }
      out.items.push(...r.items.filter((i) => !allowed || allowed.has(i.repo.toLowerCase())));
      out.next ||= r.next;
      out.checkedAt.push(r.checkedAt);
      if (r.total > SEARCH_RESULT_LIMIT) out.notes.push(`GitHub search returns at most ${count(SEARCH_RESULT_LIMIT)} results. Search or choose repositories to narrow the list.`);
      if (r.incomplete) out.notes.push("GitHub returned incomplete search results. Some items may be missing.");
    }
    if (failed.length && failed.length === results.length) throw new Error(failed[0]);
    out.errors.push(...[...new Set(failed)].map((message) => ({ repo: "search", message })));
    if (groups.length > MAX_SEARCHES) out.notes.push("Too many repositories to search at once: the least recently pushed ones are left out. Choose repositories or organizations to cover them.");
    out.notes = [...new Set(out.notes)];
    return out;
  };
  const checks = async (input) => {
    const c = await conn();
    const r = refOf(input);
    const key = refKey(c, r);
    const hit = ciCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const head = fromRawPullToHead((await repo.json(c, `${base(r)}/pulls/${r.number}`)).data);
    const runs = await pages(c, `${base(r)}/commits/${head.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks);
    const value = { ci: toCiFromChecks(runs.all), checks: runs.all, draft: head.draft, truncated: runs.truncated };
    if (ciCache.size >= CI_CACHE_MAX) ciCache.clear();
    ciCache.set(key, { at: now(), value });
    return value;
  };
  const prSummary = async (r) => {
    const c = await conn();
    const key = refKey(c, r);
    const hit = prCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const pull = (await repo.json(c, `${base(r)}/pulls/${r.number}`)).data;
    const info = fromRawPullToSummary(pull);
    const author = String(pull.user?.login ?? "");
    const [runs, reviews] = await Promise.all([
      pages(c, `${base(r)}/commits/${info.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks),
      repo.json(c, `${base(r)}/pulls/${r.number}/reviews`, { per_page: 100 }).then((x) => toReviewFromReviews(x.data, author))
    ]);
    const value = {
      ref: toStringFromRef(r),
      ...info,
      ci: toCiFromChecks(runs.all),
      checks: toCountsFromChecks(runs.all),
      review: reviews
    };
    if (prCache.size >= CI_CACHE_MAX) prCache.clear();
    prCache.set(key, { at: now(), value });
    ciCache.set(key, { at: now(), value: { ci: value.ci, checks: runs.all, draft: info.draft, truncated: runs.truncated } });
    return value;
  };
  const self = {
    /** Never throws: a problem with the setup is reported in `error` so the tab can explain it. */
    async status() {
      let repos = [];
      try {
        repos = configuredRepos();
        configuredOrgs();
        toBaseUrlFromInput(getSettings().baseUrl);
      } catch (e) {
        return { configured: false, error: e.message, repos: [] };
      }
      let c;
      try {
        c = await conn();
      } catch (e) {
        return { configured: false, error: e.message, repos };
      }
      const account = await accountOf(c);
      const scope = await scopeOf(c).catch(() => void 0);
      return { configured: true, repos: scope?.repos ?? repos, explicit: scope?.explicit ?? false, account, rate: rateOf(c) };
    },
    /**
     * Open issues and PRs of the repositories in scope, or of some of them. A repository or organization that fails is
     * reported in `errors`; the others still list. `anyRepo` lets the agent tool search a repository outside the scope.
     */
    async list(o = {}, anyRepo = false) {
      const c = await conn();
      const wanted = o.repo?.split(",").map((part) => {
        const name = toRepoFromInput(part);
        if (!name) throw new Error(`"${part}" is not a repository (owner/repo)`);
        return name;
      });
      const type = o.type ?? "all";
      const q = toSearchTextFromInput(o.q);
      const toPage = (max) => Math.min(Math.max(Math.trunc(o.page ?? 1) || 1, 1), max);
      const configured = configuredRepos();
      const isConfigured = (name) => configured.some((r) => r.toLowerCase() === name.toLowerCase());
      const scope = anyRepo && wanted && !wanted.every(isConfigured) ? void 0 : await scopeOf(c);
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
      let listed;
      if (!together) listed = await listEach(c, wanted ? targets : scope.repos, options);
      else if (wanted) listed = await listTogether(c, targets.map((r) => `repo:${r}`), new Set(targets.map((r) => r.toLowerCase())), options);
      else listed = await listTogether(c, scope.qualifiers, scope.complete ? new Set(scope.repos.map((r) => r.toLowerCase())) : void 0, options);
      listed.items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return {
        items: listed.items,
        errors: [...wanted ? [] : scope?.errors ?? [], ...listed.errors],
        nextPage: listed.next && page < maxPage ? page + 1 : void 0,
        rate: rateOf(c),
        notes: [...wanted ? [] : scope?.notes ?? [], ...listed.notes],
        syncedAt: listed.checkedAt.length ? Math.min(...listed.checkedAt) : void 0
      };
    },
    /** The choices of the Repositories and Organizations settings, from what the sign-in can see. */
    async settingOptions(key) {
      const c = await conn();
      const toResult = (names, truncated) => ({
        options: uniqueByCase(names).sort((a, b) => a.localeCompare(b)).map((value) => ({ value })),
        ...truncated ? { truncated } : {}
      });
      if (key === "repos") {
        const r = await ownRepos(c, fromRawListToRepoInfos);
        return toResult(r.all.map((x) => x.name), r.truncated);
      }
      if (key !== "organizations") throw new Error(`There are no choices for "${key}"`);
      const [member, owners] = await Promise.allSettled([memberOrgs(c), ownRepos(c, fromRawListToOrgOwners)]);
      if (member.status === "rejected" && owners.status === "rejected") throw member.reason;
      const lists = [member, owners].flatMap((r) => r.status === "fulfilled" ? [r.value] : []);
      return toResult(lists.flatMap((l) => l.all), lists.some((l) => l.truncated));
    },
    /** Manual refresh: the next reads check GitHub again, including which account the `gh` login is. */
    async refresh() {
      cache2.expire();
      prCache.clear();
      ciCache.clear();
      if (getMethod() !== "key") await cliToken(toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl)), true);
    },
    /** The item with its body and comments. A failure to load comments is reported without losing the item. */
    async item(input) {
      const c = await conn();
      const r = refOf(input);
      let item = fromRawItemToItem((await repo.json(c, `${base(r)}/issues/${r.number}`)).data, r.repo);
      if (item.type === "pr") {
        const pull = (await repo.json(c, `${base(r)}/pulls/${r.number}`)).data;
        item = { ...item, draft: pull.draft === true, state: pull.merged === true ? "merged" : item.state };
      }
      try {
        const cs = await pages(c, `${base(r)}/issues/${r.number}/comments`, {}, MAX_COMMENT_PAGES, fromRawListToComments);
        return { item, comments: cs.all, commentsTruncated: cs.truncated };
      } catch (e) {
        return { item, comments: [], commentsTruncated: false, commentsError: e.message };
      }
    },
    async files(input) {
      const c = await conn();
      const r = refOf(input);
      const fs2 = await pages(c, `${base(r)}/pulls/${r.number}/files`, {}, MAX_FILE_PAGES, fromRawListToFiles);
      return { files: fs2.all, truncated: fs2.truncated };
    },
    checks,
    /** Summaries for a batch of PR rows, a few at a time. A PR that fails reports its own error. */
    async prs(refs) {
      const parsed = refs.slice(0, MAX_PR_BATCH).map((x) => refOf(x));
      const out = {};
      await mapLimit(parsed, PR_CONCURRENCY, async (r) => {
        try {
          out[toStringFromRef(r)] = await prSummary(r);
        } catch (e) {
          out[toStringFromRef(r)] = { error: e.message };
        }
      });
      return { prs: out, rate: rateOf(await conn()) };
    },
    /** What a PR task is built from: the item, its branch and the context parts the user switched on. */
    async taskContext(input, kind2, want) {
      const r = refOf(input);
      const c = await conn();
      const { item, comments } = await self.item(input);
      const isPr = item.type === "pr";
      const pr = isPr ? await prSummary(r) : void 0;
      const parts = {};
      const notes = [];
      const attempt = async (what, fn) => {
        try {
          await fn();
        } catch (e) {
          notes.push(`${what}: ${e.message}`);
        }
      };
      if (isPr && want.checks) await attempt("check output", async () => {
        parts.checks = toTextFromChecks((await checks(input)).checks);
      });
      if (want.body) parts.body = item.body.trim();
      if (isPr && want.diff) await attempt("diff", async () => {
        parts.diff = await self.diff(input);
      });
      if (want.comments) {
        const conversation = comments.map((x) => `${x.author || "unknown"}: ${x.body.trim()}`).join("\n\n");
        let inline = "";
        if (isPr) await attempt("review comments", async () => {
          inline = fromRawReviewCommentsToText((await pages(c, `${base(r)}/pulls/${r.number}/comments`, {}, MAX_COMMENT_PAGES, (d) => Array.isArray(d) ? d : [])).all);
        });
        parts.comments = [inline, conversation].filter(Boolean).join("\n\n");
      }
      return { item, branch: pr?.branch, parts, notes };
    },
    /** The unified diff of a PR as text, cut at a size an agent can read. */
    async diff(input) {
      const c = await conn();
      const r = refOf(input);
      const text = await repo.text(c, `${base(r)}/pulls/${r.number}`, {}, "application/vnd.github.diff");
      return text.length > MAX_DIFF ? `${text.slice(0, MAX_DIFF)}
\u2026 (diff truncated at ${MAX_DIFF} characters)` : text;
    },
    /** A real test of the picked method: one authenticated call to the API. Never throws. */
    async checkAuth(method) {
      let baseUrl;
      try {
        baseUrl = toBaseUrlFromInput(getSettings().baseUrl);
      } catch (e) {
        return { state: "error", title: e.message, reason: "not-configured" };
      }
      const host = toWebHostFromBase(baseUrl);
      const token = method === "key" ? String(getSettings().token ?? "").trim() || void 0 : await cliToken(host);
      if (!token) {
        return method === "key" ? { state: "off", title: "No token set", detail: NO_KEY, host, reason: "not-set" } : { state: "warn", title: "GitHub CLI not signed in", detail: NO_CLI, host, reason: "not-signed-in" };
      }
      try {
        await repo.json({ baseUrl, token }, "/rate_limit");
      } catch (e) {
        const message = e.message;
        return { state: "error", title: /rejected the token/.test(message) ? "GitHub rejected the credentials" : "GitHub could not be reached", detail: message, host, reason: /rejected the token/.test(message) ? "rejected" : "error" };
      }
      return { state: "ok", title: method === "key" ? "Token accepted" : "Signed in with the GitHub CLI", host, reason: "ok" };
    },
    webHost: () => toWebHostFromBase(toBaseUrlFromInput(getSettings().baseUrl))
  };
  return self;
}

// ../agent-crew-plugin-github-20261128-f64c94/src/repoMatch.ts
import { execFile as execFile2 } from "node:child_process";
import fs from "node:fs";
var readOriginUrl = (dir) => new Promise((resolve) => {
  execFile2("git", ["-C", dir, "remote", "get-url", "origin"], { timeout: 5e3 }, (err, stdout) => resolve(err ? void 0 : stdout.trim() || void 0));
});
async function findLocalRepo(paths, repo, webHost, readOrigin = readOriginUrl, exists = fs.existsSync) {
  const want = repo.toLowerCase();
  const unique = [...new Set(paths.filter((p) => p && exists(p)))];
  const found = await Promise.all(unique.map(async (dir) => {
    const url = await readOrigin(dir);
    const remote = url ? toRemoteFromUrl(url) : void 0;
    return remote && remote.repo === want && remote.host === webHost ? dir : void 0;
  }));
  const matches = found.filter((d) => !!d);
  return { repoPath: matches.length === 1 ? matches[0] : void 0, matches: matches.length };
}

// ../agent-crew-plugin-github-20261128-f64c94/src/server.ts
var toTypeFromInput = (v) => v === "issue" || v === "pr" ? v : "all";
var toQueryString = (v) => v === void 0 || v === null || v === "" ? void 0 : String(v);
var activeMethod = () => void 0;
var activeSettings = () => ({});
var ACTIVE_RUN = /* @__PURE__ */ new Set(["running", "awaiting_approval", "needs_attention", "waiting_input"]);
var TASK_KINDS = ["fix_checks", "address_review", "review", "continue", "new", "issue"];
var REF_LABEL = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+#\d+$/;
var toLinkFromRun = (r) => ({ id: r.id, title: r.title, status: r.status, active: ACTIVE_RUN.has(r.status) });
var better = (a, b) => a?.active && !b.active ? a : b;
var toBodyFromInput = (v) => {
  const b = typeof v === "object" && v !== null ? v : {};
  const kind2 = TASK_KINDS.find((k) => k === b.kind);
  if (!kind2) throw new Error("Unknown task kind");
  const c = typeof b.context === "object" && b.context !== null ? b.context : {};
  const flag = (x) => x === true;
  const context = { checks: flag(c.checks), body: flag(c.body), diff: flag(c.diff), comments: flag(c.comments) };
  const afterFinish = b.afterFinish === "push" ? "push" : "local";
  return { ref: String(b.ref ?? ""), kind: kind2, context, afterFinish };
};
var createPlugin = (cliToken) => {
  let service;
  return definePlugin({
    setup(ctx) {
      activeMethod = () => ctx.auth.method();
      activeSettings = () => ctx.settings.get();
      const github = createGithubService(githubRepository, () => ctx.settings.get(), Date.now, cliToken, activeMethod);
      service = github;
      ctx.router.get("/status", () => github.status()).post("/refresh", async () => {
        await github.refresh();
        return { ok: true };
      }).get("/items", (req) => github.list({
        repo: toQueryString(req.query.get("repo")),
        type: toTypeFromInput(req.query.get("type")),
        q: toQueryString(req.query.get("q")),
        page: Number(req.query.get("page")) || 1
      })).get("/item", (req) => github.item(req.query.get("ref"))).get("/item/files", (req) => github.files(req.query.get("ref"))).get("/item/checks", (req) => github.checks(req.query.get("ref"))).get("/prs", async (req) => {
        const r = await github.prs(String(req.query.get("refs") ?? "").split(",").filter(Boolean));
        const runs = ctx.runs.list();
        for (const [ref, s] of Object.entries(r.prs)) {
          if ("error" in s) continue;
          const mine = s;
          let link;
          for (const run2 of runs) {
            const [repoName, num2] = ref.toLowerCase().split("#");
            const byUrl = !!run2.prUrl && run2.prUrl.toLowerCase().includes(`/${repoName}/pull/${num2}`);
            if (byUrl || !!mine.branch && run2.branch === mine.branch) link = better(link, toLinkFromRun(run2));
          }
          if (link) mine.task = link;
        }
        return r;
      }).get("/runs", () => {
        const byRef = {};
        for (const run2 of ctx.runs.list()) {
          for (const l of run2.links ?? []) if (REF_LABEL.test(l.label)) byRef[l.label] = better(byRef[l.label], toLinkFromRun(run2));
        }
        return { byRef };
      }).post("/task", async (req) => {
        const t = toBodyFromInput(req.body);
        if (t.kind === "issue") {
          const { item } = await github.item(t.ref);
          const match2 = await findLocalRepo(ctx.runs.list().map((r) => r.repoPath), item.repo, github.webHost());
          return { repo: item.repo, localMatches: match2.matches, draft: { ...toDraftFromItem(item), ...match2.repoPath ? { repoPath: match2.repoPath } : {} } };
        }
        const c = await github.taskContext(t.ref, t.kind, t.context ?? {});
        const match = await findLocalRepo(ctx.runs.list().map((r) => r.repoPath), c.item.repo, github.webHost());
        const draft = toDraftFromTask(c.item, t.kind, c.branch, c.parts);
        const onBranch = !!draft.branch;
        return {
          repo: c.item.repo,
          localMatches: match.matches,
          note: c.notes.length ? c.notes.join("; ") : void 0,
          draft: { ...draft, ...match.repoPath ? { repoPath: match.repoPath } : {}, ...onBranch ? { afterFinish: t.afterFinish } : {} }
        };
      }).get("/match", async (req) => {
        const repo = toRepoFromInput(req.query.get("repo"));
        if (!repo) throw new Error("Not a repository (owner/repo)");
        return findLocalRepo(ctx.runs.list().map((r) => r.repoPath), repo, github.webHost());
      });
      ctx.agentTools.add(
        {
          name: "search",
          description: "Search open GitHub issues and pull requests. Use it to find tickets or PRs related to the task. Searches the repositories and organizations of the plugin settings (everything the sign-in can access when both are empty) unless you pass repo.",
          input: {
            query: { type: "string", description: "Words to look for; empty lists the most recently updated", optional: true },
            repo: { type: "string", description: "owner/repo to search instead", optional: true },
            type: { type: "string", description: "issue, pr or all (default all)", optional: true, enum: ["all", "issue", "pr"] }
          },
          handler: async (args) => {
            const r = await github.list({ repo: toQueryString(args.repo), type: toTypeFromInput(args.type), q: toQueryString(args.query) }, true);
            const lines = r.items.map(toLineFromItem);
            if (r.errors.length) lines.push("", ...r.errors.map((e) => `Could not read ${e.repo}: ${e.message}`));
            if (r.notes.length) lines.push("", ...r.notes);
            if (r.nextPage) lines.push("", "There are more results; narrow the query.");
            return lines.length ? lines.join("\n") : "No open issues or pull requests found.";
          }
        },
        {
          name: "get_item",
          description: "Read one GitHub issue or pull request with its description and comments. Use it when the task mentions an issue or PR such as acme/web#12 or a GitHub link.",
          input: { ref: { type: "string", description: "owner/repo#number, or the issue / pull request URL" } },
          handler: async (args) => {
            const r = await github.item(args.ref);
            const note = r.commentsError ? `Comments could not be loaded: ${r.commentsError}` : r.commentsTruncated ? "More comments exist than are shown" : void 0;
            return toTextFromItem(r.item, r.comments, note);
          }
        },
        {
          name: "get_pr_diff",
          description: "Read the unified diff of a GitHub pull request. Use it to review a PR or to see exactly what it changes.",
          input: { ref: { type: "string", description: "owner/repo#number, or the pull request URL" } },
          handler: async (args) => github.diff(args.ref)
        }
      );
    },
    async checkAuth(method) {
      if (method.kind !== "key" && method.kind !== "cli") return { state: "off", title: "Not supported", reason: "not-configured" };
      return createGithubService(githubRepository, activeSettings, Date.now, cliToken, () => method.kind).checkAuth(method.kind);
    },
    async settingOptions(key) {
      if (!service) throw new Error("The GitHub plugin is not running");
      return service.settingOptions(key);
    },
    async validateSettings(values) {
      toBaseUrlFromInput(values.baseUrl);
      toReposFromSetting(values.repos);
      toOrgsFromSetting(values.organizations);
      const baseUrl = toBaseUrlFromInput(values.baseUrl);
      const token = String(values.token ?? "").trim() || (activeMethod() === "cli" || activeMethod() === void 0 ? await cliToken(toWebHostFromBase(baseUrl)) : void 0);
      if (!token) return;
      try {
        await githubRepository.json({ baseUrl, token }, "/rate_limit");
      } catch (e) {
        throw new Error(`GitHub: ${e.message}`);
      }
    }
  });
};
var server_default = createPlugin(ghCliToken);
export {
  createPlugin,
  server_default as default
};
