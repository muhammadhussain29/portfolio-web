import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { PROFILE } from "@/data/profile";
import { getAllPosts, getPost } from "@/lib/blog/posts";

export const alt = "Article by Muhammad Hussain";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await getAllPosts()).map((post) => ({ slug: post.slug }));
}

export default async function PostOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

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
            "radial-gradient(circle at 12% 8%, rgba(99,102,241,0.32), transparent 45%), radial-gradient(circle at 92% 90%, rgba(45,212,191,0.16), transparent 45%)",
          color: "#f5f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 26, color: "#8b93ff" }}>{post.category}</div>
          <div style={{ fontSize: 24, color: "#9b9ba3" }}>{`${post.readingMinutes} min read`}</div>
        </div>

        <div style={{ display: "flex", fontSize: 68, fontWeight: 700, letterSpacing: -2, lineHeight: 1.08, maxWidth: 1040 }}>
          {post.title}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              width: 56,
              height: 56,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              background: "#f5f5f4",
              color: "#08080a",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            MH
          </div>
          <div style={{ fontSize: 26, color: "#d4d4d8" }}>{PROFILE.name}</div>
        </div>
      </div>
    ),
    size,
  );
}
