export type GhType = 'issue' | 'pr';
export type GhState = 'open' | 'closed' | 'merged';
export type GhCi = 'passing' | 'failing' | 'pending' | 'none' | 'unknown';
export type GhReview = 'approved' | 'changes_requested' | 'review_required' | 'none';

export type GhLabel = { name: string; color: string };

/** An issue or a pull request, as the tab shows it. `ref` is `owner/repo#number`. */
export type GhItem = {
  ref: string;
  repo: string;
  number: number;
  type: GhType;
  title: string;
  author: string;
  authorAvatar: string;
  labels: GhLabel[];
  state: GhState;
  draft: boolean;
  url: string;
  comments: number;
  updatedAt: string;
  body: string;
  assignees: string[];
  reviewers: string[];
};

export type GhComment = { id: number; author: string; body: string; createdAt: string; url: string };
export type GhFile = { filename: string; status: string; additions: number; deletions: number; patch?: string };
export type GhCheck = {
  name: string; status: string; conclusion: string | null; url: string;
  startedAt: string; completedAt: string;
  /** The check's own output, cut to a size the panel can show. Empty when the check wrote none. */
  title: string; summary: string; text: string;
};

export type GhRef = { repo: string; number: number };
export type GhFilterType = 'all' | GhType;

export type GhRate = { limit: number; remaining: number; resetAt: number };
export type GhAccount = { login: string; avatar: string; host: string };
/** `repos` is what the tab covers. `explicit`: it is exactly the Repositories setting (no organizations, not "everything"). */
export type GhStatus = { configured: boolean; error?: string; repos: string[]; explicit?: boolean; account?: GhAccount; rate?: GhRate };
export type GhListResult = {
  items: GhItem[];
  /** A repository or an organization that could not be read, by name. */
  errors: { repo: string; message: string }[];
  nextPage?: number;
  rate?: GhRate;
  /** Ways the answer is incomplete, to show to the user. */
  notes: string[];
  /** When the oldest part of this list was last checked with GitHub. */
  syncedAt?: number;
};
export type GhItemResult = { item: GhItem; comments: GhComment[]; commentsTruncated: boolean; commentsError?: string };
export type GhFilesResult = { files: GhFile[]; truncated: boolean };
export type GhChecksResult = { ci: GhCi; checks: GhCheck[]; draft: boolean; truncated: boolean };
export type GhMatchResult = { repoPath?: string; matches: number };

/** The task of Agent Crew that opened a PR, or is working on it or an issue. */
export type GhTaskLink = { id: string; title: string; status: string; active: boolean };

/** What a PR row shows. Fetched in one batch for the visible rows. */
export type GhPrSummary = {
  ref: string;
  branch: string;
  base: string;
  sha: string;
  draft: boolean;
  additions: number;
  deletions: number;
  changedFiles: number;
  comments: number;
  reviewComments: number;
  ci: GhCi;
  checks: { total: number; passed: number; failed: number; running: number; failing: string[] };
  review: GhReview;
  /** The task that opened this PR (its branch or PR link matches). */
  task?: GhTaskLink;
};
export type GhPrsResult = { prs: Record<string, GhPrSummary | { error: string }>; rate?: GhRate };

/** A task that works on the item right now (an issue's link, or a PR's). */
export type GhRunsResult = { byRef: Record<string, GhTaskLink> };

export type GhTaskKind = 'fix_checks' | 'address_review' | 'review' | 'continue' | 'new' | 'issue';
export type GhTaskContext = { checks: boolean; body: boolean; diff: boolean; comments: boolean };
export type GhAfterFinish = 'push' | 'local';
export type GhTaskRequest = { ref: string; kind: GhTaskKind; context?: Partial<GhTaskContext>; afterFinish?: GhAfterFinish };

/** The New Task draft. The host ignores the fields it does not know yet (`branch`, `existingBranch`, `afterFinish`, `repoPath`). */
export type GhTaskDraft = {
  title: string;
  problem: string;
  link: { label: string; url?: string };
  repoPath?: string;
  branch?: string;
  existingBranch?: boolean;
  afterFinish?: GhAfterFinish;
  context?: { checks?: string; body?: string; diff?: string; comments?: string };
};
export type GhTaskResult = { draft: GhTaskDraft; repo: string; localMatches: number; note?: string };
