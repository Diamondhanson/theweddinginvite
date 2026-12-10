import { ImageResponse } from "next/og";
import { weddingConfig as c } from "@/data/wedding-config";
import { Band, coupleDataUri, loadCardFonts, PALETTE } from "@/lib/card-art";

/**
 * DEV-ONLY generator for the link-preview image (public/og-invite.jpg).
 * WhatsApp gives up on slow previews, so the live site serves a static JPEG.
 * To regenerate after changing names/date/colours:
 *   npm run dev   →   npm run og
 */
export async function GET() {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });

  const fonts = await loadCardFonts();
  const couple = coupleDataUri();
  const { gold, goldLight, pearl } = PALETTE;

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
