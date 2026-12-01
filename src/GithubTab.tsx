import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Drawer } from 'antd';
import type { InputRef } from 'antd';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import type { WebPluginContext } from '@comobytes/agent-crew-sdk/web';
import { GithubDetail } from './GithubDetail';
import { GithubHeader } from './GithubHeader';
import { GithubRow } from './GithubRow';
import { GithubToolbar } from './GithubToolbar';
import { PageHeader } from '@comobytes/agent-crew-ui/PageHeader';
import { Empty, Failure, Loading, NotSetUp, RepoError } from './GithubStates';
import { TaskConfirm, type TaskConfirmValue } from './TaskConfirm';
import { BRAND } from './github.theme';
import { isSummary, toCounts, toVisible, type GhPrInfo, type GhQuick } from './github.view';
import type {
  GhFilterType, GhItem, GhListResult, GhPrsResult, GhRate, GhRunsResult, GhStatus, GhTaskKind, GhTaskLink, GhTaskResult,
} from './github.types';

const PR_BATCH = 10;
const RUNS_POLL_MS = 15_000;

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Section = styled.section`
  border: 1px solid ${BRAND.line};
  border-radius: var(--ac-radius-card, 8px);
  background: ${BRAND.panel};
`;

const SectionHead = styled.button`
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  padding: 8px 12px;
  border: 0;
  border-bottom: 1px solid ${BRAND.lineSoft};
  background: transparent;
  color: ${BRAND.text2};
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
`;

const Foot = styled.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 8px 12px;
  color: ${BRAND.muted};
  font-size: 12px;
`;

const LinkButton = styled.button`
  border: 0;
  background: transparent;
  color: ${BRAND.link};
  cursor: pointer;
