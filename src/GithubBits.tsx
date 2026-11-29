import styled from 'styled-components';
import type { MouseEvent, ReactNode } from 'react';
import { Chip, type ChipTone } from '@comobytes/agent-crew-ui/Chip';
import { BRAND } from './github.theme';
import { isSummary, type GhPrInfo } from './github.view';
import type { GhItem, GhReview, GhTaskLink } from './github.types';

export type Status = 'ok' | 'warn' | 'bad' | 'neutral';

const STATUS_TONE: Record<Status, ChipTone> = { ok: 'accent', warn: 'amber', bad: 'red', neutral: 'neutral' };

type StatusTagProps = { status: Status; title?: string; children: ReactNode };

/** A status word: ok is the accent, warn is amber, bad is red, neutral is muted. */
export const StatusTag = ({ status, title, children }: StatusTagProps) => (
  <Chip
    tone={STATUS_TONE[status]}
    title={title}
  >
    {children}
  </Chip>
);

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

/** Strips the button look, so the chip inside is all that shows. */
const ChipButton = styled.button`
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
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
      <Chip key={l.name}>
        <LabelDot $color={l.color ? `#${l.color}` : ''} />
        {l.name}
      </Chip>
    ))}
  </>
);

type AvatarProps = { login: string; url: string };

export const Avatar = ({ login, url }: AvatarProps) => (url ? (
  <AvatarImg
    src={url}
    alt={login}
  />
) : null);

type ChecksProps = { pr: GhPrInfo };

/** ✓ N/N, ✕ "name N failing", or ● running. */
export const ChecksChip = ({ pr }: ChecksProps) => {
  if (!pr) return <StatusTag status="neutral">checks …</StatusTag>;
  if (!isSummary(pr)) return (
    <StatusTag
      status="neutral"
      title={pr.error}
    >
      checks unknown
    </StatusTag>
  );
  const c = pr.checks;
  if (!c.total) return <StatusTag status="neutral">no checks</StatusTag>;
  if (c.failed) {
    const first = c.failing[0] ?? 'checks';
    return (
      <StatusTag
        status="bad"
        title={c.failing.join(', ')}
      >
        ✕ {first}{c.failed > 1 ? ` +${c.failed - 1}` : ''} failing
      </StatusTag>
    );
  }
  if (c.running) return <StatusTag status="warn">● {c.running} running</StatusTag>;
  return <StatusTag status="ok">✓ {c.passed}/{c.total}</StatusTag>;
};

const REVIEW_TAG: Record<GhReview, { text: string; status: Status }> = {
  approved: { text: 'approved', status: 'ok' },
  changes_requested: { text: 'changes requested', status: 'bad' },
  review_required: { text: 'review required', status: 'warn' },
  none: { text: '', status: 'neutral' },
};

type ReviewProps = { pr: GhPrInfo; draft: boolean };

export const ReviewChip = ({ pr, draft }: ReviewProps) => {
  if (draft) return <StatusTag status="neutral">draft</StatusTag>;
  if (!isSummary(pr)) return null;
  const v = REVIEW_TAG[pr.review];
  return v.text ? <StatusTag status={v.status}>{v.text}</StatusTag> : null;
};

type FromTaskProps = { task: GhTaskLink; onOpen?: (task: GhTaskLink) => void };

/** A link back to the task. The host may not offer a way to open a run yet; then it is a plain label. */
export const FromTaskChip = ({ task, onOpen }: FromTaskProps) => {
  const open = (e: MouseEvent) => { e.stopPropagation(); onOpen?.(task); };
  const chip = (
    <Chip
      tone="cyan"
      title={task.title}
    >
      ⚙ from task{onOpen ? ' →' : ''}
    </Chip>
  );
  return onOpen ? (
    <ChipButton
      type="button"
      onClick={open}
    >
      {chip}
    </ChipButton>
  ) : chip;
};
