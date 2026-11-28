// ../../../Documents/comobytes/agent-crew/node_modules/@comobytes/agent-crew-sdk/dist/web.js
var defineWebPlugin = (definition) => definition;

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubNewTask.tsx
const __shared_react_0 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect, useState } = __shared_react_0;
const __shared_antd_1 = globalThis.__AGENT_CREW__.shared["antd"];
const { AutoComplete, Button, Flex, Tag, Typography } = __shared_antd_1;

// ../agent-crew-plugin-github-20261128-f64c94/src/github.mappers.ts
var kind = (i) => i.type === "pr" ? "pull request" : "issue";
var toDraftFromItem = (item) => ({
  title: `${item.repo}#${item.number}: ${item.title}`,
  problem: [
    `GitHub ${kind(item)} ${item.ref}: ${item.title}`,
    ...item.url ? [item.url] : [],
    "",
    item.body.trim() || "(no description)",
    ...item.comments ? ["", `${item.comments} comment${item.comments === 1 ? "" : "s"} on GitHub${item.url ? `: ${item.url}` : ""}`] : []
  ].join("\n"),
  link: { label: item.ref, url: item.url || void 0 }
});

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubNewTask.tsx
const __shared_react_jsx_runtime_2 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx, jsxs } = __shared_react_jsx_runtime_2;
var GithubNewTask = ({ ctx, open, linked, onPick, onClear }) => {
  const [status, setStatus] = useState(null);
  const [list, setList] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  useEffect(() => {
    if (!open) return;
    setError(null);
    ctx.api("/status").then(async (s) => {
      setStatus(s);
      if (s.configured) {
        const r = await ctx.api("/items").catch((e) => {
          setError(e.message);
          return null;
        });
        setList(r?.items ?? []);
      }
    }).catch((e) => setStatus({ configured: false, error: e.message, repos: [] }));
  }, [open, ctx]);
  const load = async (value) => {
    setBusy(true);
    setError(null);
    try {
      const { item } = await ctx.api(`/item?ref=${encodeURIComponent(value)}`);
      const match = await ctx.api(`/match?repo=${encodeURIComponent(item.repo)}`).catch(() => ({ matches: 0 }));
      const draft = { ...toDraftFromItem(item), ...match.repoPath ? { repoPath: match.repoPath } : {} };
      onPick(draft);
      setNote(match.repoPath ? `Using local repository ${match.repoPath}` : match.matches > 1 ? `Several local repositories match ${item.repo}. Choose the repository below.` : `No local match for ${item.repo}. Choose the repository below.`);
      setText("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  if (!status) return null;
  if (!status.configured) return /* @__PURE__ */ jsxs(Typography.Paragraph, { type: "secondary", children: [
    "GitHub: ",
    status.error ?? "not set up"
  ] });
  if (linked) return /* @__PURE__ */ jsxs(Flex, { vertical: true, style: { marginBottom: 12 }, children: [
    /* @__PURE__ */ jsxs(Flex, { gap: 8, align: "center", children: [
      /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: "Linked to GitHub" }),
      /* @__PURE__ */ jsx(Tag, { closable: true, onClose: () => {
        setNote(null);
        onClear();
      }, children: linked })
    ] }),
    note && /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: note })
  ] });
  return /* @__PURE__ */ jsxs("div", { style: { marginBottom: 12 }, children: [
    /* @__PURE__ */ jsxs(Flex, { gap: 8, children: [
      /* @__PURE__ */ jsx(
        AutoComplete,
        {
          style: { flex: 1 },
          value: text,
          onChange: setText,
          onSelect: (v) => void load(v),
          disabled: busy,
          popupMatchSelectWidth: true,
          options: list.map((i) => ({ value: i.ref, label: `${i.ref} \xB7 ${i.title} (${i.type === "pr" ? "PR" : "issue"})` })),
          placeholder: "Start from a GitHub issue or PR: pick one or paste owner/repo#123 / its link",
          filterOption: (input, o) => String(o?.label ?? "").toLowerCase().includes(input.toLowerCase())
        }
      ),
      /* @__PURE__ */ jsx(Button, { loading: busy, disabled: !text.trim(), onClick: () => void load(text.trim()), children: "Load" })
    ] }),
    error && /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: error })
  ] });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubTab.tsx
const __shared_react_3 = globalThis.__AGENT_CREW__.shared["react"];
const { useCallback, useEffect: useEffect4, useMemo, useRef: useRef2, useState: useState4 } = __shared_react_3;
const __shared_antd_4 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert4, Drawer } = __shared_antd_4;
const __shared_styled_components_5 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled9 = __shared_styled_components_5.default ?? __shared_styled_components_5;

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubDetail.tsx
const __shared_react_6 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect2, useState: useState2 } = __shared_react_6;
const __shared_antd_7 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert, Button: Button2, Collapse, Spin, Tabs } = __shared_antd_7;
const __shared_styled_components_8 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled2 = __shared_styled_components_8.default ?? __shared_styled_components_8;

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubBits.tsx
const __shared_styled_components_9 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled = __shared_styled_components_9.default ?? __shared_styled_components_9;

// ../agent-crew-plugin-github-20261128-f64c94/src/github.theme.ts
var BRAND = {
  bg: "var(--ac-bg)",
  panel: "var(--ac-panel)",
  panel2: "var(--ac-panel2)",
  line: "var(--ac-line)",
  lineSoft: "var(--ac-lineSoft)",
  text: "var(--ac-text)",
  text2: "var(--ac-text2)",
  muted: "var(--ac-muted)",
  primary: "var(--ac-primary)",
  ok: "var(--ac-ok)",
  warn: "var(--ac-warn)",
  bad: "var(--ac-bad)",
  link: "var(--ac-link)",
  violet: "var(--ac-violet)",
  inset: "var(--ac-inset)",
  control: "var(--ac-control)",
  panelActive: "var(--ac-panelActive)",
  lineStrong: "var(--ac-lineStrong)",
  tintCyanBg: "var(--ac-tintCyanBg)",
  tintCyanLine: "var(--ac-tintCyanLine)",
  diffAdd: "var(--ac-diffAdd)",
  diffDel: "var(--ac-diffDel)",
  diffAddBg: "var(--ac-diffAddBg)",
  diffDelBg: "var(--ac-diffDelBg)",
  mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
};

