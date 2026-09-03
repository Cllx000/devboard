export const dynamic = "force-dynamic";

export default function LogsPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
          Logs
        </h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Bientôt : flux de logs en direct par service.
        </p>
      </div>

      <div
        className="rounded-xl p-10 flex flex-col items-center justify-center gap-2"
        style={{ background: "var(--bg-card)", border: "1px dashed var(--border)" }}
      >
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
          Page en construction
        </span>
      </div>
    </div>
  );
}
