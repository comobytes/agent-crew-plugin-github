import { Button } from 'antd';
import styled from 'styled-components';
import { Chip } from '@comobytes/agent-crew-ui/Chip';
import { Avatar } from './GithubBits';
import { PageHeader } from '@comobytes/agent-crew-ui/PageHeader';
import { BRAND } from './github.theme';
import { toAgo, toRateText } from './github.view';
import type { GhRate, GhStatus } from './github.types';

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
  loading: boolean;
  onRefresh: () => void;
};

export const GithubHeader = ({ status, rate, syncedAt, repo, loading, onRefresh }: GithubHeaderProps) => {
  const host = status.account?.host ?? 'github.com';
  return (
    <PageHeader
      command="agent-crew --plugin --github"
      title="GitHub"
      description="Open pull requests and issues, each one click from a task."
    >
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
        size="large"
        loading={loading}
        onClick={onRefresh}
      >
        refresh
      </Button>
      <Button
        size="large"
        href={`https://${host}/${repo ?? 'issues'}`}
        target="_blank"
        rel="noreferrer"
      >
        open in GitHub ↗
      </Button>
    </PageHeader>
  );
};
