"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runCheck } from "@/lib/monitors";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

const optionalUrl = z.string().trim().url().optional().or(z.literal(""));

const optionalWebhook = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith("https://discord.com/api/webhooks/") || u.startsWith("https://discordapp.com/api/webhooks/"), "URL de webhook Discord invalide")
  .optional()
  .or(z.literal(""));

const ProjectSchema = z.object({
  name: z.string().trim().min(1, "Nom requis").max(80),
  kind: z.enum([
    "discord_bot",
    "web_app",
    "api",
    "game_server",
    "static_site",
    "service",
    "other",
  ]),
  status: z.enum(["idea", "building", "live", "paused", "archived"]),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  repoUrl: optionalUrl,
  prodUrl: optionalUrl,
  hostProvider: z.string().trim().max(40).optional().or(z.literal("")),
  railwayProjectId: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(5000).optional().or(z.literal("")),
  linksText: z.string().max(2000).optional().or(z.literal("")),
  discordWebhookUrl: optionalWebhook,
});

/** "Label | https://url" par ligne → [{ label, url }] */
function parseLinks(text: string): { label: string; url: string }[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf("|");
      const label = (i === -1 ? line : line.slice(0, i)).trim();
      const url = (i === -1 ? line : line.slice(i + 1)).trim();
      return { label: label || url, url };
    })
    .filter((l) => /^https?:\/\//.test(l.url))
    .slice(0, 20);
}

type ProjectData = z.infer<typeof ProjectSchema>;

function toDbFields(d: ProjectData) {
  return {
    name: d.name,
    kind: d.kind,
    status: d.status,
    description: d.description || null,
    repoUrl: d.repoUrl || null,
    prodUrl: d.prodUrl || null,
    hostProvider: d.hostProvider || null,
    railwayProjectId: d.railwayProjectId || null,
    notes: d.notes || null,
    links: d.linksText ? parseLinks(d.linksText) : [],
    discordWebhookUrl: d.discordWebhookUrl || null,
  };
}

export type ProjectFormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export async function createProject(
  _prev: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  await requireUser();

  const parsed = ProjectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: "Vérifie les champs.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const d = parsed.data;

  let slug = slugify(d.name) || "projet";
  const taken = await prisma.project.findMany({
    where: { slug: { startsWith: slug } },
    select: { slug: true },
  });
  if (taken.some((t) => t.slug === slug)) slug = `${slug}-${taken.length + 1}`;

  const project = await prisma.project.create({
    data: { slug, ...toDbFields(d) },
  });

  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

export async function updateProject(
  id: string,
  _prev: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  await requireUser();

  const parsed = ProjectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: "Vérifie les champs.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  await prisma.project.update({ where: { id }, data: toDbFields(parsed.data) });

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}`);
}

export async function deleteProject(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  await prisma.project.delete({ where: { id } });
  revalidatePath("/projects");
  redirect("/projects");
}

const monitorAlertContext = {
  project: { select: { name: true, discordWebhookUrl: true } },
} as const;

const MonitorSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1, "Nom requis").max(80),
  url: z.string().trim().url("URL invalide"),
  expectedStatus: z.coerce.number().int().min(100).max(599).default(200),
  intervalSeconds: z.coerce.number().int().min(60).max(86400).default(300),
});

export type MonitorFormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  ok?: boolean;
};

export async function addMonitor(
  _prev: MonitorFormState,
  formData: FormData
): Promise<MonitorFormState> {
  await requireUser();

  const parsed = MonitorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: "Vérifie les champs.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }
  const d = parsed.data;

  const created = await prisma.monitor.create({
    data: {
      projectId: d.projectId,
      name: d.name,
      url: d.url,
      expectedStatus: d.expectedStatus,
      intervalSeconds: d.intervalSeconds,
    },
  });

  // Premier check immédiat pour ne pas afficher un statut vide.
  const monitor = await prisma.monitor.findUnique({
    where: { id: created.id },
    include: monitorAlertContext,
  });
  if (monitor) {
    try {
      await runCheck(monitor);
    } catch {
      /* le cron rattrapera */
    }
  }

  revalidatePath(`/projects/${d.projectId}`);
  return { ok: true };
}

export async function runMonitorNow(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const monitor = await prisma.monitor.findUnique({
    where: { id },
    include: monitorAlertContext,
  });
  if (monitor) {
    await runCheck(monitor);
    if (monitor.projectId) revalidatePath(`/projects/${monitor.projectId}`);
  }
}

export async function toggleMonitor(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const monitor = await prisma.monitor.findUnique({ where: { id } });
  if (monitor) {
    await prisma.monitor.update({
      where: { id },
      data: { enabled: !monitor.enabled },
    });
    if (monitor.projectId) revalidatePath(`/projects/${monitor.projectId}`);
  }
}

export async function deleteMonitor(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const monitor = await prisma.monitor.findUnique({ where: { id } });
  await prisma.monitor.delete({ where: { id } });
  if (monitor?.projectId) revalidatePath(`/projects/${monitor.projectId}`);
}
