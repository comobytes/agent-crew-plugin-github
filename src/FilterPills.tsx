import styled from 'styled-components';
import { BRAND } from './github.theme';

/** The look of the Linear plugin's state selector: a bordered bar with a caption and a dot on every pill. */
const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 14px;
  border: 1px solid ${BRAND.line};
  border-radius: var(--ac-radius-card, 8px);
  background: ${BRAND.panel};
`;

const Caption = styled.span`
  color: ${BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;

const Dot = styled.span<{ $on: boolean }>`
  color: ${({ $on }) => ($on ? BRAND.primary : BRAND.muted)};
`;

const Pill = styled.label<{ $on: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid ${({ $on }) => ($on ? 'var(--ac-tintAccentLine)' : BRAND.lineStrong)};
  border-radius: 999px;
  background: ${({ $on }) => ($on ? 'var(--ac-tintAccentBg)' : 'transparent')};
  color: ${({ $on }) => ($on ? BRAND.primary : BRAND.text2)};
  font-size: 12px;
  font-family: ${BRAND.mono};
  white-space: nowrap;
  cursor: pointer;
  &:focus-within { outline: 2px solid ${BRAND.primary}; outline-offset: 2px; }
  & > input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
`;

type FilterPillsProps<K extends string> = {
  label: string;
  /** The visible word before the pills. */
  caption: string;
  options: { key: K; label: string }[];
  active: Record<K, boolean>;
  onToggle: (key: K) => void;
};

/** The app's filter pills, for filters of which several can be on: native checkboxes, so Tab and Space work. */
export const FilterPills = <K extends string>({ label, caption, options, active, onToggle }: FilterPillsProps<K>) => (
  <Row
    role="group"
    aria-label={label}
  >
    <Caption>{caption}</Caption>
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
        <Dot
          $on={active[o.key]}
          aria-hidden="true"
        >
          ●
        </Dot>
        {o.label}
      </Pill>
    ))}
  </Row>
);
