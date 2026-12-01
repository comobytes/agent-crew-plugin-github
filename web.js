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
const styled19 = __shared_styled_components_6.default ?? __shared_styled_components_6;

// src/GithubDetail.tsx
const __shared_react_7 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect2, useState: useState2 } = __shared_react_7;
const __shared_antd_8 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert, Button: Button2, Collapse, Tabs } = __shared_antd_8;
const __shared_styled_components_9 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled5 = __shared_styled_components_9.default ?? __shared_styled_components_9;

// node_modules/@comobytes/agent-crew-ui/dist/components/Chip.js
const __shared_react_jsx_runtime_10 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx } = __shared_react_jsx_runtime_10;
const __shared_styled_components_11 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { css, styled: styled2 } = __shared_styled_components_11;

// node_modules/@comobytes/agent-crew-ui/dist/theme/palettes.js
var PALETTES = {
  dark: {
    bg: "#0a0c0b",
    panel: "#101412",
    line: "#1f2722",
    lineSoft: "#1c2420",
    text: "#e6f0ea",
    text2: "#a9b8af",
    muted: "#85948b",
    primary: "#3df58a",
    ok: "#3df58a",
    warn: "#ffb547",
    bad: "#ff6b6b",
    link: "#5ce1e6",
    blue: "#6e9bff",
    violet: "#c792ea",
    onPrimary: "#04140a",
    inset: "#0c0f0d",
    control: "#0f1311",
    panelActive: "#13201a",
    panelRaised: "#1a231e",
    lineStrong: "#263029",
    controlLine: "#5c6e63",
    gutter: "#7e8d84",
    editorBg: "#0c0f0d",
    selectBg: "rgba(61, 245, 138, 0.18)",
    commentBg: "rgba(255, 181, 71, 0.12)",
    tintAccentBg: "#13201a",
    tintAccentLine: "#1f3a2a",
    tintBlueBg: "#141c2e",
    tintBlueLine: "#24345a",
    tintVioletBg: "#21182a",
    tintVioletLine: "#3a2a4a",
    tintAmberBg: "#241c0c",
    tintAmberLine: "#4a3814",
    tintCyanBg: "#0f2023",
    tintCyanLine: "#1b3a3e",
    tintRedBg: "#241214",
    tintRedLine: "#4a2326",
    tintInternalFg: "#8fb0ff",
    tintInternalBg: "#1a1f2b",
    tintInternalLine: "#2a3550"
  },
  light: {
    bg: "#f2f5f0",
    panel: "#fbfdf9",
    line: "#cbd6c7",
    lineSoft: "#dde5da",
    text: "#14211a",
    text2: "#4a6154",
    muted: "#51685a",
    primary: "#08703a",
    ok: "#08703a",
    warn: "#864f06",
    bad: "#b02a38",
    link: "#09646d",
    blue: "#2755c4",
    violet: "#7c3ba8",
    onPrimary: "#ffffff",
    inset: "#eef3ec",
    control: "#f6f9f4",
    panelActive: "#def0e4",
    panelRaised: "#e8eee5",
    lineStrong: "#a9b7a9",
    controlLine: "#738775",
    gutter: "#53685b",
    editorBg: "#f9fcf7",
    selectBg: "rgba(8, 112, 58, 0.20)",
    commentBg: "rgba(134, 79, 6, 0.12)",
    tintAccentBg: "#def0e4",
    tintAccentLine: "#b8dec7",
    tintBlueBg: "#e3eaf5",
    tintBlueLine: "#c2d2f0",
    tintVioletBg: "#ede7f1",
    tintVioletLine: "#dbcae7",
    tintAmberBg: "#f1ebdc",
    tintAmberLine: "#e4d2b6",
    tintCyanBg: "#deeeec",
    tintCyanLine: "#b8dada",
    tintRedBg: "#f6e4e3",
    tintRedLine: "#e8c3c4",
    tintInternalFg: "#32529f",
    tintInternalBg: "#e6ebf5",
    tintInternalLine: "#c8d4ec"
  }
};

// node_modules/@comobytes/agent-crew-ui/dist/theme/tokens.js
var MONO = '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
var FALLBACKS = {
  onPrimary: "bg",
  controlLine: "muted",
  tintRedBg: "panel",
  tintRedLine: "bad"
};
var reference = (key) => {
  const other = FALLBACKS[key];
  return other ? `var(--ac-${key}, var(--ac-${other}))` : `var(--ac-${key})`;
};
var COLOR = Object.fromEntries(Object.keys(PALETTES.dark).map((k) => [k, reference(k)]));
var RADIUS = {
  chip: "var(--ac-radius-chip, 3px)",
  line: "var(--ac-radius-line, 4px)",
  control: "var(--ac-radius, 6px)",
  card: "var(--ac-radius-card, 8px)",
  modal: "var(--ac-radius-modal, 10px)",
  pill: "999px",
  round: "50%"
};

