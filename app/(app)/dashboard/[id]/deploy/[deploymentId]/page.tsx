import Link from "next/link";
import { getBuildLogs, getDeploymentLogs, type RailwayLog } from "@/lib/railway";

export const dynamic = "force-dynamic";

function sev(s: string) {
  switch (s?.toLowerCase()) {
    case "error":
      return "#f87171";
    case "warn":
    case "warning":
      return "#fbbf24";
    default:
      return "var(--text-secondary)";
  }
}

function LogBlock({ title, logs }: { title: string; logs: RailwayLog[] }) {
  return (
    <div className="mb-8">
      <h2 className="text-xs font-medium mb-3 uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
        {title}
      </h2>
      <div
        className="rounded-xl p-4 overflow-x-auto"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
      >
        {logs.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Aucune ligne.</p>
        ) : (
          <pre className="text-xs leading-relaxed" style={{ fontFamily: "var(--font-geist-mono), monospace" }}>
            {logs.map((l, i) => (
              <div key={i} style={{ color: sev(l.severity), whiteSpace: "pre-wrap" }}>
                <span style={{ color: "var(--text-muted)" }}>
                  {new Date(l.timestamp).toLocaleTimeString("fr-FR")}{" "}
                </span>
                {l.message}
              </div>
            ))}
          </pre>
        )}
      </div>
    </div>
  );
}

export default async function DeploymentLogsPage({
  params,
}: {
  params: Promise<{ id: string; deploymentId: string }>;
}) {
  const { id, deploymentId } = await params;

  let buildLogs: RailwayLog[] = [];
  let runLogs: RailwayLog[] = [];
  let error: string | null = null;
  try {
    [buildLogs, runLogs] = await Promise.all([
      getBuildLogs(deploymentId, 300),
      getDeploymentLogs(deploymentId, 300),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Erreur Railway";
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/dashboard" style={{ color: "var(--text-muted)", textDecoration: "none" }}>Vue globale</Link>
        <span>/</span>
        <Link href={`/dashboard/${id}`} style={{ color: "var(--text-muted)", textDecoration: "none" }}>Projet</Link>
        <span>/</span>
        <span style={{ color: "var(--text-primary)" }}>Logs</span>
      </div>

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>Logs du déploiement</h1>
        <Link
          href={`/dashboard/${id}/deploy/${deploymentId}`}
          className="text-xs px-2.5 py-1.5 rounded-lg"
          style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", textDecoration: "none" }}
        >
          Rafraîchir
        </Link>
      </div>

      {error ? (
        <div className="rounded-xl p-6 border border-red-500/20 bg-red-500/5">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      ) : (
        <>
          <LogBlock title="Build" logs={buildLogs} />
          <LogBlock title="Runtime" logs={runLogs} />
        </>
      )}
    </div>
  );
}
