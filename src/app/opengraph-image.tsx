import { ImageResponse } from "next/og";
import { PROFILE } from "@/data/profile";
import { CORE_STACK } from "@/data/skills";

export const alt = `${PROFILE.name} — ${PROFILE.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
            "radial-gradient(circle at 20% 10%, rgba(99,102,241,0.35), transparent 45%), radial-gradient(circle at 85% 80%, rgba(45,212,191,0.18), transparent 45%)",
          color: "#f5f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "#f5f5f4",
              color: "#08080a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            MH
          </div>
          <div style={{ fontSize: 26, color: "#9b9ba3" }}>
            {`${PROFILE.currentTitle} · ${PROFILE.currentCompany}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>{PROFILE.name}</div>
          <div style={{ fontSize: 60, color: "#8b93ff", fontStyle: "italic", lineHeight: 1.1 }}>{`${PROFILE.role}.`}</div>
          <div style={{ fontSize: 30, color: "#d4d4d8", marginTop: 16, maxWidth: 900 }}>
            Secure, scalable frontends for enterprise products.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {CORE_STACK.map((tech) => (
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
