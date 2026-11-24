/** The host's brand colors as CSS variables (the host sets `--ac-*` for the active mode). */
export const BRAND = {
  bg: 'var(--ac-bg)', panel: 'var(--ac-panel)', panel2: 'var(--ac-panel2)', line: 'var(--ac-line)', lineSoft: 'var(--ac-lineSoft)',
  text: 'var(--ac-text)', text2: 'var(--ac-text2)', muted: 'var(--ac-muted)',
  primary: 'var(--ac-primary)', ok: 'var(--ac-ok)', warn: 'var(--ac-warn)', bad: 'var(--ac-bad)', link: 'var(--ac-link)', violet: 'var(--ac-violet)',
  inset: 'var(--ac-inset)', control: 'var(--ac-control)', panelActive: 'var(--ac-panelActive)', lineStrong: 'var(--ac-lineStrong)',
  tintCyanBg: 'var(--ac-tintCyanBg)', tintCyanLine: 'var(--ac-tintCyanLine)',
  diffAdd: 'var(--ac-diffAdd)', diffDel: 'var(--ac-diffDel)', diffAddBg: 'var(--ac-diffAddBg)', diffDelBg: 'var(--ac-diffDelBg)',
  mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const;
