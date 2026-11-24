import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import type { GhChecksResult, GhFilesResult, GhItemResult, GhListResult, GhStatus } from './github.types.js';
import { setupPlugin, stubGithub, type Call } from './server.testutil.js';

const plugin = (await import('./server.js')).createPlugin(async () => undefined);

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const TOKEN = 'ghp_topsecret';
const SETTINGS = { token: TOKEN, repos: 'acme/web, acme/api' };
const SHA = 'a'.repeat(40);

const issue = (n: number, extra: object = {}) => ({ number: n, title: `Issue ${n}`, user: { login: 'ann' }, labels: [{ name: 'bug', color: 'd73a4a' }], state: 'open', html_url: `https://github.com/acme/web/issues/${n}`, updated_at: `2026-01-0${n}T00:00:00Z`, body: `Body ${n}`, comments: 1, ...extra });
const pull = (n: number, extra: object = {}) => ({ ...issue(n, { html_url: `https://github.com/acme/web/pull/${n}` }), head: { sha: SHA }, draft: false, ...extra });
const checkRun = (name: string, status: string, conclusion: string | null) => ({ name, status, conclusion, html_url: `https://github.com/acme/web/runs/${name}` });

const find = (calls: Call[], path: string) => calls.filter((c) => c.path === path);

test('registers the routes and the three read-only agent tools', () => {
  const { routes, tools } = setupPlugin(plugin);
  assert.deepEqual(Object.keys(routes).sort(), ['GET /item', 'GET /item/checks', 'GET /item/files', 'GET /items', 'GET /match', 'GET /status']);
  assert.deepEqual(Object.keys(tools), ['search', 'get_item', 'get_pr_diff']);
});

test('status asks for a token, reports the repositories, and explains a bad setup', async () => {
  const none = (await setupPlugin(plugin, { repos: 'acme/web' }).call('GET /status')) as GhStatus;
  assert.deepEqual([none.configured, none.repos], [false, ['acme/web']]);
  assert.match(none.error ?? '', /Set your GitHub token/);
  assert.deepEqual(await setupPlugin(plugin, SETTINGS).call('GET /status'), { configured: true, repos: ['acme/web', 'acme/api'] });
  assert.match(((await setupPlugin(plugin, { token: TOKEN, repos: 'nope' }).call('GET /status')) as GhStatus).error ?? '', /not a repository/);
  assert.match(((await setupPlugin(plugin, { token: TOKEN, baseUrl: 'http://example.com' }).call('GET /status')) as GhStatus).error ?? '', /https/);
});

test('the status never contains the token', async () => {
  assert.ok(!JSON.stringify(await setupPlugin(plugin, SETTINGS).call('GET /status')).includes(TOKEN));
});

test('items lists open issues and PRs of every repository, newest first, and a PR is marked as one', async () => {
  const calls = stubGithub((path) => {
    if (path === '/repos/acme/web/issues') return { body: [issue(1), pull(3)] };
    if (path === '/repos/acme/api/issues') return { body: [issue(2, { html_url: 'https://github.com/acme/api/issues/2' })] };
  });
  const r = (await setupPlugin(plugin, SETTINGS).call('GET /items')) as GhListResult;
  assert.deepEqual(r.items.map((i) => [i.ref, i.type]), [['acme/web#3', 'pr'], ['acme/api#2', 'issue'], ['acme/web#1', 'issue']]);
  assert.deepEqual(r.errors, []);
  assert.equal(r.nextPage, undefined);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url.searchParams.get('state'), 'open');
  assert.equal(calls[0].headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(calls[0].url.origin, 'https://api.github.com');
});

test('type issue hides PRs, type pr reads /pulls with draft state, repo narrows to one repository', async () => {
  const calls = stubGithub((path) => {
    if (path === '/repos/acme/web/issues') return { body: [issue(1), pull(3)] };
    if (path === '/repos/acme/web/pulls') return { body: [pull(3, { draft: true })] };
  });
  const { call } = setupPlugin(plugin, SETTINGS);
  assert.deepEqual(((await call('GET /items', 'repo=acme/web&type=issue')) as GhListResult).items.map((i) => i.ref), ['acme/web#1']);
  const prs = (await call('GET /items', 'repo=acme/web&type=pr')) as GhListResult;
  assert.deepEqual(prs.items.map((i) => [i.ref, i.draft]), [['acme/web#3', true]]);
  assert.deepEqual(calls.map((c) => c.path), ['/repos/acme/web/issues', '/repos/acme/web/pulls']);
  await assert.rejects(async () => call('GET /items', 'repo=other/repo'), /not in the repository list/);
});

