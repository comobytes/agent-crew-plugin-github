import { definePlugin, type PluginDefinition } from '@comobytes/agent-crew-sdk';
import {
  toBaseUrlFromInput, toDraftFromItem, toDraftFromTask, toLineFromItem, toRepoFromInput, toOrgsFromSetting, toReposFromSetting, toTextFromItem, toWebHostFromBase,
} from './github.mappers.js';
import { ghCliToken, type CliToken } from './github.cli.js';
import { githubRepository } from './github.repository.js';
import { createGithubService, type AuthMethod, type GithubService } from './github.service.js';
import type {
  GhAfterFinish, GhFilterType, GhMatchResult, GhPrSummary, GhPrsResult, GhRunsResult, GhTaskContext, GhTaskKind, GhTaskLink, GhTaskRequest, GhTaskResult,
} from './github.types.js';
import { findLocalRepo } from './repoMatch.js';

const toTypeFromInput = (v: unknown): GhFilterType => (v === 'issue' || v === 'pr' ? v : 'all');
const toQueryString = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v));

let activeMethod: AuthMethod = () => undefined;
let activeSettings: () => Record<string, string | number | boolean | undefined> = () => ({});

const ACTIVE_RUN = new Set(['running', 'awaiting_approval', 'needs_attention', 'waiting_input']);
const TASK_KINDS: GhTaskKind[] = ['fix_checks', 'address_review', 'review', 'continue', 'new', 'issue'];
const REF_LABEL = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+#\d+$/;

type RunLike = { id: string; title: string; status: string; branch?: string; prUrl?: string; links: { label: string; url?: string }[] };
const toLinkFromRun = (r: RunLike): GhTaskLink => ({ id: r.id, title: r.title, status: r.status, active: ACTIVE_RUN.has(r.status) });
/** An active task wins over a finished one; among equals the later run in the list. */
const better = (a: GhTaskLink | undefined, b: GhTaskLink): GhTaskLink => (a?.active && !b.active ? a : b);

const toBodyFromInput = (v: unknown): GhTaskRequest => {
  const b = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
  const kind = TASK_KINDS.find((k) => k === b.kind);
  if (!kind) throw new Error('Unknown task kind');
  const c = (typeof b.context === 'object' && b.context !== null ? b.context : {}) as Record<string, unknown>;
  const flag = (x: unknown) => x === true;
  const context: Partial<GhTaskContext> = { checks: flag(c.checks), body: flag(c.body), diff: flag(c.diff), comments: flag(c.comments) };
  const afterFinish: GhAfterFinish = b.afterFinish === 'push' ? 'push' : 'local';
  return { ref: String(b.ref ?? ''), kind, context, afterFinish };
};

/** `settingOptions` fills the multiselect settings. SDK 0.1.4 declares it; it is spelled out here while the plugin builds against 0.1.3. */
type GithubPluginDefinition = PluginDefinition & {
  settingOptions(key: string): Promise<{ options: { value: string }[]; truncated?: boolean }>;
};

