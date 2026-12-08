"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { weddingConfig as c } from "@/data/wedding-config";
import { createGuests, deleteGuest, logout, updateGuest, type CreatedLink } from "./actions";

export interface DashboardGuest {
  id: string;
  name: string;
  slug: string;
  maxGuests: number;
  url: string;
  rsvp: { fullName: string; guestCount: number; note: string | null; passCode: string } | null;
}

export interface OpenRsvp {
  id: string;
  fullName: string;
  guestCount: number;
  note: string | null;
  passCode: string;
}

const message = (name: string, link: string) =>
  c.inviteMessage.replaceAll("{name}", name).replaceAll("{link}", link);

const whatsappShare = (name: string, link: string) =>
  `https://wa.me/?text=${encodeURIComponent(message(name, link))}`;

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Dashboard({ guests, openRsvps }: { guests: DashboardGuest[]; openRsvps: OpenRsvp[] }) {
  const confirmed = guests.filter((g) => g.rsvp);
  const attending =
    confirmed.reduce((n, g) => n + (g.rsvp?.guestCount ?? 0), 0) +
    openRsvps.reduce((n, r) => n + r.guestCount, 0);

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold text-navy">Invitations</h1>
        <form action={logout}>
          <button className="text-sm text-navy/60 underline underline-offset-4 hover:text-burgundy">Sign out</button>
        </form>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Invites" value={guests.length} />
        <Stat label="Confirmed" value={confirmed.length + openRsvps.length} />
        <Stat label="People coming" value={attending} />
      </div>

      <CreateLinks />
      <GuestList guests={guests} />
      {openRsvps.length > 0 && <OpenRsvps rsvps={openRsvps} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-caramel/30 bg-pearl px-4 py-4 text-center">
      <p className="font-display text-3xl font-bold text-navy">{value}</p>
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-burgundy">{label}</p>
    </div>
  );
}

