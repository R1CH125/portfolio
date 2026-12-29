import Image from "next/image";
import Link from "next/link";
import { GradeSorter } from "@/components/grades/GradeSorter";
import { Letters } from "@/components/Letters";
import { SendToLine } from "@/components/SendToLine";
import { links } from "@/lib/links";
import desktop from "@/public/work/4pointo-desktop.webp";
import phone from "@/public/work/4pointo-phone.webp";

export function FourPointO() {
  return (
    <section id="4pointo" className="wrap fpo" aria-labelledby="fpo-name">
      <div className="fpo-top">
        <h2 id="fpo-name" aria-label="4pointO"><Letters text="4pointO" /></h2>
        <div>
          <p className="big">A desktop in the browser for SJSU students, with classes, grades, due dates and syllabi in one place.</p>
          <p>I&rsquo;m the project manager and a developer on a team of 7 student developers. It&rsquo;s live to try as a guest, ahead of its public launch.</p>
          <p className="links">
            <a className="key" href={links.fourPointO}>Open 4pointO</a>
            <Link className="cap" href="/work/4pointo">How 4pointO was built</Link>
            <a className="cap" href={links.fourPointOSource}>See the code</a>
          </p>
        </div>
      </div>

      <div className="fpo-shots">
        <div className="slab slab-tomato"><Image src={desktop} alt="4pointO on a laptop, showing the next class, assignments and calendar" sizes="(max-width: 760px) 92vw, 900px" /></div>
        <div className="slab slab-marigold"><Image src={phone} alt="4pointO on a phone, with a tab bar at the bottom" sizes="250px" /></div>
      </div>

      <div className="fpo-who">
        <div>
          <h3>What I did</h3>
          <p>I wrote the desktop shell, the installable app, the Canvas import, the reminders and the browser tests. I also plan the weekly sprints.</p>
        </div>
        <div>
          <h3>What teammates did</h3>
          <p>They built much of the rest, including the first widgets and the syllabus reader.</p>
        </div>
      </div>

      <div className="fpo-sorter">
        <h3>When a grade isn&rsquo;t clear, leave it out</h3>
        <p>Students can import grades from a picture of their Canvas page. My parser looks for a class name first, then for a grade. A line goes in the Kept tray only if it has both.</p>
        <GradeSorter />
        <p><SendToLine item="grades">Send its grade reader down the line</SendToLine></p>
      </div>
    </section>
  );
}
