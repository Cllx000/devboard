const RAILWAY_API_URL = "https://backboard.railway.com/graphql/v2";

/** Workspace Railway dont on liste les projets (Railway range les projets par workspace). */
const WORKSPACE_ID = process.env.RAILWAY_WORKSPACE_ID ?? null;

async function railwayRequest<T>(
  query: string,
  variables: Record<string, unknown> | undefined,
  cache: RequestInit["cache"] | { revalidate: number }
): Promise<T> {
  const res = await fetch(RAILWAY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.RAILWAY_API_TOKEN}`,
    },
    body: JSON.stringify({ query, variables }),
    ...(typeof cache === "object" ? { next: cache } : { cache }),
  });

  if (!res.ok) throw new Error(`Railway API error: ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

function railwayQuery<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  return railwayRequest<T>(query, variables, { revalidate: 30 });
}

function railwayMutate<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  return railwayRequest<T>(query, variables, "no-store");
}

export interface RailwayService {
  id: string;
  name: string;
}

export interface RailwayDeployment {
  id: string;
  status: string;
  createdAt: string;
  url: string | null;
  serviceId?: string;
  canRedeploy?: boolean;
  meta: {
    commitMessage?: string;
    commitHash?: string;
    branch?: string;
  };
}

export interface RailwayLog {
  message: string;
  severity: string;
  timestamp: string;
}

export interface RailwayProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  environments?: {
    edges: { node: { id: string; name: string } }[];
  };
  services: {
    edges: { node: RailwayService }[];
  };
  deployments: {
    edges: { node: RailwayDeployment }[];
  };
}

export async function getProjects(): Promise<RailwayProject[]> {
  const data = await railwayQuery<{ projects: { edges: { node: RailwayProject }[] } }>(`
    query($w: String) {
      projects(workspaceId: $w) {
        edges {
          node {
            id
            name
            createdAt
            updatedAt
            services {
              edges {
                node {
                  id
                  name
                }
              }
            }
            deployments(first: 1) {
              edges {
                node {
                  id
                  status
                  createdAt
                  url
                  meta
                }
              }
            }
          }
        }
      }
    }
  `, { w: WORKSPACE_ID });
  return data.projects.edges.map((e) => e.node);
}

export async function getProject(id: string): Promise<RailwayProject> {
  const data = await railwayQuery<{ project: RailwayProject }>(`
    query($id: String!) {
      project(id: $id) {
        id
        name
        createdAt
        updatedAt
        environments {
          edges { node { id name } }
        }
        services {
          edges {
            node {
              id
              name
            }
          }
        }
        deployments(first: 25) {
          edges {
            node {
              id
              status
              createdAt
              url
              serviceId
              canRedeploy
              meta
            }
          }
        }
      }
    }
  `, { id });
  return data.project;
}

export interface ServiceDeployState {
  serviceId: string;
  serviceName: string;
  projectId: string;
  projectName: string;
  deploymentId: string;
  status: string;
  createdAt: string;
}

/** Dernier déploiement de chaque service, tous projets confondus. */
export async function getServiceDeploymentStates(): Promise<ServiceDeployState[]> {
  const data = await railwayRequest<{
    projects: {
      edges: {
        node: {
          id: string;
          name: string;
          services: { edges: { node: { id: string; name: string } }[] };
          deployments: {
            edges: {
              node: { id: string; status: string; createdAt: string; serviceId: string | null };
            }[];
          };
        };
      }[];
    };
  }>(
    `query($w: String) {
      projects(workspaceId: $w) {
        edges { node {
          id
          name
          services { edges { node { id name } } }
          deployments(first: 30) { edges { node { id status createdAt serviceId } } }
        } }
      }
    }`,
    { w: WORKSPACE_ID },
    "no-store"
  );

  const out: ServiceDeployState[] = [];
  for (const { node: p } of data.projects.edges) {
    for (const { node: s } of p.services.edges) {
      const last = p.deployments.edges.find((e) => e.node.serviceId === s.id)?.node;
      if (!last) continue;
      out.push({
        serviceId: s.id,
        serviceName: s.name,
        projectId: p.id,
        projectName: p.name,
        deploymentId: last.id,
        status: last.status,
        createdAt: last.createdAt,
      });
    }
  }
  return out;
}

/** Redéploie un service (comme le bouton "Redeploy" de Railway) — sans coupure. */
export async function redeployService(
  environmentId: string,
  serviceId: string
): Promise<void> {
  await railwayMutate(
    `mutation($e: String!, $s: String!) {
      serviceInstanceRedeploy(environmentId: $e, serviceId: $s)
    }`,
    { e: environmentId, s: serviceId }
  );
}

