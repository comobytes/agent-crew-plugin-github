import { forwardRef, useImperativeHandle, useRef, useState, type ChangeEvent, type FocusEvent } from 'react';
import { Input, Segmented, Select, type InputRef } from 'antd';
import styled from 'styled-components';
import { FilterPills } from './FilterPills';
import { IconButton } from '@comobytes/agent-crew-ui/IconButton';
import { toRepoLabel, type GhQuick } from './github.view';
import type { GhFilterType } from './github.types';

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;

/** The quick filters have their own row, like the state selector of the Linear plugin. */
const QuickRow = styled.div`
  flex-basis: 100%;
`;

const RepoSelect = styled(Select)`
  width: 320px;
  max-width: 100%;
`;

const SearchBox = styled(Input)`
  flex: 1 1 220px;
  max-width: 360px;
`;

const QUICK: { key: keyof GhQuick; label: string }[] = [
  { key: 'involvesMe', label: 'involves me' },
  { key: 'reviewRequested', label: 'review requested' },
  { key: 'agentCrew', label: 'opened by agent-crew' },
];

type GithubToolbarProps = {
  allRepos: string[];
  repos: string[];
  type: GhFilterType;
  counts: { all: number; pr: number; issue: number };
  quick: GhQuick;
  search: string;
  onRepos: (repos: string[]) => void;
  onType: (type: GhFilterType) => void;
  onQuick: (key: keyof GhQuick) => void;
  onSearch: (q: string) => void;
};

/** Repo picker, type switch with counts, search that starts from `is:open` (`/` focuses it) and the quick filters. */
export const GithubToolbar = forwardRef<InputRef, GithubToolbarProps>(({ allRepos, repos, type, counts, quick, search, onRepos, onType, onQuick, onSearch }, ref) => {
  const input = useRef<InputRef>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const [text, setText] = useState(search);
  const clear = () => {
    setText('');
    if (search) onSearch('');
    input.current?.focus();
  };
  const searchOnBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (e.currentTarget.value !== search) onSearch(e.currentTarget.value);
  };
  const changeText = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    if (!e.target.value && search) onSearch('');
  };
  return (
    <Bar>
      <RepoSelect
        mode="multiple"
        popupMatchSelectWidth={480}
        allowClear
        maxTagCount={0}
        maxTagPlaceholder={() => toRepoLabel(repos, allRepos)}
        placeholder={toRepoLabel([], allRepos)}
        value={repos}
        onChange={(v) => onRepos(v as string[])}
        options={allRepos.map((r) => ({ value: r, label: r }))}
      />
      <Segmented<GhFilterType>
        value={type}
        onChange={onType}
        options={[
          { value: 'all', label: `all ${counts.all}` },
          { value: 'pr', label: `PRs ${counts.pr}` },
          { value: 'issue', label: `issues ${counts.issue}` },
        ]}
      />
      <SearchBox
        ref={input}
        prefix="is:open"
        placeholder="search  ( / )"
        value={text}
        suffix={text ? (
          <IconButton
            size={24}
            kind="text"
            label="Clear search"
            icon={<span aria-hidden="true">✕</span>}
            onMouseDown={(e) => e.preventDefault()}
            onClick={clear}
          />
) : <span />}
        onPressEnter={(e) => onSearch(e.currentTarget.value)}
        onBlur={searchOnBlur}
        onChange={changeText}
      />
      <QuickRow>
        <FilterPills<keyof GhQuick>
          label="Show"
          caption="show"
          options={QUICK}
          active={quick}
          onToggle={onQuick}
        />
      </QuickRow>
    </Bar>
  );
});
GithubToolbar.displayName = 'GithubToolbar';
