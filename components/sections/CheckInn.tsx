import Image from "next/image";
import Link from "next/link";
import { BookingBench } from "@/components/booking/BookingBench";
import { Letters } from "@/components/Letters";
import { Built } from "@/components/Built";
import { links } from "@/lib/links";
import search from "@/public/work/checkinn-search.webp";

export function CheckInn() {
  return (
    <section className="wrap ci" id="checkinn" aria-labelledby="ci-title">
      <div className="head">
        <h2 id="ci-title" aria-label="CheckInn"><Letters text="CheckInn" /></h2>
        <p className="big">Hotel booking with live rates. One guest can’t book two hotels for the same night.</p>
        <p>Tech lead and full-stack developer, on a student team</p>
        <p className="links">
          <a className="key" href={links.checkInn}>Open CheckInn</a>
          <Link className="cap" href="/work/checkinn">How it was built</Link>
        </p>
        <p className="note">A demo, so no real payments or bookings.</p>
      </div>
      <div className="slab slab-cobalt ci-shot">
        <Image src={search} alt="CheckInn search results for Santorini, with nightly prices and a map" sizes="(max-width: 1000px) 92vw, 1600px" />
      </div>
      <Built items={["Reservations database", "Double-booking lock", "Date changes", "Cancellations", "First Stripe integration", "Much of the hotel search"]} />
      <BookingBench />
    </section>
  );
}
