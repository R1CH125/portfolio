import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CasePage, Stop } from "@/components/CasePage";
import { links } from "@/lib/links";
import desktop from "@/public/work/4pointo-desktop.webp";
import phone from "@/public/work/4pointo-phone.webp";

export const metadata: Metadata = {
  title: "How 4pointO was built",
  description: "How a team of 7 student developers built a browser desktop for SJSU students, and the parts I wrote.",
};

export default function FourPointOPage() {
  return (
    <CasePage
      title="4pointO"
      summary="Classes, grades and due dates on one screen, for SJSU students."
      facts={[
        ["My role", "Project manager and developer"],
        ["Team", "7 student developers in SJSU’s Applied Software Engineering Club"],
        ["When", "August 2026 to now"],
        ["Status", "Live to try as a guest, ahead of its public launch"],
        ["Built with", "Next.js 16, React 19, TypeScript, Supabase, PostgreSQL, Tailwind 4, Vitest, Playwright, Vercel"],
      ]}
      actions={<><a className="key" href={links.fourPointO}>Open 4pointO</a><a className="cap" href={links.fourPointOSource}>See the code</a></>}
      image={desktop}
      imageAlt="4pointO on a laptop, showing the next class, assignments and calendar"
      slab="tomato"
      next={{ href: "/work/checkinn", name: "CheckInn" }}
    >
      <Stop station="plan" title="One semester, one screen">
        <p>A semester is spread across Canvas, a syllabus for every class, and a transcript. 4pointO puts it all in one place.</p>
        <p>I plan the sprints, and wrote 76 of our first 116 merged pull requests. Teammates built much of the rest, including the first widgets and the syllabus reader.</p>
      </Stop>

      <Stop station="types" title="Leave out a grade that isn’t clear" id="grades">
        <p>Students can import grades from a picture, which never leaves their device. The hard part is reading it: &ldquo;Total 93.2%&rdquo; looks like a class, and &ldquo;Physics A&rdquo; looks like a grade.</p>
        <p className="fpo-cost">So the parser skips anything unclear. A student can add a missing class, but may never notice a wrong GPA.</p>
        <p><Link className="cap" href="/#grades-toy">Try the grade sorter</Link></p>
      </Stop>

      <Stop station="ship" title="Open offline, but keep no grades">
        <p>Students share computers, so the installed app saves no grades on the device. The cost is that without a connection, they see an offline screen.</p>
        <figure className="fpo-phone">
          <div className="slab slab-marigold"><Image src={phone} alt="4pointO on a phone, with a tab bar at the bottom" sizes="224px" /></div>
        </figure>
      </Stop>

      <Stop station="write" title="Let the database guard the reminders">
        <p>Row-level security in Postgres lets each student read only their own reminder settings, even if a query in the app forgets to filter.</p>
      </Stop>

      <Stop station="browser" title="Check every change on two screens">
        <p>Every pull request runs more than 90 browser tests, on a laptop and a phone screen. I wrote them and set up the checks.</p>
      </Stop>
    </CasePage>
  );
}
