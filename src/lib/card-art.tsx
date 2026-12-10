import type { ReactElement, ReactNode } from "react";
import { CoupleIllustrationSvg } from "@/components/art/CoupleIllustration";

/**
 * Shared helpers for images rendered with next/og (link preview + invitation PDF).
 * next/og can't read CSS variables or run React hooks, so the couple artwork is
 * serialised to a plain SVG string here with the theme colours filled in.
 */

export const PALETTE = {
  night: "#0a1230",
  navy: "#14224f",
  royal: "#1f3c9e",
  slate: "#5a76b8",
  powder: "#dbe5f4",
  pearl: "#f6f8fc",
  burgundy: "#7a1f36",
  wine: "#561326",
  caramel: "#a86a3b",
  gold: "#d9b677",
  goldLight: "#f1dfb4",
};

const CSS_VARS: Record<string, string> = {
  "--color-night": PALETTE.night,
  "--color-navy": PALETTE.navy,
  "--color-royal": PALETTE.royal,
  "--color-slate": PALETTE.slate,
  "--color-powder": PALETTE.powder,
  "--color-pearl": PALETTE.pearl,
  "--color-burgundy": PALETTE.burgundy,
  "--color-wine": PALETTE.wine,
  "--color-caramel": PALETTE.caramel,
  "--color-gold": PALETTE.gold,
  "--color-gold-light": PALETTE.goldLight,
  "--color-chestnut": "#67331e",
  "--color-skin": "#67331e",
};

/** Fonts live in assets/og-fonts so rendering works offline and on Vercel. */
async function readFont(file: string): Promise<ArrayBuffer | null> {
  try {
    const { readFile } = await import("fs/promises");
    const buf = await readFile(`${process.cwd()}/assets/og-fonts/${file}`);
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  } catch {
    return null;
  }
}

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600; style: "normal" | "italic" };

/** Font families available to cards: "Serif", "Script", "Sans". */
export async function loadCardFonts(): Promise<Font[]> {
  const [serif600, serif500, serifItalic, script, sans] = await Promise.all([
    readFont("serif-600.woff"),
    readFont("serif-500.woff"),
    readFont("serif-500-italic.woff"),
    readFont("script-400.woff"),
    readFont("sans-500.woff"),
  ]);
  return [
    serif600 && { name: "Serif", data: serif600, weight: 600, style: "normal" },
    serif500 && { name: "Serif", data: serif500, weight: 500, style: "normal" },
    serifItalic && { name: "Serif", data: serifItalic, weight: 500, style: "italic" },
    script && { name: "Script", data: script, weight: 400, style: "normal" },
    sans && { name: "Sans", data: sans, weight: 500, style: "normal" },
  ].filter(Boolean) as Font[];
}

const KEEP_CAMEL = new Set(["viewBox", "gradientUnits", "patternUnits", "preserveAspectRatio"]);
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Minimal JSX → SVG string serializer (intrinsic elements and hook-free components only). */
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

/** The couple illustration as a data: URI usable in an <img> inside next/og. */
export function coupleDataUri(): string {
  let svg = toSvg(<CoupleIllustrationSvg uid="og" />);
  svg = svg.replace(/var\((--[a-z-]+)\)/g, (_, name: string) => CSS_VARS[name] ?? "#000");
  svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Toghu-style zig-zag band (gold / royal / burgundy triangles). */
export function Band({ y, width = 1200, height = 20 }: { y: number; width?: number; height?: number }) {
  const step = height * 1.6;
  const count = Math.ceil(width / step) + 1;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", left: 0, top: y }}
    >
      <rect width={width} height={height} fill={PALETTE.navy} />
      {Array.from({ length: count }).map((_, i) => (
        <path
          key={i}
          d={
            i % 2 === 0
              ? `M${i * step} ${height} L${i * step + step / 2} ${height * 0.1} L${i * step + step} ${height}Z`
              : `M${i * step} 0 L${i * step + step / 2} ${height * 0.9} L${i * step + step} 0Z`
          }
          fill={i % 2 === 0 ? PALETTE.gold : i % 4 === 1 ? PALETTE.royal : PALETTE.burgundy}
        />
      ))}
    </svg>
  );
}
