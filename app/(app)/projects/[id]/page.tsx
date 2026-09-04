import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { timeAgo } from "@/lib/railway";
import { parseRepo } from "@/lib/github";
import { KIND_LABELS, STATUS_LABELS, STATUS_COLORS } from "@/lib/projectMeta";
import {
  deleteProject,
  deleteMonitor,
  runMonitorNow,
  toggleMonitor,
} from "../actions";
import MonitorForm from "./MonitorForm";
import GitHubCard from "./GitHubCard";

function GitHubCardSkeleton() {
  return (
    <div className="mb-10">
      <h2 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: "var(--text-muted)" }}>
        GitHub
      </h2>
      <div
        className="rounded-xl p-4 text-xs"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)", color: "var(--text-muted)" }}
      >
        Chargement…
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

function MonitorStatus({ status }: { status: string | null }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    up: { label: "En ligne", color: "#34d399", bg: "rgba(16,185,129,0.1)" },
    down: { label: "KO", color: "#f87171", bg: "rgba(239,68,68,0.1)" },
    paused: { label: "Suspendue", color: "#a1a1aa", bg: "rgba(161,161,170,0.1)" },
  };
  const s = status ? map[status] : null;
  if (!s) return <span className="text-xs" style={{ color: "var(--text-muted)" }}>jamais vérifié</span>;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
      style={{ color: s.color, background: s.bg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  );
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      monitors: {
        orderBy: { createdAt: "asc" },
        include: { checks: { orderBy: { checkedAt: "desc" }, take: 1 } },
      },
    },
  });

  if (!project) notFound();

  const sc = STATUS_COLORS[project.status];

  const links: { label: string; href: string }[] = [];
  if (project.repoUrl) links.push({ label: "Repo ↗", href: project.repoUrl });
  if (project.prodUrl) links.push({ label: "Prod ↗", href: project.prodUrl });
  if (Array.isArray(project.links)) {
    for (const l of project.links as { label?: string; url?: string }[]) {
      if (l?.url) links.push({ label: `${l.label || l.url} ↗`, href: l.url });
    }
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/projects" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
          Projets
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text-primary)" }}>{project.name}</span>
      </div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
              {project.name}
            </h1>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: sc.text }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: sc.dot }} />
              {STATUS_LABELS[project.status]}
            </span>
          </div>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {KIND_LABELS[project.kind]}
            {project.hostProvider ? ` · ${project.hostProvider}` : ""} · créé{" "}
            {timeAgo(project.createdAt.toISOString())}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/projects/${project.id}/edit`}
            className="text-xs px-2.5 py-1.5 rounded-lg"
            style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", textDecoration: "none" }}
          >
            Modifier
          </Link>
          <form action={deleteProject}>
            <input type="hidden" name="id" value={project.id} />
            <button
              type="submit"
              className="text-xs px-2.5 py-1.5 rounded-lg"
              style={{ color: "#f87171", border: "1px solid rgba(239,68,68,0.25)", background: "transparent", cursor: "pointer" }}
            >
              Supprimer
            </button>
          </form>
        </div>
      </div>

      {project.description && (
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          {project.description}
        </p>
      )}

      <div className="flex flex-wrap gap-2 mb-10">
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-2.5 py-1.5 rounded-lg"
            style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", textDecoration: "none" }}
          >
            {l.label}
          </a>
        ))}
        {project.railwayProjectId && (
          <Link
            href={`/dashboard/${project.railwayProjectId}`}
            className="text-xs px-2.5 py-1.5 rounded-lg"
            style={{ color: "var(--purple)", border: "1px solid var(--border)", textDecoration: "none" }}
          >
            Vue Railway →
          </Link>
        )}
      </div>

      {project.notes && (
        <div className="mb-10">
          <h2 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: "var(--text-muted)" }}>
            Runbook
          </h2>
          <pre
            className="rounded-xl p-4 text-sm whitespace-pre-wrap"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
              fontFamily: "inherit",
            }}
          >
            {project.notes}
          </pre>
        </div>
      )}

      {parseRepo(project.repoUrl) && (
        <Suspense fallback={<GitHubCardSkeleton />}>
          <GitHubCard repoUrl={project.repoUrl!} />
        </Suspense>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          Sondes uptime
        </h2>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        {project.monitors.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Aucune sonde. Ajoute une URL à surveiller ci-dessous.
          </p>
        )}

        {project.monitors.map((m) => {
          const last = m.checks[0];
          return (
            <div
              key={m.id}
              className="rounded-xl p-4"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                opacity: m.enabled ? 1 : 0.55,
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                      {m.name}
                    </span>
                    <MonitorStatus status={m.enabled ? m.lastStatus : "paused"} />
                  </div>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs block truncate"
                    style={{ color: "var(--text-muted)", maxWidth: "420px" }}
                  >
                    {m.url}
                  </a>
                  <p className="text-xs mt-1.5" style={{ color: "var(--text-muted)" }}>
                    {m.lastCheckedAt
                      ? `Dernier check ${timeAgo(m.lastCheckedAt.toISOString())}`
                      : "Jamais vérifié"}
                    {m.lastResponseMs != null && ` · ${m.lastResponseMs} ms`}
                    {last?.statusCode != null && ` · HTTP ${last.statusCode}`}
                    {` · attendu ${m.expectedStatus} · toutes les ${m.intervalSeconds}s`}
                  </p>
                  {last?.error && (
                    <p className="text-xs mt-1 text-red-400 truncate" style={{ maxWidth: "420px" }}>
                      {last.error}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/projects/${project.id}/monitor/${m.id}`}
                    className="text-xs px-2 py-1 rounded-md"
                    style={{ color: "var(--purple)", border: "1px solid var(--border)", textDecoration: "none" }}
                  >
                    Historique
                  </Link>
                  <form action={runMonitorNow}>
                    <input type="hidden" name="id" value={m.id} />
                    <button
                      type="submit"
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", background: "transparent", cursor: "pointer" }}
                    >
                      Vérifier
                    </button>
                  </form>
                  <form action={toggleMonitor}>
                    <input type="hidden" name="id" value={m.id} />
                    <button
                      type="submit"
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", background: "transparent", cursor: "pointer" }}
                    >
                      {m.enabled ? "Suspendre" : "Réactiver"}
                    </button>
                  </form>
                  <form action={deleteMonitor}>
                    <input type="hidden" name="id" value={m.id} />
                    <button
                      type="submit"
                      className="text-xs px-2 py-1 rounded-md"
                      style={{ color: "#f87171", border: "1px solid rgba(239,68,68,0.25)", background: "transparent", cursor: "pointer" }}
                    >
                      ✕
                    </button>
                  </form>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <MonitorForm projectId={project.id} />
    </div>
  );
}
