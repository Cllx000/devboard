"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { redeployDeployment, restartDeployment } from "@/lib/railway";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

export async function redeployAction(formData: FormData) {
  await requireUser();
  const deploymentId = String(formData.get("deploymentId"));
  const projectId = String(formData.get("projectId"));
  await redeployDeployment(deploymentId);
  revalidatePath(`/dashboard/${projectId}`);
}

export async function restartAction(formData: FormData) {
  await requireUser();
  const deploymentId = String(formData.get("deploymentId"));
  const projectId = String(formData.get("projectId"));
  await restartDeployment(deploymentId);
  revalidatePath(`/dashboard/${projectId}`);
}