export async function getDeploymentLogs(
  deploymentId: string,
  limit = 200
): Promise<RailwayLog[]> {
  const data = await railwayRequest<{ deploymentLogs: RailwayLog[] }>(
    `query($id: String!, $limit: Int!) {
      deploymentLogs(deploymentId: $id, limit: $limit) { message severity timestamp }
    }`,
    { id: deploymentId, limit },
    "no-store"
  );
  return data.deploymentLogs ?? [];
}

export async function getBuildLogs(
  deploymentId: string,
  limit = 200
): Promise<RailwayLog[]> {
  const data = await railwayRequest<{ buildLogs: RailwayLog[] }>(
    `query($id: String!, $limit: Int!) {
      buildLogs(deploymentId: $id, limit: $limit) { message severity timestamp }
    }`,
    { id: deploymentId, limit },
    "no-store"
  );
  return data.buildLogs ?? [];
}

/**
 * Estimation d'usage Railway pour le mois en cours (par projet).
 * Railway renvoie des estimations d'usage, pas un coût en $ — pour le montant réel,
 * lien vers la page de facturation Railway.
 */
export interface RailwayUsage {
  cpuHours: number;
  memGbHours: number;
  egressGb: number;
  diskGbHours: number;
}

export async function getProjectUsage(projectId: string): Promise<RailwayUsage> {
  const data = await railwayRequest<{
    estimatedUsage: { measurement: string; estimatedValue: number }[];
  }>(
    `query($p: String!, $m: [MetricMeasurement!]!) {
      estimatedUsage(projectId: $p, measurements: $m) { measurement estimatedValue }
    }`,
    {
      p: projectId,
      m: ["CPU_USAGE", "MEMORY_USAGE_GB", "NETWORK_TX_GB", "DISK_USAGE_GB"],
    },
    "no-store"
  );

  const v = (name: string) =>
    data.estimatedUsage.find((u) => u.measurement === name)?.estimatedValue ?? 0;

  return {
    cpuHours: v("CPU_USAGE"),
    memGbHours: v("MEMORY_USAGE_GB"),
    egressGb: v("NETWORK_TX_GB"),
    diskGbHours: v("DISK_USAGE_GB"),
  };
}

export interface FlatDeployment {
  id: string;
  status: string;
  createdAt: string;
  url: string | null;
  staticUrl: string | null;
  projectId: string;
  projectName: string;
  serviceName: string | null;
  environmentName: string | null;
  commitMessage: string | null;
  branch: string | null;
}

/**
 * Tous les déploiements récents, tous projets confondus, du plus récent au plus ancien.
 * @param perProject nombre de déploiements récupérés par projet (défaut 15)
 */
export async function getRecentDeployments(perProject = 15): Promise<FlatDeployment[]> {
  const data = await railwayQuery<{
    projects: {
      edges: {
        node: {
          id: string;
          name: string;
          deployments: {
            edges: {
              node: {
                id: string;
                status: string;
                createdAt: string;
                url: string | null;
                staticUrl: string | null;
                meta: RailwayDeployment["meta"] | null;
                service: { name: string } | null;
                environment: { name: string } | null;
              };
            }[];
          };
        };
      }[];
    };
  }>(
    `
    query($perProject: Int!, $w: String) {
      projects(workspaceId: $w) {
        edges {
          node {
            id
            name
            deployments(first: $perProject) {
              edges {
                node {
                  id
                  status
                  createdAt
                  url
                  staticUrl
                  meta
                  service { name }
                  environment { name }
                }
              }
            }
          }
        }
      }
    }
  `,
    { perProject, w: WORKSPACE_ID }
  );

  const flat: FlatDeployment[] = data.projects.edges.flatMap((p) =>
    p.node.deployments.edges.map(({ node: d }) => ({
      id: d.id,
      status: d.status,
      createdAt: d.createdAt,
      url: d.url,
      staticUrl: d.staticUrl,
      projectId: p.node.id,
      projectName: p.node.name,
      serviceName: d.service?.name ?? null,
      environmentName: d.environment?.name ?? null,
      commitMessage: d.meta?.commitMessage ?? null,
      branch: d.meta?.branch ?? null,
    }))
  );

  return flat.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function statusColor(status: string) {
  switch (status?.toUpperCase()) {
    case "SUCCESS": return { bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", dot: "bg-emerald-400" };
    case "BUILDING":
    case "DEPLOYING": return { bg: "bg-amber-500/10 text-amber-400 border-amber-500/20", dot: "bg-amber-400" };
    case "FAILED":
    case "CRASHED": return { bg: "bg-red-500/10 text-red-400 border-red-500/20", dot: "bg-red-400" };
    default: return { bg: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20", dot: "bg-zinc-400" };
  }
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `il y a ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours}h`;
  return `il y a ${Math.floor(hours / 24)}j`;
}
