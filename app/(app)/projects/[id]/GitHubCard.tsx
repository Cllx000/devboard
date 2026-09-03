import { getRepoSummary, parseRepo, type RepoSummary } from "@/lib/github";
import { timeAgo } from "@/lib/railway";

function CiBadge({ ci }: { ci: NonNullable<RepoSummary["ci"]> }) {
  const c = ci.conclusion ?? ci.status;
  const map: Record<string, { label: string; color: string }> = {
    success: { label: "CI ✓", color: "#34d399" },
    failure: { label: "CI ✗", color: "#f87171" },
    cancelled: { label: "CI annulée", color: "#a1a1aa" },
    in_progress: { label: "CI en cours", color: "#fbbf24" },
    queued: { label: "CI en file", color: "#fbbf24" },
  };
  const s = map[c] ?? { label: `CI ${c}`, color: "#a1a1aa" };
  return (
    <a
      href={ci.url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ color: s.color, border: `1px solid ${s.color}40` }}
    >
      {s.label}
    </a>
  );
}

export default async function GitHubCard({ repoUrl }: { repoUrl: string }) {
  const parsed = parseRepo(repoUrl);
  if (!parsed) return null;

  const summary = await getRepoSummary(parsed.owner, parsed.repo);

  return (
    <div className="mb-10">
      <h2
        className="text-xs font-medium uppercase tracking-wider mb-3"
        style={{ color: "var(--text-muted)" }}
      >
        GitHub
      </h2>

      <div
        className="rounded-xl p-4"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
      >
        {"error" in summary ? (
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            {summary.error}
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <a
                href={summary.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                {summary.fullName}
                {summary.isPrivate && (
                  <span className="ml-2 text-xs" style={{ color: "var(--text-muted)" }}>
                    privé
                  </span>
                )}
              </a>
              <div className="flex items-center gap-2">
                {summary.ci && <CiBadge ci={summary.ci} />}
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {summary.openIssues} issue{summary.openIssues !== 1 ? "s" : ""}/PR
                </span>
              </div>
            </div>

            {summary.lastCommit ? (
              <div className="flex items-start gap-3">
                <code
                  className="text-xs px-1.5 py-0.5 rounded"
                  style={{ background: "var(--bg-hover)", color: "var(--purple)" }}
                >
                  {summary.lastCommit.sha}
                </code>
                <div className="min-w-0">
                  <p className="text-sm truncate" style={{ color: "var(--text-secondary)" }}>
                    {summary.lastCommit.message}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {summary.lastCommit.author}
                    {summary.lastCommit.date && ` · ${timeAgo(summary.lastCommit.date)}`}
                    {` · ${summary.defaultBranch}`}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Aucun commit lisible sur {summary.defaultBranch}.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
