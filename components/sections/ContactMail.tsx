"use client";

import { useEffect, useRef, useState } from "react";
import { box, front, shadow, side, top } from "@/lib/iso";
import { links } from "@/lib/links";

const label = '<path d="M0 0h110v62H0z" fill="#FFF9F7"/><g fill="#12342B" font-family="var(--font-gabarito), sans-serif"><text x="9" y="25" font-size="15" font-weight="800">To: your team</text><text x="9" y="42" font-size="10.5" font-weight="600">From: Richard Pham</text></g><path d="M9 52h58" stroke="#DDC4C1" stroke-width="4"/>';
const tape = '<path d="M0 0h16v26H0z" fill="#FFC24A"/>';
const crate = box(-70, -60, 0, 140, 120, 112, "tomato") + top(-8, -60, 112, '<path d="M0 0h16v120H0z" fill="#FFC24A"/>') + front(-8, 60, 112, tape) + front(-55, 60, 82, label)
  + side(-70, -60, 92, '<path d="M24 26 38 8l14 18h-9v18H33V26zM68 26 82 8l14 18h-9v18H77V26z" fill="#7E1D0D"/>');

/** The email address, and the crate it goes on. Copying the address stamps the crate. */
export function ContactMail({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"" | "copied" | "failed">("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cap = useRef<SVGGElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(links.email);
      setStatus("copied");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        cap.current?.getAnimations().forEach((running) => running.cancel());
        cap.current?.animate([{ transform: "none" }, { transform: "scale(1.035, .93)", offset: .3 }, { transform: "scale(.99, 1.02)", offset: .65 }, { transform: "none" }], { duration: 320, easing: "ease-out" });
      }
    } catch {
      setStatus("failed");
    }
    timer.current = setTimeout(() => setStatus(""), 4000);
  }

  return (
    <>
      <a className="cap contact-mail" href={`mailto:${links.email}`}>{links.email}</a>
      <div className="links contact-copy">
        <button type="button" className="key" onClick={copy}>Copy email</button>
        {children}
        <span role="status">{status === "copied" ? "Copied" : status === "failed" ? "Couldn’t copy. Select the address above." : ""}</span>
      </div>
      <svg className="contact-crate" viewBox="-134 -184 330 260" aria-hidden="true">
        <g dangerouslySetInnerHTML={{ __html: shadow(-70, -60, 140, 120, 112, "#0A231C") }} />
        <g ref={cap} className="contact-box">
          <g dangerouslySetInnerHTML={{ __html: crate }} />
          {status === "copied" && <g dangerouslySetInnerHTML={{ __html: front(18, 60, 37, '<path d="M0 0h32v17H0z" fill="#126A3F"/><path d="M9 8l5 5 9-10" fill="none" stroke="#fff" stroke-width="4"/>') }} />}
        </g>
      </svg>
    </>
  );
}
