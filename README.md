# GitHub plugin

Browse open GitHub issues and pull requests in Agent Crew, start a task from one, and let agents read them. **Read-only**: the plugin only sends `GET` requests. It never comments, labels, reviews or merges; Agent Crew's own Push / Open PR does that.

## What it adds

- **Tab:** covers everything your sign-in can access, or the organizations and repositories you choose (see [Which repositories](#which-repositories)). It is built around what needs doing. The header shows the account, the API rate limit left (`x-ratelimit-*`) and the synced time. The toolbar has a repo picker (several repos), an **all · PRs · issues** switch with counts, search (`/` focuses it) and the quick filters **involves me** (on by default), **review requested** and **opened by agent-crew**.
  - **Pull requests:** each row shows draft/open state, labels, `branch → base`, checks (`✓ 5/5`, `✕ test failing`, `● running`), review state (approved / changes requested / review required), +/− and files, comments and age. A cyan **⚙ from task** appears when an Agent Crew run opened the PR (matched by PR link or `agent/<slug>` branch).
  - **Issues:** title, labels, number, author, comments and age.
  - **task** on every row. On a PR it is a split button with a ⋮ menu whose first entry follows the PR's state (fix failing checks, address review comments, otherwise review); the menu also has *continue on this branch* and *new task from the PR*. While a task for the item runs, the row shows **● task running**; this is read from the host's runs, so it survives a reload.
- **Detail view:** click a row. The primary button follows the PR state, with a hint line. Tabs: **checks** (status, duration, failing output, details link), **files** (path, +/−, patch), **conversation** and **body**. A section that fails shows its own error; the rest still shows.
- **Task confirm (PR tasks):** the branch (the PR branch, not a new one), *push to the PR* or *keep local*, and the context the agent gets: check output, PR body, diff, comments (conversation and inline review comments). The plugin stays read-only; pushing goes through Agent Crew's Push.
- **New Task:** "Start from a GitHub issue or PR". Pick one, or paste `owner/repo#123` or the issue / PR link. It fills the title, description and link, and looks for a local checkout of the repository among the folders earlier runs used. If exactly one checkout has that repository as its `origin`, its path is sent in the draft as `repoPath`; otherwise the dialog says "No local match for owner/repo. Choose the repository below".
- **Agent tools** (agents must be allowed in Settings → Plugins): `github_search`, `github_get_item` (item with comments) and `github_get_pr_diff`.

## Settings

| Setting | Meaning |
|---------|---------|
| GitHub API base URL | Default `https://api.github.com`. GitHub Enterprise Server: `https://HOSTNAME/api/v3`. Enterprise Cloud with data residency: `https://api.SUBDOMAIN.ghe.com`. HTTPS only (HTTP is allowed for localhost). |
| GitHub token | Optional secret. Leave it empty to use your `gh` CLI login (see below). Stays on the server; the browser only learns whether it is set. |
| Organizations | Optional. Every repository of these organizations. Comma-separated names. |
| Repositories | Optional. `owner/repo`, comma separated. Added to those of the chosen organizations. |

Both are searchable multiselects in Toolkit → integrations → GitHub → settings, filled from your sign-in. Pick from the list, or type a value and press Enter, then **verify & save**. The list needs the plugin to be on. This needs an Agent Crew built with `@comobytes/agent-crew-sdk` 0.1.4 or later; an older one shows comma-separated text boxes.

### Which repositories

The tab, its repository picker, New Task and the agent's `github_search` use the same set. `github_search` can also be given any other repository.

| Settings | Repositories covered | How they are listed |
|---|---|---|
| Both empty | Everything the sign-in can access: owned, collaborator and organization repositories (`GET /user/repos`) | Searched together |
| Organizations (and optionally Repositories) | The organizations' repositories plus the named ones, without duplicates | Searched together |
| Repositories only | Exactly these | One request per repository |

- **Searched together:** one search covers up to 30 `user:`, `org:` or `repo:` filters. Your own account and your organizations take one filter each. Repositories others shared with you are named one by one, and only when they have something open (known from the repository list, so up to 10 minutes old).
- **Limits, shown in the tab when they apply:** 1,000 repositories per list (most recently pushed first), 6 searches per page (180 filters), and GitHub's 1,000 results per search. A page holds up to 50 items per search; **load more** reads the next one. Filters such as *involves me* apply to what is loaded. Search allows about 30 requests a minute.
- An organization that cannot be read shows its own warning; the others still load.
- PR details (branch, checks, review) are read for the rows the filters show, or for all loaded PRs while *opened by agent-crew* is on.

### Caching

Everything is kept in memory only, limited in size, and separate for each token and API base URL. Failed requests are not cached.

| What | Reused for |
|---|---|
| Item lists and searches | 60 seconds |
| Repository and organization lookups, account | 10 minutes |
| PR row summaries and checks | 60 seconds |

After that, lists and lookups are rechecked with `If-None-Match`; a `304` does not count against GitHub's primary rate limit. **resync** in the tab rechecks everything at once. *Synced* is when GitHub last confirmed the list, not when it was read from the cache. Changed settings apply on the next read. After `gh auth switch`, press **resync** or wait 30 seconds.

### Authenticate with the GitHub CLI (no token to paste)

Install the [GitHub CLI](https://cli.github.com) and run `gh auth login`. With the token setting empty, the plugin runs `gh auth token --hostname <host>` (host taken from the API base URL, so GitHub Enterprise works after `gh auth login --hostname HOST`) and uses that token for its read-only requests. The token is never stored by the plugin and is re-read every 30 seconds, so `gh auth login` or `gh auth refresh` applies without a restart. Which one is used follows the sign-in method picked on the Integrations page (token or GitHub CLI; the token comes first by default). **test** there calls the API with the picked method. The login needs the `repo` scope, which `gh auth login` grants by default.

### Token permissions

A fine-grained token with read access to **Issues**, **Pull requests**, **Contents** and **Checks** is enough (Metadata is added automatically). Fine-grained tokens cover one owner: for repositories of several owners use a classic token with the `repo` scope. Repositories the token cannot see answer "not found".

Organizations: some tokens cannot list your organizations, or only some of them (a classic token needs `read:org`). Suggestions then come from the owners of your repositories, and you can type any name. An organization with SAML single sign-on may require authorizing the token for it; until then its repositories can be missing without an error when both settings are empty.

## Limits
- The review state is derived from the PR's reviews (latest decision per reviewer). GitHub's own `reviewDecision` also depends on branch protection, which a read-only token cannot see.
- *Involves me* uses author, assignee and requested reviewer. Mentions and comments are not seen by the list endpoints.
- The not-set-up screen lists what to fill in, but settings are saved in Settings → Plugins → GitHub; a plugin cannot write them.

- Search (a text query) uses GitHub's search API: about 30 requests a minute, at most 1,000 results.
- CI uses check runs. Legacy commit statuses are not included, so such a PR may show "No checks".
- Comments are the conversation comments; inline review comments are not shown. Lists are capped (500 comments, 500 files) and say when they are cut. Diffs for agents are cut at 200,000 characters.
- Rate limits, a rejected token and a missing or inaccessible repository show a clear message in the tab. A repository that fails does not hide the others.
- Not included: writing to GitHub, webhooks, GitHub Actions logs.

## Develop

Written in TypeScript against [`@comobytes/agent-crew-sdk`](https://www.npmjs.com/package/@comobytes/agent-crew-sdk); no Agent Crew checkout is needed. The version is pinned exactly, because before 1.0 any release, patches included, may break plugins. After `npm install`:

```bash
npm run build         # or npm run watch: bundles src/server.ts into server.mjs and src/web.tsx into web.js
npm test              # node:test via tsx
npm run typecheck
npm ci --prefix tools/lint   # once: the lint tools have their own package (typescript-eslint needs TypeScript 6)
npm run lint          # the Agent Crew app's ESLint rules, copied into tools/lint
```

**`server.mjs` and `web.js` are committed**, because Install from Git needs them. Rebuild and commit them after every source change.

## Installing from Git

Agent Crew's Install from Git clones a repository and needs `plugin.json` and the bundles at its **root**. This folder is its own git repository with the plugin at the root, so push it as is:

```bash
git push origin main
```

Then Settings → Plugins → **Install from Git** → the repository URL (branch `main`). The plugin starts disabled; turn it on. If `gh auth login` is done there is nothing else to fill in; otherwise add a token. Push again after each release; **Update** in Agent Crew pulls it. If this folder ever becomes a subfolder of a larger repository, publish it with `git subtree split --prefix=<folder> -b plugin/github` instead.

## Host follow-up

Starting a task on an existing PR branch needs the host, and SDK 0.1.3 has no way to ask for it: its task is `{ title, problem, link }`. **task** always opens New Task through `ctx.newTask`, so you review the text before an agent reads it. The plugin does not use `ctx.startTask`, which starts without a review. The draft also carries `repoPath`, `branch`, `existingBranch` and `afterFinish`; a host that does not know these fields ignores them, so the problem text names the branch, the confirm step says so, and you choose the repository if it is not filled in. `ctx.openRun(id)`, also outside the SDK, is used for the "from task" and "task running" links when present; without it they are labels. The ⋮ menu's "or run a skill" is not offered because plugins cannot list skills.
