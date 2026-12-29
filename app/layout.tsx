import type { Metadata, Viewport } from "next";
import { Gabarito, Spline_Sans_Mono } from "next/font/google";
import { links } from "@/lib/links";
import { siteUrl } from "@/lib/site";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./css/base.css";
import "./css/caps.css";
import "./css/site.css";
import "./css/line.css";
import "./css/home.css";
import "./css/grades.css";
import "./css/booking.css";
import "./css/case.css";
import "./css/alive.css";

const gabarito = Gabarito({ subsets: ["latin", "latin-ext"], variable: "--font-gabarito" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-mono", preload: false });

const description =
  "Software engineering student at San José State, class of 2028, looking for a summer 2027 internship. I build web apps, from the database to the interface.";

export const viewport: Viewport = { themeColor: "#F6D9D8" };
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Richard Pham, software engineering student", template: "%s, by Richard Pham" },
  description,
  // "./" is each page's own address.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Richard Pham", url: "./" },
  twitter: { card: "summary_large_image" },
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Richard Pham",
  url: siteUrl,
  description,
  affiliation: { "@type": "CollegeOrUniversity", name: "San José State University" },
  sameAs: [links.github, links.linkedin],
};
// "<" could close the script element early, so it is written as an escape.
const personJson = JSON.stringify(person).replaceAll("<", "\\u003c");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${gabarito.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
        <SmoothScroll />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJson }} />
      </body>
    </html>
  );
}
