import "server-only";
import { ENJOYS, FOCUS_AREAS } from "@/data/about";
import { EXPERIENCE } from "@/data/experience";
import { EDUCATION, PROFILE, SOCIAL_LINKS } from "@/data/profile";
import { PROJECTS } from "@/data/projects";
import { SERVICES, SERVICES_PRICING } from "@/data/services";
import { SKILL_CATEGORIES } from "@/data/skills";
import { AVAILABILITY } from "@/data/availability";
import { getAllPosts } from "@/lib/blog/posts";
import type { KnowledgeBase } from "./types";

/**
 * Builds the assistant's knowledge from the same data files the rest of the
 * site renders, so answers can never drift from the pages. Runs on the
 * server and is fetched by the browser when the chat is first opened.
 * The phone number is not part of any data file and never enters here.
 */
export async function buildKnowledgeBase(): Promise<KnowledgeBase> {
  const posts = await getAllPosts();

  return {
    profile: {
      name: PROFILE.name,
      fullName: PROFILE.fullName,
      role: PROFILE.role,
      currentTitle: PROFILE.currentTitle,
      currentCompany: PROFILE.currentCompany,
      location: PROFILE.location,
      relocation: PROFILE.relocation,
      email: PROFILE.email,
    },
    about: { focus: FOCUS_AREAS, enjoys: ENJOYS },
    availability: {
      headline: AVAILABILITY.headline,
      detail: AVAILABILITY.detail,
      timezone: AVAILABILITY.timezone,
    },
    social: SOCIAL_LINKS.filter((link) => link.platform !== "email").map((link) => ({
      label: link.label,
      href: link.href,
    })),
    resume: { label: "Resume (PDF)", href: PROFILE.resumePath },
    pricing: { label: SERVICES_PRICING.label, note: SERVICES_PRICING.note },
    projects: PROJECTS.map((project) => ({
      slug: project.slug,
      name: project.name,
      title: project.title,
      category: project.category,
      group: project.group,
      status: project.status,
      ...(project.statusNote ? { statusNote: project.statusNote } : {}),
      ...(project.linkNote ? { linkNote: project.linkNote } : {}),
      tagline: project.tagline,
      role: project.role,
      featured: project.featured !== undefined,
      technologies: [...new Set([...project.technologies, ...project.stack])],
      tags: project.tags,
      links: project.links.map((link) => ({ label: link.label, href: link.href, kind: link.kind })),
      problem: project.caseStudy.problem,
      features: project.caseStudy.features,
      architecture: project.caseStudy.architecture,
      challenges: project.caseStudy.challenges,
      details: [
        ...project.caseStudy.implementation,
        ...project.caseStudy.contributions,
        ...project.caseStudy.architecture,
        ...project.caseStudy.achievements,
      ],
    })),
    experience: EXPERIENCE.map((item) => ({
      company: item.company,
      location: item.location,
      period: item.period,
      roles: item.roles.map((role) => ({
        title: role.title,
        ...(role.employmentType ? { employmentType: role.employmentType } : {}),
        start: role.start,
        end: role.end,
        current: Boolean(role.current),
      })),
      ...(item.roles[0]?.summary ? { summary: item.roles[0].summary } : {}),
      responsibilities: item.roles[0]?.responsibilities ?? [],
      highlights: item.highlights,
      technologies: item.technologies,
    })),
    skills: SKILL_CATEGORIES.map((category) => ({ title: category.title, skills: category.skills })),
    education: {
      institution: EDUCATION.institution,
      campus: EDUCATION.campus,
      degree: EDUCATION.degree,
      period: EDUCATION.period,
      status: EDUCATION.status,
      cgpa: EDUCATION.cgpa,
      fyp: EDUCATION.finalYearProject,
      certifications: EDUCATION.certifications,
    },
    services: SERVICES.map((service) => ({
      slug: service.slug,
      title: service.shortTitle,
      summary: service.summary,
      technologies: service.technologies,
    })),
    posts: posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      publishedAt: post.publishedAt,
      category: post.category,
      tags: post.tags,
    })),
  };
}
