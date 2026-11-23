import { useEffect, useState } from 'react';
import { Alert, Collapse, Flex, Spin, Typography } from 'antd';
import type { WebPluginContext } from '@agent-crew/plugin-sdk/web';
import { CiTag, LabelTags, StateTag, timeAgo } from './GithubBits';
import type { GhChecksResult, GhFilesResult, GhItemResult } from './github.types';

type Section<T> = { data?: T; error?: string };

const Text = ({ children }: { children: string }) => (
  <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0, fontFamily: 'inherit' }}>{children}</pre>
);

/** One section that loads on its own: when it fails only that section shows the error. */
function useSection<T>(ctx: WebPluginContext, path: string | null): Section<T> | null {
  const [state, setState] = useState<{ path: string; value: Section<T> } | null>(null);
  useEffect(() => {
    if (!path) return;
    let stale = false;
    ctx.api<T>(path)
      .then((data) => { if (!stale) setState({ path, value: { data } }); })
      .catch((e: Error) => { if (!stale) setState({ path, value: { error: e.message } }); });
    return () => { stale = true; };
  }, [ctx, path]);
  return state && state.path === path ? state.value : null;
}

/** The body and comments of an issue or PR; a PR adds changed files and check results. */
export const GithubDetail = ({ ctx, itemRef }: { ctx: WebPluginContext; itemRef: string }) => {
  const q = `ref=${encodeURIComponent(itemRef)}`;
  const main = useSection<GhItemResult>(ctx, `/item?${q}`);
  const isPr = main?.data?.item.type === 'pr';
  const files = useSection<GhFilesResult>(ctx, isPr ? `/item/files?${q}` : null);
  const checks = useSection<GhChecksResult>(ctx, isPr ? `/item/checks?${q}` : null);

  if (!main) return <Flex justify="center"><Spin /></Flex>;
  if (!main.data) return <Alert type="error" showIcon message={main.error} />;
  const { item, comments, commentsTruncated, commentsError } = main.data;

  return (
    <Flex vertical gap={16}>
      <Flex vertical gap={4}>
        <Typography.Title level={5} style={{ margin: 0, wordBreak: 'break-word' }}>{item.title}</Typography.Title>
        <Flex gap={4} wrap align="center">
          <StateTag item={item} />
          {checks?.data && <CiTag ci={checks.data.ci} />}
          <LabelTags item={item} />
        </Flex>
        <Typography.Text type="secondary">{item.ref} · {item.author || 'unknown'} · {timeAgo(item.updatedAt)}</Typography.Text>
        {item.url && <a href={item.url} target="_blank" rel="noreferrer">Open on GitHub</a>}
      </Flex>

      <section>
        <Typography.Title level={5}>Description</Typography.Title>
        <Text>{item.body.trim() || '(no description)'}</Text>
      </section>

      <section>
        <Typography.Title level={5}>Comments ({comments.length}{commentsTruncated ? '+' : ''})</Typography.Title>
        {commentsError && <Alert type="error" showIcon message={commentsError} />}
        {!commentsError && !comments.length && <Typography.Text type="secondary">No comments</Typography.Text>}
        <Flex vertical gap={8}>
          {comments.map((c) => (
            <div key={c.id} style={{ borderLeft: '3px solid rgba(128,128,128,.4)', paddingLeft: 8 }}>
              <Typography.Text type="secondary">{c.author || 'unknown'} · {timeAgo(c.createdAt)}</Typography.Text>
              <Text>{c.body.trim()}</Text>
            </div>
          ))}
        </Flex>
        {commentsTruncated && <Typography.Text type="secondary">Only the first comments are shown. Open the item on GitHub to read the rest.</Typography.Text>}
        {item.type === 'pr' && <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>Inline review comments are not shown.</Typography.Paragraph>}
      </section>

      {isPr && (
        <section>
          <Typography.Title level={5}>Checks</Typography.Title>
          {!checks && <Spin size="small" />}
          {checks?.error && <Alert type="error" showIcon message={checks.error} />}
          {checks?.data && !checks.data.checks.length && <Typography.Text type="secondary">No checks ran for this PR</Typography.Text>}
          <Flex vertical gap={4}>
            {checks?.data?.checks.map((c, i) => (
              <Typography.Text key={`${c.name}-${i}`}>
                {c.url ? <a href={c.url} target="_blank" rel="noreferrer">{c.name}</a> : c.name} · {c.conclusion ?? c.status}
              </Typography.Text>
            ))}
          </Flex>
        </section>
      )}

      {isPr && (
        <section>
          <Typography.Title level={5}>Changed files{files?.data ? ` (${files.data.files.length}${files.data.truncated ? '+' : ''})` : ''}</Typography.Title>
          {!files && <Spin size="small" />}
          {files?.error && <Alert type="error" showIcon message={files.error} />}
          {files?.data && (
            <Collapse
              size="small"
              items={files.data.files.map((f) => ({
                key: f.filename,
                label: <span style={{ wordBreak: 'break-all' }}>{f.filename} <Typography.Text type="secondary">{f.status} +{f.additions} −{f.deletions}</Typography.Text></span>,
                children: f.patch ? <pre style={{ margin: 0, overflowX: 'auto', fontSize: 12 }}>{f.patch}</pre> : <Typography.Text type="secondary">No diff available (binary or too large)</Typography.Text>,
              }))}
            />
          )}
          {files?.data?.truncated && <Typography.Text type="secondary">Only the first files are listed.</Typography.Text>}
        </section>
      )}
    </Flex>
  );
};
