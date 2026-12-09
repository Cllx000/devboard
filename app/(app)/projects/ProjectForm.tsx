"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { Project } from "@prisma/client";
import { createProject, updateProject, type ProjectFormState } from "./actions";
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

const inputCls = "w-full px-3 py-2.5 rounded-lg text-sm outline-none";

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

function linksToText(links: Project["links"]): string {
  if (!Array.isArray(links)) return "";
  return links
    .map((l) =>
      l && typeof l === "object" && "url" in l
        ? `${(l as { label?: string }).label ?? ""} | ${(l as { url?: string }).url ?? ""}`
        : ""
    )
    .filter(Boolean)
    .join("\n");
}

export default function ProjectForm({ project }: { project?: Project }) {
  const isEdit = !!project;
  const action = isEdit ? updateProject.bind(null, project.id) : createProject;
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <div className="p-8 max-w-xl">
      <div className="flex items-center gap-2 mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/projects" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
          Projets
        </Link>
        <span>/</span>
        {isEdit ? (
          <>
            <Link href={`/projects/${project.id}`} style={{ color: "var(--text-muted)", textDecoration: "none" }}>
              {project.name}
            </Link>
            <span>/</span>
            <span style={{ color: "var(--text-primary)" }}>Modifier</span>
          </>
        ) : (
          <span style={{ color: "var(--text-primary)" }}>Nouveau</span>
        )}
      </div>

      <h1 className="text-2xl font-semibold mb-6" style={{ color: "var(--text-primary)" }}>
        {isEdit ? "Modifier le projet" : "Nouveau projet"}
      </h1>

      <form action={formAction} className="flex flex-col gap-4">
        <Field label="Nom" error={state.fieldErrors?.name}>
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={project?.name}
            placeholder="mon-bot-discord"
            className={inputCls}
            style={inputStyle}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Type" error={state.fieldErrors?.kind}>
            <select name="kind" defaultValue={project?.kind ?? "discord_bot"} className={inputCls} style={inputStyle}>
              {KIND_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Statut" error={state.fieldErrors?.status}>
            <select name="status" defaultValue={project?.status ?? "live"} className={inputCls} style={inputStyle}>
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
            defaultValue={project?.description ?? ""}
            placeholder="Bot Discord Twitch/YouTube pour la commu."
            className={`${inputCls} resize-none`}
            style={inputStyle}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Repo (URL)" error={state.fieldErrors?.repoUrl}>
            <input name="repoUrl" defaultValue={project?.repoUrl ?? ""} placeholder="https://github.com/…" className={inputCls} style={inputStyle} />
          </Field>
          <Field label="URL de prod" error={state.fieldErrors?.prodUrl}>
            <input name="prodUrl" defaultValue={project?.prodUrl ?? ""} placeholder="https://…" className={inputCls} style={inputStyle} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Hébergeur" error={state.fieldErrors?.hostProvider} hint="railway, vercel, vps, cloudflare…">
            <input name="hostProvider" defaultValue={project?.hostProvider ?? ""} placeholder="railway" className={inputCls} style={inputStyle} />
          </Field>
          <Field label="ID projet Railway" error={state.fieldErrors?.railwayProjectId} hint="Pour lier la vue Railway">
            <input name="railwayProjectId" defaultValue={project?.railwayProjectId ?? ""} placeholder="b8891a15-…" className={inputCls} style={inputStyle} />
          </Field>
        </div>

        <Field
          label="Liens"
          error={state.fieldErrors?.linksText}
          hint="Un par ligne :  Libellé | https://url"
        >
          <textarea
            name="linksText"
            rows={3}
            defaultValue={linksToText(project?.links ?? null)}
            placeholder={"Panel Railway | https://railway.app/project/…\nStatus page | https://…"}
            className={`${inputCls} resize-none font-mono`}
            style={{ ...inputStyle, fontSize: "12px" }}
          />
        </Field>

        <Field
          label="Runbook / notes"
          error={state.fieldErrors?.notes}
          hint="Comment déployer, variables d'env, accès, pièges connus…"
        >
          <textarea
            name="notes"
            rows={6}
            maxLength={5000}
            defaultValue={project?.notes ?? ""}
            placeholder={"Déploiement : push sur master → Railway auto\nVariables : DISCORD_TOKEN, TWITCH_ID…\nAdmin : …"}
            className={`${inputCls} resize-y`}
            style={inputStyle}
          />
        </Field>

        <Field
          label="Webhook Discord (alertes)"
          error={state.fieldErrors?.discordWebhookUrl}
          hint="Salon Discord → Modifier → Intégrations → Webhooks. Vide = webhook global."
        >
          <input
            name="discordWebhookUrl"
            defaultValue={project?.discordWebhookUrl ?? ""}
            placeholder="https://discord.com/api/webhooks/…"
            className={inputCls}
            style={inputStyle}
          />
        </Field>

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
            {pending ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer le projet"}
          </button>
          <Link
            href={isEdit ? `/projects/${project.id}` : "/projects"}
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
