import { useEffect, useRef, useState } from 'react';
import { Alert, Checkbox, Modal, Radio } from 'antd';
import styled from 'styled-components';
import { BRAND } from './github.theme';
import type { GhAfterFinish, GhItem, GhTaskContext, GhTaskKind } from './github.types';

const Rows = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Caption = styled.span`
  color: ${BRAND.muted};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;

const Branch = styled.code`
  color: ${BRAND.link};
  font-family: ${BRAND.mono};
  word-break: break-all;
`;

const TITLES: Record<GhTaskKind, string> = {
  fix_checks: 'Fix failing checks',
  address_review: 'Address review comments',
  review: 'Review this PR',
  continue: 'Continue on this branch',
  new: 'New task from the PR',
  issue: 'Start task',
};

const DEFAULT_CONTEXT: Record<GhTaskKind, GhTaskContext> = {
  fix_checks: { checks: true, body: false, diff: false, comments: false },
  address_review: { checks: false, body: false, diff: true, comments: true },
  review: { checks: true, body: true, diff: true, comments: true },
  continue: { checks: false, body: true, diff: false, comments: false },
  new: { checks: false, body: true, diff: false, comments: false },
  issue: { checks: false, body: true, diff: false, comments: false },
};

const OPTIONS: { key: keyof GhTaskContext; label: string }[] = [
  { key: 'checks', label: 'check output' },
  { key: 'body', label: 'PR body' },
  { key: 'diff', label: 'diff' },
  { key: 'comments', label: 'comments' },
];

export type TaskConfirmValue = { context: GhTaskContext; afterFinish: GhAfterFinish };

type TaskConfirmProps = {
  item: GhItem;
  kind: GhTaskKind;
  branch?: string;
  /** Whether the host can start a task on an existing branch and push it. Without it the draft only mentions the branch. */
  hostBranches: boolean;
  onCancel: () => void;
  onStart: (value: TaskConfirmValue) => Promise<void>;
};

/** The confirm step for a PR task: the branch, what happens after, and what the agent gets to read. */
export const TaskConfirm = ({ item, kind, branch, hostBranches, onCancel, onStart }: TaskConfirmProps) => {
  const onBranch = kind !== 'new' && !!branch;
  const [context, setContext] = useState<GhTaskContext>(DEFAULT_CONTEXT[kind]);
  const [afterFinish, setAfterFinish] = useState<GhAfterFinish>(onBranch ? 'push' : 'local');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (key: keyof GhTaskContext) => () => setContext((c) => ({ ...c, [key]: !c[key] }));
  const handleOk = async () => {
    setBusy(true);
    setError(null);
    try { await onStart({ context, afterFinish }); } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  /** ⌘↵ / Ctrl+↵ starts the task, as the button says. The latest handler is kept in a ref so the listener is added once. */
  const start = useRef(handleOk);
  start.current = handleOk;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void start.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Modal
      open
      title={`${TITLES[kind]} · ${item.ref}`}
      okText="start task ⌘↵"
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={busy}
      destroyOnHidden
    >
      <Rows>
        <Field>
          <Caption>branch</Caption>
          {onBranch
            ? <span><Branch>{branch}</Branch> · the PR branch, checked out in a worktree, not a new branch</span>
            : <span>a new branch</span>}
        </Field>
        {onBranch && (
          <Field>
            <Caption>after it finishes</Caption>
            <Radio.Group value={afterFinish} onChange={(e) => setAfterFinish(e.target.value as GhAfterFinish)}>
              <Radio value="push">push to the PR</Radio>
              <Radio value="local">keep local</Radio>
            </Radio.Group>
          </Field>
        )}
        <Field>
          <Caption>context the agent gets</Caption>
          <div>
            {OPTIONS.filter((o) => item.type === 'pr' || o.key === 'body' || o.key === 'comments').map((o) => (
              <Checkbox
                key={o.key}
                checked={context[o.key]}
                onChange={toggle(o.key)}
              >
                {o.label}
              </Checkbox>
            ))}
          </div>
        </Field>
        {onBranch && !hostBranches && (
          <Alert
            type="info"
            showIcon
            message="This version of Agent Crew cannot check out an existing branch yet. The task is pre-filled and names the branch; pushing goes through Agent Crew's own Push."
          />
        )}
        {error && <Alert type="error" showIcon message={error} />}
      </Rows>
    </Modal>
  );
};