// node_modules/@comobytes/agent-crew-ui/dist/components/Chip.js
var CHIP_TONES = {
  accent: { fg: COLOR.primary, bg: COLOR.tintAccentBg, line: COLOR.tintAccentLine },
  blue: { fg: COLOR.blue, bg: COLOR.tintBlueBg, line: COLOR.tintBlueLine },
  violet: { fg: COLOR.violet, bg: COLOR.tintVioletBg, line: COLOR.tintVioletLine },
  amber: { fg: COLOR.warn, bg: COLOR.tintAmberBg, line: COLOR.tintAmberLine },
  cyan: { fg: COLOR.link, bg: COLOR.tintCyanBg, line: COLOR.tintCyanLine },
  red: { fg: COLOR.bad, bg: COLOR.tintRedBg, line: COLOR.tintRedLine },
  internal: { fg: COLOR.tintInternalFg, bg: COLOR.tintInternalBg, line: COLOR.tintInternalLine },
  neutral: { fg: COLOR.text2, bg: COLOR.panelRaised, line: COLOR.lineStrong },
  muted: { fg: COLOR.muted, bg: COLOR.panel, line: COLOR.line }
};
var Box = styled2.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 6px;
  border-radius: ${RADIUS.chip};
  font-size: 11px;
  line-height: 18px;
  font-weight: 600;
  white-space: nowrap;
  ${({ $tone }) => {
  const t = CHIP_TONES[$tone];
  return css`color: ${t.fg}; background: ${t.bg}; border: 1px solid ${t.line};`;
}}
  ${({ $large }) => $large && css`height: 32px; padding: 0 12px; font-size: 14px; border-radius: ${RADIUS.control};`}
  a { color: inherit; }
`;
var Chip = ({ tone = "neutral", title, large = false, children }) => _jsx(Box, { $tone: tone, $large: large, title, children });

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
const { Fragment, jsx: jsx2, jsxs: jsxs2 } = __shared_react_jsx_runtime_13;
var STATUS_TONE = { ok: "accent", warn: "amber", bad: "red", neutral: "neutral" };
var StatusTag = ({ status, title, children }) => /* @__PURE__ */ jsx2(
  Chip,
  {
    tone: STATUS_TONE[status],
    title,
    children
  }
);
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
var StateIcon = ({ item, draft }) => /* @__PURE__ */ jsx2(
  Icon,
  {
    $color: colorOfItem({ ...item, draft: item.draft || draft === true }),
    title: `${item.type === "pr" ? "Pull request" : "Issue"} \xB7 ${item.state}${item.draft || draft ? " \xB7 draft" : ""}`,
    children: item.type === "pr" ? "\u2442" : "\u25C9"
  }
);
var Labels = ({ item }) => /* @__PURE__ */ jsx2(Fragment, { children: item.labels.map((l) => /* @__PURE__ */ jsxs2(Chip, { children: [
  /* @__PURE__ */ jsx2(LabelDot, { $color: l.color ? `#${l.color}` : "" }),
  l.name
] }, l.name)) });
var Avatar = ({ login, url }) => url ? /* @__PURE__ */ jsx2(
  AvatarImg,
  {
    src: url,
    alt: login
  }
) : null;
var ChecksChip = ({ pr }) => {
  if (!pr) return /* @__PURE__ */ jsx2(StatusTag, { status: "neutral", children: "checks \u2026" });
  if (!isSummary(pr)) return /* @__PURE__ */ jsx2(
    StatusTag,
    {
      status: "neutral",
      title: pr.error,
      children: "checks unknown"
    }
  );
  const c = pr.checks;
  if (!c.total) return /* @__PURE__ */ jsx2(StatusTag, { status: "neutral", children: "no checks" });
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
  if (draft) return /* @__PURE__ */ jsx2(StatusTag, { status: "neutral", children: "draft" });
  if (!isSummary(pr)) return null;
  const v = REVIEW_TAG[pr.review];
  return v.text ? /* @__PURE__ */ jsx2(StatusTag, { status: v.status, children: v.text }) : null;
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
  return onOpen ? /* @__PURE__ */ jsx2(
    ChipButton,
    {
      type: "button",
      onClick: open,
      children: chip
    }
  ) : chip;
};

// node_modules/@comobytes/agent-crew-ui/dist/components/PanelSkeleton.js
const __shared_react_jsx_runtime_14 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx3, jsxs: _jsxs } = __shared_react_jsx_runtime_14;

// node_modules/@comobytes/agent-crew-ui/dist/components/Skeleton.js
const __shared_react_jsx_runtime_15 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx2 } = __shared_react_jsx_runtime_15;
const __shared_antd_16 = globalThis.__AGENT_CREW__.shared["antd"];
const { Skeleton } = __shared_antd_16;
const __shared_styled_components_17 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled4 } = __shared_styled_components_17;
var Block = styled4.div`
  width: ${({ $width }) => typeof $width === "number" ? `${$width}px` : $width};
  max-width: 100%;
  flex-shrink: 0;
  /* Repeated classes: AntD injects its styles later. */
  & .ant-skeleton.ant-skeleton { display: block; width: 100%; }
  & .ant-skeleton.ant-skeleton .ant-skeleton-input.ant-skeleton-input {
    display: block;
    width: 100%;
    min-width: 0;
    height: ${({ $height }) => $height}px;
    border-radius: ${({ $shape }) => RADIUS[$shape]};
    animation-duration: 1.6s;
    animation-timing-function: linear;
  }
  @media (prefers-reduced-motion: reduce) {
    & .ant-skeleton.ant-skeleton .ant-skeleton-input.ant-skeleton-input {
      animation: none;
      background: color-mix(in srgb, ${COLOR.panelRaised} 60%, ${COLOR.inset});
    }
  }
`;
var SkeletonBlock = ({ width = "100%", height = 10, shape = "line" }) => _jsx2(Block, { $width: width, $height: height, $shape: shape, "aria-hidden": "true", children: _jsx2(Skeleton.Input, { active: true, block: true }) });
var Region = styled4.div`
  display: flex;
  flex-direction: column;
  gap: ${({ $gap }) => $gap}px;
  min-width: 0;
`;
var SkeletonRegion = ({ gap = 14, children }) => _jsx2(Region, { $gap: gap, role: "status", "aria-label": "Loading", "aria-busy": "true", children });
var SkeletonCard = styled4.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 16px;
  background: ${COLOR.panel};
  border: 1px solid ${COLOR.line};
  border-radius: ${RADIUS.card};
