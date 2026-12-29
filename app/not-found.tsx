import type { Metadata } from "next";
import Link from "next/link";
import { LostCrate } from "@/components/LostCrate";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: { absolute: "Page not found" }, alternates: { canonical: null } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap lost">
        <div>
          <h1>Page not found</h1>
          <p className="big">The address may be wrong or out of date.</p>
          <Link className="key key-big" href="/">Go to the home page</Link>
        </div>
        <LostCrate />
      </main>
    </>
  );
}
