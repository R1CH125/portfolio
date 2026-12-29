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
      summary="A desktop in the browser that keeps an SJSU student’s classes, grades and due dates in one place."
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
      <Stop station="plan" title="One semester, three places">
        <p>A semester is spread across Canvas, a syllabus PDF for every class, and a transcript. 4pointO brings them into widgets and apps on one screen, on a laptop or installed on a phone.</p>
        <p>I plan the sprints. By the end of December 2026 the team had merged 116 pull requests, and I wrote 76 of them: the desktop shell, the installable app, the Canvas import, the reminders, the browser tests and more. Teammates built much of the rest, including the first widgets and the syllabus reader.</p>
      </Stop>

      <Stop station="types" title="Leave out a grade that isn’t clear" id="grades">
        <p>Students can drop in a picture of their Canvas grades. The text is read on their own device, so the picture is never uploaded.</p>
        <p>Making sense of the text was harder than recognizing it. &ldquo;Total 93.2%&rdquo; looks like a course called TOTAL 93, &ldquo;Physics A&rdquo; ends in what looks like a grade, and the Canvas phone app puts the grade on the next line. So the parser looks for a class name first, and trusts a lone letter only in its own column or on its own line.</p>
        <p className="fpo-cost">The cost: text read from a picture loses its columns, so some real letter grades are skipped. I chose that because a student can add a missing class, but may never notice a wrong GPA.</p>
        <p><Link className="cap" href="/#4pointo">Try the grade sorter on the home page</Link></p>
      </Stop>

      <Stop station="ship" title="Open offline, but keep no grades">
        <p>An installed app should open without a connection, and the usual way is to save its pages on the device. These pages hold grades, and students share computers. So the app stores only its code, fonts, icons and one blank offline screen.</p>
        <p className="fpo-cost">The cost: with no connection, a student sees the offline screen and not their classes.</p>
        <figure className="fpo-phone">
          <div className="slab slab-marigold"><Image src={phone} alt="4pointO on a phone, with a tab bar at the bottom" sizes="224px" /></div>
          <figcaption className="note">On a phone, windows become sheets and a tab bar.</figcaption>
        </figure>
      </Stop>

      <Stop station="write" title="Let the database guard the reminders">
        <p>One switch turns on two messages: what&rsquo;s due tomorrow, at 7 PM, and what&rsquo;s due today, at 7 AM. Row-level security in Postgres lets each student read only their own reminder settings, even if a query in the app forgets to filter.</p>
      </Stop>

      <Stop station="browser" title="Check every change on two screens">
        <p>Every pull request runs lint, type checks, unit tests and more than 90 browser tests, on a laptop and a phone screen. One set scans each screen for accessibility problems. I wrote the browser tests and set up the checks.</p>
      </Stop>
    </CasePage>
  );
}
