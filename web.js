// node_modules/@comobytes/agent-crew-sdk/dist/web.js
var defineWebPlugin = (definition) => definition;

// src/GithubNewTask.tsx
const __shared_react_0 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect, useState } = __shared_react_0;
const __shared_antd_1 = globalThis.__AGENT_CREW__.shared["antd"];
const { AutoComplete, Button, Flex, Tag, Typography } = __shared_antd_1;
const __shared_styled_components_2 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled = __shared_styled_components_2.default ?? __shared_styled_components_2;

// src/github.mappers.ts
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

// src/GithubNewTask.tsx
const __shared_react_jsx_runtime_3 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx, jsxs } = __shared_react_jsx_runtime_3;
var LinkedBox = styled(Flex)`
  margin-bottom: 12px;
`;
var Picker = styled.div`
  margin-bottom: 12px;
`;
var RefInput = styled(AutoComplete)`
  && { flex: 1; }
`;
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
  const unlink = () => {
    setNote(null);
    onClear();
  };
  if (!status) return null;
  if (!status.configured) return /* @__PURE__ */ jsxs(Typography.Paragraph, { type: "secondary", children: [
    "GitHub: ",
    status.error ?? "not set up"
  ] });
  if (linked) return /* @__PURE__ */ jsxs(LinkedBox, { vertical: true, children: [
    /* @__PURE__ */ jsxs(
      Flex,
      {
        gap: 8,
        align: "center",
        children: [
          /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: "Linked to GitHub" }),
          /* @__PURE__ */ jsx(
            Tag,
            {
              closable: true,
              onClose: unlink,
              children: linked
            }
          )
        ]
      }
    ),
    note && /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: note })
  ] });
  return /* @__PURE__ */ jsxs(Picker, { children: [
    /* @__PURE__ */ jsxs(Flex, { gap: 8, children: [
      /* @__PURE__ */ jsx(
        RefInput,
        {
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
      /* @__PURE__ */ jsx(
        Button,
        {
          loading: busy,
          disabled: !text.trim(),
          onClick: () => void load(text.trim()),
          children: "Load"
        }
      )
    ] }),
    error && /* @__PURE__ */ jsx(Typography.Text, { type: "secondary", children: error })
  ] });
};

// src/GithubTab.tsx
const __shared_react_4 = globalThis.__AGENT_CREW__.shared["react"];
const { useCallback, useEffect: useEffect4, useMemo, useRef: useRef3, useState: useState5 } = __shared_react_4;
const __shared_antd_5 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert4, Drawer } = __shared_antd_5;
const __shared_styled_components_6 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled14 = __shared_styled_components_6.default ?? __shared_styled_components_6;

// src/GithubDetail.tsx
const __shared_react_7 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect2, useState: useState2 } = __shared_react_7;
const __shared_antd_8 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert, Button: Button2, Collapse, Tabs } = __shared_antd_8;
const __shared_styled_components_9 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled5 = __shared_styled_components_9.default ?? __shared_styled_components_9;

// src/Chip.tsx
const __shared_styled_components_10 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled2 = __shared_styled_components_10.default ?? __shared_styled_components_10;
const __shared_react_jsx_runtime_11 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx2 } = __shared_react_jsx_runtime_11;
var tint = (name, fg) => ({ fg: `var(--ac-${fg})`, bg: `var(--ac-tint${name}Bg)`, line: `var(--ac-tint${name}Line)` });
var TONES = {
  accent: tint("Accent", "primary"),
  blue: tint("Blue", "blue"),
  violet: tint("Violet", "violet"),
  amber: tint("Amber", "warn"),
  cyan: tint("Cyan", "link"),
  // The palette has no red tint pair, so it is mixed the way the others are: 12% fill, 25% border.
  red: { fg: "var(--ac-bad)", bg: "color-mix(in srgb, var(--ac-bad) 12%, var(--ac-panel))", line: "color-mix(in srgb, var(--ac-bad) 25%, var(--ac-panel))" },
  neutral: { fg: "var(--ac-text2)", bg: "var(--ac-panelRaised)", line: "var(--ac-lineStrong)" }
};
var Box = styled2.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 6px;
  border: 1px solid ${({ $tone }) => TONES[$tone].line};
  border-radius: var(--ac-radius-chip, 3px);
  background: ${({ $tone }) => TONES[$tone].bg};
  color: ${({ $tone }) => TONES[$tone].fg};
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  white-space: nowrap;
`;
var Chip = ({ tone = "neutral", title, children }) => /* @__PURE__ */ jsx2(
  Box,
  {
    $tone: tone,
    title,
    children
  }
);
var STATUS_TONE = { ok: "accent", warn: "amber", bad: "red", neutral: "neutral" };
var StatusTag = ({ status, title, children }) => /* @__PURE__ */ jsx2(
  Chip,
  {
    tone: STATUS_TONE[status],
    title,
    children
  }
);

// src/GithubBits.tsx
const __shared_styled_components_12 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled3 = __shared_styled_components_12.default ?? __shared_styled_components_12;

// src/github.theme.ts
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

// src/github.view.ts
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
var toRepoLabel = (selected, all) => {
  const shown = selected.length ? selected : all;
  if (shown.length <= 1) return shown[0] ?? "";
  return selected.length ? `${shown[0]} +${shown.length - 1}` : `all ${shown.length} repos`;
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

// src/GithubBits.tsx
const __shared_react_jsx_runtime_13 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment, jsx: jsx3, jsxs: jsxs2 } = __shared_react_jsx_runtime_13;
var LabelDot = styled3.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color || BRAND.muted};
`;
var Icon = styled3.span`
  color: ${({ $color }) => $color};
  font-size: 14px;
  line-height: 1;
`;
var ChipButton = styled3.button`
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
`;
var AvatarImg = styled3.img`
  width: 16px;
  height: 16px;
  border-radius: 50%;
`;
var colorOfItem = (i) => {
  if (i.state === "merged") return BRAND.violet;
  if (i.state === "closed") return BRAND.bad;
  return i.draft ? BRAND.muted : BRAND.ok;
};
var StateIcon = ({ item, draft }) => /* @__PURE__ */ jsx3(
  Icon,
  {
    $color: colorOfItem({ ...item, draft: item.draft || draft === true }),
    title: `${item.type === "pr" ? "Pull request" : "Issue"} \xB7 ${item.state}${item.draft || draft ? " \xB7 draft" : ""}`,
    children: item.type === "pr" ? "\u2442" : "\u25C9"
  }
);
var Labels = ({ item }) => /* @__PURE__ */ jsx3(Fragment, { children: item.labels.map((l) => /* @__PURE__ */ jsxs2(Chip, { children: [
  /* @__PURE__ */ jsx3(LabelDot, { $color: l.color ? `#${l.color}` : "" }),
  l.name
] }, l.name)) });
var Avatar = ({ login, url }) => url ? /* @__PURE__ */ jsx3(
  AvatarImg,
  {
    src: url,
    alt: login
  }
) : null;
var ChecksChip = ({ pr }) => {
  if (!pr) return /* @__PURE__ */ jsx3(StatusTag, { status: "neutral", children: "checks \u2026" });
  if (!isSummary(pr)) return /* @__PURE__ */ jsx3(
    StatusTag,
    {
      status: "neutral",
      title: pr.error,
      children: "checks unknown"
    }
  );
  const c = pr.checks;
  if (!c.total) return /* @__PURE__ */ jsx3(StatusTag, { status: "neutral", children: "no checks" });
  if (c.failed) {
    const first = c.failing[0] ?? "checks";
    return /* @__PURE__ */ jsxs2(
      StatusTag,
      {
        status: "bad",
        title: c.failing.join(", "),
        children: [
          "\u2715 ",
          first,
          c.failed > 1 ? ` +${c.failed - 1}` : "",
          " failing"
        ]
      }
    );
  }
  if (c.running) return /* @__PURE__ */ jsxs2(StatusTag, { status: "warn", children: [
    "\u25CF ",
    c.running,
    " running"
  ] });
  return /* @__PURE__ */ jsxs2(StatusTag, { status: "ok", children: [
    "\u2713 ",
    c.passed,
    "/",
    c.total
  ] });
};
var REVIEW_TAG = {
  approved: { text: "approved", status: "ok" },
  changes_requested: { text: "changes requested", status: "bad" },
  review_required: { text: "review required", status: "warn" },
  none: { text: "", status: "neutral" }
};
var ReviewChip = ({ pr, draft }) => {
  if (draft) return /* @__PURE__ */ jsx3(StatusTag, { status: "neutral", children: "draft" });
  if (!isSummary(pr)) return null;
  const v = REVIEW_TAG[pr.review];
  return v.text ? /* @__PURE__ */ jsx3(StatusTag, { status: v.status, children: v.text }) : null;
};
var FromTaskChip = ({ task, onOpen }) => {
  const open = (e) => {
    e.stopPropagation();
    onOpen?.(task);
  };
  const chip = /* @__PURE__ */ jsxs2(
    Chip,
    {
      tone: "cyan",
      title: task.title,
      children: [
        "\u2699 from task",
        onOpen ? " \u2192" : ""
      ]
    }
  );
  return onOpen ? /* @__PURE__ */ jsx3(
    ChipButton,
    {
      type: "button",
      onClick: open,
      children: chip
    }
  ) : chip;
};

