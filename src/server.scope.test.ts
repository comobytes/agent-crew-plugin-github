import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import type { GhListResult, GhStatus } from './github.types.js';
import { setupPlugin, stubGithub, type Call, type Reply } from './server.testutil.js';

const plugin = (await import('./server.js')).createPlugin(async () => undefined);

const realFetch = globalThis.fetch;
const realNow = Date.now;
afterEach(() => { globalThis.fetch = realFetch; Date.now = realNow; });

/** The cache reads the clock the plugin was set up with, so it is replaced before `setupPlugin`. */
const clock = () => { const c = { at: 1_000_000 }; Date.now = () => c.at; return c; };

const TOKEN = 'ghp_first';
const repoInfo = (name: string, open = 1, ownerType = 'User') => ({ full_name: name, owner: { login: name.split('/')[0], type: ownerType }, open_issues_count: open });
const found = (repo: string, n: number) => ({
  number: n, title: `${repo} ${n}`, user: { login: 'ann' }, state: 'open', html_url: `https://github.com/${repo}/issues/${n}`,
  updated_at: `2026-01-0${n}T00:00:00Z`, repository_url: `https://api.github.com/repos/${repo}`,
});
const search = (...items: object[]) => ({ body: { total_count: items.length, incomplete_results: false, items } });

const everything = [repoInfo('me/app'), repoInfo('me/idle', 0), repoInfo('team/api', 2, 'Organization'), repoInfo('friend/lib'), repoInfo('friend/quiet', 0)];
const world = (path: string): Reply | undefined => {
  if (path === '/user') return { body: { login: 'me' } };
  if (path === '/user/repos') return { body: everything };
  if (path === '/user/orgs') return { body: [{ login: 'team' }] };
  if (path === '/search/issues') return search(found('me/app', 1), found('team/api', 3), found('friend/lib', 2), found('team/hidden', 4));
  if (path === '/orgs/team/repos') return { body: [repoInfo('team/api', 2, 'Organization'), repoInfo('team/web', 0, 'Organization')] };
};

const paths = (calls: Call[]) => calls.map((c) => c.path).sort();
const queries = (calls: Call[]) => calls.filter((c) => c.path === '/search/issues').map((c) => c.url.searchParams.get('q'));

test('with both settings empty the tab covers every accessible repository, in one search', async () => {
  const calls = stubGithub(world);
  const { call } = setupPlugin(plugin, { token: TOKEN });
  const s = (await call('GET /status')) as GhStatus;
  assert.deepEqual([s.configured, s.explicit, s.repos], [true, false, everything.map((r) => r.full_name)]);
  const r = (await call('GET /items')) as GhListResult;
  assert.deepEqual(queries(calls), ['user:me org:team repo:friend/lib is:open']);
  assert.deepEqual(r.items.map((i) => i.ref), ['team/api#3', 'friend/lib#2', 'me/app#1'], 'a result outside the accessible repositories is dropped');
  assert.deepEqual([r.errors, r.notes], [[], []]);
});

test('when organizations cannot be listed, their repositories are searched by name', async () => {
  const calls = stubGithub((path) => (path === '/user/orgs' ? { status: 403 } : world(path)));
  await setupPlugin(plugin, { token: TOKEN }).call('GET /items');
  assert.deepEqual(queries(calls), ['user:me repo:team/api repo:friend/lib is:open']);
});

test('with only an organization set, only its repositories appear, and no other lookup is needed', async () => {
  const calls = stubGithub(world);
  const { call } = setupPlugin(plugin, { token: TOKEN, organizations: 'team' });
  assert.deepEqual(((await call('GET /status')) as GhStatus).repos, ['team/api', 'team/web']);
  const r = (await call('GET /items', 'type=pr')) as GhListResult;
  assert.deepEqual(queries(calls), ['org:team is:open is:pr']);
  assert.deepEqual(r.items.map((i) => i.ref), ['team/api#3']);
  assert.ok(!calls.some((c) => c.path === '/user/repos'));
});