// ../agent-crew-plugin-github-20261128-f64c94/src/github.view.ts
var isSummary = (p) => !!p && !("error" in p);
var passesQuick = (i, q, login, pr) => {
  const me = login.toLowerCase();
  if (q.involvesMe && me) {
    const mine = i.author.toLowerCase() === me || i.assignees.some((a) => a.toLowerCase() === me) || i.reviewers.some((r) => r.toLowerCase() === me);
    if (!mine) return false;
  }
  if (q.reviewRequested && !(me && i.type === "pr" && i.reviewers.some((r) => r.toLowerCase() === me))) return false;
  if (q.agentCrew && !(i.type === "pr" && isSummary(pr) && !!pr.task)) return false;
  return true;
};
var toCounts = (items, q, login, prs) => {
  const rows = items.filter((i) => passesQuick(i, q, login, prs[i.ref]));
  const pr = rows.filter((i) => i.type === "pr").length;
  return { all: rows.length, pr, issue: rows.length - pr };
};
var toVisible = (items, type, q, login, prs) => items.filter((i) => (type === "all" || i.type === type) && passesQuick(i, q, login, prs[i.ref]));
var toPrimaryTask = (pr) => {
  if (isSummary(pr) && pr.ci === "failing") {
    const n = pr.checks.failed;
    return { kind: "fix_checks", label: "fix failing checks", hint: `suggested because ${n} check${n === 1 ? "" : "s"} fail \xB7 continues on the same branch` };
  }
  if (isSummary(pr) && pr.review === "changes_requested") {
    return { kind: "address_review", label: "address review comments", hint: "suggested because changes were requested \xB7 continues on the same branch" };
  }
  return { kind: "review", label: "review this PR", hint: "reads the diff and writes a report \xB7 nothing is posted" };
};
var toRateText = (rate) => rate ? `api ${rate.remaining.toLocaleString("en-US")}/${rate.limit.toLocaleString("en-US")}` : "";
var toAgo = (iso, now = Date.now()) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1e3));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return s < 30 * 86400 ? `${Math.floor(s / 86400)}d ago` : new Date(t).toLocaleDateString();
};
var toDuration = (start, end) => {
  const a = Date.parse(start);
  const b = Date.parse(end);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return "";
  const s = Math.round((b - a) / 1e3);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubBits.tsx
const __shared_react_jsx_runtime_10 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment, jsx: jsx2, jsxs: jsxs2 } = __shared_react_jsx_runtime_10;
var Chip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border: 1px solid ${({ $color }) => $color};
  border-radius: 4px;
  color: ${({ $color }) => $color};
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
`;
var LabelDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color || BRAND.muted};
`;
var Icon = styled.span`
  color: ${({ $color }) => $color};
  font-size: 14px;
  line-height: 1;
`;
var TaskLinkChip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  border: 1px solid ${BRAND.tintCyanLine};
  border-radius: 4px;
  background: ${BRAND.tintCyanBg};
  color: ${BRAND.link};
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
`;
var AvatarImg = styled.img`
  width: 16px;
  height: 16px;
  border-radius: 50%;
