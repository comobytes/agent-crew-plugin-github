import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { githubRepository, toErrorFromResponse, toNextPageFromLink } from './github.repository.js';
import { stubGithub } from './server.testutil.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const conn = { baseUrl: 'https://api.github.com', token: 'ghp_secret' };

test('the next page comes from the Link header, as a number only', () => {
  const link = '<https://api.github.com/repositories/1/issues?per_page=30&page=3>; rel="next", <https://api.github.com/x?page=9>; rel="last"';
  assert.equal(toNextPageFromLink(link), 3);
  assert.equal(toNextPageFromLink('<https://x/y?page=9>; rel="last"'), undefined);
  assert.equal(toNextPageFromLink(null), undefined);
});

test('a request is a GET with the token, the API version and no redirects', async () => {
  const seen: RequestInit[] = [];
  globalThis.fetch = (async (_u: URL, init: RequestInit) => { seen.push(init); return new Response('[]'); }) as typeof fetch;
  await githubRepository.json(conn, '/repos/a/b/issues', { page: 2 });
  assert.equal(seen[0].method, 'GET');
  assert.equal(seen[0].redirect, 'error');
  assert.deepEqual(seen[0].headers, { Authorization: 'Bearer ghp_secret', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'agent-crew-github-plugin' });
});

test('only the known read endpoints are requested', async () => {
  const calls = stubGithub(() => ({ body: [] }));
  for (const path of ['/repos/a/b/issues/1/labels', '/repos/a/b/pulls/1/merge', '/user/emails', '/repos/a/b/pulls/1/reviews/2/dismissals', '/repos/../../admin/issues', '/repos/a/b/issues/x']) {
    await assert.rejects(githubRepository.json(conn, path), /Refusing to request/);
  }
  assert.equal(calls.length, 0);
});

test('each failure becomes a clear message', () => {
  const h = (o: Record<string, string> = {}) => new Headers(o);
  assert.match(toErrorFromResponse(401, h(), 'Bad credentials').message, /rejected the token/);
  assert.match(toErrorFromResponse(404, h(), '').message, /Not found/);
  assert.match(toErrorFromResponse(403, h(), 'Resource not accessible').message, /not allowed to read/);
  assert.match(toErrorFromResponse(403, h({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1900000000' }), '').message, /rate limit reached\. It resets at/);
  assert.match(toErrorFromResponse(403, h({ 'retry-after': '30' }), '').message, /rate limit reached\. Try again in 30 seconds/);
  assert.match(toErrorFromResponse(403, h(), 'You have exceeded a secondary rate limit').message, /rate limit/);
  assert.match(toErrorFromResponse(429, h(), '').message, /rate limit/);
  assert.match(toErrorFromResponse(422, h(), 'Validation Failed').message, /Validation Failed/);
  assert.match(toErrorFromResponse(406, h(), 'diff too large').message, /diff too large/);
  assert.match(toErrorFromResponse(500, h(), '').message, /answered 500/);
});

test('a network failure names the host and never contains the token', async () => {
  globalThis.fetch = (async () => { throw new Error('connect failed for Bearer ghp_secret'); }) as typeof fetch;
  await assert.rejects(githubRepository.json(conn, '/rate_limit'), (e: Error) => /Could not reach GitHub at api.github.com/.test(e.message) && !e.message.includes('ghp_secret'));
});

test('a non-JSON answer says the base URL may be wrong, and a diff comes back as text', async () => {
  stubGithub(() => ({ text: '<html>' }));
  await assert.rejects(githubRepository.json(conn, '/rate_limit'), /API base URL/);
  const calls = stubGithub(() => ({ text: 'diff --git a/x b/x' }));
  assert.equal(await githubRepository.text(conn, '/repos/a/b/pulls/1', {}, 'application/vnd.github.diff'), 'diff --git a/x b/x');
  assert.equal(calls[0].headers.Accept, 'application/vnd.github.diff');
});
