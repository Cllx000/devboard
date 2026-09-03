import { runDueChecks } from "@/lib/monitors";

export const dynamic = "force-dynamic";

/**
 * Endpoint appelé par un planificateur externe (cron Railway, GitHub Actions, cron-job.org…).
 * Protégé par le header  Authorization: Bearer <CRON_SECRET>.
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization");
    if (header !== `Bearer ${secret}`) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  try {
    const summary = await runDueChecks();
    return Response.json({ ok: true, ...summary, at: new Date().toISOString() });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "erreur" },
      { status: 500 }
    );
  }
}

export const GET = handle;
export const POST = handle;