// src/DetailSkeleton.tsx
const __shared_antd_14 = globalThis.__AGENT_CREW__.shared["antd"];
const { Skeleton } = __shared_antd_14;
const __shared_styled_components_15 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled4 = __shared_styled_components_15.default ?? __shared_styled_components_15;
const __shared_react_jsx_runtime_16 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx4, jsxs: jsxs3 } = __shared_react_jsx_runtime_16;
var Region = styled4.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
var Block = styled4.div`
  & .ant-skeleton.ant-skeleton { display: block; width: 100%; }
  & .ant-skeleton .ant-skeleton-input.ant-skeleton-input { display: block; width: 100%; min-width: 0; height: 60px; }
`;
var DetailSkeleton = ({ block = false }) => /* @__PURE__ */ jsxs3(
  Region,
  {
    role: "status",
    "aria-label": "Loading",
    "aria-busy": "true",
    children: [
      /* @__PURE__ */ jsx4(
        Skeleton,
        {
          active: true,
          title: false,
          paragraph: { rows: 3 }
        }
      ),
      block && /* @__PURE__ */ jsx4(Block, { children: /* @__PURE__ */ jsx4(
        Skeleton.Input,
        {
          active: true,
          block: true
        }
      ) })
    ]
  }
);

// src/GithubDetail.tsx
const __shared_react_jsx_runtime_17 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment: Fragment2, jsx: jsx5, jsxs: jsxs4 } = __shared_react_jsx_runtime_17;
var Panel = styled5.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;
var Head = styled5.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;
var StateChip = styled5.div`
  align-self: flex-start;
`;
var Title = styled5.h3`
  margin: 0;
  color: ${BRAND.text};
  word-break: break-word;
`;
var Muted = styled5.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;
var Actions = styled5.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
var Pre = styled5.pre`
  margin: 0;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var CheckRow = styled5.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 0;
  border-bottom: 1px solid ${BRAND.lineSoft};
`;
var CheckLine = styled5.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;
var Mark = styled5.span`
  color: ${({ $color }) => $color};
  font-weight: 700;
`;
var FileRow = styled5.div`
  display: flex;
  gap: 8px;
  justify-content: space-between;
  word-break: break-all;
`;
var Add = styled5.span`
  color: ${BRAND.diffAdd};
`;
var Del = styled5.span`
  color: ${BRAND.diffDel};
`;
var Quote = styled5.div`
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
  if (!main) return /* @__PURE__ */ jsx5(DetailSkeleton, { block: true });
  if (!main.data) return /* @__PURE__ */ jsx5(
    Alert,
    {
      type: "error",
      showIcon: true,
      message: main.error
    }
  );
  const { item, comments, commentsTruncated, commentsError } = main.data;
  const summary = isSummary(pr) ? pr : void 0;
  const primary = isPr ? toPrimaryTask(pr) : { kind: "issue", label: "start task", hint: "pre-filled and linked to this issue" };
  const linked = summary?.task ?? task;
  const latest = comments[comments.length - 1];
  const handlePrimary = () => onStart(itemRef, primary.kind);
  const handleContinue = () => onStart(itemRef, "continue");
  const handleNew = () => onStart(itemRef, "new");
  const checksTab = /* @__PURE__ */ jsxs4("div", { children: [
    !checks && /* @__PURE__ */ jsx5(DetailSkeleton, {}),
    checks?.error && /* @__PURE__ */ jsx5(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: checks.error
      }
    ),
    checks?.data && !checks.data.checks.length && /* @__PURE__ */ jsx5(Muted, { children: "No checks ran for this PR" }),
    checks?.data?.checks.map((c, i) => {
      const m = checkMark(c.status, c.conclusion);
      const failed = m.mark === "\u2715";
      return /* @__PURE__ */ jsxs4(CheckRow, { children: [
        /* @__PURE__ */ jsxs4(CheckLine, { children: [
          /* @__PURE__ */ jsx5(Mark, { $color: m.color, children: m.mark }),
          /* @__PURE__ */ jsx5("span", { children: c.name }),
          /* @__PURE__ */ jsx5(Muted, { children: toDuration(c.startedAt, c.completedAt) }),
          failed && c.url && /* @__PURE__ */ jsx5(
            "a",
            {
              href: c.url,
              target: "_blank",
              rel: "noreferrer",
              children: "details"
            }
          )
        ] }),
        failed && (c.summary || c.text || c.title) && /* @__PURE__ */ jsx5(Pre, { children: [c.title, c.summary, c.text].filter(Boolean).join("\n\n") })
      ] }, `${c.name}-${i}`);
    }),
    checks?.data?.truncated && /* @__PURE__ */ jsx5(Muted, { children: "Only the first checks are listed." })
  ] });
  const filesTab = /* @__PURE__ */ jsxs4("div", { children: [
    !files && /* @__PURE__ */ jsx5(DetailSkeleton, {}),
    files?.error && /* @__PURE__ */ jsx5(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: files.error
      }
    ),
    files?.data && /* @__PURE__ */ jsx5(
      Collapse,
      {
        size: "small",
        items: files.data.files.map((f) => ({
          key: f.filename,
          label: /* @__PURE__ */ jsxs4(FileRow, { children: [
            /* @__PURE__ */ jsx5("span", { children: f.filename }),
            /* @__PURE__ */ jsxs4("span", { children: [
              /* @__PURE__ */ jsxs4(Add, { children: [
                "+",
                f.additions
              ] }),
              " ",
              /* @__PURE__ */ jsxs4(Del, { children: [
                "\u2212",
                f.deletions
              ] })
            ] })
          ] }),
          children: f.patch ? /* @__PURE__ */ jsx5(Pre, { children: f.patch }) : /* @__PURE__ */ jsx5(Muted, { children: "No diff available (binary or too large)" })
        }))
      }
    ),
    files?.data?.truncated && /* @__PURE__ */ jsx5(Muted, { children: "Only the first files are listed." })
  ] });
  const conversationTab = /* @__PURE__ */ jsxs4(Panel, { children: [
    commentsError && /* @__PURE__ */ jsx5(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: commentsError
      }
    ),
    !commentsError && !comments.length && /* @__PURE__ */ jsx5(Muted, { children: "No comments" }),
    comments.map((c) => /* @__PURE__ */ jsxs4(Quote, { children: [
      /* @__PURE__ */ jsxs4(Muted, { children: [
        c.author || "unknown",
        " \xB7 ",
        toAgo(c.createdAt)
      ] }),
      /* @__PURE__ */ jsx5(Pre, { children: c.body.trim() })
    ] }, c.id)),
    commentsTruncated && /* @__PURE__ */ jsx5(Muted, { children: "Only the first comments are shown. Open the item on GitHub to read the rest." }),
    isPr && /* @__PURE__ */ jsx5(Muted, { children: "Inline review comments are not listed here; a task started with \u201Ccomments\u201D gets them." })
  ] });
  const bodyTab = /* @__PURE__ */ jsx5(Pre, { children: item.body.trim() || "(no description)" });
  const tabs = isPr ? [
    { key: "checks", label: "checks", children: checksTab },
    { key: "files", label: `files${files?.data ? ` ${files.data.files.length}` : ""}`, children: filesTab },
    { key: "conversation", label: `conversation ${comments.length}`, children: conversationTab },
    { key: "body", label: "body", children: bodyTab }
  ] : [
    { key: "conversation", label: `conversation ${comments.length}`, children: conversationTab },
    { key: "body", label: "body", children: bodyTab }
  ];
  return /* @__PURE__ */ jsxs4(Panel, { children: [
    /* @__PURE__ */ jsxs4(Head, { children: [
      /* @__PURE__ */ jsx5(StateChip, { children: item.state === "merged" ? /* @__PURE__ */ jsxs4(Chip, { tone: "violet", children: [
        /* @__PURE__ */ jsx5(StateIcon, { item }),
        " merged"
      ] }) : /* @__PURE__ */ jsxs4(StatusTag, { status: item.draft ? "neutral" : item.state === "open" ? "ok" : "bad", children: [
        /* @__PURE__ */ jsx5(StateIcon, { item }),
        " ",
        item.draft ? "draft" : item.state
      ] }) }),
      /* @__PURE__ */ jsx5(Muted, { children: item.ref }),
      /* @__PURE__ */ jsx5(Title, { children: item.title }),
      summary && /* @__PURE__ */ jsxs4(Muted, { children: [
        item.author,
        " wants to merge ",
        /* @__PURE__ */ jsx5("code", { children: summary.branch }),
        " \u2192 ",
        /* @__PURE__ */ jsx5("code", { children: summary.base })
      ] }),
      /* @__PURE__ */ jsxs4(Actions, { children: [
        /* @__PURE__ */ jsx5(Labels, { item }),
        linked && isPr && /* @__PURE__ */ jsxs4(Fragment2, { children: [
          /* @__PURE__ */ jsx5(
            FromTaskChip,
            {
              task: linked,
              onOpen: onOpenTask
            }
          ),
          /* @__PURE__ */ jsxs4(Muted, { children: [
            "opened by agent-crew \xB7 task \u201C",
            linked.title,
            "\u201D"
          ] })
        ] })
      ] }),
      item.url && /* @__PURE__ */ jsx5(
        "a",
        {
          href: item.url,
          target: "_blank",
          rel: "noreferrer",
          children: "Open on GitHub \u2197"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs4(Actions, { children: [
      /* @__PURE__ */ jsxs4(
        Button2,
        {
          type: "primary",
          disabled: noTasks || linked?.active,
          onClick: handlePrimary,
          children: [
            "\u25B6 ",
            primary.label
          ]
        }
      ),
      isPr && /* @__PURE__ */ jsx5(
        Button2,
        {
          disabled: noTasks,
          onClick: handleContinue,
          children: "continue on this branch"
        }
      ),
      isPr && /* @__PURE__ */ jsx5(
        Button2,
        {
          disabled: noTasks,
          onClick: handleNew,
          children: "new task from the PR"
        }
      ),
      /* @__PURE__ */ jsx5(Muted, { children: linked?.active ? "a task for this item is running" : primary.hint })
    ] }),
    latest && /* @__PURE__ */ jsxs4(Quote, { children: [
      /* @__PURE__ */ jsxs4(Muted, { children: [
        "latest comment \xB7 ",
        latest.author || "unknown",
        " \xB7 ",
        toAgo(latest.createdAt)
      ] }),
      /* @__PURE__ */ jsx5(Pre, { children: latest.body.trim().slice(0, 600) })
    ] }),
    /* @__PURE__ */ jsx5(
      Tabs,
      {
        size: "small",
        items: tabs
      }
    )
  ] });
};

// src/GithubHeader.tsx
const __shared_antd_18 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button3 } = __shared_antd_18;
const __shared_styled_components_19 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled7 = __shared_styled_components_19.default ?? __shared_styled_components_19;

// src/PageHeader.tsx
const __shared_styled_components_20 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled6 = __shared_styled_components_20.default ?? __shared_styled_components_20;
const __shared_react_jsx_runtime_21 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx6, jsxs: jsxs5 } = __shared_react_jsx_runtime_21;
var Bar = styled6.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
`;
var Titles = styled6.div`
  flex: 1;
  min-width: 240px;
`;
var Actions2 = styled6.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;
var Prompt = styled6.div`
  font-size: 12px;
  color: var(--ac-muted);
  & > span { color: var(--ac-text); }
`;
var H1 = styled6.h1`
  margin: 4px 0 0;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -1px;
  color: var(--ac-text);
  & > span { color: var(--ac-primary); }
`;
var Description = styled6.p`
  margin: 4px 0 0;
  color: var(--ac-text2);
`;
var PageHeader = ({ command, title, description, children }) => /* @__PURE__ */ jsxs5(Bar, { children: [
  /* @__PURE__ */ jsxs5(Titles, { children: [
    /* @__PURE__ */ jsxs5(Prompt, { children: [
      "$ ",
      /* @__PURE__ */ jsx6("span", { children: command })
    ] }),
    /* @__PURE__ */ jsxs5(H1, { children: [
      title,
      /* @__PURE__ */ jsx6("span", { children: "." })
    ] }),
    /* @__PURE__ */ jsx6(Description, { children: description })
  ] }),
  children && /* @__PURE__ */ jsx6(Actions2, { children })
] });

