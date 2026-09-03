import Link from "next/link";
import { prisma } from "@/lib/db";
import { KIND_LABELS, STATUS_LABELS, STATUS_COLORS } from "@/lib/projectMeta";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    include: { monitors: { select: { lastStatus: true, enabled: true } } },
  });

  return (
    <div className="p-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
            Projets
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {projects.length === 0
              ? "Ton portefeuille, tous hébergeurs confondus"
              : `${projects.length} projet${projects.length > 1 ? "s" : ""}`}
          </p>
        </div>
        <Link
          href="/projects/new"
          className="text-sm px-3 py-2 rounded-lg font-medium"
          style={{ background: "#7c3aed", color: "#fff", textDecoration: "none" }}
        >
          Nouveau projet
        </Link>
      </div>

      {projects.length === 0 ? (
        <div
          className="rounded-xl p-10 flex flex-col items-center justify-center gap-3 text-center"
          style={{ background: "var(--bg-card)", border: "1px dashed var(--border)" }}
        >
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Aucun projet pour l&apos;instant.
          </p>
          <p className="text-xs max-w-sm" style={{ color: "var(--text-muted)" }}>
            Ajoute un bot, un site, une API ou un serveur — même s&apos;il n&apos;est pas hébergé sur Railway.
            Tu pourras lui rattacher une sonde uptime et un projet Railway.
          </p>
          <Link
            href="/projects/new"
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#7c3aed", color: "#fff", textDecoration: "none" }}
          >
            Créer le premier
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {projects.map((p) => {
            const sc = STATUS_COLORS[p.status];
            const active = p.monitors.filter((m) => m.enabled);
            const down = active.filter((m) => m.lastStatus === "down").length;
            const up = active.filter((m) => m.lastStatus === "up").length;

            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="block rounded-xl p-5"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  textDecoration: "none",
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-medium mb-0.5" style={{ color: "var(--text-primary)" }}>
                      {p.name}
                    </h2>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {KIND_LABELS[p.kind]}
                      {p.hostProvider ? ` · ${p.hostProvider}` : ""}
                    </p>
                  </div>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium"
                    style={{ color: sc.text }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
                    {STATUS_LABELS[p.status]}
                  </span>
                </div>

                {p.description && (
                  <p className="text-xs mb-3 line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                    {p.description}
                  </p>
                )}

                <div className="flex items-center gap-3 text-xs" style={{ color: "var(--text-muted)" }}>
                  {active.length === 0 ? (
                    <span>Aucune sonde</span>
                  ) : down > 0 ? (
                    <span style={{ color: "#f87171" }}>● {down} sonde{down > 1 ? "s" : ""} KO</span>
                  ) : (
                    <span style={{ color: "#34d399" }}>● {up} sonde{up > 1 ? "s" : ""} OK</span>
                  )}
                  {p.railwayProjectId && <span>· Railway lié</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
