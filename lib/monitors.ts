import { prisma } from "@/lib/db";
import { sendMonitorAlert } from "@/lib/discord";

const TIMEOUT_MS = 15_000;

export interface CheckResult {
  ok: boolean;
  statusCode: number | null;
  responseMs: number;
  error: string | null;
}

interface CheckInput {
  id: string;
  url: string;
  method: string;
  expectedStatus: number;
  name: string;
  lastStatus: string | null;
  project?: { name: string; discordWebhookUrl: string | null } | null;
}

/** Exécute une sonde : requête HTTP, mesure, écriture en base, alerte si changement d'état. */
export async function runCheck(monitor: CheckInput): Promise<CheckResult> {
  const start = Date.now();
  let ok = false;
  let statusCode: number | null = null;
  let error: string | null = null;

  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(monitor.url, {
      method: monitor.method || "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "DevBoard-Monitor/1.0" },
      cache: "no-store",
    });
    clearTimeout(t);
    statusCode = res.status;
    ok =
      res.status === monitor.expectedStatus ||
      (monitor.expectedStatus === 200 && res.ok);
  } catch (e) {
    error =
      e instanceof Error
        ? e.name === "AbortError"
          ? `timeout (> ${TIMEOUT_MS / 1000}s)`
          : e.message
        : "requête échouée";
  }

  const responseMs = Date.now() - start;
  const newStatus = ok ? "up" : "down";

  await prisma.$transaction([
    prisma.monitorCheck.create({
      data: { monitorId: monitor.id, ok, statusCode, responseMs, error },
    }),
    prisma.monitor.update({
      where: { id: monitor.id },
      data: { lastStatus: newStatus, lastCheckedAt: new Date(), lastResponseMs: responseMs },
    }),
  ]);

  // Alerte uniquement sur un changement d'état (anti-spam).
  // Premier check : on n'alerte que s'il est déjà KO.
  const changed =
    monitor.lastStatus === null ? !ok : monitor.lastStatus !== newStatus;

  if (changed) {
    const webhookUrl =
      monitor.project?.discordWebhookUrl || process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl) {
      await sendMonitorAlert({
        webhookUrl,
        monitorName: monitor.name,
        projectName: monitor.project?.name ?? null,
        url: monitor.url,
        ok,
        statusCode,
        error,
        responseMs,
      });
    }
  }

  return { ok, statusCode, responseMs, error };
}

const withAlertContext = {
  project: { select: { name: true, discordWebhookUrl: true } },
} as const;

/** Lance toutes les sondes actives dont l'intervalle est écoulé. */
export async function runDueChecks() {
  const monitors = await prisma.monitor.findMany({
    where: { enabled: true },
    include: withAlertContext,
  });
  const now = Date.now();
  const due = monitors.filter(
    (m) =>
      !m.lastCheckedAt ||
      now - m.lastCheckedAt.getTime() >= m.intervalSeconds * 1000
  );

  const results = await Promise.allSettled(due.map((m) => runCheck(m)));
  const failed = results.filter((r) => r.status === "rejected").length;

  return { total: monitors.length, checked: due.length, failed };
}
