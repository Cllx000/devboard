import { getProjectUsage } from "@/lib/railway";

function fmt(n: number, digits = 1) {
  return n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
}

export default async function UsageCard({ projectId }: { projectId: string }) {
  let usage;
  try {
    usage = await getProjectUsage(projectId);
  } catch {
    return null;
  }

  const items = [
    { label: "CPU", value: `${fmt(usage.cpuHours)} vCPU·h` },
    { label: "Mémoire", value: `${fmt(usage.memGbHours)} GB·h` },
    { label: "Egress réseau", value: `${fmt(usage.egressGb, 2)} GB` },
    { label: "Disque", value: `${fmt(usage.diskGbHours)} GB·h` },
  ];

  return (
    <div className="mb-8">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          Usage estimé ce mois
        </h2>
        <a
          href={`https://railway.com/project/${projectId}/usage`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs"
          style={{ color: "var(--purple)" }}
        >
          Montant réel sur Railway ↗
        </a>
      </div>

      <div
        className="rounded-xl p-5 flex flex-wrap gap-8"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
      >
        {items.map((it) => (
          <div key={it.label}>
            <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{it.label}</p>
            <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>{it.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