// src/GithubHeader.tsx
const __shared_react_jsx_runtime_22 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx7, jsxs: jsxs6 } = __shared_react_jsx_runtime_22;
var Rate = styled7.span`
  color: ${({ $low }) => $low ? BRAND.warn : BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var GithubHeader = ({ status, rate, syncedAt, repo, loading, onRefresh }) => {
  const host = status.account?.host ?? "github.com";
  return /* @__PURE__ */ jsxs6(
    PageHeader,
    {
      command: "agent-crew --plugin --github",
      title: "GitHub",
      description: "Open pull requests and issues, each one click from a task.",
      children: [
        status.account && /* @__PURE__ */ jsxs6(Chip, { children: [
          /* @__PURE__ */ jsx7(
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
        rate && /* @__PURE__ */ jsx7(
          Rate,
          {
            $low: rate.remaining < rate.limit * 0.1,
            title: `resets at ${new Date(rate.resetAt).toLocaleTimeString()}`,
            children: toRateText(rate)
          }
        ),
        syncedAt && /* @__PURE__ */ jsxs6(Rate, { $low: false, children: [
          "synced ",
          toAgo(new Date(syncedAt).toISOString())
        ] }),
        /* @__PURE__ */ jsx7(
          Button3,
          {
            size: "large",
            loading,
            onClick: onRefresh,
            children: "refresh"
          }
        ),
        /* @__PURE__ */ jsx7(
          Button3,
          {
            size: "large",
            href: `https://${host}/${repo ?? "issues"}`,
            target: "_blank",
            rel: "noreferrer",
            children: "open in GitHub \u2197"
          }
        )
      ]
    }
  );
};

