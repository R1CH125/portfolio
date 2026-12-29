import Image from "next/image";
import Link from "next/link";
import { BookingBench } from "@/components/booking/BookingBench";
import { Letters } from "@/components/Letters";
import { SendToLine } from "@/components/SendToLine";
import { links } from "@/lib/links";
import search from "@/public/work/checkinn-search.webp";

export function CheckInn() {
  return (
    <section className="wrap ci" id="checkinn" aria-labelledby="ci-title">
      <div className="ci-top">
        <h2 id="ci-title" aria-label="CheckInn"><Letters text="CheckInn" /></h2>
        <div>
          <p className="big">Hotel search and booking with live rates, where one guest can’t end up with two hotels for the same night.</p>
          <p>I was tech lead and full-stack developer on InnSight, a group of SJSU students, from August to December 2026.</p>
          <p className="links">
            <a className="key" href={links.checkInn}>Open CheckInn</a>
            <Link className="cap" href="/work/checkinn">How CheckInn was built</Link>
          </p>
        </div>
      </div>
      <div className="ci-work">
        <div className="slab slab-cobalt">
          <Image src={search} alt="CheckInn search results for Santorini, with nightly prices and a map" sizes="(max-width: 900px) 92vw, 760px" />
        </div>
        <div>
          <h3>What I did</h3>
          <p>I led development. I wrote the reservations database, the double-booking protection, date changes and cancellations, and the first version of the Stripe integration. I also built much of the hotel search and the hotel pages.</p>
          <h3>What teammates did</h3>
          <p>One built the automated test suite and another the rewards program. They also improved many of my pieces after I wrote them.</p>
          <p className="note">It’s a demo: payments run in Stripe test mode and no hotel is booked. The code is private, and I’m happy to walk through it.</p>
        </div>
      </div>
      <BookingBench />
      <p><SendToLine item="stays">Send its booking rule down the line</SendToLine></p>
    </section>
  );
}
