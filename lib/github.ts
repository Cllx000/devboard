const GH_API = "https://api.github.com";

function ghHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "DevBoard",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

/** Extrait { owner, repo } d'une URL github.com. */
export function parseRepo(
  url: string | null | undefined
): { owner: string; repo: string } | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
    const [owner, repo] = u.pathname.replace(/^\/+/, "").split("/");
    if (!owner || !repo) return null;
    return { owner, repo: repo.replace(/\.git$/, "") };
  } catch {
    return null;
  }
}

export interface RepoSummary {
  fullName: string;
  htmlUrl: string;
  isPrivate: boolean;
  defaultBranch: string;
  openIssues: number; // issues + PRs ouvertes (compteur GitHub)
  pushedAt: string | null;
  lastCommit: {
    sha: string;
    message: string;
    author: string;
    date: string;
    url: string;
  } | null;
  ci: { status: string; conclusion: string | null; url: string } | null;
}

export async function getRepoSummary(
  owner: string,
  repo: string
): Promise<RepoSummary | { error: string }> {
  const base = `${GH_API}/repos/${owner}/${repo}`;
  const opts = { headers: ghHeaders(), next: { revalidate: 300 } };

  let r: Record<string, unknown>;
  try {
    const res = await fetch(base, opts);
    if (res.status === 404)
      return {
        error: process.env.GITHUB_TOKEN
          ? "Repo introuvable"
          : "Repo privé ou introuvable — ajoute GITHUB_TOKEN",
      };
    if (res.status === 403) return { error: "Limite de requêtes GitHub atteinte" };
    if (!res.ok) return { error: `GitHub ${res.status}` };
    r = await res.json();
  } catch {
    return { error: "GitHub injoignable" };
  }

  const branch = String(r.default_branch ?? "main");

  const [commitRes, runsRes] = await Promise.all([
    fetch(`${base}/commits/${encodeURIComponent(branch)}`, opts),
    fetch(`${base}/actions/runs?per_page=1&branch=${encodeURIComponent(branch)}`, opts),
  ]);

  // Le repo est lisible (métadonnées) mais pas son contenu → permission "Contents" absente.
  if (commitRes.status === 403) {
    return {
      error:
        "Token GitHub sans la permission « Contents » — ajoute-la (lecture) ou utilise un token classic (scope repo)",
    };
  }

  let lastCommit: RepoSummary["lastCommit"] = null;
  if (commitRes.ok) {
    const c = await commitRes.json();
    lastCommit = {
      sha: String(c.sha ?? "").slice(0, 7),
      message: String(c.commit?.message ?? "").split("\n")[0],
      author: c.commit?.author?.name ?? c.author?.login ?? "?",
      date: c.commit?.author?.date ?? "",
      url: c.html_url ?? "",
    };
  }

  let ci: RepoSummary["ci"] = null;
  if (runsRes.ok) {
    const runs = await runsRes.json();
    const run = runs.workflow_runs?.[0];
    if (run)
      ci = {
        status: run.status,
        conclusion: run.conclusion ?? null,
        url: run.html_url ?? "",
      };
  }

  return {
    fullName: String(r.full_name ?? `${owner}/${repo}`),
    htmlUrl: String(r.html_url ?? `https://github.com/${owner}/${repo}`),
    isPrivate: Boolean(r.private),
    defaultBranch: branch,
    openIssues: Number(r.open_issues_count ?? 0),
    pushedAt: (r.pushed_at as string) ?? null,
    lastCommit,
    ci,
  };
}
