/**
 * Planificateur intégré : au démarrage du serveur, lance un tick toutes les 60 s.
 *  - exécute les sondes uptime dont l'intervalle est écoulé (lib/monitors)
 *  - toutes les ~3 min, vérifie les statuts de déploiement Railway (lib/railwayAlerts)
 *
 * Tourne uniquement dans le runtime Node.js. Désactivable avec ENABLE_SCHEDULER=false
 * (à faire si plusieurs instances tournent en parallèle → passer à un cron externe).
 */

const TICK_MS = 60_000;
const RAILWAY_EVERY_TICKS = 3;

declare global {
  var __devboardScheduler: NodeJS.Timeout | undefined;
}

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.ENABLE_SCHEDULER === "false") return;
  if (globalThis.__devboardScheduler) return; // évite le double-démarrage en dev (HMR)

  const { runDueChecks } = await import("./lib/monitors");
  const { checkRailwayDeployments } = await import("./lib/railwayAlerts");

  let n = 0;
  const tick = async () => {
    n++;
    try {
      const r = await runDueChecks();
      if (r.checked > 0) {
        console.log(
          `[scheduler] ${r.checked}/${r.total} sonde(s) vérifiée(s)` +
            (r.failed ? `, ${r.failed} en échec` : "")
        );
      }
    } catch (e) {
      console.error("[scheduler] sondes:", e instanceof Error ? e.message : e);
    }

    if (n % RAILWAY_EVERY_TICKS === 1) {
      try {
        const r = await checkRailwayDeployments();
        if (r.alerts > 0) console.log(`[scheduler] ${r.alerts} alerte(s) déploiement Railway`);
      } catch (e) {
        console.error("[scheduler] railway:", e instanceof Error ? e.message : e);
      }
    }
  };

  globalThis.__devboardScheduler = setInterval(tick, TICK_MS);
  setTimeout(tick, 5_000); // premier passage peu après le boot
  console.log(`[scheduler] démarré (tick ${TICK_MS / 1000}s)`);
}
