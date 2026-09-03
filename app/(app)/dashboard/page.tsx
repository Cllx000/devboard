import { getProjects, statusColor, timeAgo } from "@/lib/railway";
import Link from "next/link";

export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: string }) {
  const { bg, dot } = statusColor(status);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status === "SUCCESS" ? "En ligne" : status === "FAILED" ? "Erreur" : status === "BUILDING" ? "Build…" : status}
    </span>
  );
}

export default async function DashboardPage() {
  let projects: Awaited<ReturnType<typeof getProjects>> = [];
  let error: string | null = null;

  try {
    projects = await getProjects();
  } catch (e) {
    error = e instanceof Error ? e.message : "Erreur Railway API";
  }

  const totalServices = projects.reduce((acc, p) => acc + p.services.edges.length, 0);
  const successCount = projects.filter(
    (p) => p.deployments.edges[0]?.node.status === "SUCCESS"
  ).length;
  const errorCount = projects.filter(
    (p) => ["FAILED", "CRASHED"].includes(p.deployments.edges[0]?.node.status ?? "")
  ).length;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>Vue globale</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {error ? "Données Railway indisponibles" : `${projects.length} projet${projects.length > 1 ? "s" : ""} · ${totalServices} service${totalServices > 1 ? "s" : ""}`}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl p-6 mb-8 border border-red-500/20 bg-red-500/5">
          <p className="text-sm text-red-400 font-medium mb-1">Impossible de contacter Railway</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>{error}</p>
          <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
            Vérifie que <code className="text-red-400">RAILWAY_API_TOKEN</code> est bien renseigné dans ton <code className="text-red-400">.env.local</code>.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-4 mb-8">
            {[
              { label: "Projets", value: projects.length, color: "var(--text-primary)" },
              { label: "Services", value: totalServices, color: "var(--text-primary)" },
              { label: "En ligne", value: successCount, color: "#34d399" },
              { label: "En erreur", value: errorCount, color: errorCount > 0 ? "#f87171" : "var(--text-primary)" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl p-5"
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
              >
                <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>{stat.label}</p>
                <p className="text-3xl font-semibold" style={{ color: stat.color }}>{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {projects.map((project) => {
              const lastDeploy = project.deployments.edges[0]?.node;
              const services = project.services.edges.map((e) => e.node);

              return (
                <Link
                  key={project.id}
                  href={`/dashboard/${project.id}`}
                  className="block rounded-xl p-5 transition-all"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    textDecoration: "none",
                  }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-sm font-medium mb-0.5" style={{ color: "var(--text-primary)" }}>{project.name}</h2>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {services.length} service{services.length > 1 ? "s" : ""}
                      </p>
                    </div>
                    {lastDeploy ? (
                      <StatusBadge status={lastDeploy.status} />
                    ) : (
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>Aucun déploiement</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {services.map((s) => (
                      <span
                        key={s.id}
                        className="text-xs px-2 py-0.5 rounded-md"
                        style={{ background: "var(--bg-hover)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>

                  {lastDeploy && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {lastDeploy.meta?.commitMessage
                          ? lastDeploy.meta.commitMessage.slice(0, 40) + (lastDeploy.meta.commitMessage.length > 40 ? "…" : "")
                          : "Dernier déploiement"}
                      </span>
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {timeAgo(lastDeploy.createdAt)}
                      </span>
                    </div>
                  )}
                </Link>
              );
            })}

            <div
              className="rounded-xl p-5 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
              style={{
                background: "transparent",
                border: "1px dashed var(--border)",
                minHeight: "140px",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--text-muted)" }}>
                <circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="M8 12h8"/>
              </svg>
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>Nouveau projet</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}