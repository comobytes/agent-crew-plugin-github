import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GhItem, GhPrSummary } from './github.types.js';
import { toAgo, toCounts, toDuration, toPrimaryTask, toRateText, toRepoLabel, toVisible } from './github.view.js';

const item = (n: number, extra: Partial<GhItem> = {}): GhItem => ({
  ref: `a/b#${n}`, repo: 'a/b', number: n, type: 'pr', title: 't', author: 'bob', authorAvatar: '', labels: [], state: 'open', draft: false, url: '', comments: 0, updatedAt: '', body: '', assignees: [], reviewers: [], ...extra,
});
const sum = (extra: Partial<GhPrSummary> = {}): GhPrSummary => ({
  ref: 'a/b#1', branch: 'x', base: 'main', sha: '', draft: false, additions: 0, deletions: 0, changedFiles: 0, comments: 0, reviewComments: 0, ci: 'passing',
  checks: { total: 1, passed: 1, failed: 0, running: 0, failing: [] }, review: 'review_required', ...extra,
});
const off = { involvesMe: false, reviewRequested: false, agentCrew: false };

test('involves me keeps what I wrote, am assigned or asked to review; unknown account filters nothing', () => {
  const items = [item(1, { author: 'me' }), item(2, { type: 'issue', assignees: ['Me'] }), item(3, { reviewers: ['me'] }), item(4)];
  const q = { ...off, involvesMe: true };
  assert.deepEqual(toVisible(items, 'all', q, 'me', {}).map((i) => i.number), [1, 2, 3]);
  assert.equal(toVisible(items, 'all', q, '', {}).length, 4);
});

test('review requested and opened by agent-crew narrow together, and the counts ignore the type switch', () => {
  const items = [item(1, { reviewers: ['me'] }), item(2, { reviewers: ['me'] }), item(3, { type: 'issue' })];
  const prs = { 'a/b#1': sum({ task: { id: 'r', title: 'T', status: 'done', active: false } }), 'a/b#2': sum() };
  assert.deepEqual(toVisible(items, 'all', { ...off, reviewRequested: true }, 'me', prs).map((i) => i.number), [1, 2]);
  assert.deepEqual(toVisible(items, 'all', { ...off, reviewRequested: true, agentCrew: true }, 'me', prs).map((i) => i.number), [1]);
  assert.deepEqual(toCounts(items, off, 'me', prs), { all: 3, pr: 2, issue: 1 });
  assert.deepEqual(toVisible(items, 'issue', off, 'me', prs).map((i) => i.number), [3]);
});

test('the primary task follows the PR state: failing checks, then changes requested, otherwise review', () => {
  assert.equal(toPrimaryTask(sum({ ci: 'failing', checks: { total: 3, passed: 1, failed: 2, running: 0, failing: ['a', 'b'] } })).kind, 'fix_checks');
  assert.match(toPrimaryTask(sum({ ci: 'failing', checks: { total: 3, passed: 1, failed: 2, running: 0, failing: [] } })).hint, /2 checks fail/);
  assert.equal(toPrimaryTask(sum({ review: 'changes_requested' })).kind, 'address_review');
  assert.equal(toPrimaryTask(sum({ ci: 'failing', review: 'changes_requested' })).kind, 'fix_checks');
  assert.equal(toPrimaryTask(sum()).kind, 'review');
  assert.equal(toPrimaryTask(undefined).kind, 'review');
  assert.equal(toPrimaryTask({ error: 'x' }).kind, 'review');
});

test('rate, age and duration texts', () => {
  assert.equal(toRateText({ limit: 5000, remaining: 4812 }), 'api 4,812/5,000');
  assert.equal(toRateText(undefined), '');
  const now = Date.parse('2026-01-10T12:00:00Z');
  assert.equal(toAgo('2026-01-10T11:57:00Z', now), '3m ago');
  assert.equal(toAgo('2026-01-10T10:00:00Z', now), '2h ago');
  assert.equal(toAgo('2026-01-05T12:00:00Z', now), '5d ago');
  assert.equal(toAgo('', now), '');
  assert.equal(toDuration('2026-01-01T00:00:00Z', '2026-01-01T00:01:05Z'), '1m 5s');
  assert.equal(toDuration('', ''), '');
});

test('the repo picker says "all N repos" with no selection and names the selection otherwise', () => {
  assert.equal(toRepoLabel([], ['a/b', 'a/c', 'a/d']), 'all 3 repos');
  assert.equal(toRepoLabel(['a/c', 'a/d'], ['a/b', 'a/c', 'a/d']), 'a/c +1');
  assert.equal(toRepoLabel(['a/c'], ['a/b', 'a/c']), 'a/c');
  assert.equal(toRepoLabel([], ['a/b']), 'a/b');
  assert.equal(toRepoLabel([], []), '');
});