test('paging passes the page and reports the next one from the Link header', async () => {
  const calls = stubGithub(() => ({ body: [issue(1)], headers: { link: '<https://api.github.com/repositories/9/issues?page=3>; rel="next"' } }));
  const r = (await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' }).call('GET /items', 'page=2')) as GhListResult;
  assert.equal(r.nextPage, 3);
  assert.equal(calls[0].url.searchParams.get('page'), '2');
});

test('a query uses search per repository, stays inside the repository and drops user qualifiers', async () => {
  const calls = stubGithub((path) => (path === '/search/issues' ? { body: { items: [pull(4)], incomplete_results: false } } : undefined));
  const r = (await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' }).call('GET /items', `q=${encodeURIComponent('login org:evil repo:evil/x is:closed')}&type=pr`)) as GhListResult;
  assert.equal(r.items[0].ref, 'acme/web#4');
  assert.equal(calls[0].url.searchParams.get('q'), 'login repo:acme/web is:open is:pr');
});

test('one repository that fails does not hide the others', async () => {
  stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1)] } : undefined));
  const r = (await setupPlugin(plugin, SETTINGS).call('GET /items')) as GhListResult;
  assert.deepEqual(r.items.map((i) => i.ref), ['acme/web#1']);
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].repo, 'acme/api');
  assert.match(r.errors[0].message, /Not found: the repository or item does not exist/);
});

