import { Button, Dropdown, type MenuProps } from 'antd';
import styled from 'styled-components';
import type { MouseEvent } from 'react';
import { BRAND } from './github.theme';
import { isSummary, toPrimaryTask, type GhPrInfo } from './github.view';
import type { GhItem, GhTaskKind, GhTaskLink } from './github.types';

const Group = styled.span`
  display: inline-flex;
  flex: none;
`;

const Running = styled.button`
  padding: 2px 8px;
  border: 1px solid ${BRAND.tintCyanLine};
  border-radius: 4px;
  background: ${BRAND.tintCyanBg};
  color: ${BRAND.link};
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
`;

const KIND_LABEL: Record<GhTaskKind, string> = {
  fix_checks: 'fix failing checks',
  address_review: 'address review comments',
  review: 'review this PR',
  continue: 'continue on this branch',
  new: 'new task from the PR',
  issue: 'start task',
};
const KIND_HINT: Record<GhTaskKind, string> = {
  fix_checks: 'reads the failing check output, continues on the PR branch',
  address_review: 'works through the open review threads on the PR branch',
  review: 'reads the diff and writes a review report; nothing is posted',
  continue: 'a blank task checked out on the PR branch',
  new: 'title, body and link, on a new branch',
  issue: '',
};
const PR_KINDS: GhTaskKind[] = ['fix_checks', 'address_review', 'review', 'continue', 'new'];

type TaskButtonProps = {
  item: GhItem;
  pr: GhPrInfo;
  /** The task that works on this item now. */
  running?: GhTaskLink;
  disabled?: boolean;
  onStart: (item: GhItem, kind: GhTaskKind) => void;
  onOpenTask?: (task: GhTaskLink) => void;
};

/** A split button: the first menu entry follows the PR's state; an issue only offers "start task". */
export const TaskButton = ({ item, pr, running, disabled, onStart, onOpenTask }: TaskButtonProps) => {
  if (running?.active) {
    const open = (e: MouseEvent) => { e.stopPropagation(); onOpenTask?.(running); };
    return <Running onClick={open} title={running.title}>● task running{onOpenTask ? ' →' : ''}</Running>;
  }
  const isPr = item.type === 'pr';
  const primary = isPr ? toPrimaryTask(pr).kind : 'issue';
  const kinds = isPr ? [primary, ...PR_KINDS.filter((k) => k !== primary)] : [];
  const items: MenuProps['items'] = kinds.map((k) => ({
    key: k,
    label: <span>{KIND_LABEL[k]}{k === primary && isSummary(pr) ? ' ·  suggested' : ''}<br /><small>{KIND_HINT[k]}</small></span>,
  }));
  const handleMenu: MenuProps['onClick'] = ({ key, domEvent }) => { domEvent.stopPropagation(); onStart(item, key as GhTaskKind); };
  const handleMain = (e: MouseEvent) => { e.stopPropagation(); onStart(item, primary); };
  const stop = (e: MouseEvent) => e.stopPropagation();
  if (!isPr) return <Group onClick={stop}><Button size="small" disabled={disabled} onClick={handleMain}>▶ task</Button></Group>;
  return (
    <Group onClick={stop}>
      <Dropdown.Button
        size="small"
        disabled={disabled}
        onClick={handleMain}
        menu={{ items, onClick: handleMenu }}
        trigger={['click']}
      >
        ▶ task
      </Dropdown.Button>
    </Group>
  );
};
