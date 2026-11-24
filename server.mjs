import { createRequire as __createRequire } from 'node:module';
const require = __createRequire(import.meta.url);

// plugin-sdk/index.ts
var definePlugin = (definition) => definition;

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/github.mappers.ts
var DEFAULT_BASE_URL = "https://api.github.com";
var MAX_QUERY = 200;
var MAX_PATCH = 2e4;
var MAX_COMMENT_TEXT = 4e3;
var MAX_AGENT_TEXT = 4e4;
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
    return { name: str(c.name), status: str(c.status), conclusion: str(c.conclusion) || null, url: toSafeUrl(c.html_url) };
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
var clip = (s, n) => s.length > n ? `${s.slice(0, n)}
\u2026 (truncated)` : s;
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

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/github.cli.ts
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
var ghCliToken = async (host) => {
  const hit = cache.get(host);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.token;
  const token = await run(host);
  cache.set(host, { at: Date.now(), token });
  return token;
};

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/github.repository.ts
var TIMEOUT_MS2 = 2e4;
var SEG = "[A-Za-z0-9_.-]+";
var ALLOWED = [
  new RegExp(`^/repos/${SEG}/${SEG}/issues$`),
  new RegExp(`^/repos/${SEG}/${SEG}/issues/\\d+$`),
  new RegExp(`^/repos/${SEG}/${SEG}/issues/\\d+/comments$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+$`),
  new RegExp(`^/repos/${SEG}/${SEG}/pulls/\\d+/files$`),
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
async function get(conn, path, query, accept) {
  if (!ALLOWED.some((re) => re.test(path))) throw new Error(`Refusing to request ${path}`);
  const url = new URL(`${conn.baseUrl}${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  let res;
  try {
    res = await globalThis.fetch(url, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS2),
      headers: { Authorization: `Bearer ${conn.token}`, Accept: accept, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "agent-crew-github-plugin" }
    });
  } catch (e) {
    const timedOut = e.name === "TimeoutError" || e.name === "AbortError";
    throw new Error(redact(timedOut ? `GitHub did not answer within ${TIMEOUT_MS2 / 1e3} seconds` : `Could not reach GitHub at ${url.host}: ${e.message}`, conn.token));
  }
  if (res.ok) return res;
  let message = "";
  try {
    message = String((await res.json()).message ?? "");
  } catch {
  }
  throw new Error(redact(toErrorFromResponse(res.status, res.headers, message).message, conn.token));
}
var githubRepository = {
  async json(conn, path, query = {}) {
    const res = await get(conn, path, query, "application/vnd.github+json");
    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error("Unexpected response from GitHub (not JSON). Is the API base URL right?");
    }
    return { data, nextPage: toNextPageFromLink(res.headers.get("link")) };
  },
  async text(conn, path, query, accept) {
    return (await get(conn, path, query, accept)).text();
  }
};

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/github.service.ts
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
function createGithubService(repo, getSettings, now = Date.now, cliToken = async () => void 0, getMethod = () => void 0) {
  const ciCache = /* @__PURE__ */ new Map();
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
  const listOne = async (c, repoName, o) => {
    const query = { per_page: PAGE_SIZE, page: o.page };
    if (o.q) {
      const kind2 = o.type === "pr" ? " is:pr" : o.type === "issue" ? " is:issue" : "";
      const res2 = await repo.json(c, "/search/issues", { ...query, q: `${o.q} repo:${repoName} is:open${kind2}`, sort: "updated", order: "desc" });
      return { items: fromRawSearchToItems(res2.data, repoName), next: !!res2.nextPage };
    }
    const res = o.type === "pr" ? await repo.json(c, `/repos/${repoName}/pulls`, { ...query, state: "open", sort: "updated", direction: "desc" }) : await repo.json(c, `/repos/${repoName}/issues`, { ...query, state: "open", sort: "updated", direction: "desc" });
    const items = fromRawListToItems(res.data, repoName);
    return { items: o.type === "issue" ? items.filter((i) => i.type === "issue") : items, next: !!res.nextPage };
  };
  const checks = async (input) => {
    const c = await conn();
    const r = refOf(input);
    const key = `${c.baseUrl}|${toStringFromRef(r).toLowerCase()}`;
    const hit = ciCache.get(key);
    if (hit && now() - hit.at < CI_TTL_MS) return hit.value;
    const head = fromRawPullToHead((await repo.json(c, `${base(r)}/pulls/${r.number}`)).data);
    const runs = await pages(c, `${base(r)}/commits/${head.sha}/check-runs`, {}, MAX_CHECK_PAGES, fromRawChecksToChecks);
    const value = { ci: toCiFromChecks(runs.all), checks: runs.all, draft: head.draft, truncated: runs.truncated };
    if (ciCache.size >= CI_CACHE_MAX) ciCache.clear();
    ciCache.set(key, { at: now(), value });
    return value;
  };
  return {
    /** Never throws: a problem with the setup is reported in `error` so the tab can explain it. */
    async status() {
      let repos = [];
      try {
        repos = configuredRepos();
        toBaseUrlFromInput(getSettings().baseUrl);
      } catch (e) {
        return { configured: false, error: e.message, repos: [] };
      }
      try {
        await conn();
      } catch (e) {
        return { configured: false, error: e.message, repos };
      }
      return { configured: true, repos };
    },
    /**
     * Open issues and PRs of the configured repositories (or one of them). A repository that fails is reported in
     * `errors`; the others still list. `anyRepo` lets the agent tool search a repository that is not in the settings.
     */
    async list(o = {}, anyRepo = false) {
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
      if (!targets.length) throw new Error("No repositories are set. Add owner/repo values in Settings \u2192 Plugins \u2192 GitHub.");
      const type = o.type ?? "all";
      const page = Math.min(Math.max(Math.trunc(o.page ?? 1) || 1, 1), MAX_LIST_PAGE);
      const q = toSearchTextFromInput(o.q);
      const results = await mapLimit(targets, REPO_CONCURRENCY, async (r) => {
        try {
          return { repo: r, error: void 0, ...await listOne(c, r, { type, q, page }) };
        } catch (e) {
          return { repo: r, items: [], next: false, error: e.message };
        }
      });
      const items = [];
      const errors = [];
      let more = false;
      for (const r of results) {
        if (r.error !== void 0) errors.push({ repo: r.repo, message: r.error });
        else {
          items.push(...r.items);
          more ||= r.next;
        }
      }
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return { items, errors, nextPage: more && page < MAX_LIST_PAGE ? page + 1 : void 0 };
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
}

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/repoMatch.ts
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

// ../../.agent-crew/worktrees/agent-crew-plugin-github-20261124-d5c1e7/src/server.ts
var toTypeFromInput = (v) => v === "issue" || v === "pr" ? v : "all";
var toQueryString = (v) => v === void 0 || v === null || v === "" ? void 0 : String(v);
var activeMethod = () => void 0;
var activeSettings = () => ({});
var createPlugin = (cliToken) => definePlugin({
  setup(ctx) {
    activeMethod = () => ctx.auth.method();
    activeSettings = () => ctx.settings.get();
    const github = createGithubService(githubRepository, () => ctx.settings.get(), Date.now, cliToken, activeMethod);
    ctx.router.get("/status", () => github.status()).get("/items", (req) => github.list({
      repo: toQueryString(req.query.get("repo")),
      type: toTypeFromInput(req.query.get("type")),
      q: toQueryString(req.query.get("q")),
      page: Number(req.query.get("page")) || 1
    })).get("/item", (req) => github.item(req.query.get("ref"))).get("/item/files", (req) => github.files(req.query.get("ref"))).get("/item/checks", (req) => github.checks(req.query.get("ref"))).get("/match", async (req) => {
      const repo = toRepoFromInput(req.query.get("repo"));
      if (!repo) throw new Error("Not a repository (owner/repo)");
      return findLocalRepo(ctx.runs.list().map((r) => r.repoPath), repo, github.webHost());
    });
    ctx.agentTools.add(
      {
        name: "search",
        description: "Search open GitHub issues and pull requests. Use it to find tickets or PRs related to the task. Searches the repositories set in the plugin settings unless you pass repo.",
        input: {
          query: { type: "string", description: "Words to look for; empty lists the most recently updated", optional: true },
          repo: { type: "string", description: "owner/repo to search instead of the configured ones", optional: true },
          type: { type: "string", description: "issue, pr or all (default all)", optional: true, enum: ["all", "issue", "pr"] }
        },
        handler: async (args) => {
          const r = await github.list({ repo: toQueryString(args.repo), type: toTypeFromInput(args.type), q: toQueryString(args.query) }, true);
          const lines = r.items.map(toLineFromItem);
          if (r.errors.length) lines.push("", ...r.errors.map((e) => `Could not read ${e.repo}: ${e.message}`));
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
  async validateSettings(values) {
    toBaseUrlFromInput(values.baseUrl);
    toReposFromSetting(values.repos);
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
var server_default = createPlugin(ghCliToken);
export {
  createPlugin,
  server_default as default
};
