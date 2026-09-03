"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProject, type ProjectFormState } from "../actions";
import {
  KIND_OPTIONS,
  STATUS_OPTIONS,
  KIND_LABELS,
  STATUS_LABELS,
} from "@/lib/projectMeta";

const initial: ProjectFormState = {};

const inputStyle = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  color: "var(--text-primary)",
} as const;

function Field({
  label,
  children,
  error,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  error?: string[];
  hint?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--text-secondary)" }}>
        {label}
      </label>
      {children}
      {hint && (
        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
          {hint}
        </p>
      )}
      {error && <p className="text-xs mt-1 text-red-400">{error[0]}</p>}
    </div>
  );
}

export default function NewProjectPage() {
  const [state, formAction, pending] = useActionState(createProject, initial);

  return (
    <div className="p-8 max-w-xl">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/projects" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
          Projets
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text-primary)" }}>Nouveau</span>
      </div>

      <h1 className="text-2xl font-semibold mb-6" style={{ color: "var(--text-primary)" }}>
        Nouveau projet
      </h1>

      <form action={formAction} className="flex flex-col gap-4">
        <Field label="Nom" error={state.fieldErrors?.name}>
          <input
            name="name"
            required
            maxLength={80}
            placeholder="MidonaBot"
            className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
            style={inputStyle}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Type" error={state.fieldErrors?.kind}>
            <select name="kind" defaultValue="discord_bot" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle}>
              {KIND_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Statut" error={state.fieldErrors?.status}>
            <select name="status" defaultValue="live" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" error={state.fieldErrors?.description}>
          <textarea
            name="description"
            rows={2}
            maxLength={500}
            placeholder="Bot Discord Twitch/YouTube pour la commu."
            className="w-full px-3 py-2.5 rounded-lg text-sm outline-none resize-none"
            style={inputStyle}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Repo (URL)" error={state.fieldErrors?.repoUrl}>
            <input name="repoUrl" placeholder="https://github.com/…" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle} />
          </Field>
          <Field label="URL de prod" error={state.fieldErrors?.prodUrl}>
            <input name="prodUrl" placeholder="https://…" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Hébergeur" error={state.fieldErrors?.hostProvider} hint="railway, vercel, vps, cloudflare…">
            <input name="hostProvider" placeholder="railway" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle} />
          </Field>
          <Field label="ID projet Railway" error={state.fieldErrors?.railwayProjectId} hint="Pour lier la vue Railway">
            <input name="railwayProjectId" placeholder="b8891a15-…" className="w-full px-3 py-2.5 rounded-lg text-sm outline-none" style={inputStyle} />
          </Field>
        </div>

        {state.error && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {state.error}
          </p>
        )}

        <div className="flex gap-3 mt-2">
          <button
            type="submit"
            disabled={pending}
            className="px-4 py-2.5 rounded-lg text-sm font-medium"
            style={{
              background: pending ? "var(--bg-hover)" : "#7c3aed",
              color: pending ? "var(--text-muted)" : "#fff",
              cursor: pending ? "not-allowed" : "pointer",
            }}
          >
            {pending ? "Création…" : "Créer le projet"}
          </button>
          <Link
            href="/projects"
            className="px-4 py-2.5 rounded-lg text-sm"
            style={{ color: "var(--text-secondary)", border: "1px solid var(--border)", textDecoration: "none" }}
          >
            Annuler
          </Link>
        </div>
      </form>
    </div>
  );
}
