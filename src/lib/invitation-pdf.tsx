import "server-only";
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import { weddingConfig as c } from "@/data/wedding-config";
import { formatClock } from "@/lib/calendar";
import { Band, coupleDataUri, loadCardFonts, PALETTE } from "@/lib/card-art";

export interface InvitationCardData {
  /** Name printed on the card */
  name: string;
  /** Number of people the card admits (including the guest) */
  guests: number;
  /** Gate-pass code — only for guests who confirmed online */
  passCode?: string | null;
}

/** A5 portrait, ~210 dpi */
const W = 1240;
const H = 1754;

function nameSize(name: string) {
  if (name.length > 30) return 70;
  if (name.length > 22) return 86;
  if (name.length > 16) return 100;
  return 116;
}

function Label({ children }: { children: string }) {
  return (
    <div style={{ display: "flex", fontFamily: "Sans", fontSize: 22, letterSpacing: 7, color: PALETTE.gold }}>
      {children}
    </div>
  );
}

function Diamond({ size = 14 }: { size?: number }) {
  return (
    <div
      style={{ display: "flex", width: size, height: size, background: PALETTE.gold, transform: "rotate(45deg)" }}
    />
  );
}

function Rule({ width = 150 }: { width?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", width, height: 2, background: PALETTE.gold }} />
      <div style={{ display: "flex", margin: "0 18px" }}>
        <Diamond />
      </div>
      <div style={{ display: "flex", width, height: 2, background: PALETTE.gold }} />
    </div>
  );
}

function Card({ name, guests, passCode }: InvitationCardData) {
  const { gold, goldLight, pearl } = PALETTE;
  const first = c.schedule[0];
  const admits = guests === 1 ? "1 person" : `${guests} people`;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
        background: "linear-gradient(160deg, #0a1230 0%, #14224f 50%, #1a2c66 100%)",
        color: pearl,
        textAlign: "center",
      }}
    >
      <Band y={0} width={W} height={30} />
      <Band y={H - 30} width={W} height={30} />

      {/* inner gold frame */}
      <div
        style={{
          position: "absolute",
          left: 46,
          top: 62,
          width: W - 92,
          height: H - 124,
          border: `2px solid rgba(217,182,119,0.55)`,
          borderRadius: 28,
          display: "flex",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "104px 110px 100px",
        }}
      >
        {/* heading */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Label>YOU ARE CORDIALLY INVITED</Label>
          <div style={{ display: "flex", fontFamily: "Serif", fontStyle: "italic", fontWeight: 500, fontSize: 36, marginTop: 14 }}>
            to the traditional wedding of
          </div>
          <div style={{ display: "flex", fontFamily: "Script", fontSize: 150, color: goldLight, lineHeight: 1.1, marginTop: 6 }}>
            Diamond &amp; Golda
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 500, fontSize: 30, color: "rgba(246,248,252,0.82)" }}>
            {`${c.couple.groom.displayName} & ${c.couple.bride.displayName}`}
          </div>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coupleDataUri()} width={340} height={444} alt="" />

        {/* personal panel */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: 900,
            padding: "30px 40px 34px",
            borderRadius: 24,
            border: "2px solid rgba(217,182,119,0.7)",
            background: "rgba(255,255,255,0.05)",
          }}
        >
          <Label>SPECIALLY RESERVED FOR</Label>
          <div
            style={{
              display: "flex",
              fontFamily: "Script",
              fontSize: nameSize(name),
              color: goldLight,
              lineHeight: 1.15,
              marginTop: 6,
            }}
          >
            {name}
          </div>
          <div style={{ display: "flex", marginTop: 14, alignItems: "flex-start" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: passCode ? 340 : 600 }}>
              <Label>ADMITS</Label>
              <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 600, fontSize: 40, marginTop: 4 }}>{admits}</div>
            </div>
            {passCode ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: 340,
                  borderLeft: "2px solid rgba(217,182,119,0.45)",
                }}
              >
                <Label>PASS CODE</Label>
                <div style={{ display: "flex", fontFamily: "Sans", fontSize: 38, letterSpacing: 4, marginTop: 6 }}>
                  {passCode}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* when & where */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Rule />
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 600, fontSize: 52, marginTop: 18 }}>
            {c.event.dateDisplay}
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 500, fontSize: 34, color: goldLight, marginTop: 6 }}>
            {`Arrival from ${formatClock(first.start)} · ${c.event.venue}`}
          </div>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 500, fontSize: 30, color: "rgba(246,248,252,0.8)", marginTop: 4 }}>
            {c.event.address}
          </div>
        </div>

        {/* colours of the day */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Label>COLOURS OF THE DAY</Label>
          <div style={{ display: "flex", marginTop: 14 }}>
            {c.dressCode.swatches.map((s) => (
              <div
                key={s.hex}
                style={{
                  display: "flex",
                  width: 58,
                  height: 58,
                  borderRadius: 999,
                  background: s.hex,
                  border: `3px solid ${gold}`,
                  margin: "0 10px",
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Serif", fontStyle: "italic", fontWeight: 500, fontSize: 28, color: "rgba(246,248,252,0.78)" }}>
            Kindly present this invitation at the entrance.
          </div>
          <div style={{ display: "flex", fontFamily: "Sans", fontSize: 22, letterSpacing: 5, color: gold, marginTop: 10 }}>
            {c.hashtag.toUpperCase()}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Personalised invitation card as an A5 PDF (one page). */
export async function renderInvitationPdf(data: InvitationCardData): Promise<Uint8Array> {
  const fonts = await loadCardFonts();
  const image = new ImageResponse(<Card {...data} />, { width: W, height: H, fonts });
  const png = new Uint8Array(await image.arrayBuffer());

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invitation — ${data.name} — Diamond & Golda 2027`);
  pdf.setAuthor("Diamond & Golda");
  pdf.setSubject(c.siteTitle);
  pdf.setCreator(c.hashtag);
  const embedded = await pdf.embedPng(png);
  // A5 in PDF points (1/72 inch)
  const page = pdf.addPage([419.53, 595.28]);
  page.drawImage(embedded, { x: 0, y: 0, width: 419.53, height: 595.28 });
  return pdf.save();
}

/** "Akwa Gabriella" → "invitation-akwa-gabriella.pdf" */
export function invitationFilename(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `invitation-${slug || "guest"}.pdf`;
}
