import { Line } from "@/components/line/Line";
import { CheckInn } from "@/components/sections/CheckInn";
import { Contact } from "@/components/sections/Contact";
import { EarlierProjects } from "@/components/sections/EarlierProjects";
import { Experience } from "@/components/sections/Experience";
import { FourPointO } from "@/components/sections/FourPointO";
import { Skills } from "@/components/sections/Skills";

export default function Home() {
  return (
    <>
      <Line />
      <main id="main">
        <div id="work">
          <FourPointO />
          <CheckInn />
        </div>
        <Experience />
        <EarlierProjects />
        <Skills />
      </main>
      <Contact />
    </>
  );
}
