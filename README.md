# GitHub plugin

Browse open GitHub issues and pull requests in Agent Crew, start a task from one, and let agents read them. **Read-only**: the plugin only sends `GET` requests. It never comments, labels, reviews or merges; Agent Crew's own Push / Open PR does that.

## What it adds

- **Tab:** open issues and PRs of your repositories with title, `owner/repo#n`, author, labels, state (including draft), CI status for PRs and a link to GitHub. Filter by repository, type (issue or PR) and search text. **Load more** pages through long lists.
- **Detail view:** click a row for the description and comments. A PR also shows the changed files (with patches) and its check runs. A section that fails shows its own error; the rest still shows.
- **New Task:** "Start from a GitHub issue or PR". Pick one, or paste `owner/repo#123` or the issue / PR link. It fills the title, description and link, and looks for a local checkout of the repository among the folders earlier runs used. If exactly one checkout has that repository as its `origin`, its path is sent in the draft as `repoPath`; otherwise the dialog says "No local match for owner/repo. Choose the repository below".
- **Agent tools** (agents must be allowed in Settings → Plugins): `github_search`, `github_get_item` (item with comments) and `github_get_pr_diff`.

## Settings

| Setting | Meaning |
|---------|---------|
| GitHub API base URL | Default `https://api.github.com`. GitHub Enterprise Server: `https://HOSTNAME/api/v3`. Enterprise Cloud with data residency: `https://api.SUBDOMAIN.ghe.com`. HTTPS only (HTTP is allowed for localhost). |
| GitHub token | Secret. Stays on the server; the browser only learns whether it is set. |
| Repositories | Comma-separated `owner/repo` list shown in the tab. Optional; without it the tab is empty but New Task and the agent tools still work with a pasted ref. |

### Token permissions

A fine-grained token with read access to **Issues**, **Pull requests**, **Contents** and **Checks** is enough (Metadata is added automatically). Fine-grained tokens cover one owner: for repositories of several owners use a classic token with the `repo` scope. Repositories the token cannot see answer "not found".

## Limits

- Search (a text query) uses GitHub's search API: about 30 requests a minute, at most 1,000 results.
- CI uses check runs. Legacy commit statuses are not included, so such a PR may show "No checks".
- Comments are the conversation comments; inline review comments are not shown. Lists are capped (500 comments, 500 files) and say when they are cut. Diffs for agents are cut at 200,000 characters.
- Rate limits, a rejected token and a missing or inaccessible repository show a clear message in the tab. A repository that fails does not hide the others.
- Not included: writing to GitHub, webhooks, GitHub Actions logs.

## Develop

```bash
cd github
npm test              # node:test with the host's tsx (AGENT_CREW_DIR, default ~/Desktop/agent-crew)
npm run typecheck
npm run plugin:build -- <path to this folder>   # run in the Agent Crew checkout; writes server.mjs and web.js
```

`tsconfig.json` maps the SDK imports to a local Agent Crew checkout, like the other plugins here. Unlike them, **`server.mjs` and `web.js` are committed**, because Install from Git needs them. Rebuild and commit them after every source change.

## Installing from Git

Agent Crew's Install from Git clones a repository and needs `plugin.json` and the bundles at its **root**. This plugin lives in the `github/` folder of the plugins repository, so publish it as its own branch whose root is the plugin:

```bash
git subtree split --prefix=github -b plugin/github
git push origin plugin/github          # or push the branch to a repository of its own
```

Then Settings → Plugins → **Install from Git** → the repository URL with branch `plugin/github`. The plugin starts disabled; turn it on and fill in the token. Re-run the split and push after each release; **Update** in Agent Crew pulls it.

## Host follow-up

Automatic repository selection needs Agent Crew's `NewTaskDraft` to accept `repoPath` and its New Task dialog to apply it. Until then the plugin still sends it (a host that does not know the field ignores it) and the user chooses the repository.
