import Image from "next/image";
import crisisMap from "@/public/work/crisis-map.webp";
import rapidRelief from "@/public/work/rapidrelief-architecture.webp";
import threadSafe from "@/public/work/threadsafe-mfa.webp";
import { More } from "@/components/More";
import { LoginDiagram } from "./EarlierLogin";
import { Flow, type Step } from "./EarlierToys";

const crisis: Step[] = [
  { toy: "signals", name: "Signals" },
  { toy: "process", name: "Processing" },
  { toy: "score", name: "Crisis scores" },
  { toy: "screen", name: "Dashboard" },
];

const relief: Step[] = [
  { toy: "message", name: "Message" },
  { toy: "process", name: "Cleanup" },
  { toy: "models", name: "Models" },
  { toy: "score", name: "Urgency score" },
  { toy: "server", name: "FastAPI backend" },
  { toy: "screen", name: "React dashboard" },
];

export function EarlierProjects() {
  return (
    <section id="earlier" className="early" aria-labelledby="earlier-title">
      <div className="wrap">
        <h2 id="earlier-title">Earlier team projects</h2>
        <article className="early-built">
          <div className="early-text">
            <h3>Global Crisis Signal Agent</h3>
            <p className="early-when">Co-developer, February to March 2026</p>
            <p>A hackathon prototype that turns news and environmental signals into crisis scores. I co-built the processing and connected the dashboard.</p>
            <p className="links"><a className="cap" href="https://github.com/R1CH125/GlobalCrisisSignalAgent">Code<span className="sr"> for Global Crisis Signal Agent</span></a></p>
          </div>
          <div className="slab slab-marigold">
            <Image src={crisisMap} alt="Map with crisis scores for Haiti, Sudan, Northern Kenya and Bangladesh" sizes="(max-width: 900px) 92vw, 800px" />
          </div>
          <Flow steps={crisis} label="How Global Crisis Signal Agent works" />
        </article>
      </div>

      <div className="early-blue">
        <div className="wrap">
          <h2>Systems I designed</h2>
          <article className="early-relief">
            <div className="early-text">
              <h3>RapidRelief</h3>
              <p className="early-when">System architect, January to May 2026</p>
              <p>Ranks emergency messages so dispatchers see the most urgent first.</p>
              <p className="links">
                <a className="cap" href="https://github.com/R1CH125/rapidrelief-architecture-portfolio">Design<span className="sr"> of RapidRelief on GitHub</span></a>
                <a className="cap" href={rapidRelief.src}>Diagram<span className="sr"> of RapidRelief, full size</span></a>
              </p>
            </div>
            <Flow steps={relief} label="How a message moves through RapidRelief" />
          </article>
          <article className="early-safe">
            <div className="early-text">
              <h3>ThreadSafe</h3>
              <p className="early-when">System architect, August to December 2025</p>
              <p>End-to-end encrypted messaging across three servers.</p>
              <p className="links">
                <a className="cap" href="https://github.com/R1CH125/threadsafe-architecture-portfolio">Design<span className="sr"> of ThreadSafe on GitHub</span></a>
                <a className="cap" href={threadSafe.src}>Diagram<span className="sr"> of the ThreadSafe login, full size</span></a>
              </p>
            </div>
            <More title="See the login">
              <figure>
                <figcaption className="sr">Logging in with multi-factor authentication (MFA)</figcaption>
                <LoginDiagram />
              </figure>
            </More>
          </article>
        </div>
      </div>
    </section>
  );
}
