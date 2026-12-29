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
      summary="Hotel search and booking with live rates, and a database check that stops a guest booking two hotels for the same night."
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
        <p>A guest shouldn’t hold two hotels for the same night. Checking before payment isn’t enough, because two open tabs can both pass the check and then both pay.</p>
        <p><Link className="cap" href="/#booking-bench">Try it with and without the lock</Link></p>
        <h3>Why not an exclusion constraint?</h3>
        <p>Postgres can reject overlapping ranges by itself, and that was the obvious tool. But the rule spans three tables (bookings, checkouts and date changes), and a constraint covers one. A plain one would also have failed on old overlapping rows.</p>
        <p>The cost of my choice is that every write has to pass through the check, so triggers run it on every reservation, whichever part of the app created it.</p>
      </Stop>

      <Stop station="write" title="The rule lives in Postgres">
        <p>Each booking first takes a transaction-scoped advisory lock on the guest’s account, so simultaneous requests line up. Then it looks for a stay that starts before this one ends and ends after this one starts. Leaving one hotel and reaching the next on the same day is fine.</p>
        <figure className="code">
          <pre tabIndex={0} role="region" aria-label="SQL for the double-booking check"><code>{guard}</code></pre>
          <figcaption>Trimmed from the migration I wrote. This excerpt shows confirmed stays. The full check also counts checkouts still being paid for.</figcaption>
        </figure>
        <h3>The rest of my work</h3>
        <p>Outside bookings and payments, I built much of the hotel search and the hotel pages.</p>
        <figure>
          <Image src={home} alt="CheckInn home page with a search bar and a photo of Cape Town" sizes="(max-width: 900px) 85vw, 1000px" />
          <figcaption className="note">The home page suggests places by mood for people without a destination.</figcaption>
        </figure>
      </Stop>

      <Stop station="ship" title="From the pay button to a booking">
        <p>Before anyone is charged, the server asks the hotel provider for the current rate and stops if it changed. It doesn’t trust the price the browser sends. The dates are held in the database while the guest pays.</p>
        <p>A booking is confirmed only after checking with Stripe, normally through a webhook whose signature is verified. If the database is briefly unavailable, the webhook reports a failure on purpose so Stripe sends it again.</p>
        <h3>When a checkout times out</h3>
        <p>A pending checkout isn’t released just because its hour ran out. Stripe may still have taken the payment, so only Stripe’s answer frees the dates.</p>
      </Stop>

      <Stop station="review" title="Changing a trip that’s already paid for">
        <p>The server works out the difference and charges or refunds only that. Each refund is written down before Stripe is called and sent with an idempotency key, so a double click or a retry finds the same refund. If a refund stalls, the booking stays as it was.</p>
        <p>Stripe can forget those keys after 24 hours. So if a refund has no recorded result after 23, the code stops retrying and flags it for a person, because a retry could pay the guest twice.</p>
        <RefundBench />
      </Stop>

      <Stop station="units" title="What teammates built">
        <p>A teammate built the automated test suite: SQL tests that run the real database migrations, mutation tests that check whether the tests would notice a bug, and checks on every pull request. Another built the rewards program. They also improved many of the pieces above after I wrote them.</p>
      </Stop>
    </CasePage>
  );
}
