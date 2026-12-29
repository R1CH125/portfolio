import Image from "next/image";
import crisisMap from "@/public/work/crisis-map.webp";
import rapidRelief from "@/public/work/rapidrelief-architecture.webp";
import threadSafe from "@/public/work/threadsafe-mfa.webp";
import { More } from "@/components/More";
import { LoginDiagram } from "./EarlierLogin";
import { Flow, type Step } from "./EarlierToys";

const crisis: Step[] = [
  { toy: "signals", name: "Signals", text: "Social, news and environmental" },
  { toy: "process", name: "Ingestion and processing", text: "I co-developed this" },
  { toy: "score", name: "Crisis scores", text: "One for each place" },
  { toy: "screen", name: "Dashboard", text: "I connected the APIs to it" },
];

const relief: Step[] = [
  { toy: "message", name: "Message", text: "Typed into the app" },
  { toy: "process", name: "Preprocessing", text: "Clean, normalize, tokenize" },
  { toy: "models", name: "Models", text: "RoBERTa is the main one. Two simpler models are for comparison" },
  { toy: "score", name: "Classifier", text: "Urgency, score and category" },
  { toy: "server", name: "FastAPI backend", text: "One route to classify a message" },
  { toy: "screen", name: "React screens", text: "Dashboard, analytics and three more" },
];

export function EarlierProjects() {
  return (
    <section id="earlier" className="early" aria-labelledby="earlier-title">
      <div className="wrap">
        <div className="early-top">
          <h2 id="earlier-title">Earlier team projects</h2>
          <p>Solid toys are software I helped code. Blueprints are systems I designed but didn&rsquo;t code.</p>
        </div>
        <article className="early-built">
          <div>
            <h3>Global Crisis Signal Agent</h3>
            <p className="early-when">Co-developer, February to March 2026</p>
            <p>An early-warning prototype from the NVIDIA Hackathon at SJSU. It turns social, news and environmental signals into crisis scores.</p>
            <p className="early-with">Python, Flask, NVIDIA Nemotron</p>
            <a className="cap" href="https://github.com/R1CH125/GlobalCrisisSignalAgent">Global Crisis Signal Agent on GitHub</a>
          </div>
          <div className="slab slab-marigold">
            <Image src={crisisMap} alt="Map with crisis scores for Haiti, Sudan, Northern Kenya and Bangladesh" sizes="(max-width: 900px) 92vw, 700px" />
          </div>
          <More title="See how it works"><Flow steps={crisis} label="How Global Crisis Signal Agent works" /></More>
        </article>
      </div>

      <div className="early-blue">
        <div className="wrap">
          <article>
            <div className="early-plan">
              <h3>RapidRelief</h3>
              <div>
                <p className="early-when">System architect, January to May 2026</p>
                <p>Ranks emergency messages by urgency so dispatchers see the worst first. I designed the message flow, how the models plug in, and the contract between frontend and backend.</p>
                <p className="early-with">Designed for FastAPI, React, RoBERTa, scikit-learn</p>
                <p className="links">
                  <a className="cap" href="https://github.com/R1CH125/rapidrelief-architecture-portfolio">RapidRelief design on GitHub</a>
                  <a className="cap" href={rapidRelief.src}>Original diagram<span className="sr"> of RapidRelief, full size</span></a>
                </p>
              </div>
            </div>
            <More title="See how a message moves through it"><Flow steps={relief} label="How a message moves through RapidRelief" /></More>
          </article>
          <article className="early-safe">
            <div>
              <h3>ThreadSafe</h3>
              <p className="early-when">System architect, August to December 2025</p>
              <p>End-to-end encrypted messaging. I designed the three-server layout, message routing, key management, and the login and MFA flows.</p>
              <p className="early-with">Designed for Python, Flask, Docker, ECC, AES-256</p>
              <p className="links">
                <a className="cap" href="https://github.com/R1CH125/threadsafe-architecture-portfolio">ThreadSafe design on GitHub</a>
                <a className="cap" href={threadSafe.src}>Original diagram<span className="sr"> of the ThreadSafe login, full size</span></a>
              </p>
            </div>
            <More title="See the login, step by step">
              <figure>
                <figcaption>Logging in with multi-factor authentication (MFA)</figcaption>
                <LoginDiagram />
              </figure>
            </More>
          </article>
        </div>
      </div>
    </section>
  );
}
