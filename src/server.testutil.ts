import type { PluginAgentTool, PluginContext, PluginDefinition, PluginHandler } from '@comobytes/agent-crew-sdk';

type Settings = Record<string, string | number | boolean | undefined>;

/** Runs a plugin's `setup` against a recording context and exposes its routes and agent tools. */
export type RunStub = { id?: string; title?: string; status?: string; repoPath?: string; branch?: string; prUrl?: string; links?: { label: string; url?: string }[] };

export function setupPlugin(def: PluginDefinition, settings: Settings = {}, runs: (string | RunStub)[] = [], method?: 'key' | 'cli' | 'mcp' | (() => 'key' | 'cli')) {
  const routes: Record<string, PluginHandler> = {};
  const tools: Record<string, PluginAgentTool> = {};
  const router = {
    get: (p: string, h: PluginHandler) => { routes[`GET ${p}`] = h; return router; },
    post: (p: string, h: PluginHandler) => { routes[`POST ${p}`] = h; return router; },
    put: (p: string, h: PluginHandler) => { routes[`PUT ${p}`] = h; return router; },
    delete: (p: string, h: PluginHandler) => { routes[`DELETE ${p}`] = h; return router; },
  };
  const ctx = {
    id: 'github', router, auth: { method: () => (typeof method === 'function' ? method() : method), config: () => undefined }, settings: { get: () => settings }, emit: () => {},
    log: { info: () => {}, warn: () => {}, error: () => {} },
    runs: { list: () => runs.map((r, i) => ({ id: `run${i}`, title: `Run ${i}`, status: 'done', links: [], ...(typeof r === 'string' ? { repoPath: r } : r) })) },
    agentTools: { add: (...ts: PluginAgentTool[]) => { for (const t of ts) tools[t.name] = t; } },
  } as unknown as PluginContext;
  def.setup(ctx);
  const call = (route: string, query = '') => routes[route]({ params: {}, query: new URLSearchParams(query), body: {} });
  const post = (route: string, body: unknown) => routes[route]({ params: {}, query: new URLSearchParams(), body });
  return { routes, tools, call, post };
}

export type Reply = { status?: number; body?: unknown; text?: string; headers?: Record<string, string> };
export type Call = { method: string; path: string; url: URL; headers: Record<string, string> };

/**
 * Replaces `fetch` with a GitHub stand-in. `route` gets the path (below the base URL) and the full URL;
 * a path it does not answer is a 404. Returns what was requested.
 */
export function stubGithub(route: (path: string, url: URL) => Reply | undefined, base = '/'): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: URL | string, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const path = url.pathname.startsWith(base) && base !== '/' ? url.pathname.slice(base.length) : url.pathname;
    calls.push({ method: String(init.method ?? 'GET'), path, url, headers: init.headers as Record<string, string> });
    const r = route(path, url) ?? { status: 404, body: { message: 'Not Found' } };
    const headers = new Headers(r.headers);
    // A 304 has no body.
    return new Response(r.status === 304 ? null : r.text ?? JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers });
  }) as typeof fetch;
  return calls;
}
