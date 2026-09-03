import { getRecentDeployments, statusColor, timeAgo } from "@/lib/railway";
import Link from "next/link";

export const dynamic = "force-dynamic";

const FILTERS: { key: string; label: string; match: (s: string) => boolean }[] = [
  { key: "all", label: "Tous", match: () => true },
  { key: "success", label: "En ligne", match: (s) => s === "SUCCESS" },
  { key: "error", label: "Erreurs", match: (s) => ["FAILED", "CRASHED"].includes(s) },
  { key: "building", label: "Build", match: (s) => ["BUILDING", "DEPLOYING", "INITIALIZING", "QUEUED"].includes(s) },
  { key: "removed", label: "Retirés", match: (s) => ["REMOVED", "SKIPPED"].includes(s) },
];

export default async function DeploymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const active = FILTERS.find((f) => f.key === status) ?? FILTERS[0];

  let deployments: Awaited<ReturnType<typeof getRecentDeployments>> = [];
  let error: string | null = null;
  try {
    deployments = await getRecentDeployments();
  } catch (e) {
    error = e instanceof Error ? e.message : "Erreur Railway API";
  }

  const rows = deployments.filter((d) => active.match(d.status.toUpperCase()));
  const countFor = (f: (typeof FILTERS)[number]) =>
    deployments.filter((d) => f.match(d.status.toUpperCase())).length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
          Déploiements
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {error ? "Données Railway indisponibles" : `${deployments.length} déploiements récents, tous projets confondus`}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl p-6 border border-red-500/20 bg-red-500/5">
          <p className="text-sm text-red-400 font-medium mb-1">Impossible de contacter Railway</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>{error}</p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 mb-5">
            {FILTERS.map((f) => {
              const isActive = f.key === active.key;
              return (
                <Link
                  key={f.key}
                  href={f.key === "all" ? "/deployments" : `/deployments?status=${f.key}`}
                  className="text-xs px-3 py-1.5 rounded-lg transition-all"
                  style={{
                    background: isActive ? "var(--bg-hover)" : "transparent",
                    border: `1px solid ${isActive ? "var(--border)" : "var(--border-subtle)"}`,
                    color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                    textDecoration: "none",
                  }}
                >
                  {f.label}
                  <span className="ml-1.5" style={{ color: "var(--text-muted)" }}>{countFor(f)}</span>
                </Link>
              );
            })}
          </div>

          <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
            {rows.length === 0 ? (
              <p className="text-sm p-6" style={{ color: "var(--text-muted)" }}>
                Aucun déploiement pour ce filtre.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: "var(--bg-card)", borderBottom: "1px solid var(--border)" }}>
                    {["Statut", "Projet", "Service", "Message", "Branche", "Env", "Date", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d, i) => {
                    const { bg } = statusColor(d.status);
                    return (
                      <tr
                        key={d.id}
                        style={{
                          background: i % 2 === 0 ? "var(--bg-secondary)" : "var(--bg-card)",
                          borderBottom: "1px solid var(--border-subtle)",
                        }}
                      >
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${bg}`}>
                            {d.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/projects/${d.projectId}`} style={{ color: "var(--text-primary)", textDecoration: "none" }}>
                            {d.projectName}
                          </Link>
                        </td>
                        <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>{d.serviceName ?? "—"}</td>
                        <td className="px-4 py-3" style={{ color: "var(--text-secondary)", maxWidth: "220px" }}>
                          <span className="truncate block">{d.commitMessage ?? "—"}</span>
                        </td>
                        <td className="px-4 py-3" style={{ color: "var(--text-muted)", fontFamily: "var(--font-geist-mono), monospace" }}>
                          {d.branch ?? "—"}
                        </td>
                        <td className="px-4 py-3" style={{ color: "var(--text-muted)" }}>{d.environmentName ?? "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--text-muted)" }}>{timeAgo(d.createdAt)}</td>
                        <td className="px-4 py-3">
                          {d.staticUrl ? (
                            <a
                              href={d.staticUrl.startsWith("http") ? d.staticUrl : `https://${d.staticUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs"
                              style={{ color: "var(--purple)" }}
                            >
                              Voir ↗
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
