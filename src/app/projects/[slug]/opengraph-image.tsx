import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { PROJECTS, getProject } from "@/data/projects";
import { PROFILE } from "@/data/profile";

export const alt = "Project case study by Muhammad Hussain";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export default async function ProjectOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const { name, title } = project;
  const stack = project.stack.slice(0, 5);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#08080a",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, rgba(99,102,241,0.35), transparent 45%), radial-gradient(circle at 90% 85%, rgba(45,212,191,0.18), transparent 45%)",
          color: "#f5f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 24, color: "#8b93ff", letterSpacing: 4, textTransform: "uppercase" }}>
            {`Case study · ${project.group}`}
          </div>
          <div style={{ fontSize: 24, color: "#9b9ba3" }}>{PROFILE.name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>{name}</div>
          <div style={{ fontSize: 40, color: "#d4d4d8", lineHeight: 1.2, maxWidth: 1000 }}>{title}</div>
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          {stack.map((tech) => (
            <div
              key={tech}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 999,
                border: "1px solid #2e2e35",
                fontSize: 22,
                color: "#d4d4d8",
              }}
            >
              {tech}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