`;

/** `openRun` is not part of the SDK: without it the task links are labels. */
type HostContext = WebPluginContext & {
  openRun?: (id: string) => void;
};

const ISSUES_SHOWN = 10;
const QUICK_DEFAULT: GhQuick = { involvesMe: true, reviewRequested: false, agentCrew: false };

type Target = { ref: string; kind: GhTaskKind };

type GithubTabProps = { ctx: WebPluginContext };

/** The tab: what needs doing in the configured repositories, each PR or issue one click from a task. */
export const GithubTab = ({ ctx: baseCtx }: GithubTabProps) => {
  const ctx = baseCtx as HostContext;
  const [status, setStatus] = useState<GhStatus | null>(null);
  const [repos, setRepos] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [type, setType] = useState<GhFilterType>('all');
  const [q, setQ] = useState('');
  const [quick, setQuick] = useState<GhQuick>(QUICK_DEFAULT);
  const [items, setItems] = useState<GhItem[]>([]);
  const [errors, setErrors] = useState<GhListResult['errors']>([]);
  const [nextPage, setNextPage] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [rate, setRate] = useState<GhRate | undefined>();
  const [syncedAt, setSyncedAt] = useState<number | undefined>();
  const [notes, setNotes] = useState<string[]>([]);
  const [prs, setPrs] = useState<Record<string, GhPrInfo>>({});
  const [runs, setRuns] = useState<Record<string, GhTaskLink>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [prOpen, setPrOpen] = useState(true);
  const [issueOpen, setIssueOpen] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** Answers of an older request are dropped: only the latest request may change the list. */
  const request = useRef(0);
  const asked = useRef(new Set<string>());
  const search = useRef<InputRef>(null);

  const loadStatus = useCallback(() => {
    ctx.api<GhStatus>('/status').then((s) => { setStatus(s); setRate((r) => s.rate ?? r); }).catch((e: Error) => setStatus({ configured: false, error: e.message, repos: [] }));
  }, [ctx]);
  useEffect(loadStatus, [loadStatus]);

  const active = useMemo(() => (repos.length ? repos : status?.repos ?? []).filter((r) => !hidden.includes(r)), [repos, status, hidden]);
  // The server knows the scope, so repositories are only named to narrow it: a picked set, or a hidden one of the Repositories setting.
  const narrowed = repos.length > 0 || (!!status?.explicit && active.length < status.repos.length);
  const repoParam = narrowed ? active.join(',') : '';
  const ready = !!status?.configured;

  const load = useCallback(async (page: number) => {
    const mine = ++request.current;
    setLoading(true);
    setFailure(null);
    try {
      const params = new URLSearchParams({ type: 'all', page: String(page) });
      if (repoParam) params.set('repo', repoParam);
      if (q.trim()) params.set('q', q.trim());
      const r = await ctx.api<GhListResult>(`/items?${params}`);
      if (mine !== request.current) return;
      setItems((cur) => (page === 1 ? r.items : [...cur, ...r.items.filter((i) => !cur.some((c) => c.ref === i.ref))]));
      setErrors(r.errors);
      setNextPage(r.nextPage);
      if (r.rate) setRate(r.rate);
      setNotes((cur) => (page === 1 ? r.notes : [...new Set([...cur, ...r.notes])]));
      // Cached answers keep the time GitHub last confirmed them; with more pages, the oldest one counts.
      setSyncedAt((cur) => (page === 1 || !cur || !r.syncedAt ? r.syncedAt : Math.min(cur, r.syncedAt)));
      setLoaded(true);
    } catch (e) {
      // The last good list stays on screen: a rate limit or a bad answer must not blank the tab.
      if (mine === request.current) setFailure((e as Error).message);
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [ctx, repoParam, q]);

  useEffect(() => { if (ready) { asked.current.clear(); void load(1); } }, [ready, load]);

  // Which items have a task: read from the host's runs, so it survives a reload.
  const loadRuns = useCallback(() => { ctx.api<GhRunsResult>('/runs').then((r) => setRuns(r.byRef)).catch(() => undefined); }, [ctx]);
  useEffect(() => {
    loadRuns();
    const t = setInterval(loadRuns, RUNS_POLL_MS);
    return () => clearInterval(t);
  }, [loadRuns]);

  // `/` focuses the search, unless a field already has the focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? '') && !el?.isContentEditable) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const login = status?.account?.login ?? '';
  const noTasks = !ctx.newTask;
  const visible = useMemo(() => toVisible(items, type, quick, login, prs), [items, type, quick, login, prs]);
  const counts = useMemo(() => toCounts(items, quick, login, prs), [items, quick, login, prs]);

  // Rows show the PR's checks and review. They are asked in batches of a few, so a long list is not one request per row.
  useEffect(() => {
    // The "opened by agent-crew" filter reads the summaries, so it needs all of them.
    const wanted = quick.agentCrew ? items : visible;
    const todo = wanted.filter((i) => i.type === 'pr' && !asked.current.has(i.ref)).map((i) => i.ref);
    todo.forEach((r) => asked.current.add(r));
    for (let at = 0; at < todo.length; at += PR_BATCH) {
      const refs = todo.slice(at, at + PR_BATCH);
      ctx.api<GhPrsResult>(`/prs?refs=${encodeURIComponent(refs.join(','))}`)
        .then((r) => { setPrs((cur) => ({ ...cur, ...r.prs })); if (r.rate) setRate(r.rate); })
        .catch((e: Error) => setPrs((cur) => ({ ...cur, ...Object.fromEntries(refs.map((r) => [r, { error: e.message }])) })));
    }
  }, [items, visible, quick.agentCrew, ctx]);

  const prRows = visible.filter((i) => i.type === 'pr');
  const issueRows = visible.filter((i) => i.type === 'issue');
  const shownIssues = showAll ? issueRows : issueRows.slice(0, ISSUES_SHOWN);

  /** Always through New Task: the user reviews the problem, which holds text other people wrote, and chooses the repository. */
  const hand = (draft: GhTaskResult['draft']) => { ctx.newTask?.(draft); setTimeout(loadRuns, 2_000); };
  const startTask = async (ref: string, kind: GhTaskKind, value?: TaskConfirmValue) => {
    const r = await ctx.api<GhTaskResult>('/task', { ref, kind, ...(value ?? {}) }, 'POST');
    setNotice(r.note ? `Some context could not be read: ${r.note}` : r.localMatches ? null : `No local match for ${r.repo}. Choose the repository in New Task.`);
    hand(r.draft);
  };
  const handleStart = (item: GhItem, kind: GhTaskKind) => {
    if (kind === 'issue' || item.type === 'issue') { startTask(item.ref, 'issue').catch((e: Error) => setNotice(e.message)); return; }
    setTarget({ ref: item.ref, kind });
  };
  const handleStartRef = (ref: string, kind: GhTaskKind) => {
    const item = items.find((i) => i.ref === ref);
    if (item) handleStart(item, kind);
  };
  const handleConfirm = async (value: TaskConfirmValue) => {
    if (!target) return;
    await startTask(target.ref, target.kind, value);
    setTarget(null);
  };
  const handleRefresh = async () => {
    await ctx.api('/refresh', {}, 'POST').catch((e: Error) => setNotice(e.message));
    asked.current.clear(); setPrs({}); loadStatus(); void load(1); loadRuns();
  };
  const handleRecheck = () => { setStatus(null); loadStatus(); };
  const handleQuick = (key: keyof GhQuick) => setQuick((c) => ({ ...c, [key]: !c[key] }));
  const handleHide = (repo: string) => () => setHidden((h) => [...h, repo]);
  const handleClearInvolves = () => setQuick((c) => ({ ...c, involvesMe: false }));
  const openTask = ctx.openRun ? (t: GhTaskLink) => ctx.openRun?.(t.id) : undefined;
  const handleSelect = (ref: string) => setSelected(ref);
  const handleCloseDetail = () => setSelected(null);
  const handleCancel = () => setTarget(null);
  const togglePr = () => setPrOpen((o) => !o);
  const toggleIssues = () => setIssueOpen((o) => !o);
  const handleMore = () => setShowAll(true);
  const handleNext = () => { if (nextPage) void load(nextPage); };

  if (!status) return null;
  if (!status.configured) return (
    <Page>
      <PageHeader
        command="agent-crew --plugin --github"
        title="GitHub"
        description="Open pull requests and issues, each one click from a task."
      />
      <NotSetUp
        status={status}
        onCheck={handleRecheck}
      />
    </Page>
  );

  const targetItem = target ? items.find((i) => i.ref === target.ref) : undefined;
  const targetPr = target ? prs[target.ref] : undefined;
  // Links and captions name a repository when there is one to name: a single one, or the first of the Repositories setting.
  const shownRepos = repos.length || status.explicit ? active : status.repos;
  const first = status.explicit || shownRepos.length === 1 ? shownRepos[0] : undefined;
  const scopeName = first ?? (shownRepos.length ? `${shownRepos.length} repositories` : 'your repositories');
  const webUrl = `https://${status.account?.host ?? 'github.com'}`;
  const filters = [quick.involvesMe && login ? 'involves me' : '', quick.reviewRequested ? 'review requested' : '', quick.agentCrew ? 'opened by agent-crew' : ''].filter(Boolean);
  const rowFor = (i: GhItem) => (
    <GithubRow
      key={i.ref}
      item={i}
      pr={prs[i.ref]}
      task={runs[i.ref]}
      selected={selected === i.ref}
      noTasks={noTasks}
      onSelect={handleSelect}
      onStart={handleStart}
      onOpenTask={openTask}
    />
  );

  return (
    <Page>
      <GithubHeader
        status={status}
        rate={rate}
        syncedAt={syncedAt}
        repo={first}
        loading={loading}
        onRefresh={handleRefresh}
      />
      <GithubToolbar
        ref={search}
        allRepos={status.repos}
        repos={repos}
        type={type}
        counts={counts}
        quick={quick}
        search={q}
        onRepos={setRepos}
        onType={setType}
        onQuick={handleQuick}
        onSearch={setQ}
      />
      {failure && (
        <Failure
          message={failure}
          kept={items.length > 0}
          onRetry={handleRefresh}
        />
      )}
      {notice && (
        <Alert
          type="info"
          showIcon
          closable
          message={notice}
          onClose={() => setNotice(null)}
        />
      )}
      {noTasks && (
        <Alert
          type="info"
          showIcon
          message="This version of Agent Crew cannot start a task from a plugin tab. Use New Task → GitHub instead."
        />
      )}
      {errors.filter((e) => !hidden.includes(e.repo)).map((e) => (
        <RepoError
          key={e.repo}
          repo={e.repo}
          message={e.message}
          onRemove={handleHide(e.repo)}
        />
      ))}
      {notes.map((n) => (
        <Alert
          key={n}
          type="warning"
          showIcon
          message={n}
        />
      ))}
      {!loaded && loading && <Loading />}
      {loaded && !visible.length && (
        <Empty
          repo={scopeName}
          filters={filters}
          url={first ? `${webUrl}/${first}` : `${webUrl}/issues`}
          onClear={quick.involvesMe ? handleClearInvolves : undefined}
        />
      )}
      {type !== 'issue' && prRows.length > 0 && (
        <Section>
          <SectionHead
            aria-expanded={prOpen}
            onClick={togglePr}
          >
            {prOpen ? <DownOutlined aria-hidden="true" /> : <RightOutlined aria-hidden="true" />} pull requests · {prRows.length}
          </SectionHead>
          {prOpen && prRows.map(rowFor)}
          {prOpen && (
            <Foot>
              <a
                href={first ? `${webUrl}/${first}/pulls` : `${webUrl}/pulls`}
                target="_blank"
                rel="noreferrer"
              >
                all PRs on GitHub ↗
              </a>
            </Foot>
          )}
        </Section>
      )}
      {type !== 'pr' && issueRows.length > 0 && (
        <Section>
          <SectionHead
            aria-expanded={issueOpen}
            onClick={toggleIssues}
          >
            {issueOpen ? <DownOutlined aria-hidden="true" /> : <RightOutlined aria-hidden="true" />} issues · {issueRows.length}
          </SectionHead>
          {issueOpen && shownIssues.map(rowFor)}
          {issueOpen && issueRows.length > shownIssues.length && (
            <Foot><LinkButton onClick={handleMore}>+ show {issueRows.length - shownIssues.length} more</LinkButton></Foot>
          )}
        </Section>
      )}
      {nextPage && (
        // Outside the sections: the filters may leave them empty while later pages still have matches.
        <Foot>
          <span>Only the most recently updated items are loaded. The filters apply to these.</span>
          <LinkButton onClick={handleNext}>load more</LinkButton>
        </Foot>
      )}
      <Drawer
        open={!!selected}
        onClose={handleCloseDetail}
        width="min(720px, 100vw)"
        destroyOnHidden
        title={selected ?? ''}
      >
        {selected && (
          <GithubDetail
            ctx={ctx}
            itemRef={selected}
            pr={prs[selected]}
            task={runs[selected]}
            noTasks={noTasks}
            onStart={handleStartRef}
            onOpenTask={openTask}
          />
        )}
      </Drawer>
      {target && targetItem && (
        <TaskConfirm
          item={targetItem}
          kind={target.kind}
          branch={isSummary(targetPr) ? targetPr.branch : undefined}
          onCancel={handleCancel}
          onStart={handleConfirm}
        />
      )}
    </Page>
  );
};
