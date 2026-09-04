"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { redeployService } from "@/lib/railway";

export type RedeployState = { ok?: boolean; error?: string };

export async function redeployAction(
  _prev: RedeployState,
  formData: FormData
): Promise<RedeployState> {
  const session = await auth();
  if (!session?.user) return { error: "Non autorisé" };

  const environmentId = String(formData.get("environmentId"));
  const serviceId = String(formData.get("serviceId"));
  const projectId = String(formData.get("projectId"));

  if (!environmentId || !serviceId) return { error: "Paramètres manquants" };

  try {
    await redeployService(environmentId, serviceId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Échec du redéploiement" };
  }

  revalidatePath(`/dashboard/${projectId}`);
  return { ok: true };
}
