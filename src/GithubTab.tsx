import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Drawer, Flex, Input, List, Segmented, Select, Typography } from 'antd';
import type { WebPluginContext } from '@agent-crew/plugin-sdk/web';
import { GithubDetail } from './GithubDetail';
import { CiTag, LabelTags, StateTag, timeAgo } from './GithubBits';
import type { GhChecksResult, GhCi, GhFilterType, GhItem, GhListResult, GhStatus } from './github.types';

const CI_CONCURRENCY = 4;

const toErrorStatus = (e: Error): GhStatus => ({ configured: false, error: e.message, repos: [] });

/** The tab: open issues and pull requests of the configured repositories. */
export const GithubTab = ({ ctx }: { ctx: WebPluginContext }) => {
  const [status, setStatus] = useState<GhStatus | null>(null);
  const [repo, setRepo] = useState<string | undefined>();
  const [type, setType] = useState<GhFilterType>('all');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<GhItem[]>([]);
  const [errors, setErrors] = useState<GhListResult['errors']>([]);
  const [nextPage, setNextPage] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [ci, setCi] = useState<Record<string, GhCi>>({});
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  /** Answers of an older request are dropped: only the latest request may change the list. */
  const request = useRef(0);
  const asked = useRef(new Set<string>());

  const load = useCallback(async (page: number) => {
    const mine = ++request.current;
    setLoading(true);
    setFailure(null);
    try {
      const params = new URLSearchParams({ type, page: String(page) });
      if (repo) params.set('repo', repo);
      if (q.trim()) params.set('q', q.trim());
      const r = await ctx.api<GhListResult>(`/items?${params}`);
      if (mine !== request.current) return;
      setItems((cur) => (page === 1 ? r.items : [...cur, ...r.items.filter((i) => !cur.some((c) => c.ref === i.ref))]));
      setErrors(r.errors);
      setNextPage(r.nextPage);
    } catch (e) {
      if (mine !== request.current) return;
      if (page === 1) { setItems([]); setNextPage(undefined); }
      setErrors([]);
      setFailure((e as Error).message);
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [ctx, repo, type, q]);

  useEffect(() => { ctx.api<GhStatus>('/status').then(setStatus).catch((e: Error) => setStatus(toErrorStatus(e))); }, [ctx]);

  const ready = !!status?.configured && !!status.repos.length;
  useEffect(() => { if (ready) { asked.current.clear(); void load(1); } }, [ready, load]);

  // CI is asked per PR, a few at a time, so a long list does not hit GitHub all at once.
  useEffect(() => {
    const todo = items.filter((i) => i.type === 'pr' && !asked.current.has(i.ref));
    todo.forEach((i) => asked.current.add(i.ref));
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const i = todo[next++];
        const r = await ctx.api<GhChecksResult>(`/item/checks?ref=${encodeURIComponent(i.ref)}`).catch(() => undefined);
        setCi((cur) => ({ ...cur, [i.ref]: r ? r.ci : 'unknown' }));
        if (r) setDraft((cur) => ({ ...cur, [i.ref]: r.draft }));
      }
    };
    void Promise.all(Array.from({ length: Math.min(CI_CONCURRENCY, todo.length) }, worker));
  }, [items, ctx]);

  if (!status) return null;
  if (!status.configured) return <Card size="small" title="GitHub"><Typography.Text type="secondary">{status.error ?? 'Not set up'}</Typography.Text></Card>;
  if (!status.repos.length) return <Card size="small" title="GitHub"><Typography.Text type="secondary">No repositories are set. Add owner/repo values in Settings → Plugins → GitHub. You can still start a task from a pasted issue or PR link in New Task.</Typography.Text></Card>;

  return (
    <Flex vertical gap={12}>
      <Flex gap={8} wrap>
        <Select
          style={{ minWidth: 160, flex: '1 1 160px' }} allowClear placeholder="All repositories" value={repo} onChange={setRepo}
          options={status.repos.map((r) => ({ value: r, label: r }))}
        />
        <Segmented<GhFilterType> value={type} onChange={setType} options={[{ value: 'all', label: 'All' }, { value: 'issue', label: 'Issues' }, { value: 'pr', label: 'PRs' }]} />
        <Input.Search
          style={{ flex: '2 1 200px' }} placeholder="Search title and text" allowClear defaultValue={q} onSearch={setQ}
          enterButton="Search"
        />
        <Button onClick={() => { asked.current.clear(); setCi({}); void load(1); }} loading={loading}>Refresh</Button>
      </Flex>
      {failure && <Alert type="error" showIcon message={failure} />}
      {errors.map((e) => <Alert key={e.repo} type="warning" showIcon message={`${e.repo}: ${e.message}`} />)}
      <List
        size="small" bordered loading={loading && !items.length} dataSource={items}
        locale={{ emptyText: failure ? 'Nothing to show' : q.trim() ? 'No open issues or pull requests match' : 'No open issues or pull requests' }}
        loadMore={nextPage ? <Flex justify="center" style={{ padding: 8 }}><Button loading={loading} onClick={() => void load(nextPage)}>Load more</Button></Flex> : null}
        renderItem={(i) => (
          <List.Item onClick={() => setSelected(i.ref)} style={{ cursor: 'pointer' }}>
            <Flex vertical gap={4} style={{ minWidth: 0, width: '100%' }}>
              <Typography.Text strong style={{ wordBreak: 'break-word' }}>{i.title}</Typography.Text>
              <Flex gap={4} wrap align="center">
                <StateTag item={{ ...i, draft: i.draft || draft[i.ref] === true }} />
                {i.type === 'pr' && <CiTag ci={ci[i.ref]} />}
                <LabelTags item={i} />
              </Flex>
              <Flex gap={8} wrap align="center">
                <Typography.Text type="secondary">{i.ref} · {i.author || 'unknown'} · {timeAgo(i.updatedAt)}</Typography.Text>
                {i.url && <a href={i.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Open on GitHub</a>}
              </Flex>
            </Flex>
          </List.Item>
        )}
      />
      <Drawer open={!!selected} onClose={() => setSelected(null)} width="min(720px, 100vw)" destroyOnHidden title={selected ?? ''}>
        {selected && <GithubDetail ctx={ctx} itemRef={selected} />}
      </Drawer>
    </Flex>
  );
};
