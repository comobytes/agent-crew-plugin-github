import { definePlugin } from '@agent-crew/plugin-sdk';
import { toBaseUrlFromInput, toLineFromItem, toRepoFromInput, toReposFromSetting, toTextFromItem, toWebHostFromBase } from './github.mappers.js';
import { ghCliToken, type CliToken } from './github.cli.js';
import { githubRepository } from './github.repository.js';
import { createGithubService, type AuthMethod } from './github.service.js';
import type { GhFilterType, GhMatchResult } from './github.types.js';
import { findLocalRepo } from './repoMatch.js';

const toTypeFromInput = (v: unknown): GhFilterType => (v === 'issue' || v === 'pr' ? v : 'all');
const toQueryString = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v));

let activeMethod: AuthMethod = () => undefined;
let activeSettings: () => Record<string, string | number | boolean | undefined> = () => ({});

export const createPlugin = (cliToken: CliToken) => definePlugin({
  setup(ctx) {
    activeMethod = () => ctx.auth.method();
    activeSettings = () => ctx.settings.get();
    const github = createGithubService(githubRepository, () => ctx.settings.get(), Date.now, cliToken, activeMethod);

    ctx.router
      .get('/status', () => github.status())
      .get('/items', (req) => github.list({
        repo: toQueryString(req.query.get('repo')), type: toTypeFromInput(req.query.get('type')),
        q: toQueryString(req.query.get('q')), page: Number(req.query.get('page')) || 1,
      }))
      .get('/item', (req) => github.item(req.query.get('ref')))
      .get('/item/files', (req) => github.files(req.query.get('ref')))
      .get('/item/checks', (req) => github.checks(req.query.get('ref')))
      .get('/match', async (req): Promise<GhMatchResult> => {
        const repo = toRepoFromInput(req.query.get('repo'));
        if (!repo) throw new Error('Not a repository (owner/repo)');
        return findLocalRepo(ctx.runs.list().map((r) => r.repoPath), repo, github.webHost());
      });

    ctx.agentTools.add(
      {
        name: 'search',
        description: 'Search open GitHub issues and pull requests. Use it to find tickets or PRs related to the task. Searches the repositories set in the plugin settings unless you pass repo.',
        input: {
          query: { type: 'string', description: 'Words to look for; empty lists the most recently updated', optional: true },
          repo: { type: 'string', description: 'owner/repo to search instead of the configured ones', optional: true },
          type: { type: 'string', description: 'issue, pr or all (default all)', optional: true, enum: ['all', 'issue', 'pr'] },
        },
        handler: async (args) => {
          const r = await github.list({ repo: toQueryString(args.repo), type: toTypeFromInput(args.type), q: toQueryString(args.query) }, true);
          const lines = r.items.map(toLineFromItem);
          if (r.errors.length) lines.push('', ...r.errors.map((e) => `Could not read ${e.repo}: ${e.message}`));
          if (r.nextPage) lines.push('', 'There are more results; narrow the query.');
          return lines.length ? lines.join('\n') : 'No open issues or pull requests found.';
        },
      },
      {
        name: 'get_item',
        description: 'Read one GitHub issue or pull request with its description and comments. Use it when the task mentions an issue or PR such as acme/web#12 or a GitHub link.',
        input: { ref: { type: 'string', description: 'owner/repo#number, or the issue / pull request URL' } },
        handler: async (args) => {
          const r = await github.item(args.ref);
          const note = r.commentsError ? `Comments could not be loaded: ${r.commentsError}` : r.commentsTruncated ? 'More comments exist than are shown' : undefined;
          return toTextFromItem(r.item, r.comments, note);
        },
      },
      {
        name: 'get_pr_diff',
        description: 'Read the unified diff of a GitHub pull request. Use it to review a PR or to see exactly what it changes.',
        input: { ref: { type: 'string', description: 'owner/repo#number, or the pull request URL' } },
        handler: async (args) => github.diff(args.ref),
      },
    );
  },

  async checkAuth(method) {
    if (method.kind !== 'key' && method.kind !== 'cli') return { state: 'off', title: 'Not supported', reason: 'not-configured' };
    return createGithubService(githubRepository, activeSettings, Date.now, cliToken, () => method.kind as 'key' | 'cli').checkAuth(method.kind);
  },

  async validateSettings(values) {
    toBaseUrlFromInput(values.baseUrl);
    toReposFromSetting(values.repos);
    const baseUrl = toBaseUrlFromInput(values.baseUrl);
    const token = String(values.token ?? '').trim() || (activeMethod() === 'cli' || activeMethod() === undefined ? await cliToken(toWebHostFromBase(baseUrl)) : undefined);
    if (!token) return;
    try {
      await githubRepository.json({ baseUrl, token }, '/rate_limit');
    } catch (e) { throw new Error(`GitHub: ${(e as Error).message}`); }
  },
});

export default createPlugin(ghCliToken);
