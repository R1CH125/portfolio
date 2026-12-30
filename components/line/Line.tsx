import { links } from "@/lib/links";
import { Letters } from "@/components/Letters";
import { LineToy } from "./LineToy";

/** The opening of the home page: who I am, and the line everything else on the page went down. */
export function Line() {
  return (
    <header className="line" id="top">
      <div className="line-in">
        <div className="line-intro">
          <h1 aria-label="Richard Pham"><Letters text="Richard Pham" /></h1>
          <p className="line-lead">Software engineering student at San José State, class of 2028, looking for a summer 2027 internship.</p>
          <p className="links">
            <a className="key" href={links.resume}>Resume</a>
            <a className="cap" href={links.github}>GitHub</a>
            <a className="cap" href={links.linkedin}>LinkedIn</a>
            <a className="cap" href={`mailto:${links.email}`}>Email</a>
          </p>
        </div>
        <nav className="line-nav" aria-label="Main">
          <a className="cap" href="#work">Work</a>
          <a className="cap" href="#experience">Experience</a>
          <a className="cap" href="#skills">Skills</a>
          <a className="cap" href="#contact">Contact</a>
        </nav>
        <LineToy />
      </div>
    </header>
  );
}
