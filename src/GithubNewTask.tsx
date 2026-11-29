import { useEffect, useState } from 'react';
import { AutoComplete, Button, Flex, Tag, Typography } from 'antd';
import styled from 'styled-components';
import type { NewTaskDraft, NewTaskProps } from '@comobytes/agent-crew-sdk/web';
import { toDraftFromItem } from './github.mappers';
import type { GhItemResult, GhListResult, GhMatchResult, GhStatus } from './github.types';

/** The host fills the repository from `repoPath` once its New Task draft accepts it; older hosts ignore the extra field. */
type DraftWithRepo = NewTaskDraft & { repoPath?: string };

const LinkedBox = styled(Flex)`
  margin-bottom: 12px;
`;

const Picker = styled.div`
  margin-bottom: 12px;
`;

const RefInput = styled(AutoComplete<string>)`
  && { flex: 1; }
`;

/** Start a task from a GitHub issue or PR: pick one from the list, or paste owner/repo#123 or its link. */
export const GithubNewTask = ({ ctx, open, linked, onPick, onClear }: NewTaskProps) => {
  const [status, setStatus] = useState<GhStatus | null>(null);
  const [list, setList] = useState<GhListResult['items']>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    ctx.api<GhStatus>('/status').then(async (s) => {
      setStatus(s);
      if (s.configured) {
        const r = await ctx.api<GhListResult>('/items').catch((e: Error) => { setError(e.message); return null; });
        setList(r?.items ?? []);
      }
    }).catch((e: Error) => setStatus({ configured: false, error: e.message, repos: [] }));
  }, [open, ctx]);

  const load = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      const { item } = await ctx.api<GhItemResult>(`/item?ref=${encodeURIComponent(value)}`);
      const match = await ctx.api<GhMatchResult>(`/match?repo=${encodeURIComponent(item.repo)}`).catch(() => ({ matches: 0 }) as GhMatchResult);
      const draft: DraftWithRepo = { ...toDraftFromItem(item), ...(match.repoPath ? { repoPath: match.repoPath } : {}) };
      onPick(draft);
      setNote(match.repoPath ? `Using local repository ${match.repoPath}` : match.matches > 1 ? `Several local repositories match ${item.repo}. Choose the repository below.` : `No local match for ${item.repo}. Choose the repository below.`);
      setText('');
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const unlink = () => {
    setNote(null);
    onClear();
  };

  if (!status) return null;
  if (!status.configured) return <Typography.Paragraph type="secondary">GitHub: {status.error ?? 'not set up'}</Typography.Paragraph>;
  if (linked) return (
    <LinkedBox vertical>
      <Flex
        gap={8}
        align="center"
      >
        <Typography.Text type="secondary">Linked to GitHub</Typography.Text>
        <Tag
          closable
          onClose={unlink}
        >
          {linked}
        </Tag>
      </Flex>
      {note && <Typography.Text type="secondary">{note}</Typography.Text>}
    </LinkedBox>
  );
  return (
    <Picker>
      <Flex gap={8}>
        <RefInput
          value={text}
          onChange={setText}
          onSelect={(v: string) => void load(v)}
          disabled={busy}
          popupMatchSelectWidth
          options={list.map((i) => ({ value: i.ref, label: `${i.ref} · ${i.title} (${i.type === 'pr' ? 'PR' : 'issue'})` }))}
          placeholder="Start from a GitHub issue or PR: pick one or paste owner/repo#123 / its link"
          filterOption={(input, o) => String(o?.label ?? '').toLowerCase().includes(input.toLowerCase())}
        />
        <Button
          loading={busy}
          disabled={!text.trim()}
          onClick={() => void load(text.trim())}
        >
          Load
        </Button>
      </Flex>
      {error && <Typography.Text type="secondary">{error}</Typography.Text>}
    </Picker>
  );
};
