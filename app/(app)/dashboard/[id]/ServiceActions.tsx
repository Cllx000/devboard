"use client";

import Link from "next/link";
import { useActionState } from "react";
import { redeployAction, type RedeployState } from "../actions";

const initial: RedeployState = {};

export default function ServiceActions({
  projectId,
  environmentId,
  serviceId,
  logsHref,
}: {
  projectId: string;
  environmentId: string;
  serviceId: string;
  logsHref: string;
}) {
  const [state, formAction, pending] = useActionState(redeployAction, initial);

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <form action={formAction}>
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="environmentId" value={environmentId} />
        <input type="hidden" name="serviceId" value={serviceId} />
        <button
          type="submit"
          disabled={pending}
          className="text-xs px-2 py-1 rounded-md"
          style={{
            color: pending ? "var(--text-muted)" : "var(--text-secondary)",
            border: "1px solid var(--border)",
            background: "transparent",
            cursor: pending ? "not-allowed" : "pointer",
          }}
        >
          {pending ? "Redéploiement…" : "Redéployer"}
        </button>
      </form>

      <Link
        href={logsHref}
        className="text-xs px-2 py-1 rounded-md"
        style={{ color: "var(--purple)", border: "1px solid var(--border)", textDecoration: "none" }}
      >
        Logs
      </Link>

      {state.ok && <span className="text-xs" style={{ color: "#34d399" }}>Lancé ✓</span>}
      {state.error && (
        <span className="text-xs" style={{ color: "#f87171" }} title={state.error}>
          Échec
        </span>
      )}
    </div>
  );
}
