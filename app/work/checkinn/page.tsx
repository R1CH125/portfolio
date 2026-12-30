import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RefundBench } from "@/components/booking/RefundBench";
import { CasePage, Stop } from "@/components/CasePage";
import { links } from "@/lib/links";
import home from "@/public/work/checkinn-home.webp";
import search from "@/public/work/checkinn-search.webp";

export const metadata: Metadata = {
  title: "How CheckInn was built",
  description: "How a hotel booking demo handles two checkouts at the same moment, late payments and refunds.",
};

// Trimmed from supabase/migrations/20261112000000_all_hotel_booking_date_guards.sql.
const guard = `-- One request per guest at a time.
-- Released when the transaction ends.
perform pg_advisory_xact_lock(
  hashtextextended(p_user_id::text, 0));

if exists (
  select 1 from reservations r
  where r.user_id = p_user_id
    and r.status = 'confirmed'
    and r.check_in  < p_check_out
    and r.check_out > p_check_in
) then
  raise exception 'RESERVATION_DATE_CONFLICT';
end if;`;

export default function CheckInnPage() {
  return (
    <CasePage
      title="CheckInn"
      summary="Hotel booking with live rates. One guest can’t book two hotels for the same night."
      slab="cobalt"
      image={search}
      imageAlt="CheckInn search results for Santorini, with nightly prices and a map"
      facts={[
        ["My role", "Tech lead and full-stack developer"],
        ["Team", "InnSight, a group of SJSU students"],
        ["When", "August to December 2026"],
        ["Status", "Live demo. Payments run in Stripe test mode and no hotel is booked."],
        ["Built with", "Next.js, React, TypeScript, Supabase, PostgreSQL, Stripe, LiteAPI, Leaflet, Vercel"],
        ["Code", "Private. I’m happy to walk through it."],
      ]}
      actions={<a className="key" href={links.checkInn}>Open CheckInn</a>}
      next={{ href: "/work/4pointo", name: "4pointO" }}
    >
      <Stop station="plan" title="Two checkouts at the same moment">
        <p>Checking the dates before payment isn’t enough. Two open tabs can both pass the check, and then both pay.</p>
        <p><Link className="cap" href="/#booking-bench">Try it with and without the lock</Link></p>
      </Stop>

      <Stop station="write" title="The rule lives in Postgres">
        <p>Each booking first locks the guest’s account, so requests line up. Then it looks for a stay on the same nights.</p>
        <figure className="code">
          <pre tabIndex={0} role="region" aria-label="SQL for the double-booking check"><code>{guard}</code></pre>
          <figcaption>Trimmed from the migration I wrote.</figcaption>
        </figure>
        <h3>Why not an exclusion constraint?</h3>
        <p>It covers one table. This rule spans three: bookings, checkouts and date changes.</p>
      </Stop>

      <Stop station="ship" title="From the pay button to a booking">
        <p>The server asks the hotel for the current rate before charging, and never trusts the price the browser sends.</p>
        <p>Only Stripe’s answer confirms a booking or frees its dates, even after a checkout times out.</p>
        <figure>
          <Image src={home} alt="CheckInn home page with a search bar and a photo of Cape Town" sizes="(max-width: 900px) 85vw, 1000px" />
        </figure>
      </Stop>

      <Stop station="review" title="Changing a trip that’s already paid for">
        <p>Each refund is written down before Stripe is called, so a double click or a retry finds the same refund instead of paying twice.</p>
        <RefundBench />
      </Stop>

      <Stop station="units" title="What teammates built">
        <p>One built the automated test suite and another the rewards program. They also improved many of my pieces after I wrote them.</p>
      </Stop>
    </CasePage>
  );
}
