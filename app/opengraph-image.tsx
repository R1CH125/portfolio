import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { wholeLine } from "@/lib/scene";

export const alt = "Richard Pham, software engineering student looking for a summer 2027 internship. A toy factory line with seven stations, from Plan to Ship.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Read as the module loads, so the image is drawn at build time while these files are on disk.
const asset = (name: string) => readFileSync(join(process.cwd(), "assets", name));
const gabarito = asset("gabarito-800.ttf");
const hanken = asset("hanken-grotesk-600.ttf");

const line = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="-330 -735 1514 795">${wholeLine("tomato")}</svg>`;
const picture = `data:image/svg+xml;base64,${Buffer.from(line).toString("base64")}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#F6D9D8", color: "#12342B", fontFamily: "Hanken Grotesk" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image does not run here */}
      <img src={picture} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", padding: "44px 56px" }}>
        <div style={{ fontFamily: "Gabarito", fontSize: 118, letterSpacing: -5, lineHeight: 1 }}>Richard Pham</div>
        <div style={{ display: "flex", width: 520, fontSize: 34, lineHeight: 1.25, marginTop: 12 }}>Software engineering student looking for a summer 2027 internship</div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Gabarito", data: gabarito, weight: 800 }, { name: "Hanken Grotesk", data: hanken, weight: 600 }] },
  );
}
