export type GhType = 'issue' | 'pr';
export type GhState = 'open' | 'closed' | 'merged';
export type GhCi = 'passing' | 'failing' | 'pending' | 'none' | 'unknown';

export type GhLabel = { name: string; color: string };

/** An issue or a pull request, as the tab shows it. `ref` is `owner/repo#number`. */
export type GhItem = {
  ref: string;
  repo: string;
  number: number;
  type: GhType;
  title: string;
  author: string;
  labels: GhLabel[];
  state: GhState;
  draft: boolean;
  url: string;
  comments: number;
  updatedAt: string;
  body: string;
};

export type GhComment = { id: number; author: string; body: string; createdAt: string; url: string };
export type GhFile = { filename: string; status: string; additions: number; deletions: number; patch?: string };
export type GhCheck = { name: string; status: string; conclusion: string | null; url: string };

export type GhRef = { repo: string; number: number };
export type GhFilterType = 'all' | GhType;

export type GhStatus = { configured: boolean; error?: string; repos: string[] };
export type GhListResult = { items: GhItem[]; errors: { repo: string; message: string }[]; nextPage?: number };
export type GhItemResult = { item: GhItem; comments: GhComment[]; commentsTruncated: boolean; commentsError?: string };
export type GhFilesResult = { files: GhFile[]; truncated: boolean };
export type GhChecksResult = { ci: GhCi; checks: GhCheck[]; draft: boolean; truncated: boolean };
export type GhMatchResult = { repoPath?: string; matches: number };
