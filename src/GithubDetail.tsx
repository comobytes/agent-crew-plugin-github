import { useEffect, useState } from 'react';
import { Alert, Button, Collapse, Tabs } from 'antd';
import { RightCircleOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import type { WebPluginContext } from '@comobytes/agent-crew-sdk/web';
import { Chip } from '@comobytes/agent-crew-ui/Chip';
import { FromTaskChip, Labels, StateIcon, StatusTag } from './GithubBits';
import { PanelSkeleton } from '@comobytes/agent-crew-ui/PanelSkeleton';
import { BRAND } from './github.theme';
import { isSummary, toAgo, toDuration, toPrimaryTask, type GhPrInfo } from './github.view';
import type { GhChecksResult, GhFilesResult, GhItemResult, GhTaskKind, GhTaskLink } from './github.types';

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Head = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

/** Keeps the state chip its own width in the column. */
const StateChip = styled.div`
  align-self: flex-start;
`;

const Title = styled.h3`
  margin: 0;
  color: ${BRAND.text};
  word-break: break-word;
`;

const Muted = styled.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;

const Pre = styled.pre`
  margin: 0;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ${BRAND.mono};
  font-size: 12px;
`;

const CheckRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid ${BRAND.lineSoft};
`;

const CheckLine = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const Mark = styled.span<{ $color: string }>`
  color: ${({ $color }) => $color};
  font-weight: 700;
`;

const FileRow = styled.div`
  display: flex;
  gap: 8px;
  justify-content: space-between;
  word-break: break-all;
`;

const Add = styled.span`
  color: ${BRAND.diffAdd};
`;

const Del = styled.span`
  color: ${BRAND.diffDel};
`;

const Quote = styled.div`
  padding-left: 8px;
  border-left: 3px solid ${BRAND.lineStrong};
`;

type Section<T> = { data?: T; error?: string };

/** One section that loads on its own: when it fails only that section shows the error. */
const useSection = <T,>(ctx: WebPluginContext, path: string | null): Section<T> | null => {
  const [state, setState] = useState<{ path: string; value: Section<T> } | null>(null);
  useEffect(() => {
    if (!path) return undefined;
    let stale = false;
    ctx.api<T>(path)
      .then((data) => { if (!stale) setState({ path, value: { data } }); })
      .catch((e: Error) => { if (!stale) setState({ path, value: { error: e.message } }); });
    return () => { stale = true; };
  }, [ctx, path]);
  return state && state.path === path ? state.value : null;
};

const checkMark = (status: string, conclusion: string | null) => {
  if (status !== 'completed') return { mark: '●', color: BRAND.warn };
  if (conclusion === 'success' || conclusion === 'neutral' || conclusion === 'skipped') return { mark: '✓', color: BRAND.ok };
  return { mark: '✕', color: BRAND.bad };
};

type GithubDetailProps = {
  ctx: WebPluginContext;
  itemRef: string;
  pr: GhPrInfo;
  task?: GhTaskLink;
  noTasks: boolean;
  onStart: (ref: string, kind: GhTaskKind) => void;
  onOpenTask?: (task: GhTaskLink) => void;
};

/** The selected item: its state, the task that fits it, and checks / files / conversation / body. */
export const GithubDetail = ({ ctx, itemRef, pr, task, noTasks, onStart, onOpenTask }: GithubDetailProps) => {
  const q = `ref=${encodeURIComponent(itemRef)}`;
  const main = useSection<GhItemResult>(ctx, `/item?${q}`);
  const isPr = main?.data?.item.type === 'pr';
  const files = useSection<GhFilesResult>(ctx, isPr ? `/item/files?${q}` : null);
  const checks = useSection<GhChecksResult>(ctx, isPr ? `/item/checks?${q}` : null);

  if (!main) return <PanelSkeleton block={60} />;
  if (!main.data) return (
    <Alert
      type="error"
      showIcon
      message={main.error}
    />
  );
  const { item, comments, commentsTruncated, commentsError } = main.data;
  const summary = isSummary(pr) ? pr : undefined;
  const primary = isPr ? toPrimaryTask(pr) : { kind: 'issue' as GhTaskKind, label: 'start task', hint: 'pre-filled and linked to this issue' };
  const linked = summary?.task ?? task;
  const latest = comments[comments.length - 1];
  const handlePrimary = () => onStart(itemRef, primary.kind);
  const handleContinue = () => onStart(itemRef, 'continue');
  const handleNew = () => onStart(itemRef, 'new');

  const checksTab = (
    <div>
      {!checks && <PanelSkeleton />}
      {checks?.error && (
        <Alert
          type="error"
          showIcon
          message={checks.error}
        />
      )}
      {checks?.data && !checks.data.checks.length && <Muted>No checks ran for this PR</Muted>}
      {checks?.data?.checks.map((c, i) => {
        const m = checkMark(c.status, c.conclusion);
        const failed = m.mark === '✕';
        return (
          <CheckRow key={`${c.name}-${i}`}>
            <CheckLine>
              <Mark $color={m.color}>{m.mark}</Mark>
              <span>{c.name}</span>
              <Muted>{toDuration(c.startedAt, c.completedAt)}</Muted>
              {failed && c.url && (
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  details
                </a>
              )}
            </CheckLine>
            {failed && (c.summary || c.text || c.title) && <Pre>{[c.title, c.summary, c.text].filter(Boolean).join('\n\n')}</Pre>}
          </CheckRow>
        );
      })}
      {checks?.data?.truncated && <Muted>Only the first checks are listed.</Muted>}
    </div>
  );

  const filesTab = (
    <div>
      {!files && <PanelSkeleton />}
      {files?.error && (
        <Alert
          type="error"
          showIcon
          message={files.error}
        />
      )}
      {files?.data && (
        <Collapse
          size="small"
          items={files.data.files.map((f) => ({
            key: f.filename,
            label: <FileRow><span>{f.filename}</span><span><Add>+{f.additions}</Add> <Del>−{f.deletions}</Del></span></FileRow>,
            children: f.patch ? <Pre>{f.patch}</Pre> : <Muted>No diff available (binary or too large)</Muted>,
          }))}
        />
      )}
      {files?.data?.truncated && <Muted>Only the first files are listed.</Muted>}
    </div>
  );

  const conversationTab = (
    <Panel>
      {commentsError && (
        <Alert
          type="error"
          showIcon
          message={commentsError}
        />
      )}
      {!commentsError && !comments.length && <Muted>No comments</Muted>}
      {comments.map((c) => (
        <Quote key={c.id}>
          <Muted>{c.author || 'unknown'} · {toAgo(c.createdAt)}</Muted>
          <Pre>{c.body.trim()}</Pre>
        </Quote>
      ))}
      {commentsTruncated && <Muted>Only the first comments are shown. Open the item on GitHub to read the rest.</Muted>}
      {isPr && <Muted>Inline review comments are not listed here; a task started with “comments” gets them.</Muted>}
    </Panel>
  );

  const bodyTab = <Pre>{item.body.trim() || '(no description)'}</Pre>;

  const tabs = isPr
    ? [
      { key: 'checks', label: 'checks', children: checksTab },
      { key: 'files', label: `files${files?.data ? ` ${files.data.files.length}` : ''}`, children: filesTab },
      { key: 'conversation', label: `conversation ${comments.length}`, children: conversationTab },
      { key: 'body', label: 'body', children: bodyTab },
    ]
    : [
      { key: 'conversation', label: `conversation ${comments.length}`, children: conversationTab },
      { key: 'body', label: 'body', children: bodyTab },
    ];

  return (
    <Panel>
      <Head>
        <StateChip>
          {item.state === 'merged'
            ? <Chip tone="violet"><StateIcon item={item} /> merged</Chip>
            : <StatusTag status={item.draft ? 'neutral' : item.state === 'open' ? 'ok' : 'bad'}><StateIcon item={item} /> {item.draft ? 'draft' : item.state}</StatusTag>}
        </StateChip>
        <Muted>{item.ref}</Muted>
        <Title>{item.title}</Title>
        {summary && <Muted>{item.author} wants to merge <code>{summary.branch}</code> → <code>{summary.base}</code></Muted>}
        <Actions>
          <Labels item={item} />
          {linked && isPr && (
            <>
              <FromTaskChip
                task={linked}
                onOpen={onOpenTask}
              />
              <Muted>opened by agent-crew · task “{linked.title}”</Muted>
            </>
          )}
        </Actions>
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            Open on GitHub ↗
          </a>
        )}
      </Head>
      <Actions>
        <Button
          type="primary"
          icon={<RightCircleOutlined />}
          disabled={noTasks || linked?.active}
          onClick={handlePrimary}
        >
          {primary.label}
        </Button>
        {isPr && (
          <Button
            disabled={noTasks}
            onClick={handleContinue}
          >
            continue on this branch
          </Button>
        )}
        {isPr && (
          <Button
            disabled={noTasks}
            onClick={handleNew}
          >
            new task from the PR
          </Button>
        )}
        <Muted>{linked?.active ? 'a task for this item is running' : primary.hint}</Muted>
      </Actions>
      {latest && <Quote><Muted>latest comment · {latest.author || 'unknown'} · {toAgo(latest.createdAt)}</Muted><Pre>{latest.body.trim().slice(0, 600)}</Pre></Quote>}
      <Tabs
        size="small"
        items={tabs}
      />
    </Panel>
  );
};