test('an invalid token, a rate limit and a missing token each give a clear error', async () => {
  stubGithub(() => ({ status: 401, body: { message: 'Bad credentials' } }));
  const bad = (await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' }).call('GET /items')) as GhListResult;
  assert.match(bad.errors[0].message, /rejected the token/);
  stubGithub(() => ({ status: 403, body: { message: 'API rate limit exceeded' }, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1900000000' } }));
  assert.match(((await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' }).call('GET /items')) as GhListResult).errors[0].message, /rate limit reached/);
  await assert.rejects(async () => setupPlugin(plugin, { repos: 'acme/web' }).call('GET /items'), /Set your GitHub token/);
  await assert.rejects(async () => setupPlugin(plugin, { token: TOKEN }).call('GET /items'), /No repositories are set/);
});

test('an answer of an unknown shape is an error, not an empty list', async () => {
  stubGithub(() => ({ body: { surprise: true } }));
  const r = (await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web' }).call('GET /items')) as GhListResult;
  assert.deepEqual(r.items, []);
  assert.match(r.errors[0].message, /Unexpected response from GitHub/);
});

test('item returns the body and every page of comments', async () => {
  const calls = stubGithub((path, url) => {
    if (path === '/repos/acme/web/issues/1') return { body: issue(1) };
    if (path === '/repos/acme/web/issues/1/comments') {
      return url.searchParams.get('page') === '1'
        ? { body: [{ id: 1, user: { login: 'bob' }, body: 'first', created_at: 'x', html_url: 'https://github.com/c/1' }], headers: { link: '<https://api.github.com/x?page=2>; rel="next"' } }
        : { body: [{ id: 2, user: { login: 'cy' }, body: 'second', created_at: 'y', html_url: 'https://github.com/c/2' }] };
    }
  });
  const r = (await setupPlugin(plugin, SETTINGS).call('GET /item', 'ref=acme/web%231')) as GhItemResult;
  assert.deepEqual([r.item.body, r.comments.map((c) => c.body), r.commentsTruncated], ['Body 1', ['first', 'second'], false]);
  assert.equal(find(calls, '/repos/acme/web/pulls/1').length, 0);
});

test('item accepts a link, loads a PR\'s draft state, and reports comments that fail without losing the item', async () => {
  stubGithub((path) => {
    if (path === '/repos/acme/web/issues/3') return { body: { ...pull(3), pull_request: {} } };
    if (path === '/repos/acme/web/pulls/3') return { body: pull(3, { draft: true }) };
    if (path === '/repos/acme/web/issues/3/comments') return { status: 500, body: { message: 'boom' } };
  });
  const r = (await setupPlugin(plugin, SETTINGS).call('GET /item', `ref=${encodeURIComponent('https://github.com/acme/web/pull/3')}`)) as GhItemResult;
  assert.deepEqual([r.item.type, r.item.draft, r.comments, r.commentsError], ['pr', true, [], 'GitHub answered 500: boom']);
});

test('item refuses a ref it cannot read and a link on another host', async () => {
  const calls = stubGithub(() => ({ body: {} }));
  const { call } = setupPlugin(plugin, SETTINGS);
  await assert.rejects(async () => call('GET /item', 'ref=nonsense'), /Enter owner\/repo#123/);
  await assert.rejects(async () => call('GET /item', `ref=${encodeURIComponent('https://evil.example/a/b/issues/1')}`), /not on github.com/);
  assert.equal(calls.length, 0);
});

test('files lists the changed files and copes with a missing patch', async () => {
  stubGithub((path) => (path === '/repos/acme/web/pulls/3/files' ? { body: [{ filename: 'a.ts', status: 'modified', additions: 2, deletions: 1, patch: '@@ -1 +1 @@' }, { filename: 'img.png', status: 'added', additions: 0, deletions: 0 }] } : undefined));
  const r = (await setupPlugin(plugin, SETTINGS).call('GET /item/files', 'ref=acme/web%233')) as GhFilesResult;
  assert.deepEqual(r.files.map((f) => [f.filename, f.patch]), [['a.ts', '@@ -1 +1 @@'], ['img.png', undefined]]);
  assert.equal(r.truncated, false);
});

test('checks roll up the check runs of the PR head and are cached for a minute', async () => {
  const calls = stubGithub((path) => {
    if (path === '/repos/acme/web/pulls/3') return { body: pull(3) };
    if (path === `/repos/acme/web/commits/${SHA}/check-runs`) return { body: { total_count: 2, check_runs: [checkRun('build', 'completed', 'success'), checkRun('lint', 'completed', 'failure')] } };
  });
  const { call } = setupPlugin(plugin, SETTINGS);
  const r = (await call('GET /item/checks', 'ref=acme/web%233')) as GhChecksResult;
  assert.deepEqual([r.ci, r.checks.map((c) => c.name)], ['failing', ['build', 'lint']]);
  await call('GET /item/checks', 'ref=acme/web%233');
  assert.equal(calls.length, 2);
});

test('a PR without check runs has no CI, and a failing lookup throws so the tab can show "unknown"', async () => {
  stubGithub((path) => (path === '/repos/acme/web/pulls/3' ? { body: pull(3) } : { body: { total_count: 0, check_runs: [] } }));
  assert.equal(((await setupPlugin(plugin, SETTINGS).call('GET /item/checks', 'ref=acme/web%233')) as GhChecksResult).ci, 'none');
  stubGithub(() => ({ status: 404 }));
  await assert.rejects(async () => setupPlugin(plugin, SETTINGS).call('GET /item/checks', 'ref=acme/web%234'), /Not found/);
});

test('match gives the local folder whose origin is the repository', async () => {
  const { call } = setupPlugin(plugin, SETTINGS, ['/definitely/not/here']);
  assert.deepEqual(await call('GET /match', 'repo=acme/web'), { repoPath: undefined, matches: 0 });
  await assert.rejects(async () => call('GET /match', 'repo=nope'), /Not a repository/);
});

test('agent tool search lists matches, and reports repositories that failed', async () => {
  stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1), pull(3)] } : undefined));
  const { tools } = setupPlugin(plugin, SETTINGS);
  const text = await tools.search.handler({});
  assert.match(text, /acme\/web#3 \[PR, open\] Issue 3 \(@ann\) \{bug\} https:\/\/github.com\/acme\/web\/pull\/3/);
  assert.match(text, /acme\/web#1 \[issue, open\]/);
  assert.match(text, /Could not read acme\/api: Not found/);
});

test('agent tool search can look in a repository that is not in the settings, and says when nothing matches', async () => {
  const calls = stubGithub((path) => (path === '/repos/other/lib/issues' ? { body: [] } : undefined));
  const { tools } = setupPlugin(plugin, SETTINGS);
  assert.equal(await tools.search.handler({ repo: 'other/lib' }), 'No open issues or pull requests found.');
  assert.equal(calls[0].path, '/repos/other/lib/issues');
});

test('agent tool get_item returns the item with its comments as text', async () => {
  stubGithub((path) => {
    if (path === '/repos/acme/web/issues/1') return { body: issue(1) };
    if (path === '/repos/acme/web/issues/1/comments') return { body: [{ id: 1, user: { login: 'bob' }, body: 'please fix', created_at: '2026-01-02' }] };
  });
  const text = await setupPlugin(plugin, SETTINGS).tools.get_item.handler({ ref: 'acme/web#1' });
  assert.match(text, /^acme\/web#1: Issue 1\nType: issue · State: open · Author: ann\nLabels: bug\n/);
  assert.match(text, /Body 1/);
  assert.match(text, /--- bob · 2026-01-02\nplease fix/);
});

test('agent tool get_pr_diff asks for the diff media type and cuts a huge diff', async () => {
  const calls = stubGithub(() => ({ text: `diff --git a/x b/x\n${'+line\n'.repeat(60_000)}` }));
  const text = await setupPlugin(plugin, SETTINGS).tools.get_pr_diff.handler({ ref: 'acme/web#3' });
  assert.equal(calls[0].headers.Accept, 'application/vnd.github.diff');
  assert.match(text, /^diff --git/);
  assert.match(text, /\(diff truncated at 200000 characters\)$/);
});

test('every request is a GET, and the token appears nowhere in an error, a result or a tool text', async () => {
  const calls = stubGithub((path) => {
    if (path === '/repos/acme/web/issues') return { body: [issue(1)] };
    return { status: 500, body: { message: `server saw ${TOKEN}` } };
  });
  const { call, tools } = setupPlugin(plugin, SETTINGS);
  const out: string[] = [];
  out.push(JSON.stringify(await call('GET /items')));
  out.push(JSON.stringify(await Promise.resolve(call('GET /item', 'ref=acme/web%231')).catch((e: Error) => e.message)));
  out.push(await Promise.resolve(tools.get_pr_diff.handler({ ref: 'acme/web#3' })).catch((e: Error) => e.message));
  assert.ok(calls.length >= 3);
  assert.ok(calls.every((c) => c.method === 'GET'));
  for (const s of out) assert.ok(!s.includes(TOKEN), s);
});

test('a different API base URL is used for every call (GitHub Enterprise)', async () => {
  const calls = stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [] } : undefined));
  await setupPlugin(plugin, { token: TOKEN, repos: 'acme/web', baseUrl: 'https://ghe.acme.io/api/v3/' }).call('GET /items');
  assert.equal(calls[0].url.href.startsWith('https://ghe.acme.io/api/v3/repos/acme/web/issues?'), true);
});

test('validateSettings checks the URL and repositories, accepts a good token, refuses a rejected one, and allows clearing', async () => {
  const calls = stubGithub((path) => (path === '/rate_limit' ? { body: {} } : undefined));
  await plugin.validateSettings?.({ token: ` ${TOKEN} `, repos: 'acme/web', baseUrl: 'https://api.github.com' });
  assert.equal(calls[0].headers.Authorization, `Bearer ${TOKEN}`);
  await assert.rejects(async () => plugin.validateSettings?.({ token: TOKEN, baseUrl: 'ftp://x' }), /https/);
  await assert.rejects(async () => plugin.validateSettings?.({ token: TOKEN, repos: 'nope' }), /not a repository/);
  stubGithub(() => ({ status: 401, body: { message: 'Bad credentials' } }));
  await assert.rejects(async () => plugin.validateSettings?.({ token: 'bad' }), /GitHub: GitHub rejected the token/);
  const none = stubGithub(() => ({ body: {} }));
  await plugin.validateSettings?.({ token: '  ', repos: '' });
  await plugin.validateSettings?.({});
  assert.equal(none.length, 0);
});

test('without a token setting it uses the gh CLI login for the host, and a settings token wins', async () => {
  const asked: string[] = [];
  const viaCli = (await import('./server.js')).createPlugin(async (host) => { asked.push(host); return 'gho_fromcli'; });
  const calls = stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1)] } : undefined));
  assert.equal(((await setupPlugin(viaCli, { repos: 'acme/web' }).call('GET /status')) as GhStatus).configured, true);
  await setupPlugin(viaCli, { repos: 'acme/web' }).call('GET /items');
  assert.equal(find(calls, '/repos/acme/web/issues')[0].headers.Authorization, 'Bearer gho_fromcli');
  assert.equal(asked[0], 'github.com');
  const withToken = stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1)] } : undefined));
  await setupPlugin(viaCli, { token: TOKEN, repos: 'acme/web' }).call('GET /items');
  assert.equal(find(withToken, '/repos/acme/web/issues')[0].headers.Authorization, `Bearer ${TOKEN}`);
});

