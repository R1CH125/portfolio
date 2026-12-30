import Image from "next/image";
import Link from "next/link";
import { GradeSorter } from "@/components/grades/GradeSorter";
import { Letters } from "@/components/Letters";
import { Built } from "@/components/Built";
import { links } from "@/lib/links";
import desktop from "@/public/work/4pointo-desktop.webp";
import phone from "@/public/work/4pointo-phone.webp";

export function FourPointO() {
  return (
    <section id="4pointo" className="wrap fpo" aria-labelledby="fpo-name">
      <div className="head">
        <h2 id="fpo-name" aria-label="4pointO"><Letters text="4pointO" /></h2>
        <p className="big">Classes, grades and due dates on one screen, for SJSU students.</p>
        <p>Project manager and developer, with 6 teammates</p>
        <p className="links">
          <a className="key" href={links.fourPointO}>Open 4pointO</a>
          <Link className="cap" href="/work/4pointo">How it was built</Link>
          <a className="cap" href={links.fourPointOSource}>Code</a>
        </p>
      </div>

      <div className="fpo-shots">
        <div className="slab slab-tomato"><Image src={desktop} alt="4pointO on a laptop, showing the next class, assignments and calendar" sizes="(max-width: 760px) 92vw, 900px" /></div>
        <div className="slab slab-marigold"><Image src={phone} alt="4pointO on a phone, with a tab bar at the bottom" sizes="250px" /></div>
      </div>

      <Built items={["Desktop shell", "Installable app", "Canvas import", "Reminders", "Browser tests"]} />

      <div className="fpo-sorter" id="grades-toy">
        <h3>When a grade isn&rsquo;t clear, leave it out</h3>
        <p>My parser reads grades from a photo of a Canvas page. Try to fool this small copy of it.</p>
        <GradeSorter />
      </div>
    </section>
  );
}