test('organizations and repositories combine without duplicates, and one organization that fails reports itself', async () => {
  const calls = stubGithub(world);
  const { call } = setupPlugin(plugin, { token: TOKEN, organizations: 'team, gone', repos: 'Team/API, me/app' });
  assert.deepEqual(((await call('GET /status')) as GhStatus).repos, ['team/api', 'me/app', 'team/web'], 'one entry, spelled as GitHub spells it');
  const r = (await call('GET /items')) as GhListResult;
  assert.deepEqual(queries(calls), ['org:team repo:me/app is:open']);
  assert.deepEqual(r.items.map((i) => i.ref), ['team/api#3', 'me/app#1']);
  assert.deepEqual(r.errors.map((e) => e.repo), ['gone']);
  assert.match(r.errors[0].message, /organization does not exist, or the token cannot see it/);
});

test('with only repositories set they are listed one by one, without lookups', async () => {
  const calls = stubGithub((path) => (path.endsWith('/issues') ? { body: [] } : undefined));
  await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web, acme/api' }).call('GET /items');
  assert.deepEqual(paths(calls), ['/repos/acme/api/issues', '/repos/acme/web/issues']);
});

test('a picked repository is searched alone, and one outside the scope is refused except for the agent tool', async () => {
  const calls = stubGithub((path) => (path === '/repos/other/lib/issues' ? { body: [] } : world(path)));
  const { call, tools } = setupPlugin(plugin, { token: TOKEN });
  const r = (await call('GET /items', 'repo=me/app')) as GhListResult;
  assert.deepEqual(queries(calls), ['repo:me/app is:open']);
  assert.deepEqual(r.items.map((i) => i.ref), ['me/app#1']);
  await assert.rejects(async () => call('GET /items', 'repo=other/lib'), /not in the repository list/);
  await tools.search.handler({ repo: 'other/lib' });
  assert.equal(calls.at(-1)?.path, '/repos/other/lib/issues');
});

test('the agent search covers the same repositories as the tab', async () => {
  const calls = stubGithub(world);
  const text = await setupPlugin(plugin, { token: TOKEN }).tools.search.handler({ query: 'crash user:someone' });
  assert.deepEqual(queries(calls), ['crash user:me org:team repo:friend/lib is:open']);
  assert.ok(!text.includes('team/hidden'));
});

test('hundreds of repositories shared by others are searched in batches, with a limit that is reported', async () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => repoInfo(`o${i}/r`));
  const run = async (n: number) => {
    const calls = stubGithub((path, url) => {
      if (path === '/user/repos') {
        const page = Number(url.searchParams.get('page'));
        const slice = many(n).slice((page - 1) * 100, page * 100);
        return { body: slice, ...(page * 100 < n ? { headers: { link: `<https://api.github.com/user/repos?page=${page + 1}>; rel="next"` } } : {}) };
      }
      if (path === '/search/issues') return search();
      return world(path);
    });
    const r = (await setupPlugin(plugin, { token: TOKEN }).call('GET /items')) as GhListResult;
    return { r, searches: queries(calls) };
  };
  const some = await run(150);
  assert.deepEqual([some.searches.length, some.r.notes], [5, []]);
  const lots = await run(1_100);
  assert.equal(lots.searches.length, 6);
  assert.match(lots.r.notes.join(' '), /Only the 1,000 most recently pushed repositories are listed.*Too many repositories/);
});

test('results beyond what search returns are reported, and failing searches fail the list', async () => {
  stubGithub((path) => (path === '/search/issues' ? { body: { total_count: 4_000, incomplete_results: true, items: [] } } : world(path)));
  const r = (await setupPlugin(plugin, { token: TOKEN }).call('GET /items')) as GhListResult;
  assert.match(r.notes.join(' '), /at most 1,000 results.*incomplete/);
  stubGithub((path) => (path === '/search/issues' ? { status: 403, body: { message: 'API rate limit exceeded' } } : world(path)));
  await assert.rejects(async () => setupPlugin(plugin, { token: TOKEN }).call('GET /items'), /rate limit/);
});

