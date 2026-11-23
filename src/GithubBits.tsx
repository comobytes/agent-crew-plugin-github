import { Tag } from 'antd';
import type { GhCi, GhItem } from './github.types';

/** Small pieces shared by the list, the detail and New Task. Everything from GitHub is rendered as text. */
export const stateColor = (i: Pick<GhItem, 'state'>) => (i.state === 'open' ? 'green' : i.state === 'merged' ? 'purple' : 'default');

export const StateTag = ({ item }: { item: GhItem }) => (
  <>
    <Tag color={stateColor(item)} style={{ marginInlineEnd: 4 }}>{item.type === 'pr' ? 'PR' : 'Issue'} · {item.state}</Tag>
    {item.draft && <Tag style={{ marginInlineEnd: 4 }}>draft</Tag>}
  </>
);

const CI_VIEW: Record<GhCi, { color: string; text: string }> = {
  passing: { color: 'green', text: 'CI passing' },
  failing: { color: 'red', text: 'CI failing' },
  pending: { color: 'gold', text: 'CI running' },
  none: { color: 'default', text: 'No checks' },
  unknown: { color: 'default', text: 'CI unknown' },
};

export const CiTag = ({ ci }: { ci: GhCi | undefined }) => {
  const v = CI_VIEW[ci ?? 'unknown'];
  return <Tag color={v.color} style={{ marginInlineEnd: 4 }}>{ci ? v.text : 'CI …'}</Tag>;
};

export const LabelTags = ({ item }: { item: GhItem }) => (
  <>
    {item.labels.map((l) => (
      <Tag key={l.name} style={{ marginInlineEnd: 4, borderColor: l.color ? `#${l.color}` : undefined }}>{l.name}</Tag>
    ))}
  </>
);

export const timeAgo = (iso: string) => (iso ? new Date(iso).toLocaleDateString() : '');
