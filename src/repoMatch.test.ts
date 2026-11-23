import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLocalRepo } from './repoMatch.js';

const remotes: Record<string, string | undefined> = {
  '/w/web': 'git@github.com:acme/web.git', '/w/web2': 'https://github.com/Acme/Web', '/w/api': 'https://github.com/acme/api.git',
  '/w/other-host': 'https://ghe.example.com/acme/web.git', '/w/none': undefined,
};
const read = async (d: string) => remotes[d];
const all = () => true;

test('one matching checkout gives its path', async () => {
  assert.deepEqual(await findLocalRepo(['/w/web', '/w/api', '/w/none'], 'acme/web', 'github.com', read, all), { repoPath: '/w/web', matches: 1 });
});

test('the match ignores case and the same folder twice', async () => {
  assert.deepEqual(await findLocalRepo(['/w/web2', '/w/web2'], 'ACME/web', 'github.com', read, all), { repoPath: '/w/web2', matches: 1 });
});

test('two matching checkouts are ambiguous and give no path', async () => {
  assert.deepEqual(await findLocalRepo(['/w/web', '/w/web2'], 'acme/web', 'github.com', read, all), { repoPath: undefined, matches: 2 });
});

test('no match, a different host and folders that no longer exist give no path', async () => {
  assert.deepEqual(await findLocalRepo(['/w/api'], 'acme/web', 'github.com', read, all), { repoPath: undefined, matches: 0 });
  assert.deepEqual(await findLocalRepo(['/w/other-host'], 'acme/web', 'github.com', read, all), { repoPath: undefined, matches: 0 });
  assert.deepEqual(await findLocalRepo(['/w/web'], 'acme/web', 'github.com', read, () => false), { repoPath: undefined, matches: 0 });
});
