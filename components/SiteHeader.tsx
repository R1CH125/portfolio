import Link from "next/link";
import { links } from "@/lib/links";

/** The header on every page except the home page, which opens with the line instead. */
export function SiteHeader() {
  return (
    <header className="wrap site-top">
      <Link className="site-name" href="/">Richard Pham</Link>
      <nav aria-label="Main">
        <Link href="/#work">Work</Link>
        <Link href="/#experience">Experience</Link>
        <Link href="/#skills">Skills</Link>
        <Link href="/#contact">Contact</Link>
        <a href={links.resume}>Resume</a>
      </nav>
    </header>
  );
}
