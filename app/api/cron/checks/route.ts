import { runDueChecks } from "@/lib/monitors";
import { checkRailwayDeployments } from "@/lib/railwayAlerts";
import { timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

/** Compare deux chaînes en temps constant (évite les attaques par mesure du temps de réponse). */
function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/**
 * Endpoint appelé par un planificateur externe (cron Railway, GitHub Actions, cron-job.org…).
 * Protégé par le header  Authorization: Bearer <CRON_SECRET>.
 * Sans CRON_SECRET configuré, l'endpoint refuse tout (fail closed).
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(header, `Bearer ${secret}`)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const [summary, railway] = await Promise.all([
      runDueChecks(),
      checkRailwayDeployments(),
    ]);
    return Response.json({
      ok: true,
      ...summary,
      railwayAlerts: railway.alerts,
      at: new Date().toISOString(),
    });
  } catch (e) {
    // Le détail reste dans les logs serveur, pas dans la réponse HTTP.
    console.error("[cron/checks]", e);
    return Response.json({ ok: false }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
