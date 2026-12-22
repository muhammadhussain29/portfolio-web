import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import type { ProjectSummary } from "@/types";

interface ProjectLinksProps {
  project: ProjectSummary;
  size?: "sm" | "md" | "lg";
  /** Use "secondary" when a stronger primary action sits next to these links. */
  demoVariant?: "primary" | "secondary";
  className?: string;
}

/** Verified Live Demo / Source Code buttons. Renders nothing when none exist. */
export function ProjectLinks({ project, size = "sm", demoVariant = "primary", className }: ProjectLinksProps) {
  if (project.links.length === 0) return null;

  return (
    <div className={className}>
      {project.links.map((link) => (
        <ButtonLink
          key={link.href}
          href={link.href}
          external
          size={size}
          variant={link.kind === "demo" ? demoVariant : "secondary"}
          aria-label={`${link.label} — ${project.name} (opens in a new tab)`}
        >
          {link.kind === "source" ? <GitHubIcon className="size-3.5" /> : null}
          {link.label}
          {link.kind === "demo" ? (
            <ArrowUpRight
              aria-hidden
              className="size-4 transition-transform duration-300 group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5"
            />
          ) : null}
        </ButtonLink>
      ))}
    </div>
  );
}
