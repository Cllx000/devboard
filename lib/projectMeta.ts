import type { ProjectKind, ProjectStatus } from "@prisma/client";

export const KIND_LABELS: Record<ProjectKind, string> = {
  discord_bot: "Bot Discord",
  web_app: "Application web",
  api: "API",
  game_server: "Serveur de jeu",
  static_site: "Site statique",
  service: "Service",
  other: "Autre",
};

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: "Idée",
  building: "En cours",
  live: "En ligne",
  paused: "En pause",
  archived: "Archivé",
};

export const STATUS_COLORS: Record<ProjectStatus, { text: string; dot: string }> = {
  idea: { text: "#a1a1aa", dot: "#71717a" },
  building: { text: "#fbbf24", dot: "#f59e0b" },
  live: { text: "#34d399", dot: "#10b981" },
  paused: { text: "#a78bfa", dot: "#8b5cf6" },
  archived: { text: "#52525b", dot: "#3f3f46" },
};

export const KIND_OPTIONS = Object.keys(KIND_LABELS) as ProjectKind[];
export const STATUS_OPTIONS = Object.keys(STATUS_LABELS) as ProjectStatus[];
