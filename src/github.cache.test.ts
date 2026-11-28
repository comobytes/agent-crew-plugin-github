import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGithubCache } from './github.cache.js';
import type { GithubRepository } from './github.repository.js';

const conn = { baseUrl: 'https://api.github.com', token: 't' };
const fake = () => {
  const asked: string[] = [];
  const repo: GithubRepository = { json: async (_c, path) => { asked.push(path); return { data: path }; }, text: async () => '' };
  return { asked, repo };
};

test('the cache drops the least recently used entry beyond its entry limit', async () => {
  const { asked, repo } = fake();
  const cache = createGithubCache(repo, () => 0, 2);
  for (const path of ['a', 'b', 'a', 'c', 'a', 'b']) await cache.json(conn, path, {}, 1_000);
  assert.deepEqual(asked, ['a', 'b', 'c', 'b']);
});

test('the cache is limited by size too, and does not keep an answer larger than the limit', async () => {
  const { asked, repo } = fake();
  const cache = createGithubCache(repo, () => 0, 100, 8);
  for (const path of ['aa', 'bb', 'aa', 'bb', 'much too long', 'much too long']) await cache.json(conn, path, {}, 1_000);
  assert.deepEqual(asked, ['aa', 'bb', 'much too long', 'much too long']);
});

test('the same request in flight is made once, and an answer from before a refresh is not treated as new', async () => {
  let release!: () => void;
  const asked: string[] = [];
  const repo: GithubRepository = { json: (_c, path) => { asked.push(path); return new Promise((r) => { release = () => r({ data: 1 }); }); }, text: async () => '' };
  const cache = createGithubCache(repo, () => 0);
  const both = [cache.json(conn, 'a', {}, 1_000), cache.json(conn, 'a', {}, 1_000)];
  assert.equal(asked.length, 1);
  cache.expire();
  release();
  await Promise.all(both);
  void cache.json(conn, 'a', {}, 1_000);
  assert.equal(asked.length, 2);
});
