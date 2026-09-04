import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { timeAgo } from "@/lib/railway";
import ResponseTimeChart, { type Point } from "./ResponseTimeChart";

export const dynamic = "force-dynamic";

const RANGES = {
  "24h": { label: "24 h", ms: 24 * 3600_000 },
  "7d": { label: "7 jours", ms: 7 * 24 * 3600_000 },
  "30d": { label: "30 jours", ms: 30 * 24 * 3600_000 },
};
type RangeKey = keyof typeof RANGES;

function sinceFor(key: RangeKey): Date {
  return new Date(Date.now() - RANGES[key].ms);
}

function pct(n: number) {
  return `${(n * 100).toFixed(n >= 0.9995 ? 2 : 1)} %`;
}

export default async function MonitorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; monitorId: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { id, monitorId } = await params;
  const { range } = await searchParams;
  const rangeKey: RangeKey = range && range in RANGES ? (range as RangeKey) : "24h";
  const since = sinceFor(rangeKey);

  const monitor = await prisma.monitor.findUnique({
    where: { id: monitorId },
    include: { project: { select: { id: true, name: true } } },
  });
  if (!monitor || monitor.projectId !== id) notFound();

  const checks = await prisma.monitorCheck.findMany({
    where: { monitorId, checkedAt: { gte: since } },
    orderBy: { checkedAt: "asc" },
    select: { checkedAt: true, ok: true, responseMs: true, statusCode: true, error: true },
  });

  const total = checks.length;
  const okCount = checks.filter((c) => c.ok).length;
  const uptime = total > 0 ? okCount / total : 1;
  const okMs = checks.filter((c) => c.ok && c.responseMs != null).map((c) => c.responseMs!);
  const avgMs = okMs.length ? Math.round(okMs.reduce((a, b) => a + b, 0) / okMs.length) : null;
  const p95Ms = okMs.length
    ? [...okMs].sort((a, b) => a - b)[Math.floor(okMs.length * 0.95)] ?? null
    : null;

  // Transitions d'état (incidents)
  const incidents: { at: Date; ok: boolean; detail: string }[] = [];
  let prev: boolean | null = null;
  for (const c of checks) {
    if (prev !== null && c.ok !== prev) {
      incidents.push({
        at: c.checkedAt,
        ok: c.ok,
        detail: c.ok
          ? "rétabli"
          : c.error ?? (c.statusCode ? `HTTP ${c.statusCode}` : "KO"),
      });
    }
    prev = c.ok;
  }
  incidents.reverse();

  const points: Point[] = checks
    .filter((c) => c.responseMs != null)
    .map((c) => ({ t: c.checkedAt.getTime(), ms: c.responseMs!, ok: c.ok }));

  const stats = [
    { label: "Uptime", value: pct(uptime) },
    { label: "Réponse moy.", value: avgMs != null ? `${avgMs} ms` : "—" },
    { label: "p95", value: p95Ms != null ? `${p95Ms} ms` : "—" },
    { label: "Checks", value: String(total) },
  ];

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/projects" style={{ color: "var(--text-muted)", textDecoration: "none" }}>Projets</Link>
        <span>/</span>
        <Link href={`/projects/${id}`} style={{ color: "var(--text-muted)", textDecoration: "none" }}>
          {monitor.project?.name}
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text-primary)" }}>{monitor.name}</span>
      </div>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>{monitor.name}</h1>
          <a href={monitor.url} target="_blank" rel="noopener noreferrer" className="text-sm" style={{ color: "var(--text-muted)" }}>
            {monitor.url}
          </a>
        </div>
        <div className="flex gap-1.5">
          {(Object.keys(RANGES) as RangeKey[]).map((k) => (
            <Link
              key={k}
              href={`/projects/${id}/monitor/${monitorId}?range=${k}`}
              className="text-xs px-2.5 py-1.5 rounded-lg"
              style={{
                background: k === rangeKey ? "var(--bg-hover)" : "transparent",
                border: `1px solid ${k === rangeKey ? "var(--border)" : "var(--border-subtle)"}`,
                color: k === rangeKey ? "var(--text-primary)" : "var(--text-secondary)",
                textDecoration: "none",
              }}
            >
              {RANGES[k].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs mb-1.5" style={{ color: "var(--text-muted)" }}>{s.label}</p>
            <p className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl p-4 mb-8" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
        <ResponseTimeChart data={points} />
      </div>

      <h2 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: "var(--text-muted)" }}>
        Incidents sur la période
      </h2>
      {incidents.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Aucun changement d&apos;état — stable.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {incidents.map((inc, i) => (
            <div
              key={i}
              className="rounded-lg px-3 py-2 text-sm flex items-center justify-between"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}
            >
              <span style={{ color: inc.ok ? "#34d399" : "#f87171" }}>
                {inc.ok ? "✅ Rétabli" : "🔴 KO"} — {inc.detail}
              </span>
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                {inc.at.toLocaleString("fr-FR")} · {timeAgo(inc.at.toISOString())}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