function Card({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-[1.5rem] border border-caramel/30 bg-pearl p-5 shadow-[0_20px_40px_-30px_rgba(16,27,66,0.6)] sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold text-navy">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ── Create one or many personal links ─────────────────────── */

function CreateLinks() {
  const router = useRouter();
  const [names, setNames] = useState("");
  const [maxGuests, setMaxGuests] = useState(1);
  const [created, setCreated] = useState<CreatedLink[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [copiedAll, setCopiedAll] = useState(false);
  const count = names.split(/\r?\n/).filter((n) => n.trim().length >= 2).length;

  const submit = () =>
    start(async () => {
      setError("");
      const res = await createGuests({ names, maxGuests });
      if (!res.ok) return setError(res.error);
      setCreated(res.created);
      setNames("");
      if (res.skipped.length) setError(`Skipped: ${res.skipped.join(", ")}`);
      router.refresh();
    });

  return (
    <Card title="Create invite links">
      <label htmlFor="names" className="mb-2 block text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-navy/70">
        Guest names — one per line
      </label>
      <textarea
        id="names"
        className="field min-h-36"
        placeholder={"Jean-Paul Mbarga\nAunty Rose Fonkou\nThe Tabi Family"}
        value={names}
        onChange={(e) => setNames(e.target.value)}
      />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <label htmlFor="max" className="mb-2 block text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-navy/70">
            People per invite
          </label>
          <select
            id="max"
            className="field w-auto pr-10"
            value={maxGuests}
            onChange={(e) => setMaxGuests(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "1 (just them)" : `Up to ${n}`}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={pending || count === 0}
          className="btn-gold rounded-full px-7 py-3.5 text-[0.75rem] font-semibold uppercase tracking-[0.22em] disabled:opacity-50"
        >
          {pending ? "Creating…" : count > 1 ? `Create ${count} links` : "Create link"}
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-burgundy">{error}</p>}

      {created.length > 0 && (
        <div className="mt-6 rounded-2xl border border-royal/25 bg-white/70 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy">
              {created.length} new {created.length === 1 ? "link" : "links"} ready to send
            </p>
            {created.length > 1 && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await copy(created.map((g) => `${g.name} — ${g.url}`).join("\n"));
                  setCopiedAll(ok);
                  setTimeout(() => setCopiedAll(false), 1800);
                }}
                className="btn-outline rounded-full px-4 py-2 text-xs font-semibold"
              >
                {copiedAll ? "Copied!" : "Copy all"}
              </button>
            )}
          </div>
          <ul className="grid gap-3">
            {created.map((g) => (
              <LinkRow key={g.id} name={g.name} url={g.url} />
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function LinkRow({ name, url }: { name: string; url: string }) {
  const [copied, setCopied] = useState<"" | "link" | "msg">("");
  const flash = (k: "link" | "msg") => {
    setCopied(k);
    setTimeout(() => setCopied(""), 1600);
  };
  return (
    <li className="rounded-xl border border-caramel/25 bg-pearl p-3">
      <p className="font-display text-lg font-semibold text-navy">{name}</p>
      <p className="mt-0.5 break-all text-xs text-navy/60">{url}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <SmallButton onClick={async () => (await copy(url)) && flash("link")}>
          {copied === "link" ? "Copied!" : "Copy link"}
        </SmallButton>
        <SmallButton onClick={async () => (await copy(message(name, url))) && flash("msg")}>
          {copied === "msg" ? "Copied!" : "Copy message"}
        </SmallButton>
        <a
          href={whatsappShare(name, url)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[#1f8f4e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#187540]"
        >
          Send on WhatsApp
        </a>
      </div>
    </li>
  );
}

function SmallButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-caramel/60 px-3.5 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-pearl"
    >
      {children}
    </button>
  );
}

/* ── All guests ─────────────────────────────────────────────── */

function GuestList({ guests }: { guests: DashboardGuest[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "confirmed" | "waiting">("all");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return guests.filter(
      (g) =>
        (!s || g.name.toLowerCase().includes(s)) &&
        (filter === "all" || (filter === "confirmed" ? g.rsvp : !g.rsvp)),
    );
  }, [guests, q, filter]);

  return (
    <Card
      title="All invites"
      aside={<span className="text-sm text-navy/55">{guests.length} total</span>}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="field max-w-xs flex-1 py-2.5"
          placeholder="Search names…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {(["all", "confirmed", "waiting"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
              filter === f ? "bg-navy text-pearl" : "border border-caramel/50 text-navy"
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-navy/55">
          {guests.length === 0 ? "No invites yet — create your first link above." : "No matches."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {shown.map((g) => (
            <GuestRow key={g.id} guest={g} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function GuestRow({ guest: g }: { guest: DashboardGuest }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(g.name);
  const [max, setMax] = useState(g.maxGuests);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await updateGuest({ id: g.id, name, maxGuests: max });
      if (!res.ok) return setError(res.error);
      setEditing(false);
      setError("");
      router.refresh();
    });

  const remove = () =>
    start(async () => {
      const res = await deleteGuest(g.id);
      if (!res.ok) return setError(res.error);
      router.refresh();
    });

  return (
    <li className="rounded-xl border border-caramel/25 bg-white/60 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {editing ? (
            <div className="flex flex-wrap gap-2">
              <input className="field py-2" value={name} onChange={(e) => setName(e.target.value)} />
              <select className="field w-auto py-2" value={max} onChange={(e) => setMax(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "1 person" : `Up to ${n}`}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <p className="font-display text-lg font-semibold text-navy">{g.name}</p>
              <p className="text-xs text-navy/55">
                {g.maxGuests === 1 ? "1 person" : `Up to ${g.maxGuests} people`}
              </p>
            </>
          )}
        </div>
        {g.rsvp ? (
          <span className="rounded-full bg-royal px-3 py-1 text-[0.7rem] font-semibold text-pearl">
            Confirmed · {g.rsvp.guestCount}
          </span>
        ) : (
          <span className="rounded-full border border-caramel/50 px-3 py-1 text-[0.7rem] font-semibold text-navy/60">
            Awaiting reply
          </span>
        )}
      </div>

      {g.rsvp?.note && (
        <p className="mt-2 border-l-2 border-gold pl-3 font-display text-base italic text-navy/75">“{g.rsvp.note}”</p>
      )}

      <p className="mt-2 break-all text-xs text-navy/55">{g.url}</p>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {editing ? (
          <>
            <SmallButton onClick={save}>{pending ? "Saving…" : "Save"}</SmallButton>
            <SmallButton onClick={() => { setEditing(false); setName(g.name); setMax(g.maxGuests); }}>Cancel</SmallButton>
          </>
        ) : (
          <>
            <CopyButton text={g.url} label="Copy link" />
            <CopyButton text={message(g.name, g.url)} label="Copy message" />
            <a
              href={whatsappShare(g.name, g.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#1f8f4e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#187540]"
            >
              WhatsApp
            </a>
            <SmallButton onClick={() => setEditing(true)}>Edit</SmallButton>
            {confirmDelete ? (
              <>
                <button
                  type="button"
                  onClick={remove}
                  className="rounded-full bg-burgundy px-3.5 py-1.5 text-xs font-semibold text-pearl"
                >
                  {pending ? "Deleting…" : "Yes, delete"}
                </button>
                <SmallButton onClick={() => setConfirmDelete(false)}>Keep</SmallButton>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-burgundy hover:underline"
              >
                Delete
              </button>
            )}
          </>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-burgundy">{error}</p>}
    </li>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <SmallButton
      onClick={async () => {
        if (await copy(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        }
      }}
    >
      {done ? "Copied!" : label}
    </SmallButton>
  );
}

/* ── RSVPs that came through the general (non-personal) link ── */

function OpenRsvps({ rsvps }: { rsvps: OpenRsvp[] }) {
  return (
    <Card title="Replies from the general link" aside={<span className="text-sm text-navy/55">{rsvps.length}</span>}>
      <ul className="grid gap-2">
        {rsvps.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-3 rounded-xl border border-caramel/25 bg-white/60 p-3">
            <div>
              <p className="font-semibold text-navy">{r.fullName}</p>
              {r.note && <p className="mt-1 font-display italic text-navy/70">“{r.note}”</p>}
            </div>
            <span className="shrink-0 rounded-full bg-royal px-3 py-1 text-[0.7rem] font-semibold text-pearl">
              {r.guestCount} {r.guestCount === 1 ? "person" : "people"}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
