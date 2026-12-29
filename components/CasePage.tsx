import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { Contact } from "@/components/sections/Contact";
import { Drawing } from "@/components/Drawing";
import { Letters } from "@/components/Letters";
import { SiteHeader } from "@/components/SiteHeader";
import { LIFT_FOOT, LIFT_TOP, platform, PLATFORM_VIEW, RIDER } from "@/lib/scene";
import { type StationId } from "@/lib/stations";

type Props = {
  title: string;
  summary: string;
  facts: [string, string][];
  actions: React.ReactNode;
  image: StaticImageData;
  imageAlt: string;
  slab: "tomato" | "cobalt" | "marigold";
  next: { href: string; name: string };
  children: React.ReactNode;
};

/** The frame shared by both project pages. Fill it with <Stop> sections. */
export function CasePage({ title, summary, facts, actions, image, imageAlt, slab, next, children }: Props) {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="wrap case-top">
          <h1 aria-label={title}><Letters text={title} /></h1>
          <div className="case-intro">
            <div>
              <p className="big">{summary}</p>
              <p className="links">{actions}</p>
            </div>
            <dl className="case-facts">
              {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
            </dl>
          </div>
          <div className={`slab slab-${slab} case-shot`}><Image src={image} alt={imageAlt} sizes="(max-width: 760px) 92vw, 1210px" preload /></div>
        </div>
        <div className="wrap stops">
          <Lift paint={slab} />
          {children}
        </div>
        <p className="wrap case-next"><Link className="cap" href={next.href}>Next, {next.name}</Link></p>
      </main>
      <Contact />
    </>
  );
}

/**
 * The belt that joins the stops. The crate and the belt it rides on are position: sticky, so they keep the reader's
 * place while the shaft and its stations scroll past. No script runs.
 */
function Lift({ paint }: { paint: Props["slab"] }) {
  return (
    <div className="lift" aria-hidden="true">
      <Drawing className="lift-foot" {...LIFT_FOOT} />
      <div className="lift-shaft"><div className="lift-belt" /></div>
      <div className="lift-ride"><Drawing view={RIDER.view} art={RIDER.art(paint)} /></div>
      <Drawing className="lift-top" {...LIFT_TOP} />
    </div>
  );
}

/** One stop on the belt: the station that did this work stands beside the text. */
export function Stop({ station, title, id, children }: { station: StationId; title: string; id?: string; children: React.ReactNode }) {
  return (
    <section className="stop" id={id}>
      <Drawing className="stop-station" view={PLATFORM_VIEW} art={platform(station)} />
      <div className="stop-text"><h2>{title}</h2>{children}</div>
    </section>
  );
}
