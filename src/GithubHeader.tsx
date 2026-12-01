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

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
`;

/** Stretched, so the account chip is as high as the button next to it. */
const AccountRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: stretch;
  justify-content: flex-end;
  /* The large chip has the height of a default button; this one is large. */
  & > span { height: auto; }
`;

const SyncRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: flex-end;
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
      <Actions>
        <AccountRow>
          {status.account && (
            <Chip large>
              <Avatar
                login={status.account.login}
                url={status.account.avatar}
              />
              {status.account.login} · {host}
            </Chip>
          )}
          <Button
            size="large"
            href={`https://${host}/${repo ?? 'issues'}`}
            target="_blank"
            rel="noreferrer"
          >
            open in GitHub ↗
          </Button>
        </AccountRow>
        <SyncRow>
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
        </SyncRow>
      </Actions>
    </PageHeader>
  );
};
