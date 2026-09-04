interface AlertInput {
  webhookUrl: string;
  monitorName: string;
  projectName?: string | null;
  url: string;
  ok: boolean;
  statusCode: number | null;
  error: string | null;
  responseMs: number;
}

/**
 * Envoie une alerte Discord via webhook. Best-effort : n'échoue jamais bruyamment.
 */
export async function sendMonitorAlert(a: AlertInput): Promise<void> {
  const title = a.ok
    ? `✅ ${a.monitorName} est rétablie`
    : `🔴 ${a.monitorName} est KO`;

  const fields: { name: string; value: string; inline?: boolean }[] = [
    { name: "URL", value: a.url },
  ];
  if (a.projectName) fields.push({ name: "Projet", value: a.projectName, inline: true });
  if (a.statusCode != null) fields.push({ name: "HTTP", value: String(a.statusCode), inline: true });
  fields.push({ name: "Latence", value: `${a.responseMs} ms`, inline: true });
  if (!a.ok && a.error) fields.push({ name: "Erreur", value: a.error.slice(0, 500) });

  await postWebhook(a.webhookUrl, {
    title,
    color: a.ok ? 0x2ecc71 : 0xe74c3c,
    fields,
  });
}

interface DeployAlertInput {
  webhookUrl: string;
  projectName: string;
  serviceName: string;
  status: string;
  ok: boolean; // true = revenu au vert, false = échec
}

export async function sendDeployAlert(a: DeployAlertInput): Promise<void> {
  await postWebhook(a.webhookUrl, {
    title: a.ok
      ? `✅ ${a.serviceName} : déploiement rétabli`
      : `🛑 ${a.serviceName} : déploiement ${a.status}`,
    color: a.ok ? 0x2ecc71 : 0xe74c3c,
    fields: [
      { name: "Projet Railway", value: a.projectName, inline: true },
      { name: "Statut", value: a.status, inline: true },
    ],
  });
}

interface Embed {
  title: string;
  color: number;
  fields: { name: string; value: string; inline?: boolean }[];
}

async function postWebhook(webhookUrl: string, embed: Embed): Promise<void> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 8000);
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        username: "DevBoard",
        embeds: [{ ...embed, timestamp: new Date().toISOString() }],
      }),
    });
    clearTimeout(t);
  } catch (e) {
    console.error("[discord] alerte non envoyée:", e instanceof Error ? e.message : e);
  }
}
