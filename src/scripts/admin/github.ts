// Conversa com o repositório no GitHub. Cada gravação vira um único commit, que dispara a publicação.

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** content em base64; sem content, o arquivo é apagado. */
export type Change = { path: string; content?: string };
export type Entry = { path: string; sha: string; type: string };

const decode = (base64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export function github(token: string, repo: string, branch = 'main', base = 'https://api.github.com') {
  async function call(path: string, method = 'GET', body?: unknown): Promise<any> {
    const res = await fetch(`${base}/repos/${repo}${path}`, {
      method,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).message ?? res.statusText);
    return res.json();
  }

  const head = async () => {
    const commit: string = (await call(`/git/ref/heads/${branch}`)).object.sha;
    const tree: string = (await call(`/git/commits/${commit}`)).tree.sha;
    return { commit, tree };
  };

  return {
    check: () => call(''),
    head,
    tree: async (sha: string): Promise<Entry[]> => (await call(`/git/trees/${sha}?recursive=1`)).tree,
    read: async (sha: string) => decode((await call(`/git/blobs/${sha}`)).content),
    async commit(message: string, changes: Change[]): Promise<string> {
      const tree = [];
      for (const { path, content } of changes) {
        const sha = content === undefined ? null : (await call('/git/blobs', 'POST', { content, encoding: 'base64' })).sha;
        tree.push({ path, mode: '100644', type: 'blob', sha });
      }
      for (let attempt = 0; ; attempt++) {
        const base = await head();
        const next = await call('/git/trees', 'POST', { base_tree: base.tree, tree });
        const commit = await call('/git/commits', 'POST', { message, tree: next.sha, parents: [base.commit] });
        try {
          await call(`/git/refs/heads/${branch}`, 'PATCH', { sha: commit.sha });
          return commit.sha;
        } catch (error) {
          // alguém gravou no meio do caminho: refaz sobre a versão nova
          if (attempt >= 2 || !(error instanceof ApiError) || error.status !== 422) throw error;
        }
      }
    },
    /** Situação das verificações externas de um commit (por exemplo, a publicação na Vercel). */
    status: async (sha: string): Promise<{ state: string; statuses: unknown[] }> => call(`/commits/${sha}/status`),
    /** Situação da publicação disparada por um commit. */
    run: async (sha: string): Promise<{ status: string; conclusion: string | null } | undefined> =>
      (await call(`/actions/runs?head_sha=${sha}`)).workflow_runs[0],
  };
}
