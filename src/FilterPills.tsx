import styled from 'styled-components';
import { BRAND } from './github.theme';

const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Pill = styled.label<{ $on: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  border: 1px solid ${({ $on }) => ($on ? 'var(--ac-tintAccentLine)' : BRAND.lineStrong)};
  border-radius: 999px;
  background: ${({ $on }) => ($on ? 'var(--ac-tintAccentBg)' : 'transparent')};
  color: ${({ $on }) => ($on ? BRAND.primary : BRAND.text2)};
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  &:focus-within { outline: 2px solid ${BRAND.primary}; outline-offset: 2px; }
  & > input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
`;

type FilterPillsProps<K extends string> = {
  label: string;
  options: { key: K; label: string }[];
  active: Record<K, boolean>;
  onToggle: (key: K) => void;
};

/** The app's filter pills, for filters of which several can be on: native checkboxes, so Tab and Space work. */
export const FilterPills = <K extends string>({ label, options, active, onToggle }: FilterPillsProps<K>) => (
  <Row
    role="group"
    aria-label={label}
  >
    {options.map((o) => (
      <Pill
        key={o.key}
        $on={active[o.key]}
      >
        <input
          type="checkbox"
          checked={active[o.key]}
          onChange={() => onToggle(o.key)}
        />
        {o.label}
      </Pill>
    ))}
  </Row>
);