`;
var colorOfItem = (i) => {
  if (i.state === "merged") return BRAND.violet;
  if (i.state === "closed") return BRAND.bad;
  return i.draft ? BRAND.muted : BRAND.ok;
};
var StateIcon = ({ item, draft }) => /* @__PURE__ */ jsx2(
  Icon,
  {
    $color: colorOfItem({ ...item, draft: item.draft || draft === true }),
    title: `${item.type === "pr" ? "Pull request" : "Issue"} \xB7 ${item.state}${item.draft || draft ? " \xB7 draft" : ""}`,
    children: item.type === "pr" ? "\u2442" : "\u25C9"
  }
);
var Labels = ({ item }) => /* @__PURE__ */ jsx2(Fragment, { children: item.labels.map((l) => /* @__PURE__ */ jsxs2(
  Chip,
  {
    $color: BRAND.text2,
    children: [
      /* @__PURE__ */ jsx2(LabelDot, { $color: l.color ? `#${l.color}` : "" }),
      l.name
    ]
  },
  l.name
)) });
var Avatar = ({ login, url }) => url ? /* @__PURE__ */ jsx2(AvatarImg, { src: url, alt: login }) : null;
var ChecksChip = ({ pr }) => {
  if (!pr) return /* @__PURE__ */ jsx2(Chip, { $color: BRAND.muted, children: "checks \u2026" });
  if (!isSummary(pr)) return /* @__PURE__ */ jsx2(Chip, { $color: BRAND.muted, title: pr.error, children: "checks unknown" });
  const c = pr.checks;
  if (!c.total) return /* @__PURE__ */ jsx2(Chip, { $color: BRAND.muted, children: "no checks" });
  if (c.failed) {
    const first = c.failing[0] ?? "checks";
    return /* @__PURE__ */ jsxs2(Chip, { $color: BRAND.bad, title: c.failing.join(", "), children: [
      "\u2715 ",
      first,
      c.failed > 1 ? ` +${c.failed - 1}` : "",
      " failing"
    ] });
  }
  if (c.running) return /* @__PURE__ */ jsxs2(Chip, { $color: BRAND.warn, children: [
    "\u25CF ",
    c.running,
    " running"
  ] });
  return /* @__PURE__ */ jsxs2(Chip, { $color: BRAND.ok, children: [
    "\u2713 ",
    c.passed,
    "/",
    c.total
  ] });
};
var REVIEW_TEXT = {
  approved: { text: "approved", color: BRAND.ok },
  changes_requested: { text: "changes requested", color: BRAND.bad },
  review_required: { text: "review required", color: BRAND.warn },
  none: { text: "", color: BRAND.muted }
};
var ReviewChip = ({ pr, draft }) => {
  if (draft) return /* @__PURE__ */ jsx2(Chip, { $color: BRAND.muted, children: "draft" });
  if (!isSummary(pr)) return null;
  const v = REVIEW_TEXT[pr.review];
  return v.text ? /* @__PURE__ */ jsx2(Chip, { $color: v.color, children: v.text }) : null;
};
var FromTaskChip = ({ task, onOpen }) => {
  const open = (e) => {
    e.stopPropagation();
    onOpen?.(task);
  };
  return /* @__PURE__ */ jsxs2(TaskLinkChip, { as: onOpen ? "button" : "span", onClick: open, title: task.title, children: [
    "\u2699 from task",
    onOpen ? " \u2192" : ""
  ] });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubDetail.tsx
const __shared_react_jsx_runtime_11 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment: Fragment2, jsx: jsx3, jsxs: jsxs3 } = __shared_react_jsx_runtime_11;
var Panel = styled2.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;
var Head = styled2.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;
var Pill = styled2.span`
  align-self: flex-start;
  padding: 0 8px;
  border: 1px solid ${({ $color }) => $color};
  border-radius: 10px;
  color: ${({ $color }) => $color};
  font-size: 11px;
`;
var Title = styled2.h3`
  margin: 0;
  color: ${BRAND.text};
  word-break: break-word;
`;
var Muted = styled2.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;
var Actions = styled2.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
var Pre = styled2.pre`
  margin: 0;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var CheckRow = styled2.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid ${BRAND.lineSoft};
`;
var CheckLine = styled2.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;
var Mark = styled2.span`
  color: ${({ $color }) => $color};
  font-weight: 700;
`;
var FileRow = styled2.div`
  display: flex;
  gap: 8px;
  justify-content: space-between;
  word-break: break-all;
`;
var Add = styled2.span`
  color: ${BRAND.diffAdd};
`;
var Del = styled2.span`
  color: ${BRAND.diffDel};
`;
var Quote = styled2.div`
  padding-left: 8px;
  border-left: 3px solid ${BRAND.lineStrong};
`;
var useSection = (ctx, path) => {
  const [state, setState] = useState2(null);
  useEffect2(() => {
    if (!path) return void 0;
    let stale = false;
    ctx.api(path).then((data) => {
      if (!stale) setState({ path, value: { data } });
    }).catch((e) => {
      if (!stale) setState({ path, value: { error: e.message } });
    });
    return () => {
      stale = true;
    };
  }, [ctx, path]);
  return state && state.path === path ? state.value : null;
};
var checkMark = (status, conclusion) => {
  if (status !== "completed") return { mark: "\u25CF", color: BRAND.warn };
  if (conclusion === "success" || conclusion === "neutral" || conclusion === "skipped") return { mark: "\u2713", color: BRAND.ok };
  return { mark: "\u2715", color: BRAND.bad };
};
var GithubDetail = ({ ctx, itemRef, pr, task, noTasks, onStart, onOpenTask }) => {
  const q = `ref=${encodeURIComponent(itemRef)}`;
  const main = useSection(ctx, `/item?${q}`);
  const isPr = main?.data?.item.type === "pr";
  const files = useSection(ctx, isPr ? `/item/files?${q}` : null);
  const checks = useSection(ctx, isPr ? `/item/checks?${q}` : null);
  if (!main) return /* @__PURE__ */ jsx3(Spin, {});
  if (!main.data) return /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: main.error });
  const { item, comments, commentsTruncated, commentsError } = main.data;
  const summary = isSummary(pr) ? pr : void 0;
  const primary = isPr ? toPrimaryTask(pr) : { kind: "issue", label: "start task", hint: "pre-filled and linked to this issue" };
  const linked = summary?.task ?? task;
  const latest = comments[comments.length - 1];
  const handlePrimary = () => onStart(itemRef, primary.kind);
  const handleContinue = () => onStart(itemRef, "continue");
  const handleNew = () => onStart(itemRef, "new");
  const checksTab = /* @__PURE__ */ jsxs3("div", { children: [
    !checks && /* @__PURE__ */ jsx3(Spin, { size: "small" }),
    checks?.error && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: checks.error }),
    checks?.data && !checks.data.checks.length && /* @__PURE__ */ jsx3(Muted, { children: "No checks ran for this PR" }),
    checks?.data?.checks.map((c, i) => {
      const m = checkMark(c.status, c.conclusion);
      const failed = m.mark === "\u2715";
      return /* @__PURE__ */ jsxs3(CheckRow, { children: [
        /* @__PURE__ */ jsxs3(CheckLine, { children: [
          /* @__PURE__ */ jsx3(Mark, { $color: m.color, children: m.mark }),
          /* @__PURE__ */ jsx3("span", { children: c.name }),
          /* @__PURE__ */ jsx3(Muted, { children: toDuration(c.startedAt, c.completedAt) }),
          failed && c.url && /* @__PURE__ */ jsx3("a", { href: c.url, target: "_blank", rel: "noreferrer", children: "details" })
        ] }),
        failed && (c.summary || c.text || c.title) && /* @__PURE__ */ jsx3(Pre, { children: [c.title, c.summary, c.text].filter(Boolean).join("\n\n") })
      ] }, `${c.name}-${i}`);
    }),
    checks?.data?.truncated && /* @__PURE__ */ jsx3(Muted, { children: "Only the first checks are listed." })
  ] });
  const filesTab = /* @__PURE__ */ jsxs3("div", { children: [
    !files && /* @__PURE__ */ jsx3(Spin, { size: "small" }),
    files?.error && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: files.error }),
    files?.data && /* @__PURE__ */ jsx3(
      Collapse,
      {
        size: "small",
        items: files.data.files.map((f) => ({
          key: f.filename,
          label: /* @__PURE__ */ jsxs3(FileRow, { children: [
            /* @__PURE__ */ jsx3("span", { children: f.filename }),
            /* @__PURE__ */ jsxs3("span", { children: [
              /* @__PURE__ */ jsxs3(Add, { children: [
                "+",
                f.additions
              ] }),
              " ",
              /* @__PURE__ */ jsxs3(Del, { children: [
                "\u2212",
                f.deletions
              ] })
            ] })
          ] }),
          children: f.patch ? /* @__PURE__ */ jsx3(Pre, { children: f.patch }) : /* @__PURE__ */ jsx3(Muted, { children: "No diff available (binary or too large)" })
        }))
      }
    ),
    files?.data?.truncated && /* @__PURE__ */ jsx3(Muted, { children: "Only the first files are listed." })
  ] });
  const conversationTab = /* @__PURE__ */ jsxs3(Panel, { children: [
    commentsError && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: commentsError }),
    !commentsError && !comments.length && /* @__PURE__ */ jsx3(Muted, { children: "No comments" }),
    comments.map((c) => /* @__PURE__ */ jsxs3(Quote, { children: [
      /* @__PURE__ */ jsxs3(Muted, { children: [
        c.author || "unknown",
        " \xB7 ",
        toAgo(c.createdAt)
      ] }),
      /* @__PURE__ */ jsx3(Pre, { children: c.body.trim() })
    ] }, c.id)),
    commentsTruncated && /* @__PURE__ */ jsx3(Muted, { children: "Only the first comments are shown. Open the item on GitHub to read the rest." }),
    isPr && /* @__PURE__ */ jsx3(Muted, { children: "Inline review comments are not listed here; a task started with \u201Ccomments\u201D gets them." })
  ] });
  const bodyTab = /* @__PURE__ */ jsx3(Pre, { children: item.body.trim() || "(no description)" });
  const tabs = isPr ? [
    { key: "checks", label: "checks", children: checksTab },
    { key: "files", label: `files${files?.data ? ` ${files.data.files.length}` : ""}`, children: filesTab },
    { key: "conversation", label: `conversation ${comments.length}`, children: conversationTab },
    { key: "body", label: "body", children: bodyTab }
  ] : [
    { key: "conversation", label: `conversation ${comments.length}`, children: conversationTab },
    { key: "body", label: "body", children: bodyTab }
  ];
  return /* @__PURE__ */ jsxs3(Panel, { children: [
    /* @__PURE__ */ jsxs3(Head, { children: [
      /* @__PURE__ */ jsxs3(Pill, { $color: item.state === "open" ? BRAND.ok : item.state === "merged" ? BRAND.violet : BRAND.bad, children: [
        /* @__PURE__ */ jsx3(StateIcon, { item }),
        " ",
        item.draft ? "draft" : item.state
      ] }),
      /* @__PURE__ */ jsx3(Muted, { children: item.ref }),
      /* @__PURE__ */ jsx3(Title, { children: item.title }),
      summary && /* @__PURE__ */ jsxs3(Muted, { children: [
        item.author,
        " wants to merge ",
        /* @__PURE__ */ jsx3("code", { children: summary.branch }),
        " \u2192 ",
        /* @__PURE__ */ jsx3("code", { children: summary.base })
      ] }),
      /* @__PURE__ */ jsxs3(Actions, { children: [
        /* @__PURE__ */ jsx3(Labels, { item }),
        linked && isPr && /* @__PURE__ */ jsxs3(Fragment2, { children: [
          /* @__PURE__ */ jsx3(
            FromTaskChip,
            {
              task: linked,
              onOpen: onOpenTask
            }
          ),
          /* @__PURE__ */ jsxs3(Muted, { children: [
            "opened by agent-crew \xB7 task \u201C",
            linked.title,
            "\u201D"
          ] })
        ] })
      ] }),
      item.url && /* @__PURE__ */ jsx3("a", { href: item.url, target: "_blank", rel: "noreferrer", children: "Open on GitHub \u2197" })
    ] }),
    /* @__PURE__ */ jsxs3(Actions, { children: [
      /* @__PURE__ */ jsxs3(Button2, { type: "primary", disabled: noTasks || linked?.active, onClick: handlePrimary, children: [
        "\u25B6 ",
        primary.label
      ] }),
      isPr && /* @__PURE__ */ jsx3(Button2, { disabled: noTasks, onClick: handleContinue, children: "continue on this branch" }),
      isPr && /* @__PURE__ */ jsx3(Button2, { disabled: noTasks, onClick: handleNew, children: "new task from the PR" }),
      /* @__PURE__ */ jsx3(Muted, { children: linked?.active ? "a task for this item is running" : primary.hint })
    ] }),
    latest && /* @__PURE__ */ jsxs3(Quote, { children: [
      /* @__PURE__ */ jsxs3(Muted, { children: [
        "latest comment \xB7 ",
        latest.author || "unknown",
        " \xB7 ",
        toAgo(latest.createdAt)
      ] }),
      /* @__PURE__ */ jsx3(Pre, { children: latest.body.trim().slice(0, 600) })
    ] }),
    /* @__PURE__ */ jsx3(
      Tabs,
      {
        size: "small",
        items: tabs
      }
    )
  ] });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubHeader.tsx
