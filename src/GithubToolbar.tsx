import { forwardRef } from 'react';
import { Input, Segmented, Select, Tag, type InputRef } from 'antd';
import styled from 'styled-components';
import type { GhQuick } from './github.view';
import type { GhFilterType } from './github.types';

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;

const RepoSelect = styled(Select)`
  min-width: 200px;
`;

const SearchBox = styled(Input)`
  flex: 1 1 220px;
  max-width: 360px;
`;

const Quick = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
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

const repoLabel = (repos: string[], all: string[]) => {
  const shown = repos.length ? repos : all;
  return shown.length > 1 ? `${shown[0]} +${shown.length - 1}` : shown[0] ?? '';
};

/** Repo picker, type switch with counts, search that starts from `is:open` (`/` focuses it) and the quick filters. */
export const GithubToolbar = forwardRef<InputRef, GithubToolbarProps>(({ allRepos, repos, type, counts, quick, search, onRepos, onType, onQuick, onSearch }, ref) => {
  const toggle = (key: keyof GhQuick) => () => onQuick(key);
  return (
    <Bar>
      <RepoSelect
        mode="multiple"
        allowClear
        maxTagCount={0}
        maxTagPlaceholder={() => repoLabel(repos, allRepos)}
        placeholder={repoLabel([], allRepos)}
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
        ref={ref}
        allowClear
        prefix="is:open"
        placeholder="search  ( / )"
        defaultValue={search}
        onPressEnter={(e) => onSearch(e.currentTarget.value)}
        onBlur={(e) => { if (e.currentTarget.value !== search) onSearch(e.currentTarget.value); }}
        onChange={(e) => { if (!e.target.value && search) onSearch(''); }}
      />
      <Quick>
        {QUICK.map((q) => (
          <Tag.CheckableTag
            key={q.key}
            checked={quick[q.key]}
            onChange={toggle(q.key)}
          >
            {q.label}
          </Tag.CheckableTag>
        ))}
      </Quick>
    </Bar>
  );
});
GithubToolbar.displayName = 'GithubToolbar';
