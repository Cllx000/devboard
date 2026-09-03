/**
 * Planificateur intégré : au démarrage du serveur, lance un tick toutes les 60 s
 * qui exécute les sondes dont l'intervalle est écoulé (voir lib/monitors.ts).
 *
 * - Tourne uniquement dans le runtime Node.js (pas Edge).
 * - Désactivable avec  ENABLE_SCHEDULER=false  (utile si un jour plusieurs
 *   instances tournent en parallèle → passer alors par un vrai cron externe).
 */

const TICK_MS = 60_000;

declare global {
  var __devboardScheduler: NodeJS.Timeout | undefined;
}

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.ENABLE_SCHEDULER === "false") return;
  if (globalThis.__devboardScheduler) return; // évite le double-démarrage en dev (HMR)

  const { runDueChecks } = await import("./lib/monitors");

  const tick = async () => {
    try {
      const r = await runDueChecks();
      if (r.checked > 0) {
        console.log(
          `[scheduler] ${r.checked}/${r.total} sonde(s) vérifiée(s)` +
            (r.failed ? `, ${r.failed} en échec` : "")
        );
      }
    } catch (e) {
      console.error("[scheduler] tick échoué:", e instanceof Error ? e.message : e);
    }
  };

  globalThis.__devboardScheduler = setInterval(tick, TICK_MS);
  // premier passage peu après le boot
  setTimeout(tick, 5_000);
  console.log(`[scheduler] démarré (tick ${TICK_MS / 1000}s)`);
}
