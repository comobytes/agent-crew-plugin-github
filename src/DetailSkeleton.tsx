import { Skeleton } from 'antd';
import styled from 'styled-components';

const Region = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Block = styled.div`
  & .ant-skeleton.ant-skeleton { display: block; width: 100%; }
  & .ant-skeleton .ant-skeleton-input.ant-skeleton-input { display: block; width: 100%; min-width: 0; height: 60px; }
`;

type DetailSkeletonProps = {
  /** Adds a large block under the lines (the drawer as a whole). */
  block?: boolean;
};

/** The drawer, or one of its tabs, while it loads: lines under the drawer's own title. The host themes the blocks. */
export const DetailSkeleton = ({ block = false }: DetailSkeletonProps) => (
  <Region
    role="status"
    aria-label="Loading"
    aria-busy="true"
  >
    <Skeleton
      active
      title={false}
      paragraph={{ rows: 3 }}
    />
    {block && (
      <Block>
        <Skeleton.Input
          active
          block
        />
      </Block>
    )}
  </Region>
);
