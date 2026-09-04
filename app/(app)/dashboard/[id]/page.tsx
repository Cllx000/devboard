import { Suspense } from "react";
import { getProject, statusColor, timeAgo } from "@/lib/railway";
import Link from "next/link";
import { notFound } from "next/navigation";
import UsageCard from "./UsageCard";
import ServiceActions from "./ServiceActions";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let project;
  try {
    project = await getProject(id);
  } catch {
    notFound();
  }

  const deployments = project.deployments.edges.map((e) => e.node);
  const envs = project.environments?.edges.map((e) => e.node) ?? [];
  const envId = (envs.find((e) => e.name === "production") ?? envs[0])?.id ?? "";
  const serviceName = new Map(
    project.services.edges.map((e) => [e.node.id, e.node.name])
  );

  return (
    <div className="p-8">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/dashboard" style={{ color: "var(--text-muted)", textDecoration: "none" }}>Vue globale</Link>
        <span>/</span>
        <span style={{ color: "var(--text-primary)" }}>{project.name}</span>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>{project.name}</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Créé le {new Date(project.createdAt).toLocaleDateString("fr-FR")} · mis à jour {timeAgo(project.updatedAt)}
        </p>
      </div>

      <Suspense fallback={null}>
        <UsageCard projectId={project.id} />
      </Suspense>

      <div className="mb-8">
        <h2 className="text-xs font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Services</h2>
        <div className="grid grid-cols-2 gap-3">
          {project.services.edges.map(({ node: service }) => {
            const last = deployments.find((d) => d.serviceId === service.id);
            const { bg, dot } = statusColor(last?.status ?? "");
            return (
              <div
                key={service.id}
                className="rounded-xl p-4"
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${dot}`} />
                    <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{service.name}</span>
                  </div>
                  {last && (
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${bg}`}>
                      {last.status}
                    </span>
                  )}
                </div>
                {last ? (
                  <ServiceActions
                    projectId={project.id}
                    environmentId={envId}
                    serviceId={service.id}
                    logsHref={`/dashboard/${project.id}/deploy/${last.id}`}
                  />
                ) : (
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>Aucun déploiement</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-xs font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Historique des déploiements</h2>
        <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
          {deployments.length === 0 ? (
            <p className="text-sm p-6" style={{ color: "var(--text-muted)" }}>Aucun déploiement trouvé.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "var(--bg-card)", borderBottom: "1px solid var(--border)" }}>
                  {["Statut", "Service", "Message", "Branche", "Date", "Logs"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium" style={{ color: "var(--text-muted)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {deployments.map((d, i) => {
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
                      <td className="px-4 py-3" style={{ color: "var(--text-muted)" }}>
                        {d.serviceId ? serviceName.get(d.serviceId) ?? "—" : "—"}
                      </td>
                      <td className="px-4 py-3" style={{ color: "var(--text-secondary)", maxWidth: "200px" }}>
                        <span className="truncate block">{d.meta?.commitMessage ?? "—"}</span>
                      </td>
                      <td className="px-4 py-3" style={{ color: "var(--text-muted)", fontFamily: "monospace" }}>
                        {d.meta?.branch ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap" style={{ color: "var(--text-muted)" }}>
                        {timeAgo(d.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/${project.id}/deploy/${d.id}`}
                          className="text-xs"
                          style={{ color: "var(--purple)" }}
                        >
                          Voir
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