export const createPlugin = (cliToken: CliToken): GithubPluginDefinition => {
  let service: GithubService | undefined;
  const definition: GithubPluginDefinition = {
    setup(ctx) {
      activeMethod = () => ctx.auth.method();
      activeSettings = () => ctx.settings.get();
      const github = createGithubService(githubRepository, () => ctx.settings.get(), Date.now, cliToken, activeMethod);
      service = github;

      ctx.router
        .get('/status', () => github.status())
      // Asks nothing of GitHub itself: it makes the following reads check again.
        .post('/refresh', async () => { await github.refresh(); return { ok: true }; })
        .get('/items', (req) => github.list({
          repo: toQueryString(req.query.get('repo')), type: toTypeFromInput(req.query.get('type')),
          q: toQueryString(req.query.get('q')), page: Number(req.query.get('page')) || 1,
        }))
        .get('/item', (req) => github.item(req.query.get('ref')))
        .get('/item/files', (req) => github.files(req.query.get('ref')))
        .get('/item/checks', (req) => github.checks(req.query.get('ref')))
        .get('/prs', async (req): Promise<GhPrsResult> => {
          const r = await github.prs(String(req.query.get('refs') ?? '').split(',').filter(Boolean));
          const runs = ctx.runs.list() as RunLike[];
          for (const [ref, s] of Object.entries(r.prs)) {
            if ('error' in s) continue;
            const mine: GhPrSummary = s;
            let link: GhTaskLink | undefined;
            for (const run of runs) {
              const [repoName, num] = ref.toLowerCase().split('#');
              const byUrl = !!run.prUrl && run.prUrl.toLowerCase().includes(`/${repoName}/pull/${num}`);
              if (byUrl || (!!mine.branch && run.branch === mine.branch)) link = better(link, toLinkFromRun(run));
            }
            if (link) mine.task = link;
          }
          return r;
        })
        .get('/runs', (): GhRunsResult => {
          const byRef: Record<string, GhTaskLink> = {};
          for (const run of ctx.runs.list() as RunLike[]) {
            for (const l of run.links ?? []) if (REF_LABEL.test(l.label)) byRef[l.label] = better(byRef[l.label], toLinkFromRun(run));
          }
          return { byRef };
        })
        .post('/task', async (req): Promise<GhTaskResult> => {
          const t = toBodyFromInput(req.body);
          if (t.kind === 'issue') {
            const { item } = await github.item(t.ref);
            const match = await findLocalRepo(ctx.runs.list().map((r) => r.repoPath), item.repo, github.webHost());
            return { repo: item.repo, localMatches: match.matches, draft: { ...toDraftFromItem(item), ...(match.repoPath ? { repoPath: match.repoPath } : {}) } };
          }
          const c = await github.taskContext(t.ref, t.kind, t.context ?? {});
          const match = await findLocalRepo(ctx.runs.list().map((r) => r.repoPath), c.item.repo, github.webHost());
          const draft = toDraftFromTask(c.item, t.kind, c.branch, c.parts);
          const onBranch = !!draft.branch;
          return {
            repo: c.item.repo, localMatches: match.matches, note: c.notes.length ? c.notes.join('; ') : undefined,
            draft: { ...draft, ...(match.repoPath ? { repoPath: match.repoPath } : {}), ...(onBranch ? { afterFinish: t.afterFinish } : {}) },
          };
        })
        .get('/match', async (req): Promise<GhMatchResult> => {
          const repo = toRepoFromInput(req.query.get('repo'));
          if (!repo) throw new Error('Not a repository (owner/repo)');
          return findLocalRepo(ctx.runs.list().map((r) => r.repoPath), repo, github.webHost());
        });

      ctx.agentTools.add(
        {
          name: 'search',
          description: 'Search open GitHub issues and pull requests. Use it to find tickets or PRs related to the task. Searches the repositories and organizations of the plugin settings (everything the sign-in can access when both are empty) unless you pass repo.',
          input: {
            query: { type: 'string', description: 'Words to look for; empty lists the most recently updated', optional: true },
            repo: { type: 'string', description: 'owner/repo to search instead', optional: true },
            type: { type: 'string', description: 'issue, pr or all (default all)', optional: true, enum: ['all', 'issue', 'pr'] },
          },
          handler: async (args) => {
            const r = await github.list({ repo: toQueryString(args.repo), type: toTypeFromInput(args.type), q: toQueryString(args.query) }, true);
            const lines = r.items.map(toLineFromItem);
            if (r.errors.length) lines.push('', ...r.errors.map((e) => `Could not read ${e.repo}: ${e.message}`));
            if (r.notes.length) lines.push('', ...r.notes);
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

    async settingOptions(key) {
      if (!service) throw new Error('The GitHub plugin is not running');
      return service.settingOptions(key);
    },

    async validateSettings(values) {
      toBaseUrlFromInput(values.baseUrl);
      toReposFromSetting(values.repos);
      toOrgsFromSetting(values.organizations);
      const baseUrl = toBaseUrlFromInput(values.baseUrl);
      const token = String(values.token ?? '').trim() || (activeMethod() === 'cli' || activeMethod() === undefined ? await cliToken(toWebHostFromBase(baseUrl)) : undefined);
      if (!token) return;
      try {
        await githubRepository.json({ baseUrl, token }, '/rate_limit');
      } catch (e) { throw new Error(`GitHub: ${(e as Error).message}`); }
    },
  };
  // `definePlugin` returns its argument; it is typed as the narrower SDK definition.
  return definePlugin(definition) as GithubPluginDefinition;
};

export default createPlugin(ghCliToken);
