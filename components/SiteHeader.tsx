import Link from "next/link";
import { links } from "@/lib/links";

/** The header on every page except the home page, which opens with the line instead. */
export function SiteHeader() {
  return (
    <header className="wrap site-top">
      <Link className="cap site-name" href="/">Richard Pham</Link>
      <nav aria-label="Main">
        <Link className="cap" href="/#work">Work</Link>
        <Link className="cap" href="/#experience">Experience</Link>
        <Link className="cap" href="/#skills">Skills</Link>
        <Link className="cap" href="/#contact">Contact</Link>
        <a className="cap" href={links.resume}>Resume</a>
      </nav>
    </header>
  );
}
