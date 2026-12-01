import { Alert, Button } from 'antd';
import { ButtonGroup } from '@comobytes/agent-crew-ui/ButtonGroup';
import { CardSkeleton } from '@comobytes/agent-crew-ui/CardSkeleton';
import { EmptyState } from '@comobytes/agent-crew-ui/EmptyState';
import { SkeletonRegion } from '@comobytes/agent-crew-ui/Skeleton';
import styled from 'styled-components';
import { BRAND } from './github.theme';
import type { GhStatus } from './github.types';

const Box = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 560px;
  padding: 24px;
  border: 1px solid ${BRAND.line};
  border-radius: var(--ac-radius-card, 8px);
  background: ${BRAND.panel};
  color: ${BRAND.text2};
`;

const Heading = styled.div`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;

const Steps = styled.ol`
  margin: 0;
  padding-left: 18px;
  line-height: 1.7;
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;
`;

type NotSetUpProps = { status: GhStatus; onCheck: () => void };

/** Settings live in Toolkit → integrations; this tab only reads them, so it says what to fill in and re-checks. */
export const NotSetUp = ({ status, onCheck }: NotSetUpProps) => (
  <Box>
    <Heading>Connect GitHub to see issues and PRs here</Heading>
    <span>Fill these in at Settings → Plugins → GitHub, then check again.</span>
    {status.error && (
      <Alert
        type="warning"
        showIcon
        message={status.error}
      />
    )}
    <Steps>
      <li><b>API base URL</b>: https://api.github.com, or https://HOSTNAME/api/v3 for GitHub Enterprise.</li>
      <li><b>Token</b>: leave it empty to use <code>gh auth login</code>, or paste a fine-grained token with read access to Issues, Pull requests, Contents and Checks.</li>
      <li><b>Organizations</b> and <b>Repositories</b> are optional. Leave both empty to see everything your sign-in can access.</li>
    </Steps>
    <Actions>
      <Button
        type="primary"
        onClick={onCheck}
      >
        check again
      </Button>
    </Actions>
  </Box>
);

/** The list while its first page loads. */
export const Loading = () => (
  <SkeletonRegion>
    <CardSkeleton lines={2} />
    <CardSkeleton lines={2} />
  </SkeletonRegion>
);

type EmptyProps = { repo: string; filters: string[]; url: string; onClear?: () => void };

export const Empty = ({ repo, filters, url, onClear }: EmptyProps) => (
  <EmptyState
    title="No open issues or pull requests"
    help={<>in {repo}{filters.length ? ` · ${filters.join(', ')} on` : ''}</>}
    action={(
      <ButtonGroup>
        {onClear && (
          <Button
            size="large"
            onClick={onClear}
          >
            turn off involves me
          </Button>
        )}
        <Button
          size="large"
          type="primary"
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          open on GitHub
        </Button>
      </ButtonGroup>
    )}
  />
);

type RepoErrorProps = { repo: string; message: string; onRemove: () => void };

/** A repository or organization that cannot be read. The others still load, so this is a warning, not a stop. */
export const RepoError = ({ repo, message, onRemove }: RepoErrorProps) => (
  <Alert
    type="warning"
    showIcon
    message={`${repo}: ${message}`}
    action={(
      <Button
        size="small"
        onClick={onRemove}
      >
        hide
      </Button>
    )}
  />
);

type FailureProps = { message: string; onRetry: () => void; kept: boolean };

/** 401, rate limit and the rest. The last list stays on screen when there is one. */
export const Failure = ({ message, onRetry, kept }: FailureProps) => {
  const limited = /rate limit/i.test(message);
  const reset = message.match(/resets at ([^.]+)\./)?.[1];
  return (
    <Alert
      type={limited ? 'warning' : 'error'}
      showIcon
      message={message}
      description={kept ? 'Showing the last list that loaded.' : undefined}
      action={(
        <Button
          size="small"
          onClick={onRetry}
        >
          {limited && reset ? `retry at ${reset}` : 'retry'}
        </Button>
      )}
    />
  );
};
