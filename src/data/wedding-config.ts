/**
 * ─────────────────────────────────────────────────────────────
 *  DIAMOND & GOLD 2027 — single source of truth for ALL copy.
 *  Edit the values below; no need to touch any JSX.
 * ─────────────────────────────────────────────────────────────
 */

export interface ScheduleEvent {
  id: string;
  /** 24h "HH:mm" — used for display AND the calendar file */
  start: string;
  /** Optional. Only needed on the last event (used as the calendar end time). */
  end?: string;
  title: string;
  subtitle?: string;
  description?: string;
  venue: string;
  address: string;
  mapsUrl: string;
  icon: "families" | "door" | "blessing" | "feast";
}

export interface Swatch {
  name: string;
  hex: string;
}

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Dallas+Multipurpose+Hall+Hospital+Roundabout+Bamenda+Cameroon";
const VENUE = "Dallas Multipurpose Hall";
const ADDRESS = "Hospital Roundabout, Bamenda, Cameroon";

export const weddingConfig = {
  // ── Brand ────────────────────────────────────────────────
  siteTitle: "You're invited · Diamond & Golda's Traditional Wedding",
  /** One-liner shown under the title in WhatsApp / social link previews */
  siteDescription:
    "Saturday, 20 February 2027 · Dallas Multipurpose Hall, Bamenda. Open your invitation and confirm your presence.",
  /** Link-preview image (regenerate with `npm run og` while `npm run dev` is running) */
  shareImage: "/og-invite.png?v=2",
  headline: "Diamond & Gold",
  year: "2027",
  hashtag: "#DiamondAndGold2027",
  tagline: "Two families. One crown. A celebration of heritage and love.",
  invitationLine: "Together with their families",
  inviteLine: "invites you to join them, celebrate their union",

  // ── The couple ───────────────────────────────────────────
  couple: {
    groom: { firstName: "Diamond", displayName: "Bambot Hanson (Diamond)" },
    bride: { firstName: "Golda", displayName: "Akwa Gabriella Golda" },
  },

  // ── Date & place ─────────────────────────────────────────
  event: {
    type: "Traditional Wedding",
    subtype: "Knocking of the Door & Traditional Marriage",
    /** ISO date, YYYY-MM-DD */
    date: "2027-02-20",
    dateDisplay: "Saturday, 20 February 2027",
    /** Cameroon is UTC+1 all year (WAT) */
    utcOffset: "+01:00",
    city: "Bamenda",
    country: "Cameroon",
    venueTeaser: "Bamenda · Cameroon", // shown in the hero
    venue: VENUE,
    address: ADDRESS,
    calendarTitle: "Diamond & Golda — Traditional Wedding",
    calendarDescription:
      "Diamond & Gold 2027. The traditional wedding of Diamond & Golda. Dress in the colours of the day.",
  },

  // ── Schedule (edit freely) ───────────────────────────────
  schedule: [
    {
      id: "arrival",
      start: "11:00",
      title: "Arrival of Guests",
      subtitle: "Welcome & Seating",
      venue: VENUE,
      address: ADDRESS,
      mapsUrl: MAPS_URL,
      icon: "families",
    },
    {
      id: "rites",
      start: "13:00",
      title: "Traditional Rites Begin",
      subtitle: "Knocking of the Door",
      venue: VENUE,
      address: ADDRESS,
      mapsUrl: MAPS_URL,
      icon: "door",
    },
    {
      id: "blessing",
      start: "14:30",
      title: "Word from the Spiritual Leader",
      subtitle: "Blessing",
      venue: VENUE,
      address: ADDRESS,
      mapsUrl: MAPS_URL,
      icon: "blessing",
    },
    {
      id: "feast",
      start: "15:30",
      /** Calendar end time for the whole day */
      end: "20:00",
      title: "Reception & Feast",
      subtitle: "Food, Music & Dancing",
      venue: VENUE,
      address: ADDRESS,
      mapsUrl: MAPS_URL,
      icon: "feast",
    },
  ] as ScheduleEvent[],

  // ── Dress code: colours only ─────────────────────────────
  dressCode: {
    title: "Dress Code",
    intro: "Kindly join us dressed in any of these shades of blue.",
    /** Colours of the day — darkest to brightest */
    swatches: [
      { name: "Midnight Blue", hex: "#121C45" },
      { name: "Royal Blue", hex: "#1F3C9E" },
      { name: "Denim Blue", hex: "#4F72B0" },
      { name: "Cornflower Blue", hex: "#4A7FDB" },
      { name: "Sky Blue", hex: "#A9C4EC" },
    ] satisfies Swatch[],
  },

  // ── RSVP ─────────────────────────────────────────────────
  rsvp: {
    title: "Confirm Your Presence",
    /** Shown as "Kindly reply before …" */
    deadlineDisplay: "5 February 2027",
    /** Max party size (incl. the guest) for people who RSVP without a personal link */
    openMaxGuests: 2,
    /** Max party size if a ?guest= name isn't on the guest list */
    unlistedMaxGuests: 2,
    personalGreeting: "We would be honored by your presence,",
    blessingPlaceholder: "A blessing, a memory or a wish for Diamond & Golda…",
    acceptedMessage:
      "Your seat is reserved. We cannot wait to celebrate with you!",
  },

  // ── Admin: message sent with each personal link ─────────
  /** {name} and {link} are replaced for each guest */
  inviteMessage:
    "Dear {name},\n\nYou are warmly invited to the traditional wedding of *Bambot Hanson (Diamond)* & *Akwa Gabriella Golda* on *Saturday, 20 February 2027* at Dallas Multipurpose Hall, Hospital Roundabout, Bamenda.\n\nPlease tap the link below to open your personal invitation and confirm your presence before 5 February 2027:\n{link}\n\nKindly confirm with this same WhatsApp number. We can't wait to celebrate with you! 💙",

  // ── Contact / footer ─────────────────────────────────────
  contact: {
    /** WhatsApp contacts. `number` is international format (Cameroon +237), digits only */
    whatsapp: [
      { number: "237670151973", display: "670 151 973" },
      { number: "237673901585", display: "673 901 585" },
    ],
    whatsappLabel:
      "For any form of support, clarification and questions, chat with us on WhatsApp.",
  },
  footer: {
    closing: "With love & gratitude, the families of Diamond & Golda",
  },
} as const;

export type WeddingConfig = typeof weddingConfig;