test('empty settings with a rejected token are still set up, and the list says what is wrong', async () => {
  stubGithub(() => ({ status: 401, body: { message: 'Bad credentials' } }));
  const { call } = setupPlugin(plugin, { token: TOKEN });
  assert.equal(((await call('GET /status')) as GhStatus).configured, true);
  await assert.rejects(async () => call('GET /items'), /rejected the token/);
});

test('before expiry, reopening and reapplying a filter ask GitHub nothing', async () => {
  const time = clock();
  const calls = stubGithub(world);
  const { call } = setupPlugin(plugin, { token: TOKEN });
  const open = async () => { await call('GET /status'); await call('GET /items'); await call('GET /items', 'repo=me/app'); };
  await open();
  const before = calls.length;
  time.at += 59_000;
  await open();
  assert.equal(calls.length, before);
  time.at += 2_000;
  await open();
  assert.deepEqual(calls.slice(before).map((c) => c.path), ['/search/issues', '/search/issues'], 'lists expire after a minute, lookups later');
  time.at += 10 * 60_000;
  const later = calls.length;
  await call('GET /status');
  assert.deepEqual(paths(calls.slice(later)), ['/user', '/user/orgs', '/user/repos']);
});

test('an expired answer is rechecked with its ETag; a 304 keeps the data and the next page, and updates the synced time', async () => {
  const time = clock();
  const calls = stubGithub(() => ({ body: [found('acme/web', 1)], headers: { etag: 'W/"v1"', link: '<https://api.github.com/x?page=2>; rel="next"' } }));
  const { call } = setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' });
  const first = (await call('GET /items')) as GhListResult;
  time.at += 30_000;
  assert.equal(((await call('GET /items')) as GhListResult).syncedAt, first.syncedAt, 'a cached read is not a new sync');
  time.at += 40_000;
  const rechecks = stubGithub(() => ({ status: 304 }));
  const second = (await call('GET /items')) as GhListResult;
  assert.equal(rechecks[0].headers['If-None-Match'], 'W/"v1"');
  assert.equal(calls[0].headers['If-None-Match'], undefined);
  assert.deepEqual([second.items, second.nextPage, second.syncedAt], [first.items, 2, time.at]);
});

test('manual refresh rechecks before expiry and shows the latest data', async () => {
  let n = 1;
  const calls = stubGithub(() => ({ body: [found('acme/web', n)], headers: { etag: `"${n}"` } }));
  const { call, post } = setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' });
  await call('GET /items');
  n = 2;
  assert.deepEqual(((await call('GET /items')) as GhListResult).items.map((i) => i.number), [1]);
  await post('POST /refresh', {});
  assert.deepEqual(((await call('GET /items')) as GhListResult).items.map((i) => i.number), [2]);
  assert.equal(calls.at(-1)?.headers['If-None-Match'], '"1"');
});

test('another token or API address never sees what was cached before, including PRs, checks and the account', async () => {
  const sha = 'a'.repeat(40);
  const settings: Record<string, string> = { token: TOKEN, repos: 'acme/web' };
  const calls = stubGithub((path) => {
    if (path.endsWith('/user')) return { body: { login: 'me' } };
    if (path.endsWith('/issues')) return { body: [] };
    if (path.endsWith('/pulls/5')) return { body: { head: { sha, ref: 'b' } } };
    if (path.endsWith('/check-runs')) return { body: { check_runs: [] } };
    if (path.endsWith('/reviews')) return { body: [] };
  });
  const { call } = setupPlugin(plugin, settings);
  const all = async () => { await call('GET /status'); await call('GET /items'); await call('GET /prs', 'refs=acme/web%235'); await call('GET /item/checks', 'ref=acme/web%235'); };
  await all();
  const first = calls.length;
  await all();
  assert.equal(calls.length, first);
  settings.token = 'ghp_second';
  await all();
  assert.equal(calls.length, first * 2);
  assert.ok(calls.slice(first).every((c) => c.headers.Authorization === 'Bearer ghp_second' && !c.headers['If-None-Match']));
  settings.baseUrl = 'https://ghe.acme.io/api/v3';
  await all();
  assert.equal(calls.length, first * 3);
});