// src/GithubRow.tsx
const __shared_styled_components_23 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled9 = __shared_styled_components_23.default ?? __shared_styled_components_23;

// src/TaskButton.tsx
const __shared_antd_24 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button5, Dropdown, Space } = __shared_antd_24;
const __shared_styled_components_25 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled8 = __shared_styled_components_25.default ?? __shared_styled_components_25;

// src/IconButton.tsx
const __shared_antd_26 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button4 } = __shared_antd_26;
const __shared_react_jsx_runtime_27 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx8 } = __shared_react_jsx_runtime_27;
var IconButton = ({ label, icon, size = 32, ...rest }) => /* @__PURE__ */ jsx8(
  Button4,
  {
    ...rest,
    size: size === 24 ? "small" : "middle",
    icon,
    "aria-label": label
  }
);

// src/TaskButton.tsx
const __shared_react_jsx_runtime_28 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx9, jsxs: jsxs7 } = __shared_react_jsx_runtime_28;
var Group = styled8.span`
  display: inline-flex;
  flex: none;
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
    return /* @__PURE__ */ jsxs7(
      Button5,
      {
        size: "small",
        onClick: open,
        title: running.title,
        children: [
          "\u25CF task running",
          onOpenTask ? " \u2192" : ""
        ]
      }
    );
  }
  const isPr = item.type === "pr";
  const primary = isPr ? toPrimaryTask(pr).kind : "issue";
  const kinds = isPr ? [primary, ...PR_KINDS.filter((k) => k !== primary)] : [];
  const items = kinds.map((k) => ({
    key: k,
    label: /* @__PURE__ */ jsxs7("span", { children: [
      KIND_LABEL[k],
      k === primary && isSummary(pr) ? " \xB7  suggested" : "",
      /* @__PURE__ */ jsx9("br", {}),
      /* @__PURE__ */ jsx9("small", { children: KIND_HINT[k] })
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
  if (!isPr) return /* @__PURE__ */ jsx9(Group, { onClick: stop, children: /* @__PURE__ */ jsx9(
    Button5,
    {
      size: "small",
      disabled,
      onClick: handleMain,
      children: "\u25B6 task"
    }
  ) });
  return /* @__PURE__ */ jsx9(Group, { onClick: stop, children: /* @__PURE__ */ jsxs7(Space.Compact, { children: [
    /* @__PURE__ */ jsx9(
      Button5,
      {
        size: "small",
        disabled,
        onClick: handleMain,
        children: "\u25B6 task"
      }
    ),
    /* @__PURE__ */ jsx9(
      Dropdown,
      {
        disabled,
        menu: { items, onClick: handleMenu },
        trigger: ["click"],
        children: /* @__PURE__ */ jsx9(
          IconButton,
          {
            size: 24,
            disabled,
            label: "More task options",
            icon: /* @__PURE__ */ jsx9("span", { "aria-hidden": "true", children: "\u25BE" })
          }
        )
      }
    )
  ] }) });
};

// src/GithubRow.tsx
const __shared_react_jsx_runtime_29 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx10, jsxs: jsxs8 } = __shared_react_jsx_runtime_29;
var Row = styled9.div`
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
var Main = styled9.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;
var Line = styled9.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
`;
var Title2 = styled9.span`
  color: ${BRAND.text};
  font-weight: 600;
  word-break: break-word;
