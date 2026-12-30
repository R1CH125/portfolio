import { links } from "@/lib/links";
import { ContactMail } from "./ContactMail";

export function Contact() {
  return (
    <footer id="contact" className="contact">
      <div className="wrap">
        <h2>Hiring software engineering interns for summer 2027?</h2>
        <ContactMail>
          <a className="cap" href={links.resume}>Resume</a><a className="cap" href={links.github}>GitHub</a><a className="cap" href={links.linkedin}>LinkedIn</a>
        </ContactMail>
      </div>
    </footer>
  );
}