const __shared_antd_12 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button3 } = __shared_antd_12;
const __shared_styled_components_13 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled3 = __shared_styled_components_13.default ?? __shared_styled_components_13;
const __shared_react_jsx_runtime_14 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx4, jsxs: jsxs4 } = __shared_react_jsx_runtime_14;
var Bar = styled3.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
`;
var Title2 = styled3.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;
var Command = styled3.code`
  color: ${BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var Heading = styled3.span`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;
var Right = styled3.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
`;
var Chip2 = styled3.span`
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 2px 8px;
  border: 1px solid ${BRAND.line};
  border-radius: 4px;
  color: ${BRAND.text2};
  font-size: 12px;
`;
var Rate = styled3.span`
  color: ${({ $low }) => $low ? BRAND.warn : BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var GithubHeader = ({ status, rate, syncedAt, repo, prs, issues, loading, onRefresh }) => {
  const host = status.account?.host ?? "github.com";
  return /* @__PURE__ */ jsxs4(Bar, { children: [
    /* @__PURE__ */ jsxs4(Title2, { children: [
      /* @__PURE__ */ jsx4(Command, { children: repo ? `gh list --repo ${repo} --state open` : "gh search issues --include-prs --state open" }),
      /* @__PURE__ */ jsxs4(Heading, { children: [
        "GitHub \xB7 issues & pull requests \xB7 ",
        prs,
        " PRs \xB7 ",
        issues,
        " issues"
      ] })
    ] }),
    /* @__PURE__ */ jsxs4(Right, { children: [
      status.account && /* @__PURE__ */ jsxs4(Chip2, { children: [
        /* @__PURE__ */ jsx4(
          Avatar,
          {
            login: status.account.login,
            url: status.account.avatar
          }
        ),
        status.account.login,
        " \xB7 ",
        host
      ] }),
      rate && /* @__PURE__ */ jsx4(Rate, { $low: rate.remaining < rate.limit * 0.1, title: `resets at ${new Date(rate.resetAt).toLocaleTimeString()}`, children: toRateText(rate) }),
      syncedAt && /* @__PURE__ */ jsxs4(Rate, { $low: false, children: [
        "synced ",
        toAgo(new Date(syncedAt).toISOString())
      ] }),
      /* @__PURE__ */ jsx4(Button3, { size: "small", loading, onClick: onRefresh, children: "refresh" }),
      /* @__PURE__ */ jsx4(Button3, { size: "small", href: `https://${host}/${repo ?? "issues"}`, target: "_blank", rel: "noreferrer", children: "open in GitHub \u2197" })
    ] })
  ] });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubRow.tsx
const __shared_styled_components_15 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled5 = __shared_styled_components_15.default ?? __shared_styled_components_15;

// ../agent-crew-plugin-github-20261128-f64c94/src/TaskButton.tsx
const __shared_antd_16 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button4, Dropdown } = __shared_antd_16;
const __shared_styled_components_17 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled4 = __shared_styled_components_17.default ?? __shared_styled_components_17;
const __shared_react_jsx_runtime_18 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx5, jsxs: jsxs5 } = __shared_react_jsx_runtime_18;
var Group = styled4.span`
  display: inline-flex;
  flex: none;
`;
var Running = styled4.button`
  padding: 2px 8px;
  border: 1px solid ${BRAND.tintCyanLine};
  border-radius: 4px;
  background: ${BRAND.tintCyanBg};
  color: ${BRAND.link};
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
`;
var KIND_LABEL = {
  fix_checks: "fix failing checks",
  address_review: "address review comments",
  review: "review this PR",
  continue: "continue on this branch",
  new: "new task from the PR",
  issue: "start task"
};
var KIND_HINT = {
  fix_checks: "reads the failing check output, continues on the PR branch",
  address_review: "works through the open review threads on the PR branch",
  review: "reads the diff and writes a review report; nothing is posted",
  continue: "a blank task checked out on the PR branch",
  new: "title, body and link, on a new branch",
  issue: ""
};
var PR_KINDS = ["fix_checks", "address_review", "review", "continue", "new"];
var TaskButton = ({ item, pr, running, disabled, onStart, onOpenTask }) => {
  if (running?.active) {
    const open = (e) => {
      e.stopPropagation();
      onOpenTask?.(running);
    };
    return /* @__PURE__ */ jsxs5(Running, { onClick: open, title: running.title, children: [
      "\u25CF task running",
      onOpenTask ? " \u2192" : ""
    ] });
  }
  const isPr = item.type === "pr";
  const primary = isPr ? toPrimaryTask(pr).kind : "issue";
  const kinds = isPr ? [primary, ...PR_KINDS.filter((k) => k !== primary)] : [];
  const items = kinds.map((k) => ({
    key: k,
    label: /* @__PURE__ */ jsxs5("span", { children: [
      KIND_LABEL[k],
      k === primary && isSummary(pr) ? " \xB7  suggested" : "",
      /* @__PURE__ */ jsx5("br", {}),
      /* @__PURE__ */ jsx5("small", { children: KIND_HINT[k] })
    ] })
  }));
  const handleMenu = ({ key, domEvent }) => {
    domEvent.stopPropagation();
    onStart(item, key);
  };
  const handleMain = (e) => {
    e.stopPropagation();
    onStart(item, primary);
  };
  const stop = (e) => e.stopPropagation();
  if (!isPr) return /* @__PURE__ */ jsx5(Group, { onClick: stop, children: /* @__PURE__ */ jsx5(Button4, { size: "small", disabled, onClick: handleMain, children: "\u25B6 task" }) });
  return /* @__PURE__ */ jsx5(Group, { onClick: stop, children: /* @__PURE__ */ jsx5(
    Dropdown.Button,
    {
      size: "small",
      disabled,
      onClick: handleMain,
      menu: { items, onClick: handleMenu },
      trigger: ["click"],
      children: "\u25B6 task"
    }
  ) });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubRow.tsx
const __shared_react_jsx_runtime_19 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx6, jsxs: jsxs6 } = __shared_react_jsx_runtime_19;
var Row = styled5.div`
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 10px 12px;
  border-bottom: 1px solid ${BRAND.lineSoft};
  background: ${({ $selected }) => $selected ? BRAND.panelActive : "transparent"};
  cursor: pointer;

  &:hover {
    background: ${BRAND.panel2};
  }
`;
var Main = styled5.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;
var Line = styled5.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
`;
var Title3 = styled5.span`
  color: ${BRAND.text};
  font-weight: 600;
  word-break: break-word;
