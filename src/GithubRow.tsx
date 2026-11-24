import styled from 'styled-components';
import { Avatar, ChecksChip, FromTaskChip, Labels, ReviewChip, StateIcon } from './GithubBits';
import { TaskButton } from './TaskButton';
import { BRAND } from './github.theme';
import { isSummary, toAgo, type GhPrInfo } from './github.view';
import type { GhItem, GhTaskKind, GhTaskLink } from './github.types';

const Row = styled.div<{ $selected: boolean }>`
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 10px 12px;
  border-bottom: 1px solid ${BRAND.lineSoft};
  background: ${({ $selected }) => ($selected ? BRAND.panelActive : 'transparent')};
  cursor: pointer;

  &:hover {
    background: ${BRAND.panel2};
  }
`;

const Main = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;

const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
`;

const Title = styled.span`
  color: ${BRAND.text};
  font-weight: 600;
  word-break: break-word;
`;

const Meta = styled.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;

const Branch = styled.code`
  color: ${BRAND.text2};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;

const Plus = styled.span`
  color: ${BRAND.diffAdd};
  font-size: 12px;
`;

const Minus = styled.span`
  color: ${BRAND.diffDel};
  font-size: 12px;
`;

type GithubRowProps = {
  item: GhItem;
  pr: GhPrInfo;
  task?: GhTaskLink;
  selected: boolean;
  /** The host cannot start a task from a plugin (no `newTask`). */
  noTasks: boolean;
  onSelect: (ref: string) => void;
  onStart: (item: GhItem, kind: GhTaskKind) => void;
  onOpenTask?: (task: GhTaskLink) => void;
};

/** One PR or issue: what it is, how it is doing, and the task that fits it. */
export const GithubRow = ({ item, pr, task, selected, noTasks, onSelect, onStart, onOpenTask }: GithubRowProps) => {
  const summary = isSummary(pr) ? pr : undefined;
  const draft = item.draft || summary?.draft === true;
  const linked = summary?.task ?? task;
  const handleSelect = () => onSelect(item.ref);
  const comments = (summary ? summary.comments + summary.reviewComments : item.comments);
  return (
    <Row
      $selected={selected}
      onClick={handleSelect}
    >
      <StateIcon
        item={item}
        draft={draft}
      />
      <Main>
        <Line>
          <Title>{item.title}</Title>
          <Labels item={item} />
        </Line>
        <Line>
          <Meta>#{item.number}</Meta>
          <Avatar
            login={item.author}
            url={item.authorAvatar}
          />
          <Meta>{item.author || 'unknown'}</Meta>
          {summary && <Branch>{summary.branch} → {summary.base}</Branch>}
          {item.type === 'pr' && summary?.task && (
            <FromTaskChip
              task={summary.task}
              onOpen={onOpenTask}
            />
          )}
        </Line>
        {item.type === 'pr' && (
          <Line>
            <ChecksChip pr={pr} />
            <ReviewChip
              pr={pr}
              draft={draft}
            />
            {summary && <Plus>+{summary.additions}</Plus>}
            {summary && <Minus>−{summary.deletions}</Minus>}
            {summary && <Meta>{summary.changedFiles} files</Meta>}
          </Line>
        )}
        <Line>
          <Meta>💬 {comments}</Meta>
          <Meta>updated {toAgo(item.updatedAt)}</Meta>
        </Line>
      </Main>
      <TaskButton
        item={item}
        pr={pr}
        running={linked}
        disabled={noTasks}
        onStart={onStart}
        onOpenTask={onOpenTask}
      />
    </Row>
  );
};
