// plugin-sdk/web.ts
var defineWebPlugin = (definition) => definition;

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubNewTask.tsx
const __shared_react_0 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect, useState } = __shared_react_0;
const __shared_antd_1 = globalThis.__AGENT_CREW__.shared["antd"];
const { AutoComplete, Button, Flex, Tag, Typography } = __shared_antd_1;

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/github.mappers.ts
var kind = (i) => i.type === "pr" ? "pull request" : "issue";
var toDraftFromItem = (item) => ({
  title: `${item.repo}#${item.number}: ${item.title}`,
  problem: [`GitHub ${kind(item)} ${item.ref}: ${item.title}`, ...item.url ? [item.url] : [], "", item.body.trim() || "(no description)"].join("\n"),
  link: { label: item.ref, url: item.url || void 0 }
});

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubNewTask.tsx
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
      if (s.configured && s.repos.length) {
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

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubTab.tsx
const __shared_react_3 = globalThis.__AGENT_CREW__.shared["react"];
const { useCallback, useEffect: useEffect3, useRef, useState: useState3 } = __shared_react_3;
const __shared_antd_4 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert: Alert2, Button: Button2, Card, Drawer, Flex: Flex3, Input, List, Segmented, Select, Typography: Typography3 } = __shared_antd_4;

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubDetail.tsx
const __shared_react_5 = globalThis.__AGENT_CREW__.shared["react"];
const { useEffect: useEffect2, useState: useState2 } = __shared_react_5;
const __shared_antd_6 = globalThis.__AGENT_CREW__.shared["antd"];
const { Alert, Collapse, Flex: Flex2, Spin, Typography: Typography2 } = __shared_antd_6;

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubBits.tsx
const __shared_antd_7 = globalThis.__AGENT_CREW__.shared["antd"];
const { Tag: Tag2 } = __shared_antd_7;
const __shared_react_jsx_runtime_8 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { Fragment, jsx: jsx2, jsxs: jsxs2 } = __shared_react_jsx_runtime_8;
var stateColor = (i) => i.state === "open" ? "green" : i.state === "merged" ? "purple" : "default";
var StateTag = ({ item }) => /* @__PURE__ */ jsxs2(Fragment, { children: [
  /* @__PURE__ */ jsxs2(Tag2, { color: stateColor(item), style: { marginInlineEnd: 4 }, children: [
    item.type === "pr" ? "PR" : "Issue",
    " \xB7 ",
    item.state
  ] }),
  item.draft && /* @__PURE__ */ jsx2(Tag2, { style: { marginInlineEnd: 4 }, children: "draft" })
] });
var CI_VIEW = {
  passing: { color: "green", text: "CI passing" },
  failing: { color: "red", text: "CI failing" },
  pending: { color: "gold", text: "CI running" },
  none: { color: "default", text: "No checks" },
  unknown: { color: "default", text: "CI unknown" }
};
var CiTag = ({ ci }) => {
  const v = CI_VIEW[ci ?? "unknown"];
  return /* @__PURE__ */ jsx2(Tag2, { color: v.color, style: { marginInlineEnd: 4 }, children: ci ? v.text : "CI \u2026" });
};
var LabelTags = ({ item }) => /* @__PURE__ */ jsx2(Fragment, { children: item.labels.map((l) => /* @__PURE__ */ jsx2(Tag2, { style: { marginInlineEnd: 4, borderColor: l.color ? `#${l.color}` : void 0 }, children: l.name }, l.name)) });
var timeAgo = (iso) => iso ? new Date(iso).toLocaleDateString() : "";

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubDetail.tsx
const __shared_react_jsx_runtime_9 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx3, jsxs: jsxs3 } = __shared_react_jsx_runtime_9;
var Text = ({ children }) => /* @__PURE__ */ jsx3("pre", { style: { whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0, fontFamily: "inherit" }, children });
function useSection(ctx, path) {
  const [state, setState] = useState2(null);
  useEffect2(() => {
    if (!path) return;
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
}
var GithubDetail = ({ ctx, itemRef }) => {
  const q = `ref=${encodeURIComponent(itemRef)}`;
  const main = useSection(ctx, `/item?${q}`);
  const isPr = main?.data?.item.type === "pr";
  const files = useSection(ctx, isPr ? `/item/files?${q}` : null);
  const checks = useSection(ctx, isPr ? `/item/checks?${q}` : null);
  if (!main) return /* @__PURE__ */ jsx3(Flex2, { justify: "center", children: /* @__PURE__ */ jsx3(Spin, {}) });
  if (!main.data) return /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: main.error });
  const { item, comments, commentsTruncated, commentsError } = main.data;
  return /* @__PURE__ */ jsxs3(Flex2, { vertical: true, gap: 16, children: [
    /* @__PURE__ */ jsxs3(Flex2, { vertical: true, gap: 4, children: [
      /* @__PURE__ */ jsx3(Typography2.Title, { level: 5, style: { margin: 0, wordBreak: "break-word" }, children: item.title }),
      /* @__PURE__ */ jsxs3(Flex2, { gap: 4, wrap: true, align: "center", children: [
        /* @__PURE__ */ jsx3(StateTag, { item }),
        checks?.data && /* @__PURE__ */ jsx3(CiTag, { ci: checks.data.ci }),
        /* @__PURE__ */ jsx3(LabelTags, { item })
      ] }),
      /* @__PURE__ */ jsxs3(Typography2.Text, { type: "secondary", children: [
        item.ref,
        " \xB7 ",
        item.author || "unknown",
        " \xB7 ",
        timeAgo(item.updatedAt)
      ] }),
      item.url && /* @__PURE__ */ jsx3("a", { href: item.url, target: "_blank", rel: "noreferrer", children: "Open on GitHub" })
    ] }),
    /* @__PURE__ */ jsxs3("section", { children: [
      /* @__PURE__ */ jsx3(Typography2.Title, { level: 5, children: "Description" }),
      /* @__PURE__ */ jsx3(Text, { children: item.body.trim() || "(no description)" })
    ] }),
    /* @__PURE__ */ jsxs3("section", { children: [
      /* @__PURE__ */ jsxs3(Typography2.Title, { level: 5, children: [
        "Comments (",
        comments.length,
        commentsTruncated ? "+" : "",
        ")"
      ] }),
      commentsError && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: commentsError }),
      !commentsError && !comments.length && /* @__PURE__ */ jsx3(Typography2.Text, { type: "secondary", children: "No comments" }),
      /* @__PURE__ */ jsx3(Flex2, { vertical: true, gap: 8, children: comments.map((c) => /* @__PURE__ */ jsxs3("div", { style: { borderLeft: "3px solid rgba(128,128,128,.4)", paddingLeft: 8 }, children: [
        /* @__PURE__ */ jsxs3(Typography2.Text, { type: "secondary", children: [
          c.author || "unknown",
          " \xB7 ",
          timeAgo(c.createdAt)
        ] }),
        /* @__PURE__ */ jsx3(Text, { children: c.body.trim() })
      ] }, c.id)) }),
      commentsTruncated && /* @__PURE__ */ jsx3(Typography2.Text, { type: "secondary", children: "Only the first comments are shown. Open the item on GitHub to read the rest." }),
      item.type === "pr" && /* @__PURE__ */ jsx3(Typography2.Paragraph, { type: "secondary", style: { marginTop: 8 }, children: "Inline review comments are not shown." })
    ] }),
    isPr && /* @__PURE__ */ jsxs3("section", { children: [
      /* @__PURE__ */ jsx3(Typography2.Title, { level: 5, children: "Checks" }),
      !checks && /* @__PURE__ */ jsx3(Spin, { size: "small" }),
      checks?.error && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: checks.error }),
      checks?.data && !checks.data.checks.length && /* @__PURE__ */ jsx3(Typography2.Text, { type: "secondary", children: "No checks ran for this PR" }),
      /* @__PURE__ */ jsx3(Flex2, { vertical: true, gap: 4, children: checks?.data?.checks.map((c, i) => /* @__PURE__ */ jsxs3(Typography2.Text, { children: [
        c.url ? /* @__PURE__ */ jsx3("a", { href: c.url, target: "_blank", rel: "noreferrer", children: c.name }) : c.name,
        " \xB7 ",
        c.conclusion ?? c.status
      ] }, `${c.name}-${i}`)) })
    ] }),
    isPr && /* @__PURE__ */ jsxs3("section", { children: [
      /* @__PURE__ */ jsxs3(Typography2.Title, { level: 5, children: [
        "Changed files",
        files?.data ? ` (${files.data.files.length}${files.data.truncated ? "+" : ""})` : ""
      ] }),
      !files && /* @__PURE__ */ jsx3(Spin, { size: "small" }),
      files?.error && /* @__PURE__ */ jsx3(Alert, { type: "error", showIcon: true, message: files.error }),
      files?.data && /* @__PURE__ */ jsx3(
        Collapse,
        {
          size: "small",
          items: files.data.files.map((f) => ({
            key: f.filename,
            label: /* @__PURE__ */ jsxs3("span", { style: { wordBreak: "break-all" }, children: [
              f.filename,
              " ",
              /* @__PURE__ */ jsxs3(Typography2.Text, { type: "secondary", children: [
                f.status,
                " +",
                f.additions,
                " \u2212",
                f.deletions
              ] })
            ] }),
            children: f.patch ? /* @__PURE__ */ jsx3("pre", { style: { margin: 0, overflowX: "auto", fontSize: 12 }, children: f.patch }) : /* @__PURE__ */ jsx3(Typography2.Text, { type: "secondary", children: "No diff available (binary or too large)" })
          }))
        }
      ),
      files?.data?.truncated && /* @__PURE__ */ jsx3(Typography2.Text, { type: "secondary", children: "Only the first files are listed." })
    ] })
  ] });
};

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/GithubTab.tsx
const __shared_react_jsx_runtime_10 = globalThis.__AGENT_CREW__.shared["react/jsx-runtime"];
const { jsx: jsx4, jsxs: jsxs4 } = __shared_react_jsx_runtime_10;
var CI_CONCURRENCY = 4;
var toErrorStatus = (e) => ({ configured: false, error: e.message, repos: [] });
var GithubTab = ({ ctx }) => {
  const [status, setStatus] = useState3(null);
  const [repo, setRepo] = useState3();
  const [type, setType] = useState3("all");
  const [q, setQ] = useState3("");
  const [items, setItems] = useState3([]);
  const [errors, setErrors] = useState3([]);
  const [nextPage, setNextPage] = useState3();
  const [loading, setLoading] = useState3(false);
  const [failure, setFailure] = useState3(null);
  const [ci, setCi] = useState3({});
  const [draft, setDraft] = useState3({});
  const [selected, setSelected] = useState3(null);
  const request = useRef(0);
  const asked = useRef(/* @__PURE__ */ new Set());
  const load = useCallback(async (page) => {
    const mine = ++request.current;
    setLoading(true);
    setFailure(null);
    try {
      const params = new URLSearchParams({ type, page: String(page) });
      if (repo) params.set("repo", repo);
      if (q.trim()) params.set("q", q.trim());
      const r = await ctx.api(`/items?${params}`);
      if (mine !== request.current) return;
      setItems((cur) => page === 1 ? r.items : [...cur, ...r.items.filter((i) => !cur.some((c) => c.ref === i.ref))]);
      setErrors(r.errors);
      setNextPage(r.nextPage);
    } catch (e) {
      if (mine !== request.current) return;
      if (page === 1) {
        setItems([]);
        setNextPage(void 0);
      }
      setErrors([]);
      setFailure(e.message);
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [ctx, repo, type, q]);
  useEffect3(() => {
    ctx.api("/status").then(setStatus).catch((e) => setStatus(toErrorStatus(e)));
  }, [ctx]);
  const ready = !!status?.configured && !!status.repos.length;
  useEffect3(() => {
    if (ready) {
      asked.current.clear();
      void load(1);
    }
  }, [ready, load]);
  useEffect3(() => {
    const todo = items.filter((i) => i.type === "pr" && !asked.current.has(i.ref));
    todo.forEach((i) => asked.current.add(i.ref));
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const i = todo[next++];
        const r = await ctx.api(`/item/checks?ref=${encodeURIComponent(i.ref)}`).catch(() => void 0);
        setCi((cur) => ({ ...cur, [i.ref]: r ? r.ci : "unknown" }));
        if (r) setDraft((cur) => ({ ...cur, [i.ref]: r.draft }));
      }
    };
    void Promise.all(Array.from({ length: Math.min(CI_CONCURRENCY, todo.length) }, worker));
  }, [items, ctx]);
  if (!status) return null;
  if (!status.configured) return /* @__PURE__ */ jsx4(Card, { size: "small", title: "GitHub", children: /* @__PURE__ */ jsx4(Typography3.Text, { type: "secondary", children: status.error ?? "Not set up" }) });
  if (!status.repos.length) return /* @__PURE__ */ jsx4(Card, { size: "small", title: "GitHub", children: /* @__PURE__ */ jsx4(Typography3.Text, { type: "secondary", children: "No repositories are set. Add owner/repo values in Settings \u2192 Plugins \u2192 GitHub. You can still start a task from a pasted issue or PR link in New Task." }) });
  return /* @__PURE__ */ jsxs4(Flex3, { vertical: true, gap: 12, children: [
    /* @__PURE__ */ jsxs4(Flex3, { gap: 8, wrap: true, children: [
      /* @__PURE__ */ jsx4(
        Select,
        {
          style: { minWidth: 160, flex: "1 1 160px" },
          allowClear: true,
          placeholder: "All repositories",
          value: repo,
          onChange: setRepo,
          options: status.repos.map((r) => ({ value: r, label: r }))
        }
      ),
      /* @__PURE__ */ jsx4(Segmented, { value: type, onChange: setType, options: [{ value: "all", label: "All" }, { value: "issue", label: "Issues" }, { value: "pr", label: "PRs" }] }),
      /* @__PURE__ */ jsx4(
        Input.Search,
        {
          style: { flex: "2 1 200px" },
          placeholder: "Search title and text",
          allowClear: true,
          defaultValue: q,
          onSearch: setQ,
          enterButton: "Search"
        }
      ),
      /* @__PURE__ */ jsx4(Button2, { onClick: () => {
        asked.current.clear();
        setCi({});
        void load(1);
      }, loading, children: "Refresh" })
    ] }),
    failure && /* @__PURE__ */ jsx4(Alert2, { type: "error", showIcon: true, message: failure }),
    errors.map((e) => /* @__PURE__ */ jsx4(Alert2, { type: "warning", showIcon: true, message: `${e.repo}: ${e.message}` }, e.repo)),
    /* @__PURE__ */ jsx4(
      List,
      {
        size: "small",
        bordered: true,
        loading: loading && !items.length,
        dataSource: items,
        locale: { emptyText: failure ? "Nothing to show" : q.trim() ? "No open issues or pull requests match" : "No open issues or pull requests" },
        loadMore: nextPage ? /* @__PURE__ */ jsx4(Flex3, { justify: "center", style: { padding: 8 }, children: /* @__PURE__ */ jsx4(Button2, { loading, onClick: () => void load(nextPage), children: "Load more" }) }) : null,
        renderItem: (i) => /* @__PURE__ */ jsx4(List.Item, { onClick: () => setSelected(i.ref), style: { cursor: "pointer" }, children: /* @__PURE__ */ jsxs4(Flex3, { vertical: true, gap: 4, style: { minWidth: 0, width: "100%" }, children: [
          /* @__PURE__ */ jsx4(Typography3.Text, { strong: true, style: { wordBreak: "break-word" }, children: i.title }),
          /* @__PURE__ */ jsxs4(Flex3, { gap: 4, wrap: true, align: "center", children: [
            /* @__PURE__ */ jsx4(StateTag, { item: { ...i, draft: i.draft || draft[i.ref] === true } }),
            i.type === "pr" && /* @__PURE__ */ jsx4(CiTag, { ci: ci[i.ref] }),
            /* @__PURE__ */ jsx4(LabelTags, { item: i })
          ] }),
          /* @__PURE__ */ jsxs4(Flex3, { gap: 8, wrap: true, align: "center", children: [
            /* @__PURE__ */ jsxs4(Typography3.Text, { type: "secondary", children: [
              i.ref,
              " \xB7 ",
              i.author || "unknown",
              " \xB7 ",
              timeAgo(i.updatedAt)
            ] }),
            i.url && /* @__PURE__ */ jsx4("a", { href: i.url, target: "_blank", rel: "noreferrer", onClick: (e) => e.stopPropagation(), children: "Open on GitHub" })
          ] })
        ] }) })
      }
    ),
    /* @__PURE__ */ jsx4(Drawer, { open: !!selected, onClose: () => setSelected(null), width: "min(720px, 100vw)", destroyOnHidden: true, title: selected ?? "", children: selected && /* @__PURE__ */ jsx4(GithubDetail, { ctx, itemRef: selected }) })
  ] });
};

// ../../.agent-crew/worktrees/agent-crew-plugins-20261123-3133f1/github/src/web.tsx
var web_default = defineWebPlugin({ Tab: GithubTab, NewTask: GithubNewTask });
export {
  web_default as default
};
