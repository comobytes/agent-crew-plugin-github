import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  fromRawItemToItem, toBaseUrlFromInput, toCiFromChecks, toDraftFromItem, toRefFromInput, toRemoteFromUrl, toReposFromSetting,
  toSearchTextFromInput, toTextFromItem, toWebHostFromBase,
} from './github.mappers.js';

test('the base URL defaults to api.github.com, drops trailing slashes and accepts only https (http on localhost)', () => {
  assert.equal(toBaseUrlFromInput(''), 'https://api.github.com');
  assert.equal(toBaseUrlFromInput(' https://ghe.acme.io/api/v3/ '), 'https://ghe.acme.io/api/v3');
  assert.equal(toBaseUrlFromInput('http://localhost:8080'), 'http://localhost:8080');
  assert.throws(() => toBaseUrlFromInput('http://ghe.acme.io/api/v3'), /https/);
  assert.throws(() => toBaseUrlFromInput('not a url'), /https/);
  assert.throws(() => toBaseUrlFromInput('https://user:pw@api.github.com'), /username or password/);
});

test('the web host is the API host without api.', () => {
  assert.equal(toWebHostFromBase('https://api.github.com'), 'github.com');
  assert.equal(toWebHostFromBase('https://ghe.acme.io/api/v3'), 'ghe.acme.io');
});

test('the repository setting is split, deduplicated and validated', () => {
  assert.deepEqual(toReposFromSetting('acme/web, acme/api\nAcme/Web'), ['acme/web', 'acme/api']);
  assert.deepEqual(toReposFromSetting(undefined), []);
  assert.throws(() => toReposFromSetting('acme'), /not a repository/);
  assert.throws(() => toReposFromSetting('../x'), /not a repository/);
});

test('refs parse from owner/repo#n and from links on the same GitHub only', () => {
  assert.deepEqual(toRefFromInput('acme/web#12', 'github.com'), { repo: 'acme/web', number: 12 });
  assert.deepEqual(toRefFromInput('https://github.com/acme/web/pull/7/files', 'github.com'), { repo: 'acme/web', number: 7 });
  assert.deepEqual(toRefFromInput('https://ghe.acme.io/acme/web/issues/3', 'ghe.acme.io'), { repo: 'acme/web', number: 3 });
  assert.throws(() => toRefFromInput('https://evil.example/acme/web/issues/3', 'github.com'), /not on github.com/);
  assert.throws(() => toRefFromInput('../x/y#1', 'github.com'), /Enter owner\/repo#123/);
  assert.throws(() => toRefFromInput('web#1', 'github.com'), /Enter owner\/repo#123/);
  assert.throws(() => toRefFromInput('', 'github.com'), /Enter owner\/repo#123/);
});

test('search text loses the qualifiers the plugin sets itself and is capped', () => {
  assert.equal(toSearchTextFromInput('login bug repo:evil/x org:evil -user:me is:closed label:bug'), 'login bug label:bug');
  assert.equal(toSearchTextFromInput('x'.repeat(500)).length, 200);
  assert.equal(toSearchTextFromInput(undefined), '');
});

test('an item maps from an issue, a PR in /issues, a merged PR and a /pulls entry', () => {
  const base = { number: 5, title: 'T', user: { login: 'ann' }, labels: [{ name: 'bug', color: 'ff0000' }, 'x'], state: 'open', html_url: 'https://github.com/a/b/issues/5', updated_at: '2026-01-01T00:00:00Z', body: null, comments: 2 };
  const issue = fromRawItemToItem(base, 'a/b');
  assert.deepEqual([issue.ref, issue.type, issue.state, issue.author, issue.body, issue.comments], ['a/b#5', 'issue', 'open', 'ann', '', 2]);
  assert.deepEqual(issue.labels, [{ name: 'bug', color: 'ff0000' }, { name: 'x', color: '' }]);
  assert.equal(fromRawItemToItem({ ...base, pull_request: {} }, 'a/b').type, 'pr');
  assert.equal(fromRawItemToItem({ ...base, state: 'closed', pull_request: { merged_at: '2026-01-02' } }, 'a/b').state, 'merged');
  const pull = fromRawItemToItem({ ...base, head: { sha: 'x' }, draft: true }, 'a/b');
  assert.deepEqual([pull.type, pull.draft], ['pr', true]);
  assert.equal(fromRawItemToItem({ ...base, html_url: 'javascript:alert(1)' }, 'a/b').url, '');
  assert.throws(() => fromRawItemToItem({ nope: 1 }, 'a/b'), /Unexpected response/);
  assert.throws(() => fromRawItemToItem('x', 'a/b'), /Unexpected response/);
});

test('CI rolls up failing over pending over passing, and skipped/neutral count as passing', () => {
  const c = (status: string, conclusion: string | null) => ({ name: 'n', status, conclusion, url: '', startedAt: '', completedAt: '', title: '', summary: '', text: '' });
  assert.equal(toCiFromChecks([]), 'none');
  assert.equal(toCiFromChecks([c('completed', 'success'), c('completed', 'skipped'), c('completed', 'neutral')]), 'passing');
  assert.equal(toCiFromChecks([c('completed', 'success'), c('in_progress', null)]), 'pending');
  assert.equal(toCiFromChecks([c('in_progress', null), c('completed', 'timed_out')]), 'failing');
  assert.equal(toCiFromChecks([c('completed', 'cancelled')]), 'failing');
});

test('git remotes in every common form normalise to host and lower-case owner/repo', () => {
  const want = { host: 'github.com', repo: 'acme/web' };
  assert.deepEqual(toRemoteFromUrl('git@github.com:Acme/Web.git'), want);
  assert.deepEqual(toRemoteFromUrl('https://github.com/acme/web.git'), want);
  assert.deepEqual(toRemoteFromUrl('https://tok@github.com/acme/web'), want);
  assert.deepEqual(toRemoteFromUrl('ssh://git@github.com:22/acme/web.git'), want);
  assert.equal(toRemoteFromUrl('/local/path/web'), undefined);
});

test('the New Task draft and the agent text carry title, link and body', () => {
  const item = fromRawItemToItem({ number: 9, title: 'Fix login', user: { login: 'bob' }, state: 'open', html_url: 'https://github.com/a/b/pull/9', head: {}, body: 'Details', labels: [{ name: 'bug' }] }, 'a/b');
  const draft = toDraftFromItem(item);
  assert.equal(draft.title, 'a/b#9: Fix login');
  assert.equal(draft.problem, 'GitHub pull request a/b#9: Fix login\nhttps://github.com/a/b/pull/9\n\nDetails');
  assert.deepEqual(draft.link, { label: 'a/b#9', url: 'https://github.com/a/b/pull/9' });
  const text = toTextFromItem(item, [{ id: 1, author: 'ann', body: 'LGTM', createdAt: '2026-01-01', url: '' }], 'More comments exist');
  assert.match(text, /^a\/b#9: Fix login\nType: pull request · State: open · Author: bob\nLabels: bug\n/);
  assert.match(text, /--- ann · 2026-01-01\nLGTM/);
  assert.match(text, /\[More comments exist\]$/);
});
