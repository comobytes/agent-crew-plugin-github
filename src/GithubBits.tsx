import styled from 'styled-components';
import type { MouseEvent } from 'react';
import { BRAND } from './github.theme';
import { isSummary, type GhPrInfo } from './github.view';
import type { GhItem, GhReview, GhTaskLink } from './github.types';

const Chip = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border: 1px solid ${({ $color }) => $color};
  border-radius: 4px;
  color: ${({ $color }) => $color};
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
`;

const LabelDot = styled.span<{ $color: string }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color || BRAND.muted};
`;

const Icon = styled.span<{ $color: string }>`
  color: ${({ $color }) => $color};
  font-size: 14px;
  line-height: 1;
`;

const TaskLinkChip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border: 1px solid ${BRAND.tintCyanLine};
  border-radius: 4px;
  background: ${BRAND.tintCyanBg};
  color: ${BRAND.link};
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
`;

const AvatarImg = styled.img`
  width: 16px;
  height: 16px;
  border-radius: 50%;
`;

const colorOfItem = (i: GhItem) => {
  if (i.state === 'merged') return BRAND.violet;
  if (i.state === 'closed') return BRAND.bad;
  return i.draft ? BRAND.muted : BRAND.ok;
};

type StateIconProps = { item: GhItem; draft?: boolean };

/** Green for an open PR or issue, grey for a draft, purple when merged. */
export const StateIcon = ({ item, draft }: StateIconProps) => (
  <Icon
    $color={colorOfItem({ ...item, draft: item.draft || draft === true })}
    title={`${item.type === 'pr' ? 'Pull request' : 'Issue'} · ${item.state}${item.draft || draft ? ' · draft' : ''}`}
  >
    {item.type === 'pr' ? '⑂' : '◉'}
  </Icon>
);

type LabelsProps = { item: GhItem };

export const Labels = ({ item }: LabelsProps) => (
  <>
    {item.labels.map((l) => (
      <Chip
        key={l.name}
        $color={BRAND.text2}
      >
        <LabelDot $color={l.color ? `#${l.color}` : ''} />
        {l.name}
      </Chip>
    ))}
  </>
);

type AvatarProps = { login: string; url: string };

export const Avatar = ({ login, url }: AvatarProps) => (url ? <AvatarImg src={url} alt={login} /> : null);

type ChecksProps = { pr: GhPrInfo };

/** ✓ N/N, ✕ "name N failing", or ● running. */
export const ChecksChip = ({ pr }: ChecksProps) => {
  if (!pr) return <Chip $color={BRAND.muted}>checks …</Chip>;
  if (!isSummary(pr)) return <Chip $color={BRAND.muted} title={pr.error}>checks unknown</Chip>;
  const c = pr.checks;
  if (!c.total) return <Chip $color={BRAND.muted}>no checks</Chip>;
  if (c.failed) {
    const first = c.failing[0] ?? 'checks';
    return <Chip $color={BRAND.bad} title={c.failing.join(', ')}>✕ {first}{c.failed > 1 ? ` +${c.failed - 1}` : ''} failing</Chip>;
  }
  if (c.running) return <Chip $color={BRAND.warn}>● {c.running} running</Chip>;
  return <Chip $color={BRAND.ok}>✓ {c.passed}/{c.total}</Chip>;
};

const REVIEW_TEXT: Record<GhReview, { text: string; color: string }> = {
  approved: { text: 'approved', color: BRAND.ok },
  changes_requested: { text: 'changes requested', color: BRAND.bad },
  review_required: { text: 'review required', color: BRAND.warn },
  none: { text: '', color: BRAND.muted },
};

type ReviewProps = { pr: GhPrInfo; draft: boolean };

export const ReviewChip = ({ pr, draft }: ReviewProps) => {
  if (draft) return <Chip $color={BRAND.muted}>draft</Chip>;
  if (!isSummary(pr)) return null;
  const v = REVIEW_TEXT[pr.review];
  return v.text ? <Chip $color={v.color}>{v.text}</Chip> : null;
};

type FromTaskProps = { task: GhTaskLink; onOpen?: (task: GhTaskLink) => void };

/** A link back to the task. The host may not offer a way to open a run yet; then it is a plain label. */
export const FromTaskChip = ({ task, onOpen }: FromTaskProps) => {
  const open = (e: MouseEvent) => { e.stopPropagation(); onOpen?.(task); };
  return <TaskLinkChip as={onOpen ? 'button' : 'span'} onClick={open} title={task.title}>⚙ from task{onOpen ? ' →' : ''}</TaskLinkChip>;
};