`;
var SkeletonGrid = styled4.div`
  display: grid;
  grid-template-columns: ${({ $cols }) => $cols};
  gap: 16px;
  align-items: start;
  @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); }
`;
var WIDTHS = ["100%", "85%", "92%", "60%"];
var lineWidth = (i) => WIDTHS[i % WIDTHS.length];

// node_modules/@comobytes/agent-crew-ui/dist/components/PanelSkeleton.js
var PanelSkeleton = ({ lines = 3, block }) => _jsxs(SkeletonRegion, { gap: 10, children: [Array.from({ length: lines }, (_, i) => _jsx3(SkeletonBlock, { width: lineWidth(i) }, i)), block !== void 0 && _jsx3(SkeletonBlock, { height: block, shape: "control" })] });

// src/GithubDetail.tsx
const __shared_react_jsx_runtime_18 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment: Fragment2, jsx: jsx3, jsxs: jsxs3 } = __shared_react_jsx_runtime_18;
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
  if (!main) return /* @__PURE__ */ jsx3(PanelSkeleton, { block: 60 });
  if (!main.data) return /* @__PURE__ */ jsx3(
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
  const checksTab = /* @__PURE__ */ jsxs3("div", { children: [
    !checks && /* @__PURE__ */ jsx3(PanelSkeleton, {}),
    checks?.error && /* @__PURE__ */ jsx3(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: checks.error
      }
    ),
    checks?.data && !checks.data.checks.length && /* @__PURE__ */ jsx3(Muted, { children: "No checks ran for this PR" }),
    checks?.data?.checks.map((c, i) => {
      const m = checkMark(c.status, c.conclusion);
      const failed = m.mark === "\u2715";
      return /* @__PURE__ */ jsxs3(CheckRow, { children: [
        /* @__PURE__ */ jsxs3(CheckLine, { children: [
          /* @__PURE__ */ jsx3(Mark, { $color: m.color, children: m.mark }),
          /* @__PURE__ */ jsx3("span", { children: c.name }),
          /* @__PURE__ */ jsx3(Muted, { children: toDuration(c.startedAt, c.completedAt) }),
          failed && c.url && /* @__PURE__ */ jsx3(
            "a",
            {
              href: c.url,
              target: "_blank",
              rel: "noreferrer",
              children: "details"
            }
          )
        ] }),
        failed && (c.summary || c.text || c.title) && /* @__PURE__ */ jsx3(Pre, { children: [c.title, c.summary, c.text].filter(Boolean).join("\n\n") })
      ] }, `${c.name}-${i}`);
    }),
    checks?.data?.truncated && /* @__PURE__ */ jsx3(Muted, { children: "Only the first checks are listed." })
  ] });
  const filesTab = /* @__PURE__ */ jsxs3("div", { children: [
    !files && /* @__PURE__ */ jsx3(PanelSkeleton, {}),
    files?.error && /* @__PURE__ */ jsx3(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: files.error
      }
    ),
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
    commentsError && /* @__PURE__ */ jsx3(
      Alert,
      {
        type: "error",
        showIcon: true,
        message: commentsError
      }
    ),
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
      /* @__PURE__ */ jsx3(StateChip, { children: item.state === "merged" ? /* @__PURE__ */ jsxs3(Chip, { tone: "violet", children: [
        /* @__PURE__ */ jsx3(StateIcon, { item }),
        " merged"
      ] }) : /* @__PURE__ */ jsxs3(StatusTag, { status: item.draft ? "neutral" : item.state === "open" ? "ok" : "bad", children: [
        /* @__PURE__ */ jsx3(StateIcon, { item }),
        " ",
        item.draft ? "draft" : item.state
      ] }) }),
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
      item.url && /* @__PURE__ */ jsx3(
        "a",
        {
          href: item.url,
          target: "_blank",
          rel: "noreferrer",
          children: "Open on GitHub \u2197"
        }
      )
    ] }),
    /* @__PURE__ */ jsxs3(Actions, { children: [
      /* @__PURE__ */ jsxs3(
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
      isPr && /* @__PURE__ */ jsx3(
        Button2,
        {
          disabled: noTasks,
          onClick: handleContinue,
          children: "continue on this branch"
        }
      ),
      isPr && /* @__PURE__ */ jsx3(
        Button2,
        {
          disabled: noTasks,
          onClick: handleNew,
          children: "new task from the PR"
        }
      ),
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

// src/GithubHeader.tsx
const __shared_antd_19 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button3 } = __shared_antd_19;
const __shared_styled_components_20 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled7 = __shared_styled_components_20.default ?? __shared_styled_components_20;

// node_modules/@comobytes/agent-crew-ui/dist/components/PageHeader.js
const __shared_react_jsx_runtime_21 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx4, jsxs: _jsxs2 } = __shared_react_jsx_runtime_21;
const __shared_styled_components_22 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled6 } = __shared_styled_components_22;
var Bar = styled6.header`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  font-family: ${MONO};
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
  color: ${COLOR.muted};