`;
var Meta = styled9.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;
var Branch = styled9.code`
  color: ${BRAND.text2};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var Plus = styled9.span`
  color: ${BRAND.diffAdd};
  font-size: 12px;
`;
var Minus = styled9.span`
  color: ${BRAND.diffDel};
  font-size: 12px;
`;
var GithubRow = ({ item, pr, task, selected, noTasks, onSelect, onStart, onOpenTask }) => {
  const summary = isSummary(pr) ? pr : void 0;
  const draft = item.draft || summary?.draft === true;
  const linked = summary?.task ?? task;
  const handleSelect = () => onSelect(item.ref);
  const comments = summary ? summary.comments + summary.reviewComments : item.comments;
  return /* @__PURE__ */ jsxs8(
    Row,
    {
      $selected: selected,
      onClick: handleSelect,
      children: [
        /* @__PURE__ */ jsx10(
          StateIcon,
          {
            item,
            draft
          }
        ),
        /* @__PURE__ */ jsxs8(Main, { children: [
          /* @__PURE__ */ jsxs8(Line, { children: [
            /* @__PURE__ */ jsx10(Title2, { children: item.title }),
            /* @__PURE__ */ jsx10(Labels, { item })
          ] }),
          /* @__PURE__ */ jsxs8(Line, { children: [
            /* @__PURE__ */ jsxs8(Meta, { children: [
              "#",
              item.number
            ] }),
            /* @__PURE__ */ jsx10(
              Avatar,
              {
                login: item.author,
                url: item.authorAvatar
              }
            ),
            /* @__PURE__ */ jsx10(Meta, { children: item.author || "unknown" }),
            summary && /* @__PURE__ */ jsxs8(Branch, { children: [
              summary.branch,
              " \u2192 ",
              summary.base
            ] }),
            item.type === "pr" && summary?.task && /* @__PURE__ */ jsx10(
              FromTaskChip,
              {
                task: summary.task,
                onOpen: onOpenTask
              }
            )
          ] }),
          item.type === "pr" && /* @__PURE__ */ jsxs8(Line, { children: [
            /* @__PURE__ */ jsx10(ChecksChip, { pr }),
            /* @__PURE__ */ jsx10(
              ReviewChip,
              {
                pr,
                draft
              }
            ),
            summary && /* @__PURE__ */ jsxs8(Plus, { children: [
              "+",
              summary.additions
            ] }),
            summary && /* @__PURE__ */ jsxs8(Minus, { children: [
              "\u2212",
              summary.deletions
            ] }),
            summary && /* @__PURE__ */ jsxs8(Meta, { children: [
              summary.changedFiles,
              " files"
            ] })
          ] }),
          /* @__PURE__ */ jsxs8(Line, { children: [
            /* @__PURE__ */ jsxs8(Meta, { children: [
              "\u{1F4AC} ",
              comments
            ] }),
            /* @__PURE__ */ jsxs8(Meta, { children: [
              "updated ",
              toAgo(item.updatedAt)
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx10(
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

// src/GithubToolbar.tsx
const __shared_react_30 = globalThis.__AGENT_CREW__.shared["react"];
const { forwardRef, useImperativeHandle, useRef, useState: useState3 } = __shared_react_30;
const __shared_antd_31 = globalThis.__AGENT_CREW__.shared["antd"];
const { Input, Segmented, Select } = __shared_antd_31;
const __shared_styled_components_32 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled11 = __shared_styled_components_32.default ?? __shared_styled_components_32;

// src/FilterPills.tsx
const __shared_styled_components_33 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled10 = __shared_styled_components_33.default ?? __shared_styled_components_33;
const __shared_react_jsx_runtime_34 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx11, jsxs: jsxs9 } = __shared_react_jsx_runtime_34;
var Row2 = styled10.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
var Pill = styled10.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  border: 1px solid ${({ $on }) => $on ? "var(--ac-tintAccentLine)" : BRAND.lineStrong};
  border-radius: 999px;
  background: ${({ $on }) => $on ? "var(--ac-tintAccentBg)" : "transparent"};
  color: ${({ $on }) => $on ? BRAND.primary : BRAND.text2};
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  &:focus-within { outline: 2px solid ${BRAND.primary}; outline-offset: 2px; }
  & > input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
`;
var FilterPills = ({ label, options, active, onToggle }) => /* @__PURE__ */ jsx11(
  Row2,
  {
    role: "group",
    "aria-label": label,
    children: options.map((o) => /* @__PURE__ */ jsxs9(
      Pill,
      {
        $on: active[o.key],
        children: [
          /* @__PURE__ */ jsx11(
            "input",
            {
              type: "checkbox",
              checked: active[o.key],
              onChange: () => onToggle(o.key)
            }
          ),
          o.label
        ]
      },
      o.key
    ))
  }
);

// src/GithubToolbar.tsx
const __shared_react_jsx_runtime_35 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx12, jsxs: jsxs10 } = __shared_react_jsx_runtime_35;
var Bar2 = styled11.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
var RepoSelect = styled11(Select)`
  min-width: 200px;
`;
var SearchBox = styled11(Input)`
  flex: 1 1 220px;
  max-width: 360px;
`;
var QUICK = [
  { key: "involvesMe", label: "involves me" },
  { key: "reviewRequested", label: "review requested" },
  { key: "agentCrew", label: "opened by agent-crew" }
];
var GithubToolbar = forwardRef(({ allRepos, repos, type, counts, quick, search, onRepos, onType, onQuick, onSearch }, ref) => {
  const input = useRef(null);
  useImperativeHandle(ref, () => input.current, []);
  const [text, setText] = useState3(search);
  const clear = () => {
    setText("");
    if (search) onSearch("");
    input.current?.focus();
  };
  const searchOnBlur = (e) => {
    if (e.currentTarget.value !== search) onSearch(e.currentTarget.value);
  };
  const changeText = (e) => {
    setText(e.target.value);
    if (!e.target.value && search) onSearch("");
  };
  return /* @__PURE__ */ jsxs10(Bar2, { children: [
    /* @__PURE__ */ jsx12(
      RepoSelect,
      {
        mode: "multiple",
        allowClear: true,
        maxTagCount: 0,
        maxTagPlaceholder: () => toRepoLabel(repos, allRepos),
        placeholder: toRepoLabel([], allRepos),
        value: repos,
        onChange: (v) => onRepos(v),
        options: allRepos.map((r) => ({ value: r, label: r }))
      }
    ),
    /* @__PURE__ */ jsx12(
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
    /* @__PURE__ */ jsx12(
      SearchBox,
      {
        ref: input,
        prefix: "is:open",
        placeholder: "search  ( / )",
        value: text,
        suffix: text ? /* @__PURE__ */ jsx12(
          IconButton,
          {
            size: 24,
            type: "text",
            label: "Clear search",
            icon: /* @__PURE__ */ jsx12("span", { "aria-hidden": "true", children: "\u2715" }),
            onMouseDown: (e) => e.preventDefault(),
            onClick: clear
          }
        ) : /* @__PURE__ */ jsx12("span", {}),
        onPressEnter: (e) => onSearch(e.currentTarget.value),
        onBlur: searchOnBlur,
        onChange: changeText
      }
    ),
    /* @__PURE__ */ jsx12(
      FilterPills,
      {
        label: "Show",
        options: QUICK,
        active: quick,
        onToggle: onQuick
      }
    )
  ] });
});
GithubToolbar.displayName = "GithubToolbar";

// src/GithubStates.tsx
const __shared_antd_36 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert2, Button: Button6, Skeleton: Skeleton2 } = __shared_antd_36;
const __shared_styled_components_37 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled12 = __shared_styled_components_37.default ?? __shared_styled_components_37;
const __shared_react_jsx_runtime_38 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx13, jsxs: jsxs11 } = __shared_react_jsx_runtime_38;
var Box2 = styled12.div`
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
var Heading = styled12.div`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;
var Steps = styled12.ol`
  margin: 0;
  padding-left: 18px;
  line-height: 1.7;
`;
var Actions3 = styled12.div`
  display: flex;
  gap: 8px;
`;
var Center = styled12.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  padding: 32px 16px;
  color: ${BRAND.muted};
`;
var NotSetUp = ({ status, onCheck }) => /* @__PURE__ */ jsxs11(Box2, { children: [
  /* @__PURE__ */ jsx13(Heading, { children: "Connect GitHub to see issues and PRs here" }),
  /* @__PURE__ */ jsx13("span", { children: "Fill these in at Settings \u2192 Plugins \u2192 GitHub, then check again." }),
  status.error && /* @__PURE__ */ jsx13(
    Alert2,
    {
      type: "warning",
      showIcon: true,
      message: status.error
    }
  ),
  /* @__PURE__ */ jsxs11(Steps, { children: [
    /* @__PURE__ */ jsxs11("li", { children: [
      /* @__PURE__ */ jsx13("b", { children: "API base URL" }),
      ": https://api.github.com, or https://HOSTNAME/api/v3 for GitHub Enterprise."
    ] }),
    /* @__PURE__ */ jsxs11("li", { children: [
      /* @__PURE__ */ jsx13("b", { children: "Token" }),
      ": leave it empty to use ",
      /* @__PURE__ */ jsx13("code", { children: "gh auth login" }),
      ", or paste a fine-grained token with read access to Issues, Pull requests, Contents and Checks."
    ] }),
    /* @__PURE__ */ jsxs11("li", { children: [
      /* @__PURE__ */ jsx13("b", { children: "Organizations" }),
      " and ",
      /* @__PURE__ */ jsx13("b", { children: "Repositories" }),
      " are optional. Leave both empty to see everything your sign-in can access."
    ] })
  ] }),
  /* @__PURE__ */ jsx13(Actions3, { children: /* @__PURE__ */ jsx13(
    Button6,
    {
      type: "primary",
      onClick: onCheck,
      children: "check again"
    }
  ) })
] });
var Loading = () => /* @__PURE__ */ jsxs11(
  "div",
  {
    role: "status",
    "aria-label": "Loading",
    "aria-busy": "true",
    children: [
      /* @__PURE__ */ jsx13(
        Skeleton2,
        {
          active: true,
          title: true,
          paragraph: { rows: 2 }
        }
      ),
      /* @__PURE__ */ jsx13(
        Skeleton2,
        {
          active: true,
          title: true,
          paragraph: { rows: 2 }
        }
      )
    ]
  }
);
var Empty = ({ repo, filters, url, onClear }) => /* @__PURE__ */ jsxs11(Center, { children: [
  /* @__PURE__ */ jsx13(Heading, { children: "No open issues or pull requests" }),
  /* @__PURE__ */ jsxs11("span", { children: [
    "in ",
    repo,
    filters.length ? ` \xB7 ${filters.join(", ")} on` : ""
  ] }),
  /* @__PURE__ */ jsxs11(Actions3, { children: [
    onClear && /* @__PURE__ */ jsx13(
      Button6,
      {
        size: "small",
        onClick: onClear,
        children: "turn off involves me"
      }
    ),
    /* @__PURE__ */ jsx13(
      Button6,
      {
        size: "small",
        href: url,
        target: "_blank",
        rel: "noreferrer",
        children: "open on GitHub"
      }
    )
  ] })
] });
var RepoError = ({ repo, message, onRemove }) => /* @__PURE__ */ jsx13(
  Alert2,
  {
    type: "warning",
    showIcon: true,
    message: `${repo}: ${message}`,
    action: /* @__PURE__ */ jsx13(
      Button6,
      {
        size: "small",
        onClick: onRemove,
        children: "hide"
      }
    )
  }
);
var Failure = ({ message, onRetry, kept }) => {
  const limited = /rate limit/i.test(message);
  const reset = message.match(/resets at ([^.]+)\./)?.[1];
  return /* @__PURE__ */ jsx13(
    Alert2,
    {
      type: limited ? "warning" : "error",
      showIcon: true,
      message,
      description: kept ? "Showing the last list that loaded." : void 0,
      action: /* @__PURE__ */ jsx13(
        Button6,
        {
          size: "small",
          onClick: onRetry,
          children: limited && reset ? `retry at ${reset}` : "retry"
        }
      )
    }
  );
};

// src/TaskConfirm.tsx
const __shared_react_39 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect3, useRef: useRef2, useState: useState4 } = __shared_react_39;
const __shared_antd_40 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert3, Checkbox, Modal, Radio } = __shared_antd_40;
const __shared_styled_components_41 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled13 = __shared_styled_components_41.default ?? __shared_styled_components_41;
const __shared_react_jsx_runtime_42 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx14, jsxs: jsxs12 } = __shared_react_jsx_runtime_42;
var Rows = styled13.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;
var Field = styled13.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;
var Caption = styled13.span`
  color: ${BRAND.muted};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;
var Branch2 = styled13.code`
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
var TaskConfirm = ({ item, kind: kind2, branch, onCancel, onStart }) => {
  const onBranch = kind2 !== "new" && !!branch;
  const [context, setContext] = useState4(DEFAULT_CONTEXT[kind2]);
  const [afterFinish, setAfterFinish] = useState4(onBranch ? "push" : "local");
  const [busy, setBusy] = useState4(false);
  const [error, setError] = useState4(null);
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
  const start = useRef2(handleOk);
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
  return /* @__PURE__ */ jsx14(
    Modal,
    {
      open: true,
      title: `${TITLES[kind2]} \xB7 ${item.ref}`,
      okText: "start task \u2318\u21B5",
      onOk: handleOk,
      onCancel,
      confirmLoading: busy,
      destroyOnHidden: true,
      children: /* @__PURE__ */ jsxs12(Rows, { children: [
        /* @__PURE__ */ jsxs12(Field, { children: [
          /* @__PURE__ */ jsx14(Caption, { children: "branch" }),
          onBranch ? /* @__PURE__ */ jsxs12("span", { children: [
            /* @__PURE__ */ jsx14(Branch2, { children: branch }),
            " \xB7 the PR branch, checked out in a worktree, not a new branch"
          ] }) : /* @__PURE__ */ jsx14("span", { children: "a new branch" })
        ] }),
        onBranch && /* @__PURE__ */ jsxs12(Field, { children: [
          /* @__PURE__ */ jsx14(Caption, { children: "after it finishes" }),
          /* @__PURE__ */ jsxs12(
            Radio.Group,
            {
              value: afterFinish,
              onChange: (e) => setAfterFinish(e.target.value),
              children: [
                /* @__PURE__ */ jsx14(Radio, { value: "push", children: "push to the PR" }),
                /* @__PURE__ */ jsx14(Radio, { value: "local", children: "keep local" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs12(Field, { children: [
          /* @__PURE__ */ jsx14(Caption, { children: "context the agent gets" }),
          /* @__PURE__ */ jsx14("div", { children: OPTIONS.filter((o) => item.type === "pr" || o.key === "body" || o.key === "comments").map((o) => /* @__PURE__ */ jsx14(
            Checkbox,
            {
              checked: context[o.key],
              onChange: toggle(o.key),
              children: o.label
            },
            o.key
          )) })
        ] }),
        onBranch && /* @__PURE__ */ jsx14(
          Alert3,
          {
            type: "info",
            showIcon: true,
            message: "Agent Crew cannot check out an existing branch from a plugin yet. The task is pre-filled and names the branch; pushing goes through Agent Crew's own Push."
          }
        ),
        error && /* @__PURE__ */ jsx14(
          Alert3,
          {
            type: "error",
            showIcon: true,
            message: error
          }
        )
      ] })
    }
  );
};

// src/GithubTab.tsx
const __shared_react_jsx_runtime_43 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx15, jsxs: jsxs13 } = __shared_react_jsx_runtime_43;
var PR_BATCH = 10;
var RUNS_POLL_MS = 15e3;
var Page = styled14.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
var Section = styled14.section`
  border: 1px solid ${BRAND.line};
  border-radius: var(--ac-radius-card, 8px);
  background: ${BRAND.panel};
`;
var SectionHead = styled14.button`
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
var Foot = styled14.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 8px 12px;
  color: ${BRAND.muted};
  font-size: 12px;
`;
var LinkButton = styled14.button`
  border: 0;
  background: transparent;
  color: ${BRAND.link};
  cursor: pointer;
`;
var ISSUES_SHOWN = 10;
var QUICK_DEFAULT = { involvesMe: true, reviewRequested: false, agentCrew: false };
var GithubTab = ({ ctx: baseCtx }) => {
  const ctx = baseCtx;
  const [status, setStatus] = useState5(null);
  const [repos, setRepos] = useState5([]);
  const [hidden, setHidden] = useState5([]);
  const [type, setType] = useState5("all");
  const [q, setQ] = useState5("");
  const [quick, setQuick] = useState5(QUICK_DEFAULT);
  const [items, setItems] = useState5([]);
  const [errors, setErrors] = useState5([]);
  const [nextPage, setNextPage] = useState5();
  const [loading, setLoading] = useState5(false);
  const [loaded, setLoaded] = useState5(false);
  const [failure, setFailure] = useState5(null);
  const [rate, setRate] = useState5();
  const [syncedAt, setSyncedAt] = useState5();
  const [notes, setNotes] = useState5([]);
  const [prs, setPrs] = useState5({});
  const [runs, setRuns] = useState5({});
  const [selected, setSelected] = useState5(null);
  const [target, setTarget] = useState5(null);
  const [prOpen, setPrOpen] = useState5(true);
  const [issueOpen, setIssueOpen] = useState5(true);
  const [showAll, setShowAll] = useState5(false);
  const [notice, setNotice] = useState5(null);
  const request = useRef3(0);
  const asked = useRef3(/* @__PURE__ */ new Set());
  const search = useRef3(null);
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
  const noTasks = !ctx.newTask;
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
    ctx.newTask?.(draft);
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
  if (!status.configured) return /* @__PURE__ */ jsxs13(Page, { children: [
    /* @__PURE__ */ jsx15(
      PageHeader,
      {
        command: "agent-crew --plugin --github",
        title: "GitHub",
        description: "Open pull requests and issues, each one click from a task."
      }
    ),
    /* @__PURE__ */ jsx15(
      NotSetUp,
      {
        status,
        onCheck: handleRecheck
      }
    )
  ] });
  const targetItem = target ? items.find((i) => i.ref === target.ref) : void 0;
  const targetPr = target ? prs[target.ref] : void 0;
  const shownRepos = repos.length || status.explicit ? active : status.repos;
  const first = status.explicit || shownRepos.length === 1 ? shownRepos[0] : void 0;
  const scopeName = first ?? (shownRepos.length ? `${shownRepos.length} repositories` : "your repositories");
  const webUrl = `https://${status.account?.host ?? "github.com"}`;
  const filters = [quick.involvesMe && login ? "involves me" : "", quick.reviewRequested ? "review requested" : "", quick.agentCrew ? "opened by agent-crew" : ""].filter(Boolean);
  const rowFor = (i) => /* @__PURE__ */ jsx15(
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
  return /* @__PURE__ */ jsxs13(Page, { children: [
    /* @__PURE__ */ jsx15(
      GithubHeader,
      {
        status,
        rate,
        syncedAt,
        repo: first,
        loading,
        onRefresh: handleRefresh
      }
    ),
    /* @__PURE__ */ jsx15(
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
    failure && /* @__PURE__ */ jsx15(
      Failure,
      {
        message: failure,
        kept: items.length > 0,
        onRetry: handleRefresh
      }
    ),
    notice && /* @__PURE__ */ jsx15(
      Alert4,
      {
        type: "info",
        showIcon: true,
        closable: true,
        message: notice,
        onClose: () => setNotice(null)
      }
    ),
    noTasks && /* @__PURE__ */ jsx15(
      Alert4,
      {
        type: "info",
        showIcon: true,
        message: "This version of Agent Crew cannot start a task from a plugin tab. Use New Task \u2192 GitHub instead."
      }
    ),
    errors.filter((e) => !hidden.includes(e.repo)).map((e) => /* @__PURE__ */ jsx15(
      RepoError,
      {
        repo: e.repo,
        message: e.message,
        onRemove: handleHide(e.repo)
      },
      e.repo
    )),
    notes.map((n) => /* @__PURE__ */ jsx15(
      Alert4,
      {
        type: "warning",
        showIcon: true,
        message: n
      },
      n
    )),
    !loaded && loading && /* @__PURE__ */ jsx15(Loading, {}),
    loaded && !visible.length && /* @__PURE__ */ jsx15(
      Empty,
      {
        repo: scopeName,
        filters,
        url: first ? `${webUrl}/${first}` : `${webUrl}/issues`,
        onClear: quick.involvesMe ? handleClearInvolves : void 0
      }
    ),
    type !== "issue" && prRows.length > 0 && /* @__PURE__ */ jsxs13(Section, { children: [
      /* @__PURE__ */ jsxs13(SectionHead, { onClick: togglePr, children: [
        prOpen ? "\u25BE" : "\u25B8",
        " pull requests \xB7 ",
        prRows.length
      ] }),
      prOpen && prRows.map(rowFor),
      prOpen && /* @__PURE__ */ jsx15(Foot, { children: /* @__PURE__ */ jsx15(
        "a",
        {
          href: first ? `${webUrl}/${first}/pulls` : `${webUrl}/pulls`,
          target: "_blank",
          rel: "noreferrer",
          children: "all PRs on GitHub \u2197"
        }
      ) })
    ] }),
    type !== "pr" && issueRows.length > 0 && /* @__PURE__ */ jsxs13(Section, { children: [
      /* @__PURE__ */ jsxs13(SectionHead, { onClick: toggleIssues, children: [
        issueOpen ? "\u25BE" : "\u25B8",
        " issues \xB7 ",
        issueRows.length
      ] }),
      issueOpen && shownIssues.map(rowFor),
      issueOpen && issueRows.length > shownIssues.length && /* @__PURE__ */ jsx15(Foot, { children: /* @__PURE__ */ jsxs13(LinkButton, { onClick: handleMore, children: [
        "+ show ",
        issueRows.length - shownIssues.length,
        " more"
      ] }) })
    ] }),
    nextPage && // Outside the sections: the filters may leave them empty while later pages still have matches.
    /* @__PURE__ */ jsxs13(Foot, { children: [
      /* @__PURE__ */ jsx15("span", { children: "Only the most recently updated items are loaded. The filters apply to these." }),
      /* @__PURE__ */ jsx15(LinkButton, { onClick: handleNext, children: "load more" })
    ] }),
    /* @__PURE__ */ jsx15(
      Drawer,
      {
        open: !!selected,
        onClose: handleCloseDetail,
        width: "min(720px, 100vw)",
        destroyOnHidden: true,
        title: selected ?? "",
        children: selected && /* @__PURE__ */ jsx15(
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
    target && targetItem && /* @__PURE__ */ jsx15(
      TaskConfirm,
      {
        item: targetItem,
        kind: target.kind,
        branch: isSummary(targetPr) ? targetPr.branch : void 0,
        onCancel: handleCancel,
        onStart: handleConfirm
      }
    )
  ] });
};

// src/web.tsx
var web_default = defineWebPlugin({ Tab: GithubTab, NewTask: GithubNewTask });
export {
  web_default as default
};