const cliPlugin = (token: string | undefined) => (async () => (await import('./server.js')).createPlugin(async () => token))();

test('the picked method decides the token: key ignores gh, cli ignores the token setting', async () => {
  const viaCli = await cliPlugin('gho_fromcli');
  const calls = stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1)] } : undefined));
  await setupPlugin(viaCli, { token: TOKEN, repos: 'acme/web' }, [], 'cli').call('GET /items');
  assert.equal(calls[0].headers.Authorization, 'Bearer gho_fromcli');
  const key = stubGithub((path) => (path === '/repos/acme/web/issues' ? { body: [issue(1)] } : undefined));
  await setupPlugin(viaCli, { token: TOKEN, repos: 'acme/web' }, [], 'key').call('GET /items');
  assert.equal(key[0].headers.Authorization, `Bearer ${TOKEN}`);
  const noKey = (await setupPlugin(viaCli, { repos: 'acme/web' }, [], 'key').call('GET /status')) as GhStatus;
  assert.match(noKey.error ?? '', /switch the plugin to the GitHub CLI/);
  const noCli = (await setupPlugin(await cliPlugin(undefined), { token: TOKEN, repos: 'acme/web' }, [], 'cli').call('GET /status')) as GhStatus;
  assert.match(noCli.error ?? '', /not signed in/);
});

