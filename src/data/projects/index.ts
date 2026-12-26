import type { Project, ProjectCategory, ProjectSummary } from "@/types";
import { attendanceManagementSystem } from "./attendance-management-system";
import { chronotrack } from "./chronotrack";
import { fashionvista } from "./fashionvista";
import { fitsync } from "./fitsync";
import { gameSwap } from "./game-swap";
import { nexusLoadBalancer } from "./nexus-load-balancer";
import { notesApp } from "./notes-app";
import { solanaLanding } from "./solana-landing";
import { studentManagementSystem } from "./student-management-system";
import { techSociety } from "./tech-society";
import { weatherwise } from "./weatherwise";
import { weThinkElastic } from "./we-think-elastic";

/**
 * Every project documented in the projects README — the single source of
 * truth for the landing page, /projects and /projects/[slug].
 * Order: featured work first, then by depth of engineering.
 */
export const PROJECTS: Project[] = [
  nexusLoadBalancer,
  gameSwap,
  chronotrack,
  solanaLanding,
  weThinkElastic,
  weatherwise,
  techSociety,
  fitsync,
  fashionvista,
  notesApp,
  studentManagementSystem,
  attendanceManagementSystem,
];

export const TOTAL_PROJECT_COUNT = PROJECTS.length;

/** Strips the case-study body for card/list usage in client components. */
export function toSummary(project: Project): ProjectSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { caseStudy, ...summary } = project;
  return summary;
}

/** Landing-page selection, ordered by the `featured` position. */
export const FEATURED_PROJECTS: Project[] = PROJECTS.filter((p) => p.featured !== undefined).sort(
  (a, b) => (a.featured ?? 0) - (b.featured ?? 0),
);

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  "Full-Stack",
  "Frontend & Motion",
  "Web Apps",
  "E-Commerce UI",
  "Academic Systems",
];

export function getProject(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}

export function getCategoryCounts(): Record<ProjectCategory, number> {
  const counts = Object.fromEntries(PROJECT_CATEGORIES.map((c) => [c, 0])) as Record<ProjectCategory, number>;
  for (const project of PROJECTS) counts[project.group] += 1;
  return counts;
}

/** Most frequently used technologies across all projects (stable order). */
export function getTopTechnologies(limit = 10): string[] {
  const counts = new Map<string, number>();
  for (const project of PROJECTS) {
    for (const tech of project.technologies) counts.set(tech, (counts.get(tech) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tech]) => tech);
}

/**
 * Deterministic related projects: same category first, then most shared
 * technologies, ties broken by archive order.
 */
export function getRelatedProjects(slug: string, limit = 3): Project[] {
  const current = getProject(slug);
  if (!current) return [];
  const techs = new Set(current.technologies);

  return PROJECTS.map((project, index) => ({
    project,
    index,
    score:
      (project.group === current.group ? 10 : 0) +
      project.technologies.filter((tech) => techs.has(tech)).length,
  }))
    .filter(({ project }) => project.slug !== current.slug)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ project }) => project);
}

/** Previous / next project in archive order (wrapping). */
export function getAdjacentProjects(slug: string): { previous: Project; next: Project } | null {
  const index = PROJECTS.findIndex((project) => project.slug === slug);
  if (index === -1) return null;
  const total = PROJECTS.length;
  return {
    previous: PROJECTS[(index - 1 + total) % total],
    next: PROJECTS[(index + 1) % total],
  };
}
