import { prisma } from "@/lib/db";
import { getServiceDeploymentStates } from "@/lib/railway";
import { sendDeployAlert } from "@/lib/discord";

const BAD = ["FAILED", "CRASHED"];
const isBad = (s: string) => BAD.includes(s.toUpperCase());

/**
 * Compare le dernier déploiement de chaque service Railway à l'état connu.
 * Alerte Discord quand un service tombe en FAILED/CRASHED, ou revient au vert.
 */
export async function checkRailwayDeployments(): Promise<{ alerts: number }> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  let states;
  try {
    states = await getServiceDeploymentStates();
  } catch (e) {
    console.error("[railway-alerts] Railway injoignable:", e instanceof Error ? e.message : e);
    return { alerts: 0 };
  }

  const known = await prisma.railwayServiceState.findMany();
  const byId = new Map(known.map((k) => [k.serviceId, k]));
  let alerts = 0;

  for (const s of states) {
    const prev = byId.get(s.serviceId);

    // Rien de nouveau : même déploiement.
    if (prev && prev.lastDeployId === s.deploymentId && prev.lastStatus === s.status) {
      continue;
    }

    const wasBad = prev ? isBad(prev.lastStatus) : false;
    const nowBad = isBad(s.status);

    if (webhookUrl && prev && nowBad && !wasBad) {
      await sendDeployAlert({
        webhookUrl,
        projectName: s.projectName,
        serviceName: s.serviceName,
        status: s.status,
        ok: false,
      });
      alerts++;
    } else if (webhookUrl && prev && wasBad && !nowBad && s.status.toUpperCase() === "SUCCESS") {
      await sendDeployAlert({
        webhookUrl,
        projectName: s.projectName,
        serviceName: s.serviceName,
        status: s.status,
        ok: true,
      });
      alerts++;
    }

    await prisma.railwayServiceState.upsert({
      where: { serviceId: s.serviceId },
      create: {
        serviceId: s.serviceId,
        projectId: s.projectId,
        projectName: s.projectName,
        serviceName: s.serviceName,
        lastStatus: s.status,
        lastDeployId: s.deploymentId,
      },
      update: {
        projectName: s.projectName,
        serviceName: s.serviceName,
        lastStatus: s.status,
        lastDeployId: s.deploymentId,
      },
    });
  }

  return { alerts };
}