test('switching the sign-in method switches the data', async () => {
  const viaCli = (await import('./server.js')).createPlugin(async () => 'gho_cli');
  let method: 'key' | 'cli' = 'key';
  const calls = stubGithub((path) => (path.endsWith('/issues') ? { body: [] } : undefined));
  const { call } = setupPlugin(viaCli, { token: TOKEN, repos: 'acme/web' }, [], () => method);
  await call('GET /items');
  method = 'cli';
  await call('GET /items');
  assert.deepEqual(calls.map((c) => c.headers.Authorization), [`Bearer ${TOKEN}`, 'Bearer gho_cli']);
});

test('manual refresh asks gh for the token again', async () => {
  const asked: boolean[] = [];
  const viaCli = (await import('./server.js')).createPlugin(async (_host, fresh) => { asked.push(!!fresh); return 'gho_cli'; });
  await setupPlugin(viaCli, {}).post('POST /refresh', {});
  assert.deepEqual(asked, [true]);
});

test('changed settings apply right away', async () => {
  const calls = stubGithub(world);
  const settings: Record<string, string> = { token: TOKEN };
  const { call } = setupPlugin(plugin, settings);
  await call('GET /items');
  settings.organizations = 'team';
  await call('GET /items');
  assert.equal(queries(calls).at(-1), 'org:team is:open');
});

test('a failed answer is not cached', async () => {
  const { call } = setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' });
  stubGithub(() => ({ status: 500 }));
  assert.equal(((await call('GET /items')) as GhListResult).errors.length, 1);
  const calls = stubGithub(() => ({ body: [] }));
  assert.equal(((await call('GET /items')) as GhListResult).errors.length, 0);
  assert.equal(calls.length, 1);
});

test('the settings suggest repositories and organizations; organizations also come from repository owners', async () => {
  const calls = stubGithub(world);
  setupPlugin(plugin, { token: TOKEN });
  assert.deepEqual(await plugin.settingOptions?.('repos'), { options: ['friend/lib', 'friend/quiet', 'me/app', 'me/idle', 'team/api'].map((value) => ({ value })) });
  assert.deepEqual(await plugin.settingOptions?.('organizations'), { options: [{ value: 'team' }] });
  assert.equal(calls.filter((c) => c.path === '/user/repos').length, 1, 'both lists share one lookup');
  assert.ok(calls.every((c) => c.method === 'GET'));
  stubGithub((path) => (path === '/user/orgs' ? { status: 403 } : world(path)));
  setupPlugin(plugin, { token: TOKEN });
  assert.deepEqual(await plugin.settingOptions?.('organizations'), { options: [{ value: 'team' }] });
  stubGithub(() => ({ status: 401, body: { message: 'Bad credentials' } }));
  setupPlugin(plugin, { token: TOKEN });
  await assert.rejects(async () => plugin.settingOptions?.('organizations'), /rejected the token/);
  await assert.rejects(async () => plugin.settingOptions?.('token'), /no choices/);
});

test('an organization name that is not one is refused before any request', async () => {
  const calls = stubGithub(world);
  await assert.rejects(async () => plugin.validateSettings?.({ organizations: 'a/b' }), /not an organization/);
  assert.match(((await setupPlugin(plugin, { token: TOKEN, organizations: '../x' }).call('GET /status')) as GhStatus).error ?? '', /not an organization/);
  assert.equal(calls.length, 0);
});

test('plugin.json offers organizations and repositories as multiselects', async () => {
  const { readFileSync } = await import('node:fs');
  const m = JSON.parse(readFileSync(new URL('../plugin.json', import.meta.url), 'utf8')) as { settings: { key: string; type: string; multiselect?: boolean }[] };
  assert.deepEqual(m.settings.filter((s) => s.multiselect).map((s) => [s.key, s.type]), [['organizations', 'string'], ['repos', 'string']]);
});
