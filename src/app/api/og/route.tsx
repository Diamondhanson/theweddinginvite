import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { CoupleIllustrationSvg } from "@/components/art/CoupleIllustration";
import { weddingConfig as c } from "@/data/wedding-config";

/**
 * DEV-ONLY generator for the link-preview image (public/og-invite.jpg).
 * WhatsApp gives up on slow previews, so the live site serves a static PNG.
 * To regenerate after changing names/date/colours:
 *   npm run dev   →   npm run og
 */

const COLORS: Record<string, string> = {
  "--color-night": "#0a1230",
  "--color-navy": "#14224f",
  "--color-royal": "#1f3c9e",
  "--color-slate": "#5a76b8",
  "--color-powder": "#dbe5f4",
  "--color-pearl": "#f6f8fc",
  "--color-burgundy": "#7a1f36",
  "--color-wine": "#561326",
  "--color-caramel": "#a86a3b",
  "--color-gold": "#d9b677",
  "--color-gold-light": "#f1dfb4",
  "--color-chestnut": "#67331e",
  "--color-skin": "#67331e",
};

/** Fonts are stored in assets/og-fonts so generation works offline. */
async function font(file: string): Promise<ArrayBuffer | null> {
  try {
    const { readFile } = await import("fs/promises");
    const buf = await readFile(`${process.cwd()}/assets/og-fonts/${file}`);
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

const KEEP_CAMEL = new Set(["viewBox", "gradientUnits", "patternUnits", "preserveAspectRatio"]);
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Minimal JSX → SVG string serializer (intrinsic elements only). */
function toSvg(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(toSvg).join("");
  const el = node as ReactElement<Record<string, unknown>>;
  if (typeof el.type === "function") return toSvg((el.type as (p: unknown) => ReactNode)(el.props));
  const { children, ...props } = el.props;
  const attrs = Object.entries(props)
    .filter(([k, v]) => v != null && v !== false && k !== "className" && k !== "style" && k !== "key")
    .map(([k, v]) => {
      const name = KEEP_CAMEL.has(k) || k.includes("-") ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      return ` ${name}="${esc(String(v))}"`;
    })
    .join("");
  return `<${String(el.type)}${attrs}>${toSvg(children as ReactNode)}</${String(el.type)}>`;
}

function illustrationDataUri(): string {
  let svg = toSvg(<CoupleIllustrationSvg uid="og" />);
  svg = svg.replace(/var\((--[a-z-]+)\)/g, (_, name: string) => COLORS[name] ?? "#000");
  svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function Band({ y }: { y: number }) {
  return (
    <svg width="1200" height="20" viewBox="0 0 1200 20" style={{ position: "absolute", left: 0, top: y }}>
      <rect width="1200" height="20" fill="#14224f" />
      {Array.from({ length: 38 }).map((_, i) => (
        <path
          key={i}
          d={i % 2 === 0 ? `M${i * 32} 20 L${i * 32 + 16} 2 L${i * 32 + 32} 20Z` : `M${i * 32} 0 L${i * 32 + 16} 18 L${i * 32 + 32} 0Z`}
          fill={i % 2 === 0 ? "#d9b677" : i % 4 === 1 ? "#1f3c9e" : "#7a1f36"}
        />
      ))}
    </svg>
  );
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });

  const [serif600, serif500, serifItalic, script, sans] = await Promise.all([
    font("serif-600.woff"),
    font("serif-500.woff"),
    font("serif-500-italic.woff"),
    font("script-400.woff"),
    font("sans-500.woff"),
  ]);
  type F = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600; style: "normal" | "italic" };
  const fonts = [
    serif600 && { name: "Serif", data: serif600, weight: 600, style: "normal" },
    serif500 && { name: "Serif", data: serif500, weight: 500, style: "normal" },
    serifItalic && { name: "Serif", data: serifItalic, weight: 500, style: "italic" },
    script && { name: "Script", data: script, weight: 400, style: "normal" },
    sans && { name: "Sans", data: sans, weight: 500, style: "normal" },
  ].filter(Boolean) as F[];

  const couple = illustrationDataUri();
  const gold = "#d9b677";
  const goldLight = "#f1dfb4";
  const pearl = "#f6f8fc";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #0a1230 0%, #14224f 55%, #1a2c66 100%)",
        }}
      >
        <Band y={0} />
        <Band y={610} />

        {/* couple in the arch */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 470, height: 630, paddingLeft: 40 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={couple} width={418} height={546} alt="" />
        </div>

        {/* text */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 700,
            height: 630,
            paddingTop: 20,
            paddingLeft: 30,
            paddingRight: 50,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Sans", fontSize: 24, letterSpacing: 8, color: gold }}>
            YOU ARE INVITED
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontStyle: "italic", fontWeight: 500, fontSize: 30, color: pearl, marginTop: 8 }}>
            to the traditional wedding of
          </div>
          <div style={{ display: "flex", fontFamily: "Script", fontSize: 92, color: goldLight, lineHeight: 1.05, marginTop: 4 }}>
            Diamond &amp; Golda
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 6 }}>
            <div style={{ display: "flex", width: 120, height: 2, background: gold }} />
            <div style={{ display: "flex", width: 14, height: 14, background: gold, transform: "rotate(45deg)", margin: "0 16px" }} />
            <div style={{ display: "flex", width: 120, height: 2, background: gold }} />
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 600, fontSize: 44, color: pearl, marginTop: 16 }}>
            {c.event.dateDisplay}
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 500, fontSize: 30, color: goldLight, marginTop: 4 }}>
            {`${c.event.venue} · ${c.event.city}, ${c.event.country}`}
          </div>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              marginTop: 24,
              padding: "14px 30px",
              borderRadius: 999,
              background: "linear-gradient(115deg, #a86a3b, #d9b677 40%, #f6e7bd 55%, #d9b677 70%, #a86a3b)",
              color: "#14224f",
              fontFamily: "Sans",
              fontSize: 22,
              letterSpacing: 3,
            }}
          >
            OPEN & CONFIRM YOUR PRESENCE
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}
