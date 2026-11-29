import { Button } from 'antd';
import styled from 'styled-components';
import { Chip } from './Chip';
import { Avatar } from './GithubBits';
import { BRAND } from './github.theme';
import { toAgo, toRateText } from './github.view';
import type { GhRate, GhStatus } from './github.types';

const Bar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const Command = styled.code`
  color: ${BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;

const Heading = styled.span`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;

const Right = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
`;

const Rate = styled.span<{ $low: boolean }>`
  color: ${({ $low }) => ($low ? BRAND.warn : BRAND.muted)};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;

type GithubHeaderProps = {
  status: GhStatus;
  rate?: GhRate;
  syncedAt?: number;
  /** The repository to name and link, when there is one. */
  repo?: string;
  prs: number;
  issues: number;
  loading: boolean;
  onRefresh: () => void;
};

export const GithubHeader = ({ status, rate, syncedAt, repo, prs, issues, loading, onRefresh }: GithubHeaderProps) => {
  const host = status.account?.host ?? 'github.com';
  return (
    <Bar>
      <Title>
        <Command>{repo ? `gh list --repo ${repo} --state open` : 'gh search issues --include-prs --state open'}</Command>
        <Heading>GitHub · issues &amp; pull requests · {prs} PRs · {issues} issues</Heading>
      </Title>
      <Right>
        {status.account && (
          <Chip>
            <Avatar
              login={status.account.login}
              url={status.account.avatar}
            />
            {status.account.login} · {host}
          </Chip>
        )}
        {rate && (
          <Rate
            $low={rate.remaining < rate.limit * 0.1}
            title={`resets at ${new Date(rate.resetAt).toLocaleTimeString()}`}
          >
            {toRateText(rate)}
          </Rate>
        )}
        {syncedAt && <Rate $low={false}>synced {toAgo(new Date(syncedAt).toISOString())}</Rate>}
        <Button
          size="small"
          loading={loading}
          onClick={onRefresh}
        >
          refresh
        </Button>
        <Button
          size="small"
          href={`https://${host}/${repo ?? 'issues'}`}
          target="_blank"
          rel="noreferrer"
        >
          open in GitHub ↗
        </Button>
      </Right>
    </Bar>
  );
};
