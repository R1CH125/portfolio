import { links } from "@/lib/links";
import { ContactMail } from "./ContactMail";

export function Contact() {
  return (
    <footer id="contact" className="contact">
      <div className="wrap">
        <h2>Hiring software engineering interns for summer 2027?</h2>
        <p className="contact-text">Email is the fastest way to reach me. I can walk you through how 4pointO and CheckInn were built, and the choices behind them.</p>
        <ContactMail />
        <p className="links"><a className="cap" href={links.resume}>Resume (PDF)</a><a className="cap" href={links.github}>GitHub</a><a className="cap" href={links.linkedin}>LinkedIn</a></p>
      </div>
    </footer>
  );
}
