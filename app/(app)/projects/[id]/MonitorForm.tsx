"use client";

import { useActionState, useEffect, useRef } from "react";
import { addMonitor, type MonitorFormState } from "../actions";

const initial: MonitorFormState = {};

const inputStyle = {
  background: "var(--bg-secondary)",
  border: "1px solid var(--border)",
  color: "var(--text-primary)",
} as const;

export default function MonitorForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(addMonitor, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-xl p-4 flex flex-col gap-3"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
        Ajouter une sonde
      </p>

      <div className="grid grid-cols-2 gap-3">
        <input
          name="name"
          required
          placeholder="Nom (ex. API prod)"
          className="px-3 py-2 rounded-lg text-sm outline-none"
          style={inputStyle}
        />
        <input
          name="url"
          required
          type="url"
          placeholder="https://mon-service.up.railway.app/health"
          className="px-3 py-2 rounded-lg text-sm outline-none"
          style={inputStyle}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
          Statut attendu
          <input
            name="expectedStatus"
            type="number"
            defaultValue={200}
            min={100}
            max={599}
            className="w-20 px-2 py-1.5 rounded-lg text-sm outline-none"
            style={inputStyle}
          />
        </label>
        <label className="text-xs flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
          Intervalle (s)
          <input
            name="intervalSeconds"
            type="number"
            defaultValue={300}
            min={60}
            max={86400}
            className="w-24 px-2 py-1.5 rounded-lg text-sm outline-none"
            style={inputStyle}
          />
        </label>
      </div>

      {state.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state.fieldErrors?.url && <p className="text-xs text-red-400">{state.fieldErrors.url[0]}</p>}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="px-3 py-2 rounded-lg text-sm font-medium"
          style={{
            background: pending ? "var(--bg-hover)" : "#7c3aed",
            color: pending ? "var(--text-muted)" : "#fff",
            cursor: pending ? "not-allowed" : "pointer",
          }}
        >
          {pending ? "Ajout…" : "Ajouter"}
        </button>
      </div>
    </form>
  );
}
