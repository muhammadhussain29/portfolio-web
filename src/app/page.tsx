import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollAnimations } from "@/components/motion/ScrollAnimations";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Experience } from "@/components/sections/Experience";
import { FeaturedProjects } from "@/components/sections/FeaturedProjects";
import { Skills } from "@/components/sections/Skills";
import { Education } from "@/components/sections/Education";
import { Contact } from "@/components/sections/Contact";
import { InteractiveTeaser } from "@/components/sections/InteractiveTeaser";
import { PersonJsonLd } from "@/components/seo/PersonJsonLd";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <Hero />
        <About />
        <Experience />
        <FeaturedProjects />
        <Skills />
        <Education />
        <InteractiveTeaser />
        <Contact />
      </main>
      <Footer />
      <ScrollAnimations />
      <PersonJsonLd />
    </>
  );
}
