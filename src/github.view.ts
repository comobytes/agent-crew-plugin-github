import type { GhFilterType, GhItem, GhPrSummary, GhTaskKind } from './github.types.js';

export type GhQuick = { involvesMe: boolean; reviewRequested: boolean; agentCrew: boolean };
export type GhPrInfo = GhPrSummary | { error: string } | undefined;

export const isSummary = (p: GhPrInfo): p is GhPrSummary => !!p && !('error' in p);

/** Which quick filters an item passes. Quick filters narrow together. `login` is empty when the account is unknown. */
export const passesQuick = (i: GhItem, q: GhQuick, login: string, pr: GhPrInfo): boolean => {
  const me = login.toLowerCase();
  if (q.involvesMe && me) {
    const mine = i.author.toLowerCase() === me || i.assignees.some((a) => a.toLowerCase() === me) || i.reviewers.some((r) => r.toLowerCase() === me);
    if (!mine) return false;
  }
  if (q.reviewRequested && !(me && i.type === 'pr' && i.reviewers.some((r) => r.toLowerCase() === me))) return false;
  if (q.agentCrew && !(i.type === 'pr' && isSummary(pr) && !!pr.task)) return false;
  return true;
};

/** Counts for the type switch: every other filter applies, the type itself does not. */
export const toCounts = (items: GhItem[], q: GhQuick, login: string, prs: Record<string, GhPrInfo>) => {
  const rows = items.filter((i) => passesQuick(i, q, login, prs[i.ref]));
  const pr = rows.filter((i) => i.type === 'pr').length;
  return { all: rows.length, pr, issue: rows.length - pr };
};

export const toVisible = (items: GhItem[], type: GhFilterType, q: GhQuick, login: string, prs: Record<string, GhPrInfo>) =>
  items.filter((i) => (type === 'all' || i.type === type) && passesQuick(i, q, login, prs[i.ref]));

/** The task the primary button starts, and why. It follows the PR's state. */
export const toPrimaryTask = (pr: GhPrInfo): { kind: GhTaskKind; label: string; hint: string } => {
  if (isSummary(pr) && pr.ci === 'failing') {
    const n = pr.checks.failed;
    return { kind: 'fix_checks', label: 'fix failing checks', hint: `suggested because ${n} check${n === 1 ? '' : 's'} fail · continues on the same branch` };
  }
  if (isSummary(pr) && pr.review === 'changes_requested') {
    return { kind: 'address_review', label: 'address review comments', hint: 'suggested because changes were requested · continues on the same branch' };
  }
  return { kind: 'review', label: 'review this PR', hint: 'reads the diff and writes a report · nothing is posted' };
};

/** The repo picker's text. No selection means every configured repository, so it says so instead of naming one. */
export const toRepoLabel = (selected: string[], all: string[]): string => {
  const shown = selected.length ? selected : all;
  if (shown.length <= 1) return shown[0] ?? '';
  return selected.length ? `${shown[0]} +${shown.length - 1}` : `all ${shown.length} repos`;
};

export const toRateText = (rate: { limit: number; remaining: number } | undefined) =>
  rate ? `api ${rate.remaining.toLocaleString('en-US')}/${rate.limit.toLocaleString('en-US')}` : '';

/** "3m ago", "2h ago", "5d ago"; a date after a month. */
export const toAgo = (iso: string, now = Date.now()): string => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return s < 30 * 86400 ? `${Math.floor(s / 86400)}d ago` : new Date(t).toLocaleDateString();
};

export const toDuration = (start: string, end: string): string => {
  const a = Date.parse(start);
  const b = Date.parse(end);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return '';
  const s = Math.round((b - a) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};