test('checkAuth tests the picked method against the API and names the problem', async () => {
  const method = (kind: 'key' | 'cli') => ({ kind });
  setupPlugin(plugin, { token: TOKEN }, [], 'key');
  stubGithub((path) => (path === '/rate_limit' ? { body: {} } : undefined));
  assert.equal((await plugin.checkAuth?.(method('key')))?.state, 'ok');
  stubGithub(() => ({ status: 401, body: { message: 'Bad credentials' } }));
  assert.equal((await plugin.checkAuth?.(method('key')))?.reason, 'rejected');
  setupPlugin(plugin, {}, [], 'key');
  assert.equal((await plugin.checkAuth?.(method('key')))?.reason, 'not-set');
  assert.equal((await plugin.checkAuth?.(method('cli')))?.reason, 'not-signed-in');
  const viaCli = await cliPlugin('gho_fromcli');
  setupPlugin(viaCli, {}, [], 'cli');
  const calls = stubGithub((path) => (path === '/rate_limit' ? { body: {} } : undefined));
  assert.equal((await viaCli.checkAuth?.(method('cli')))?.state, 'ok');
  assert.equal(calls[0].headers.Authorization, 'Bearer gho_fromcli');
});

test('plugin.json declares key first, then the gh CLI', async () => {
  const { readFileSync } = await import('node:fs');
  const m = JSON.parse(readFileSync(new URL('../plugin.json', import.meta.url), 'utf8')) as { auth: { kind: string; setting?: string; bin?: string }[]; settings: { key: string; type: string }[] };
  assert.deepEqual(m.auth.map((a) => a.kind), ['key', 'cli']);
  assert.equal(m.settings.find((s) => s.key === m.auth[0].setting)?.type, 'secret');
  assert.equal(m.auth[1].bin, 'gh');
});