`;
var Meta = styled5.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;
var Branch = styled5.code`
  color: ${BRAND.text2};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var Plus = styled5.span`
  color: ${BRAND.diffAdd};
  font-size: 12px;
`;
var Minus = styled5.span`
  color: ${BRAND.diffDel};
  font-size: 12px;
`;
var GithubRow = ({ item, pr, task, selected, noTasks, onSelect, onStart, onOpenTask }) => {
  const summary = isSummary(pr) ? pr : void 0;
  const draft = item.draft || summary?.draft === true;
  const linked = summary?.task ?? task;
  const handleSelect = () => onSelect(item.ref);
  const comments = summary ? summary.comments + summary.reviewComments : item.comments;
  return /* @__PURE__ */ jsxs6(
    Row,
    {
      $selected: selected,
      onClick: handleSelect,
      children: [
        /* @__PURE__ */ jsx6(
          StateIcon,
          {
            item,
            draft
          }
        ),
        /* @__PURE__ */ jsxs6(Main, { children: [
          /* @__PURE__ */ jsxs6(Line, { children: [
            /* @__PURE__ */ jsx6(Title3, { children: item.title }),
            /* @__PURE__ */ jsx6(Labels, { item })
          ] }),
          /* @__PURE__ */ jsxs6(Line, { children: [
            /* @__PURE__ */ jsxs6(Meta, { children: [
              "#",
              item.number
            ] }),
            /* @__PURE__ */ jsx6(
              Avatar,
              {
                login: item.author,
                url: item.authorAvatar
              }
            ),
            /* @__PURE__ */ jsx6(Meta, { children: item.author || "unknown" }),
            summary && /* @__PURE__ */ jsxs6(Branch, { children: [
              summary.branch,
              " \u2192 ",
              summary.base
            ] }),
            item.type === "pr" && summary?.task && /* @__PURE__ */ jsx6(
              FromTaskChip,
              {
                task: summary.task,
                onOpen: onOpenTask
              }
            )
          ] }),
          item.type === "pr" && /* @__PURE__ */ jsxs6(Line, { children: [
            /* @__PURE__ */ jsx6(ChecksChip, { pr }),
            /* @__PURE__ */ jsx6(
              ReviewChip,
              {
                pr,
                draft
              }
            ),
            summary && /* @__PURE__ */ jsxs6(Plus, { children: [
              "+",
              summary.additions
            ] }),
            summary && /* @__PURE__ */ jsxs6(Minus, { children: [
              "\u2212",
              summary.deletions
            ] }),
            summary && /* @__PURE__ */ jsxs6(Meta, { children: [
              summary.changedFiles,
              " files"
            ] })
          ] }),
          /* @__PURE__ */ jsxs6(Line, { children: [
            /* @__PURE__ */ jsxs6(Meta, { children: [
              "\u{1F4AC} ",
              comments
            ] }),
            /* @__PURE__ */ jsxs6(Meta, { children: [
              "updated ",
              toAgo(item.updatedAt)
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx6(
          TaskButton,
          {
            item,
            pr,
            running: linked,
            disabled: noTasks,
            onStart,
            onOpenTask
          }
        )
      ]
    }
  );
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubToolbar.tsx
const __shared_react_20 = globalThis.__AGENT_CREW__.shared["react"];
const { forwardRef } = __shared_react_20;
const __shared_antd_21 = globalThis.__AGENT_CREW__.shared["antd"];
const { Input, Segmented, Select, Tag: Tag2 } = __shared_antd_21;
const __shared_styled_components_22 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled6 = __shared_styled_components_22.default ?? __shared_styled_components_22;
const __shared_react_jsx_runtime_23 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx7, jsxs: jsxs7 } = __shared_react_jsx_runtime_23;
var Bar2 = styled6.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
var RepoSelect = styled6(Select)`
  min-width: 200px;
`;
var SearchBox = styled6(Input)`
  flex: 1 1 220px;
  max-width: 360px;
`;
var Quick = styled6.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
`;
var QUICK = [
  { key: "involvesMe", label: "involves me" },
  { key: "reviewRequested", label: "review requested" },
  { key: "agentCrew", label: "opened by agent-crew" }
];
var repoLabel = (repos, all) => {
  const shown = repos.length ? repos : all;
  return shown.length > 1 ? `${shown[0]} +${shown.length - 1}` : shown[0] ?? "";
};
var GithubToolbar = forwardRef(({ allRepos, repos, type, counts, quick, search, onRepos, onType, onQuick, onSearch }, ref) => {
  const toggle = (key) => () => onQuick(key);
  return /* @__PURE__ */ jsxs7(Bar2, { children: [
    /* @__PURE__ */ jsx7(
      RepoSelect,
      {
        mode: "multiple",
        allowClear: true,
        maxTagCount: 0,
        maxTagPlaceholder: () => repoLabel(repos, allRepos),
        placeholder: repoLabel([], allRepos),
        value: repos,
        onChange: (v) => onRepos(v),
        options: allRepos.map((r) => ({ value: r, label: r }))
      }
    ),
    /* @__PURE__ */ jsx7(
      Segmented,
      {
        value: type,
        onChange: onType,
        options: [
          { value: "all", label: `all ${counts.all}` },
          { value: "pr", label: `PRs ${counts.pr}` },
          { value: "issue", label: `issues ${counts.issue}` }
        ]
      }
    ),
    /* @__PURE__ */ jsx7(
      SearchBox,
      {
        ref,
        allowClear: true,
        prefix: "is:open",
        placeholder: "search  ( / )",
        defaultValue: search,
        onPressEnter: (e) => onSearch(e.currentTarget.value),
        onBlur: (e) => {
          if (e.currentTarget.value !== search) onSearch(e.currentTarget.value);
        },
        onChange: (e) => {
          if (!e.target.value && search) onSearch("");
        }
      }
    ),
    /* @__PURE__ */ jsx7(Quick, { children: QUICK.map((q) => /* @__PURE__ */ jsx7(
      Tag2.CheckableTag,
      {
        checked: quick[q.key],
        onChange: toggle(q.key),
        children: q.label
      },
      q.key
    )) })
  ] });
});
GithubToolbar.displayName = "GithubToolbar";

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubStates.tsx
const __shared_antd_24 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert2, Button: Button5, Skeleton } = __shared_antd_24;
const __shared_styled_components_25 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled7 = __shared_styled_components_25.default ?? __shared_styled_components_25;
const __shared_react_jsx_runtime_26 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx8, jsxs: jsxs8 } = __shared_react_jsx_runtime_26;
var Box = styled7.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 560px;
  padding: 24px;
  border: 1px solid ${BRAND.line};
  border-radius: 6px;
  background: ${BRAND.panel};
  color: ${BRAND.text2};
`;
var Heading2 = styled7.div`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;
var Steps = styled7.ol`
  margin: 0;
  padding-left: 18px;
  line-height: 1.7;
`;
var Actions2 = styled7.div`
  display: flex;
  gap: 8px;
`;
var Center = styled7.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  padding: 32px 16px;
  color: ${BRAND.muted};
`;
var NotSetUp = ({ status, onCheck }) => /* @__PURE__ */ jsxs8(Box, { children: [
  /* @__PURE__ */ jsx8(Heading2, { children: "Connect GitHub to see issues and PRs here" }),
  /* @__PURE__ */ jsx8("span", { children: "Fill these in at Settings \u2192 Plugins \u2192 GitHub, then check again." }),
  status.error && /* @__PURE__ */ jsx8(Alert2, { type: "warning", showIcon: true, message: status.error }),
  /* @__PURE__ */ jsxs8(Steps, { children: [
    /* @__PURE__ */ jsxs8("li", { children: [
      /* @__PURE__ */ jsx8("b", { children: "API base URL" }),
      ": https://api.github.com, or https://HOSTNAME/api/v3 for GitHub Enterprise."
    ] }),
    /* @__PURE__ */ jsxs8("li", { children: [
      /* @__PURE__ */ jsx8("b", { children: "Token" }),
      ": leave it empty to use ",
      /* @__PURE__ */ jsx8("code", { children: "gh auth login" }),
      ", or paste a fine-grained token with read access to Issues, Pull requests, Contents and Checks."
    ] }),
    /* @__PURE__ */ jsxs8("li", { children: [
      /* @__PURE__ */ jsx8("b", { children: "Organizations" }),
      " and ",
      /* @__PURE__ */ jsx8("b", { children: "Repositories" }),
      " are optional. Leave both empty to see everything your sign-in can access."
    ] })
  ] }),
  /* @__PURE__ */ jsx8(Actions2, { children: /* @__PURE__ */ jsx8(Button5, { type: "primary", onClick: onCheck, children: "check again" }) })
] });
var Loading = ({ repo }) => /* @__PURE__ */ jsxs8("div", { children: [
  /* @__PURE__ */ jsx8(Skeleton, { active: true, title: true, paragraph: { rows: 2 } }),
  /* @__PURE__ */ jsx8(Skeleton, { active: true, title: true, paragraph: { rows: 2 } }),
  /* @__PURE__ */ jsxs8(Center, { children: [
    "fetching ",
    repo,
    " \xB7 page 1"
  ] })
] });
var Empty = ({ repo, filters, url, onClear }) => /* @__PURE__ */ jsxs8(Center, { children: [
  /* @__PURE__ */ jsx8(Heading2, { children: "No open issues or pull requests" }),
  /* @__PURE__ */ jsxs8("span", { children: [
    "in ",
    repo,
    filters.length ? ` \xB7 ${filters.join(", ")} on` : ""
  ] }),
  /* @__PURE__ */ jsxs8(Actions2, { children: [
    onClear && /* @__PURE__ */ jsx8(Button5, { size: "small", onClick: onClear, children: "turn off involves me" }),
    /* @__PURE__ */ jsx8(Button5, { size: "small", href: url, target: "_blank", rel: "noreferrer", children: "open on GitHub" })
  ] })
] });
var RepoError = ({ repo, message, onRemove }) => /* @__PURE__ */ jsx8(
  Alert2,
  {
    type: "warning",
    showIcon: true,
    message: `${repo}: ${message}`,
    action: /* @__PURE__ */ jsx8(Button5, { size: "small", onClick: onRemove, children: "hide" })
  }
);
var Failure = ({ message, onRetry, kept }) => {
  const limited = /rate limit/i.test(message);
  const reset = message.match(/resets at ([^.]+)\./)?.[1];
  return /* @__PURE__ */ jsx8(
    Alert2,
    {
      type: limited ? "warning" : "error",
      showIcon: true,
      message,
      description: kept ? "Showing the last list that loaded." : void 0,
      action: /* @__PURE__ */ jsx8(Button5, { size: "small", onClick: onRetry, children: limited && reset ? `retry at ${reset}` : "retry" })
    }
  );
};

// ../agent-crew-plugin-github-20261128-f64c94/src/TaskConfirm.tsx
const __shared_react_27 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect3, useRef, useState: useState3 } = __shared_react_27;
const __shared_antd_28 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert3, Checkbox, Modal, Radio } = __shared_antd_28;
const __shared_styled_components_29 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled8 = __shared_styled_components_29.default ?? __shared_styled_components_29;
const __shared_react_jsx_runtime_30 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx9, jsxs: jsxs9 } = __shared_react_jsx_runtime_30;
var Rows = styled8.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;
var Field = styled8.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;
var Caption = styled8.span`
  color: ${BRAND.muted};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;
var Branch2 = styled8.code`
  color: ${BRAND.link};
  font-family: ${BRAND.mono};
  word-break: break-all;
`;
var TITLES = {
  fix_checks: "Fix failing checks",
  address_review: "Address review comments",
  review: "Review this PR",
  continue: "Continue on this branch",
  new: "New task from the PR",
  issue: "Start task"
};
var DEFAULT_CONTEXT = {
  fix_checks: { checks: true, body: false, diff: false, comments: false },
  address_review: { checks: false, body: false, diff: true, comments: true },
  review: { checks: true, body: true, diff: true, comments: true },
  continue: { checks: false, body: true, diff: false, comments: false },
  new: { checks: false, body: true, diff: false, comments: false },
  issue: { checks: false, body: true, diff: false, comments: false }
};
var OPTIONS = [
  { key: "checks", label: "check output" },
  { key: "body", label: "PR body" },
  { key: "diff", label: "diff" },
  { key: "comments", label: "comments" }
];
var TaskConfirm = ({ item, kind: kind2, branch, hostBranches, onCancel, onStart }) => {
  const onBranch = kind2 !== "new" && !!branch;
  const [context, setContext] = useState3(DEFAULT_CONTEXT[kind2]);
  const [afterFinish, setAfterFinish] = useState3(onBranch ? "push" : "local");
  const [busy, setBusy] = useState3(false);
  const [error, setError] = useState3(null);
  const toggle = (key) => () => setContext((c) => ({ ...c, [key]: !c[key] }));
  const handleOk = async () => {
    setBusy(true);
    setError(null);
    try {
      await onStart({ context, afterFinish });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  const start = useRef(handleOk);
  start.current = handleOk;
  useEffect3(() => {
    const onKey = (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        void start.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return /* @__PURE__ */ jsx9(
    Modal,
    {
      open: true,
      title: `${TITLES[kind2]} \xB7 ${item.ref}`,
      okText: "start task \u2318\u21B5",
      onOk: handleOk,
      onCancel,
      confirmLoading: busy,
      destroyOnHidden: true,
      children: /* @__PURE__ */ jsxs9(Rows, { children: [
        /* @__PURE__ */ jsxs9(Field, { children: [
          /* @__PURE__ */ jsx9(Caption, { children: "branch" }),
          onBranch ? /* @__PURE__ */ jsxs9("span", { children: [
            /* @__PURE__ */ jsx9(Branch2, { children: branch }),
            " \xB7 the PR branch, checked out in a worktree, not a new branch"
          ] }) : /* @__PURE__ */ jsx9("span", { children: "a new branch" })
        ] }),
        onBranch && /* @__PURE__ */ jsxs9(Field, { children: [
          /* @__PURE__ */ jsx9(Caption, { children: "after it finishes" }),
          /* @__PURE__ */ jsxs9(Radio.Group, { value: afterFinish, onChange: (e) => setAfterFinish(e.target.value), children: [
            /* @__PURE__ */ jsx9(Radio, { value: "push", children: "push to the PR" }),
            /* @__PURE__ */ jsx9(Radio, { value: "local", children: "keep local" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs9(Field, { children: [
          /* @__PURE__ */ jsx9(Caption, { children: "context the agent gets" }),
          /* @__PURE__ */ jsx9("div", { children: OPTIONS.filter((o) => item.type === "pr" || o.key === "body" || o.key === "comments").map((o) => /* @__PURE__ */ jsx9(
            Checkbox,
            {
              checked: context[o.key],
              onChange: toggle(o.key),
              children: o.label
            },
            o.key
          )) })
        ] }),
        onBranch && !hostBranches && /* @__PURE__ */ jsx9(
          Alert3,
          {
            type: "info",
            showIcon: true,
            message: "This version of Agent Crew cannot check out an existing branch yet. The task is pre-filled and names the branch; pushing goes through Agent Crew's own Push."
          }
        ),
        error && /* @__PURE__ */ jsx9(Alert3, { type: "error", showIcon: true, message: error })
      ] })
    }
  );
};

// ../agent-crew-plugin-github-20261128-f64c94/src/GithubTab.tsx
const __shared_react_jsx_runtime_31 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx10, jsxs: jsxs10 } = __shared_react_jsx_runtime_31;
var PR_BATCH = 10;
var RUNS_POLL_MS = 15e3;
var Page = styled9.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
var Section = styled9.section`
  border: 1px solid ${BRAND.line};
  border-radius: 6px;
  background: ${BRAND.panel};
`;
var SectionHead = styled9.button`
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
var Foot = styled9.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 8px 12px;
  color: ${BRAND.muted};
  font-size: 12px;
`;
var LinkButton = styled9.button`
  border: 0;
  background: transparent;
  color: ${BRAND.link};
  cursor: pointer;
`;
var ISSUES_SHOWN = 10;
var QUICK_DEFAULT = { involvesMe: true, reviewRequested: false, agentCrew: false };
var GithubTab = ({ ctx: baseCtx }) => {
  const ctx = baseCtx;
  const [status, setStatus] = useState4(null);
  const [repos, setRepos] = useState4([]);
  const [hidden, setHidden] = useState4([]);
  const [type, setType] = useState4("all");
  const [q, setQ] = useState4("");
  const [quick, setQuick] = useState4(QUICK_DEFAULT);
  const [items, setItems] = useState4([]);
  const [errors, setErrors] = useState4([]);
  const [nextPage, setNextPage] = useState4();
  const [loading, setLoading] = useState4(false);
  const [loaded, setLoaded] = useState4(false);
  const [failure, setFailure] = useState4(null);
  const [rate, setRate] = useState4();
  const [syncedAt, setSyncedAt] = useState4();
  const [notes, setNotes] = useState4([]);
  const [prs, setPrs] = useState4({});
  const [runs, setRuns] = useState4({});
  const [selected, setSelected] = useState4(null);
  const [target, setTarget] = useState4(null);
  const [prOpen, setPrOpen] = useState4(true);
  const [issueOpen, setIssueOpen] = useState4(true);
  const [showAll, setShowAll] = useState4(false);
  const [notice, setNotice] = useState4(null);
  const request = useRef2(0);
  const asked = useRef2(/* @__PURE__ */ new Set());
  const search = useRef2(null);
  const loadStatus = useCallback(() => {
    ctx.api("/status").then((s) => {
      setStatus(s);
      setRate((r) => s.rate ?? r);
    }).catch((e) => setStatus({ configured: false, error: e.message, repos: [] }));
  }, [ctx]);
  useEffect4(loadStatus, [loadStatus]);
  const active = useMemo(() => (repos.length ? repos : status?.repos ?? []).filter((r) => !hidden.includes(r)), [repos, status, hidden]);
  const narrowed = repos.length > 0 || !!status?.explicit && active.length < status.repos.length;
  const repoParam = narrowed ? active.join(",") : "";
  const ready = !!status?.configured;
  const load = useCallback(async (page) => {
    const mine = ++request.current;
    setLoading(true);
    setFailure(null);
    try {
      const params = new URLSearchParams({ type: "all", page: String(page) });
      if (repoParam) params.set("repo", repoParam);
      if (q.trim()) params.set("q", q.trim());
      const r = await ctx.api(`/items?${params}`);
      if (mine !== request.current) return;
      setItems((cur) => page === 1 ? r.items : [...cur, ...r.items.filter((i) => !cur.some((c) => c.ref === i.ref))]);
      setErrors(r.errors);
      setNextPage(r.nextPage);
      if (r.rate) setRate(r.rate);
      setNotes((cur) => page === 1 ? r.notes : [.../* @__PURE__ */ new Set([...cur, ...r.notes])]);
      setSyncedAt((cur) => page === 1 || !cur || !r.syncedAt ? r.syncedAt : Math.min(cur, r.syncedAt));
      setLoaded(true);
    } catch (e) {
      if (mine === request.current) setFailure(e.message);
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [ctx, repoParam, q]);
  useEffect4(() => {
    if (ready) {
      asked.current.clear();
      void load(1);
    }
  }, [ready, load]);
  const loadRuns = useCallback(() => {
    ctx.api("/runs").then((r) => setRuns(r.byRef)).catch(() => void 0);
  }, [ctx]);
  useEffect4(() => {
    loadRuns();
    const t = setInterval(loadRuns, RUNS_POLL_MS);
    return () => clearInterval(t);
  }, [loadRuns]);
  useEffect4(() => {
    const onKey = (e) => {
      const el = e.target;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? "") && !el?.isContentEditable) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const login = status?.account?.login ?? "";
  const noTasks = !ctx.newTask && !ctx.startTask;
  const visible = useMemo(() => toVisible(items, type, quick, login, prs), [items, type, quick, login, prs]);
  const counts = useMemo(() => toCounts(items, quick, login, prs), [items, quick, login, prs]);
  useEffect4(() => {
    const wanted = quick.agentCrew ? items : visible;
    const todo = wanted.filter((i) => i.type === "pr" && !asked.current.has(i.ref)).map((i) => i.ref);
    todo.forEach((r) => asked.current.add(r));
    for (let at = 0; at < todo.length; at += PR_BATCH) {
      const refs = todo.slice(at, at + PR_BATCH);
      ctx.api(`/prs?refs=${encodeURIComponent(refs.join(","))}`).then((r) => {
        setPrs((cur) => ({ ...cur, ...r.prs }));
        if (r.rate) setRate(r.rate);
      }).catch((e) => setPrs((cur) => ({ ...cur, ...Object.fromEntries(refs.map((r) => [r, { error: e.message }])) })));
    }
  }, [items, visible, quick.agentCrew, ctx]);
  const prRows = visible.filter((i) => i.type === "pr");
  const issueRows = visible.filter((i) => i.type === "issue");
  const shownIssues = showAll ? issueRows : issueRows.slice(0, ISSUES_SHOWN);
  const hand = (draft) => {
    (ctx.startTask ?? ctx.newTask)?.(draft);
    setTimeout(loadRuns, 2e3);
  };
  const startTask = async (ref, kind2, value) => {
    const r = await ctx.api("/task", { ref, kind: kind2, ...value ?? {} }, "POST");
    setNotice(r.note ? `Some context could not be read: ${r.note}` : r.localMatches ? null : `No local match for ${r.repo}. Choose the repository in New Task.`);
    hand(r.draft);
  };
  const handleStart = (item, kind2) => {
    if (kind2 === "issue" || item.type === "issue") {
      startTask(item.ref, "issue").catch((e) => setNotice(e.message));
      return;
    }
    setTarget({ ref: item.ref, kind: kind2 });
  };
  const handleStartRef = (ref, kind2) => {
    const item = items.find((i) => i.ref === ref);
    if (item) handleStart(item, kind2);
  };
  const handleConfirm = async (value) => {
    if (!target) return;
    await startTask(target.ref, target.kind, value);
    setTarget(null);
  };
  const handleRefresh = async () => {
    await ctx.api("/refresh", {}, "POST").catch((e) => setNotice(e.message));
    asked.current.clear();
    setPrs({});
    loadStatus();
    void load(1);
    loadRuns();
  };
  const handleRecheck = () => {
    setStatus(null);
    loadStatus();
  };
  const handleQuick = (key) => setQuick((c) => ({ ...c, [key]: !c[key] }));
  const handleHide = (repo) => () => setHidden((h) => [...h, repo]);
  const handleClearInvolves = () => setQuick((c) => ({ ...c, involvesMe: false }));
  const openTask = ctx.openRun ? (t) => ctx.openRun?.(t.id) : void 0;
  const handleSelect = (ref) => setSelected(ref);
  const handleCloseDetail = () => setSelected(null);
  const handleCancel = () => setTarget(null);
  const togglePr = () => setPrOpen((o) => !o);
  const toggleIssues = () => setIssueOpen((o) => !o);
  const handleMore = () => setShowAll(true);
  const handleNext = () => {
    if (nextPage) void load(nextPage);
  };
  if (!status) return null;
  if (!status.configured) return /* @__PURE__ */ jsx10(NotSetUp, { status, onCheck: handleRecheck });
  const targetItem = target ? items.find((i) => i.ref === target.ref) : void 0;
  const targetPr = target ? prs[target.ref] : void 0;
  const shownRepos = repos.length || status.explicit ? active : status.repos;
  const first = status.explicit || shownRepos.length === 1 ? shownRepos[0] : void 0;
  const scopeName = first ?? (shownRepos.length ? `${shownRepos.length} repositories` : "your repositories");
  const webUrl = `https://${status.account?.host ?? "github.com"}`;
  const filters = [quick.involvesMe && login ? "involves me" : "", quick.reviewRequested ? "review requested" : "", quick.agentCrew ? "opened by agent-crew" : ""].filter(Boolean);
  const rowFor = (i) => /* @__PURE__ */ jsx10(
    GithubRow,
    {
      item: i,
      pr: prs[i.ref],
      task: runs[i.ref],
      selected: selected === i.ref,
      noTasks,
      onSelect: handleSelect,
      onStart: handleStart,
      onOpenTask: openTask
    },
    i.ref
  );
  return /* @__PURE__ */ jsxs10(Page, { children: [
    /* @__PURE__ */ jsx10(
      GithubHeader,
      {
        status,
        rate,
        syncedAt,
        repo: first,
        prs: items.filter((i) => i.type === "pr").length,
        issues: items.filter((i) => i.type === "issue").length,
        loading,
        onRefresh: handleRefresh
      }
    ),
    /* @__PURE__ */ jsx10(
      GithubToolbar,
      {
        ref: search,
        allRepos: status.repos,
        repos,
        type,
        counts,
        quick,
        search: q,
        onRepos: setRepos,
        onType: setType,
        onQuick: handleQuick,
        onSearch: setQ
      }
    ),
    failure && /* @__PURE__ */ jsx10(
      Failure,
      {
        message: failure,
        kept: items.length > 0,
        onRetry: handleRefresh
      }
    ),
    notice && /* @__PURE__ */ jsx10(
      Alert4,
      {
        type: "info",
        showIcon: true,
        closable: true,
        message: notice,
        onClose: () => setNotice(null)
      }
    ),
    noTasks && /* @__PURE__ */ jsx10(Alert4, { type: "info", showIcon: true, message: "This version of Agent Crew cannot start a task from a plugin tab. Use New Task \u2192 GitHub instead." }),
    errors.filter((e) => !hidden.includes(e.repo)).map((e) => /* @__PURE__ */ jsx10(
      RepoError,
      {
        repo: e.repo,
        message: e.message,
        onRemove: handleHide(e.repo)
      },
      e.repo
    )),
    notes.map((n) => /* @__PURE__ */ jsx10(Alert4, { type: "warning", showIcon: true, message: n }, n)),
    !loaded && loading && /* @__PURE__ */ jsx10(Loading, { repo: scopeName }),
    loaded && !visible.length && /* @__PURE__ */ jsx10(
      Empty,
      {
        repo: scopeName,
        filters,
        url: first ? `${webUrl}/${first}` : `${webUrl}/issues`,
        onClear: quick.involvesMe ? handleClearInvolves : void 0
      }
    ),
    type !== "issue" && prRows.length > 0 && /* @__PURE__ */ jsxs10(Section, { children: [
      /* @__PURE__ */ jsxs10(SectionHead, { onClick: togglePr, children: [
        prOpen ? "\u25BE" : "\u25B8",
        " pull requests \xB7 ",
        prRows.length
      ] }),
      prOpen && prRows.map(rowFor),
      prOpen && /* @__PURE__ */ jsx10(Foot, { children: /* @__PURE__ */ jsx10("a", { href: first ? `${webUrl}/${first}/pulls` : `${webUrl}/pulls`, target: "_blank", rel: "noreferrer", children: "all PRs on GitHub \u2197" }) })
    ] }),
    type !== "pr" && issueRows.length > 0 && /* @__PURE__ */ jsxs10(Section, { children: [
      /* @__PURE__ */ jsxs10(SectionHead, { onClick: toggleIssues, children: [
        issueOpen ? "\u25BE" : "\u25B8",
        " issues \xB7 ",
        issueRows.length
      ] }),
      issueOpen && shownIssues.map(rowFor),
      issueOpen && issueRows.length > shownIssues.length && /* @__PURE__ */ jsx10(Foot, { children: /* @__PURE__ */ jsxs10(LinkButton, { onClick: handleMore, children: [
        "+ show ",
        issueRows.length - shownIssues.length,
        " more"
      ] }) })
    ] }),
    nextPage && // Outside the sections: the filters may leave them empty while later pages still have matches.
    /* @__PURE__ */ jsxs10(Foot, { children: [
      /* @__PURE__ */ jsx10("span", { children: "Only the most recently updated items are loaded. The filters apply to these." }),
      /* @__PURE__ */ jsx10(LinkButton, { onClick: handleNext, children: "load more" })
    ] }),
    /* @__PURE__ */ jsx10(
      Drawer,
      {
        open: !!selected,
        onClose: handleCloseDetail,
        width: "min(720px, 100vw)",
        destroyOnHidden: true,
        title: selected ?? "",
        children: selected && /* @__PURE__ */ jsx10(
          GithubDetail,
          {
            ctx,
            itemRef: selected,
            pr: prs[selected],
            task: runs[selected],
            noTasks,
            onStart: handleStartRef,
            onOpenTask: openTask
          }
        )
      }
    ),
    target && targetItem && /* @__PURE__ */ jsx10(
      TaskConfirm,
      {
        item: targetItem,
        kind: target.kind,
        branch: isSummary(targetPr) ? targetPr.branch : void 0,
        hostBranches: typeof ctx.startTask === "function",
        onCancel: handleCancel,
        onStart: handleConfirm
      }
    )
  ] });
};

// ../agent-crew-plugin-github-20261128-f64c94/src/web.tsx
var web_default = defineWebPlugin({ Tab: GithubTab, NewTask: GithubNewTask });
export {
  web_default as default
};
