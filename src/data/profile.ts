import type { Education, Profile, SocialLink } from "@/types";

/**
 * Sources: Muhammad_Hussain_Resume.pdf (CV) and Profile.pdf (LinkedIn export).
 * Where the two disagree, the newer LinkedIn export is used for roles/dates.
 */
export const PROFILE: Profile = {
  name: "Muhammad Hussain",
  fullName: "Muhammad Hussain Mughal",
  role: "Software Developer",
  currentTitle: "Junior Software Engineer",
  currentCompany: "Intrapreneur",
  location: "Hyderabad, Sindh, Pakistan",
  relocation: "Open to relocate",
  email: "hussainmughal29@gmail.com",
  resumePath: "/Muhammad_Hussain_Resume.pdf",
  resumeFileName: "Muhammad_Hussain_Resume.pdf",
};

export const SOCIAL_LINKS: SocialLink[] = [
  {
    platform: "linkedin",
    label: "LinkedIn",
    handle: "muhammad-hussain-mughal",
    href: "https://www.linkedin.com/in/muhammad-hussain-mughal-213069248",
  },
  {
    platform: "github",
    label: "GitHub",
    handle: "muhammadhussain29",
    href: "https://github.com/muhammadhussain29",
  },
  {
    platform: "email",
    label: "Email",
    handle: PROFILE.email,
    href: `mailto:${PROFILE.email}`,
  },
];

export const EDUCATION: Education = {
  institution: "National University of Modern Languages",
  shortName: "NUML",
  campus: "Hyderabad",
  degree: "Bachelor of Science in Computer Science (BSCS)",
  period: "Feb 2022 — Jan 2026",
  status: "Completed",
  cgpa: "3.85",
  finalYearProject: {
    title: "Hybrid AI-based Credit Card Fraud Detection",
    description:
      "A fraud detection model combining machine learning with rule-based logic, achieving 98% fraud detection accuracy with minimal false positives.",
  },
  certifications: ["Introduction to Programming Using Python", "Python Seekho Challenge"],
};