`;
var H1 = styled6.h1`
  margin: 4px 0 0;
  font-size: 28px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -1px;
  color: ${COLOR.text};
  & > span { color: ${COLOR.primary}; }
`;
var Description = styled6.p`
  margin: 4px 0 0;
  color: ${COLOR.text2};
`;
var PageHeader = ({ command, title, description, children }) => _jsxs2(Bar, { children: [_jsxs2(Titles, { children: [_jsxs2(Prompt, { children: ["$ ", command] }), _jsxs2(H1, { children: [title, _jsx4("span", { "aria-hidden": "true", children: "." })] }), description && _jsx4(Description, { children: description })] }), children && _jsx4(Actions2, { children })] });

// src/GithubHeader.tsx
const __shared_react_jsx_runtime_23 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx4, jsxs: jsxs4 } = __shared_react_jsx_runtime_23;
var Rate = styled7.span`
  color: ${({ $low }) => $low ? BRAND.warn : BRAND.muted};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var Actions3 = styled7.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
`;
var AccountRow = styled7.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: stretch;
  justify-content: flex-end;
  /* The large chip has the height of a default button; this one is large. */
  & > span { height: auto; }
`;
var SyncRow = styled7.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: flex-end;
`;
var GithubHeader = ({ status, rate, syncedAt, repo, loading, onRefresh }) => {
  const host = status.account?.host ?? "github.com";
  return /* @__PURE__ */ jsx4(
    PageHeader,
    {
      command: "agent-crew --plugin --github",
      title: "GitHub",
      description: "Open pull requests and issues, each one click from a task.",
      children: /* @__PURE__ */ jsxs4(Actions3, { children: [
        /* @__PURE__ */ jsxs4(AccountRow, { children: [
          status.account && /* @__PURE__ */ jsxs4(Chip, { large: true, children: [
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
          /* @__PURE__ */ jsx4(
            Button3,
            {
              size: "large",
              href: `https://${host}/${repo ?? "issues"}`,
              target: "_blank",
              rel: "noreferrer",
              children: "open in GitHub \u2197"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs4(SyncRow, { children: [
          rate && /* @__PURE__ */ jsx4(
            Rate,
            {
              $low: rate.remaining < rate.limit * 0.1,
              title: `resets at ${new Date(rate.resetAt).toLocaleTimeString()}`,
              children: toRateText(rate)
            }
          ),
          syncedAt && /* @__PURE__ */ jsxs4(Rate, { $low: false, children: [
            "synced ",
            toAgo(new Date(syncedAt).toISOString())
          ] }),
          /* @__PURE__ */ jsx4(
            Button3,
            {
              size: "small",
              loading,
              onClick: onRefresh,
              children: "refresh"
            }
          )
        ] })
      ] })
    }
  );
};

// src/GithubRow.tsx
const __shared_styled_components_24 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled12 = __shared_styled_components_24.default ?? __shared_styled_components_24;

// src/TaskButton.tsx
const __shared_antd_25 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: Button5, Dropdown, Space } = __shared_antd_25;
const __shared_styled_components_26 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled11 = __shared_styled_components_26.default ?? __shared_styled_components_26;

// node_modules/@comobytes/agent-crew-ui/dist/components/IconButton.js
const __shared_react_jsx_runtime_27 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx7 } = __shared_react_jsx_runtime_27;
const __shared_react_28 = globalThis.__AGENT_CREW__.shared["react"];
const { forwardRef: forwardRef2 } = __shared_react_28;
const __shared_styled_components_29 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled10 } = __shared_styled_components_29;

// node_modules/@comobytes/agent-crew-ui/dist/components/Button.js
const __shared_react_jsx_runtime_30 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment: _Fragment, jsx: _jsx6, jsxs: _jsxs3 } = __shared_react_jsx_runtime_30;
const __shared_react_31 = globalThis.__AGENT_CREW__.shared["react"];
const { forwardRef } = __shared_react_31;
const __shared_antd_32 = globalThis.__AGENT_CREW__.shared["antd"];
const { Button: AntButton } = __shared_antd_32;
const __shared_styled_components_33 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { css: css2, styled: styled9 } = __shared_styled_components_33;

// node_modules/@comobytes/agent-crew-ui/dist/components/Kbd.js
const __shared_react_jsx_runtime_34 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx5 } = __shared_react_jsx_runtime_34;
const __shared_styled_components_35 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled8 } = __shared_styled_components_35;
var Key = styled8.kbd`
  display: inline-block;
  padding: 0 4px;
  border: 1px solid currentColor;
  border-radius: ${RADIUS.chip};
  font: inherit;
  font-size: 10px;
  line-height: 14px;
`;
var Kbd = ({ children, className }) => _jsx5(Key, { className, children });

