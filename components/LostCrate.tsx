"use client";

import { useState } from "react";
import { LOST } from "@/lib/scene";

type Phase = "fallen" | "riding" | "fallen again";

/** Put the crate back and it rolls off again: the belt still ends too early. */
export function LostCrate() {
  const [phase, setPhase] = useState<Phase>("fallen");
  const riding = phase === "riding";

  function putBack() {
    if (riding) return;
    setPhase(matchMedia("(prefers-reduced-motion: reduce)").matches ? "fallen again" : "riding");
  }

  return (
    <div className="lost-scene">
      <svg viewBox={LOST.view} aria-hidden="true">
        <g dangerouslySetInnerHTML={{ __html: LOST.belt }} />
        {riding
          ? <g className="lost-ride" onAnimationEnd={() => setPhase("fallen again")} dangerouslySetInnerHTML={{ __html: LOST.crate }} />
          : <g className={phase === "fallen again" ? "lost-landed" : undefined} dangerouslySetInnerHTML={{ __html: LOST.fallen }} />}
      </svg>
      <button type="button" className="plain" aria-disabled={riding} onClick={putBack}>Put the crate back on the belt</button>
      <p role="status">{phase === "fallen again" && "It fell off again. That belt goes nowhere."}</p>
    </div>
  );
}