// node_modules/@comobytes/agent-crew-ui/dist/components/Button.js
var tinted = (fg, bg, line) => css2`
  &.ant-btn.ant-btn:not(:disabled) { color: ${fg}; background: ${bg}; border-color: ${line}; }
  &.ant-btn.ant-btn:not(:disabled):hover { color: ${fg}; border-color: ${fg}; }
`;
var KINDS = {
  outline: tinted(COLOR.primary, "transparent", COLOR.primary),
  danger: tinted(COLOR.bad, COLOR.tintRedBg, COLOR.tintRedLine),
  amber: tinted(COLOR.warn, COLOR.tintAmberBg, COLOR.tintAmberLine),
  link: css2`&.ant-btn.ant-btn:not(:disabled) { color: ${COLOR.link}; }`
};
var Styled = styled9(AntButton)`
  ${({ $kind }) => KINDS[$kind]}
  &.ant-btn.ant-btn:focus-visible { outline: 2px solid ${COLOR.primary}; outline-offset: 2px; }
  ${({ $busy }) => $busy && css2`&.ant-btn.ant-btn { opacity: 0.6; cursor: progress; }`}
`;
var TYPE = { primary: "primary", link: "link", text: "text" };
var Button4 = forwardRef(({ kind: kind2 = "default", shortcut, busy = false, onClick, children, ...rest }, ref) => {
  const handleClick = (e) => {
    if (busy) {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };
  return _jsxs3(Styled, { ...rest, ref, type: TYPE[kind2], autoInsertSpace: false, $kind: kind2, $busy: busy, "aria-busy": busy || void 0, "aria-disabled": busy || void 0, onClick: handleClick, children: [children, shortcut && _jsxs3(_Fragment, { children: [" ", _jsx6(Kbd, { children: shortcut })] })] });
});
Button4.displayName = "Button";

// node_modules/@comobytes/agent-crew-ui/dist/components/IconButton.js
var Square = styled10(Button4)`
  &.ant-btn.ant-btn:not(:disabled) { ${({ $tone }) => $tone && `color: ${$tone === "accent" ? COLOR.primary : COLOR.bad};`} }
`;
var IconButton = forwardRef2(({ label, icon, size = 32, tone, ...rest }, ref) => _jsx7(Square, { ...rest, ref, size: size === 24 ? "small" : "middle", $tone: tone, icon, "aria-label": label }));
IconButton.displayName = "IconButton";

// src/TaskButton.tsx
const __shared_react_jsx_runtime_36 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx5, jsxs: jsxs5 } = __shared_react_jsx_runtime_36;
var Group = styled11.span`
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
    return /* @__PURE__ */ jsxs5(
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
  if (!isPr) return /* @__PURE__ */ jsx5(Group, { onClick: stop, children: /* @__PURE__ */ jsx5(
    Button5,
    {
      size: "small",
      disabled,
      onClick: handleMain,
      children: "\u25B6 task"
    }
  ) });
  return /* @__PURE__ */ jsx5(Group, { onClick: stop, children: /* @__PURE__ */ jsxs5(Space.Compact, { children: [
    /* @__PURE__ */ jsx5(
      Button5,
      {
        size: "small",
        disabled,
        onClick: handleMain,
        children: "\u25B6 task"
      }
    ),
    /* @__PURE__ */ jsx5(
      Dropdown,
      {
        disabled,
        menu: { items, onClick: handleMenu },
        trigger: ["click"],
        children: /* @__PURE__ */ jsx5(
          IconButton,
          {
            size: 24,
            disabled,
            label: "More task options",
            icon: /* @__PURE__ */ jsx5("span", { "aria-hidden": "true", children: "\u25BE" })
          }
        )
      }
    )
  ] }) });
};

// src/GithubRow.tsx
const __shared_react_jsx_runtime_37 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx6, jsxs: jsxs6 } = __shared_react_jsx_runtime_37;
var Row = styled12.div`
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
var Main = styled12.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
`;
var Line = styled12.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  min-width: 0;
`;
var Title2 = styled12.span`
  color: ${BRAND.text};
  font-weight: 600;
  word-break: break-word;
`;
var Meta = styled12.span`
  color: ${BRAND.muted};
  font-size: 12px;
`;
var Branch = styled12.code`
  color: ${BRAND.text2};
  font-family: ${BRAND.mono};
  font-size: 12px;
`;
var Plus = styled12.span`
  color: ${BRAND.diffAdd};
  font-size: 12px;
`;
var Minus = styled12.span`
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
            /* @__PURE__ */ jsx6(Title2, { children: item.title }),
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

// src/GithubToolbar.tsx
const __shared_react_38 = globalThis.__AGENT_CREW__.shared["react"];
const { forwardRef: forwardRef3, useImperativeHandle, useRef, useState: useState3 } = __shared_react_38;
const __shared_antd_39 = globalThis.__AGENT_CREW__.shared["antd"];
const { Input, Segmented, Select } = __shared_antd_39;
const __shared_styled_components_40 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled14 = __shared_styled_components_40.default ?? __shared_styled_components_40;

// src/FilterPills.tsx
const __shared_styled_components_41 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled13 = __shared_styled_components_41.default ?? __shared_styled_components_41;
const __shared_react_jsx_runtime_42 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx7, jsxs: jsxs7 } = __shared_react_jsx_runtime_42;
var Row2 = styled13.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
var Pill = styled13.label`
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
var FilterPills = ({ label, options, active, onToggle }) => /* @__PURE__ */ jsx7(
  Row2,
  {
    role: "group",
    "aria-label": label,
    children: options.map((o) => /* @__PURE__ */ jsxs7(
      Pill,
      {
        $on: active[o.key],
        children: [
          /* @__PURE__ */ jsx7(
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
const __shared_react_jsx_runtime_43 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx8, jsxs: jsxs8 } = __shared_react_jsx_runtime_43;
var Bar2 = styled14.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;
var RepoSelect = styled14(Select)`
  width: 320px;
  max-width: 100%;
`;
var SearchBox = styled14(Input)`
  flex: 1 1 220px;
  max-width: 360px;
`;
var QUICK = [
  { key: "involvesMe", label: "involves me" },
  { key: "reviewRequested", label: "review requested" },
  { key: "agentCrew", label: "opened by agent-crew" }
];
var GithubToolbar = forwardRef3(({ allRepos, repos, type, counts, quick, search, onRepos, onType, onQuick, onSearch }, ref) => {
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
  return /* @__PURE__ */ jsxs8(Bar2, { children: [
    /* @__PURE__ */ jsx8(
      RepoSelect,
      {
        mode: "multiple",
        popupMatchSelectWidth: 480,
        allowClear: true,
        maxTagCount: 0,
        maxTagPlaceholder: () => toRepoLabel(repos, allRepos),
        placeholder: toRepoLabel([], allRepos),
        value: repos,
        onChange: (v) => onRepos(v),
        options: allRepos.map((r) => ({ value: r, label: r }))
      }
    ),
    /* @__PURE__ */ jsx8(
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
    /* @__PURE__ */ jsx8(
      SearchBox,
      {
        ref: input,
        prefix: "is:open",
        placeholder: "search  ( / )",
        value: text,
        suffix: text ? /* @__PURE__ */ jsx8(
          IconButton,
          {
            size: 24,
            kind: "text",
            label: "Clear search",
            icon: /* @__PURE__ */ jsx8("span", { "aria-hidden": "true", children: "\u2715" }),
            onMouseDown: (e) => e.preventDefault(),
            onClick: clear
          }
        ) : /* @__PURE__ */ jsx8("span", {}),
        onPressEnter: (e) => onSearch(e.currentTarget.value),
        onBlur: searchOnBlur,
        onChange: changeText
      }
    ),
    /* @__PURE__ */ jsx8(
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
const __shared_antd_44 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert2, Button: Button6 } = __shared_antd_44;

// node_modules/@comobytes/agent-crew-ui/dist/components/ButtonGroup.js
const __shared_styled_components_45 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled15 } = __shared_styled_components_45;
var ButtonGroup = styled15.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

// node_modules/@comobytes/agent-crew-ui/dist/components/CardSkeleton.js
const __shared_react_jsx_runtime_46 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx8, jsxs: _jsxs4 } = __shared_react_jsx_runtime_46;
var CardSkeleton = ({ lines = 4, chart }) => _jsxs4(SkeletonCard, { children: [_jsx8(SkeletonBlock, { width: 120, height: 12 }), chart ? _jsx8(SkeletonBlock, { height: chart, shape: "control" }) : Array.from({ length: lines }, (_, i) => _jsx8(SkeletonBlock, { width: lineWidth(i) }, i))] });

// node_modules/@comobytes/agent-crew-ui/dist/components/EmptyState.js
const __shared_react_jsx_runtime_47 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: _jsx9, jsxs: _jsxs5 } = __shared_react_jsx_runtime_47;
const __shared_styled_components_48 = globalThis.__AGENT_CREW__.shared["styled-components"];
const { styled: styled16 } = __shared_styled_components_48;
var Box2 = styled16.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px 16px;
  border: 1px dashed ${COLOR.lineStrong};
  border-radius: ${RADIUS.modal};
  text-align: center;
`;
var Icon2 = styled16.div`
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 1px dashed ${COLOR.primary};
  border-radius: ${RADIUS.modal};
  color: ${COLOR.primary};
  font-size: 18px;
`;
var Command = styled16.div`
  font: 12px ${MONO};
  color: ${COLOR.muted};
  overflow-wrap: anywhere;
`;
var Title3 = styled16.h2`
  margin: 0;
  color: ${COLOR.text};
  font: 700 15px ${MONO};
`;
var Help = styled16.p`
  max-width: 46ch;
  margin: 0;
  font-size: 12px;
  color: ${COLOR.text2};
`;
var EmptyState = ({ title, help, action, icon, command }) => _jsxs5(Box2, { children: [icon && _jsx9(Icon2, { "aria-hidden": "true", children: icon }), command && _jsxs5(Command, { children: ["$ ", command] }), _jsx9(Title3, { children: title }), _jsx9(Help, { children: help }), action] });

// src/GithubStates.tsx
const __shared_styled_components_49 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled17 = __shared_styled_components_49.default ?? __shared_styled_components_49;
const __shared_react_jsx_runtime_50 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment: Fragment3, jsx: jsx9, jsxs: jsxs9 } = __shared_react_jsx_runtime_50;
var Box3 = styled17.div`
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
var Heading = styled17.div`
  color: ${BRAND.text};
  font-size: 15px;
  font-weight: 600;
`;
var Steps = styled17.ol`
  margin: 0;
  padding-left: 18px;
  line-height: 1.7;
`;
var Actions4 = styled17.div`
  display: flex;
  gap: 8px;
`;
var NotSetUp = ({ status, onCheck }) => /* @__PURE__ */ jsxs9(Box3, { children: [
  /* @__PURE__ */ jsx9(Heading, { children: "Connect GitHub to see issues and PRs here" }),
  /* @__PURE__ */ jsx9("span", { children: "Fill these in at Settings \u2192 Plugins \u2192 GitHub, then check again." }),
  status.error && /* @__PURE__ */ jsx9(
    Alert2,
    {
      type: "warning",
      showIcon: true,
      message: status.error
    }
  ),
  /* @__PURE__ */ jsxs9(Steps, { children: [
    /* @__PURE__ */ jsxs9("li", { children: [
      /* @__PURE__ */ jsx9("b", { children: "API base URL" }),
      ": https://api.github.com, or https://HOSTNAME/api/v3 for GitHub Enterprise."
    ] }),
    /* @__PURE__ */ jsxs9("li", { children: [
      /* @__PURE__ */ jsx9("b", { children: "Token" }),
      ": leave it empty to use ",
      /* @__PURE__ */ jsx9("code", { children: "gh auth login" }),
      ", or paste a fine-grained token with read access to Issues, Pull requests, Contents and Checks."
    ] }),
    /* @__PURE__ */ jsxs9("li", { children: [
      /* @__PURE__ */ jsx9("b", { children: "Organizations" }),
      " and ",
      /* @__PURE__ */ jsx9("b", { children: "Repositories" }),
      " are optional. Leave both empty to see everything your sign-in can access."
    ] })
  ] }),
  /* @__PURE__ */ jsx9(Actions4, { children: /* @__PURE__ */ jsx9(
    Button6,
    {
      type: "primary",
      onClick: onCheck,
      children: "check again"
    }
  ) })
] });
var Loading = () => /* @__PURE__ */ jsxs9(SkeletonRegion, { children: [
  /* @__PURE__ */ jsx9(CardSkeleton, { lines: 2 }),
  /* @__PURE__ */ jsx9(CardSkeleton, { lines: 2 })
] });
var Empty = ({ repo, filters, url, onClear }) => /* @__PURE__ */ jsx9(
  EmptyState,
  {
    title: "No open issues or pull requests",
    help: /* @__PURE__ */ jsxs9(Fragment3, { children: [
      "in ",
      repo,
      filters.length ? ` \xB7 ${filters.join(", ")} on` : ""
    ] }),
    action: /* @__PURE__ */ jsxs9(ButtonGroup, { children: [
      onClear && /* @__PURE__ */ jsx9(
        Button6,
        {
          size: "large",
          onClick: onClear,
          children: "turn off involves me"
        }
      ),
      /* @__PURE__ */ jsx9(
        Button6,
        {
          size: "large",
          type: "primary",
          href: url,
          target: "_blank",
          rel: "noreferrer",
          children: "open on GitHub"
        }
      )
    ] })
  }
);
var RepoError = ({ repo, message, onRemove }) => /* @__PURE__ */ jsx9(
  Alert2,
  {
    type: "warning",
    showIcon: true,
    message: `${repo}: ${message}`,
    action: /* @__PURE__ */ jsx9(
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
  return /* @__PURE__ */ jsx9(
    Alert2,
    {
      type: limited ? "warning" : "error",
      showIcon: true,
      message,
      description: kept ? "Showing the last list that loaded." : void 0,
      action: /* @__PURE__ */ jsx9(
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
const __shared_react_51 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect3, useRef: useRef2, useState: useState4 } = __shared_react_51;
const __shared_antd_52 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert3, Checkbox, Modal, Radio } = __shared_antd_52;
const __shared_styled_components_53 = globalThis.__AGENT_CREW__.shared["styled-components"];
const styled18 = __shared_styled_components_53.default ?? __shared_styled_components_53;
const __shared_react_jsx_runtime_54 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx10, jsxs: jsxs10 } = __shared_react_jsx_runtime_54;
var Rows = styled18.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;
var Field = styled18.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;
var Caption = styled18.span`
  color: ${BRAND.muted};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;
var Branch2 = styled18.code`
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
  return /* @__PURE__ */ jsx10(
    Modal,
    {
      open: true,
      title: `${TITLES[kind2]} \xB7 ${item.ref}`,
      okText: "start task \u2318\u21B5",
      onOk: handleOk,
      onCancel,
      confirmLoading: busy,
      destroyOnHidden: true,
      children: /* @__PURE__ */ jsxs10(Rows, { children: [
        /* @__PURE__ */ jsxs10(Field, { children: [
          /* @__PURE__ */ jsx10(Caption, { children: "branch" }),
          onBranch ? /* @__PURE__ */ jsxs10("span", { children: [
            /* @__PURE__ */ jsx10(Branch2, { children: branch }),
            " \xB7 the PR branch, checked out in a worktree, not a new branch"
          ] }) : /* @__PURE__ */ jsx10("span", { children: "a new branch" })
        ] }),
        onBranch && /* @__PURE__ */ jsxs10(Field, { children: [
          /* @__PURE__ */ jsx10(Caption, { children: "after it finishes" }),
          /* @__PURE__ */ jsxs10(
            Radio.Group,
            {
              value: afterFinish,
              onChange: (e) => setAfterFinish(e.target.value),
              children: [
                /* @__PURE__ */ jsx10(Radio, { value: "push", children: "push to the PR" }),
                /* @__PURE__ */ jsx10(Radio, { value: "local", children: "keep local" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs10(Field, { children: [
          /* @__PURE__ */ jsx10(Caption, { children: "context the agent gets" }),
          /* @__PURE__ */ jsx10("div", { children: OPTIONS.filter((o) => item.type === "pr" || o.key === "body" || o.key === "comments").map((o) => /* @__PURE__ */ jsx10(
            Checkbox,
            {
              checked: context[o.key],
              onChange: toggle(o.key),
              children: o.label
            },
            o.key
          )) })
        ] }),
        onBranch && /* @__PURE__ */ jsx10(
          Alert3,
          {
            type: "info",
            showIcon: true,
            message: "Agent Crew cannot check out an existing branch from a plugin yet. The task is pre-filled and names the branch; pushing goes through Agent Crew's own Push."
          }
        ),
        error && /* @__PURE__ */ jsx10(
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
const __shared_react_jsx_runtime_55 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx11, jsxs: jsxs11 } = __shared_react_jsx_runtime_55;
var PR_BATCH = 10;
var RUNS_POLL_MS = 15e3;
var Page = styled19.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
var Section = styled19.section`
  border: 1px solid ${BRAND.line};
  border-radius: var(--ac-radius-card, 8px);
  background: ${BRAND.panel};
`;
var SectionHead = styled19.button`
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
var Foot = styled19.div`
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding: 8px 12px;
  color: ${BRAND.muted};
  font-size: 12px;
`;
var LinkButton = styled19.button`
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
  if (!status.configured) return /* @__PURE__ */ jsxs11(Page, { children: [
    /* @__PURE__ */ jsx11(
      PageHeader,
      {
        command: "agent-crew --plugin --github",
        title: "GitHub",
        description: "Open pull requests and issues, each one click from a task."
      }
    ),
    /* @__PURE__ */ jsx11(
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
  const rowFor = (i) => /* @__PURE__ */ jsx11(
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
  return /* @__PURE__ */ jsxs11(Page, { children: [
    /* @__PURE__ */ jsx11(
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
    /* @__PURE__ */ jsx11(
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
    failure && /* @__PURE__ */ jsx11(
      Failure,
      {
        message: failure,
        kept: items.length > 0,
        onRetry: handleRefresh
      }
    ),
    notice && /* @__PURE__ */ jsx11(
      Alert4,
      {
        type: "info",
        showIcon: true,
        closable: true,
        message: notice,
        onClose: () => setNotice(null)
      }
    ),
    noTasks && /* @__PURE__ */ jsx11(
      Alert4,
      {
        type: "info",
        showIcon: true,
        message: "This version of Agent Crew cannot start a task from a plugin tab. Use New Task \u2192 GitHub instead."
      }
    ),
    errors.filter((e) => !hidden.includes(e.repo)).map((e) => /* @__PURE__ */ jsx11(
      RepoError,
      {
        repo: e.repo,
        message: e.message,
        onRemove: handleHide(e.repo)
      },
      e.repo
    )),
    notes.map((n) => /* @__PURE__ */ jsx11(
      Alert4,
      {
        type: "warning",
        showIcon: true,
        message: n
      },
      n
    )),
    !loaded && loading && /* @__PURE__ */ jsx11(Loading, {}),
    loaded && !visible.length && /* @__PURE__ */ jsx11(
      Empty,
      {
        repo: scopeName,
        filters,
        url: first ? `${webUrl}/${first}` : `${webUrl}/issues`,
        onClear: quick.involvesMe ? handleClearInvolves : void 0
      }
    ),
    type !== "issue" && prRows.length > 0 && /* @__PURE__ */ jsxs11(Section, { children: [
      /* @__PURE__ */ jsxs11(SectionHead, { onClick: togglePr, children: [
        prOpen ? "\u25BE" : "\u25B8",
        " pull requests \xB7 ",
        prRows.length
      ] }),
      prOpen && prRows.map(rowFor),
      prOpen && /* @__PURE__ */ jsx11(Foot, { children: /* @__PURE__ */ jsx11(
        "a",
        {
          href: first ? `${webUrl}/${first}/pulls` : `${webUrl}/pulls`,
          target: "_blank",
          rel: "noreferrer",
          children: "all PRs on GitHub \u2197"
        }
      ) })
    ] }),
    type !== "pr" && issueRows.length > 0 && /* @__PURE__ */ jsxs11(Section, { children: [
      /* @__PURE__ */ jsxs11(SectionHead, { onClick: toggleIssues, children: [
        issueOpen ? "\u25BE" : "\u25B8",
        " issues \xB7 ",
        issueRows.length
      ] }),
      issueOpen && shownIssues.map(rowFor),
      issueOpen && issueRows.length > shownIssues.length && /* @__PURE__ */ jsx11(Foot, { children: /* @__PURE__ */ jsxs11(LinkButton, { onClick: handleMore, children: [
        "+ show ",
        issueRows.length - shownIssues.length,
        " more"
      ] }) })
    ] }),
    nextPage && // Outside the sections: the filters may leave them empty while later pages still have matches.
    /* @__PURE__ */ jsxs11(Foot, { children: [
      /* @__PURE__ */ jsx11("span", { children: "Only the most recently updated items are loaded. The filters apply to these." }),
      /* @__PURE__ */ jsx11(LinkButton, { onClick: handleNext, children: "load more" })
    ] }),
    /* @__PURE__ */ jsx11(
      Drawer,
      {
        open: !!selected,
        onClose: handleCloseDetail,
        width: "min(720px, 100vw)",
        destroyOnHidden: true,
        title: selected ?? "",
        children: selected && /* @__PURE__ */ jsx11(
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
    target && targetItem && /* @__PURE__ */ jsx11(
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
