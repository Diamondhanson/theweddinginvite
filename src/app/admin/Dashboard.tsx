"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { weddingConfig as c } from "@/data/wedding-config";
import { formatPhone } from "@/lib/phone";
import { createGuests, deleteGuest, logout, updateGuest, type CreatedLink } from "./actions";

export interface DashboardGuest {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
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

/** Opens WhatsApp straight to the guest's chat when we have their number */
const whatsappShare = (name: string, link: string, phone?: string | null) =>
  `https://wa.me/${phone ?? ""}?text=${encodeURIComponent(message(name, link))}`;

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

interface DraftGuest {
  key: number;
  name: string;
  phone: string;
  maxGuests: number;
  error?: string;
}

let draftKey = 0;
const emptyDraft = (): DraftGuest => ({ key: ++draftKey, name: "", phone: "", maxGuests: 1 });

function CreateLinks() {
  const router = useRouter();
  // first row has a fixed key so server and client render the same ids
  const [rows, setRows] = useState<DraftGuest[]>([{ key: 0, name: "", phone: "", maxGuests: 1 }]);
  const [created, setCreated] = useState<CreatedLink[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [copiedAll, setCopiedAll] = useState(false);

  const filled = rows.filter((r) => r.name.trim() || r.phone.trim());
  const update = (key: number, patch: Partial<DraftGuest>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch, error: undefined } : r)));
  const remove = (key: number) =>
    setRows((rs) => (rs.length === 1 ? [emptyDraft()] : rs.filter((r) => r.key !== key)));

  const submit = () =>
    start(async () => {
      setError("");
      // quick checks before sending
      let bad = false;
      const checked = filled.map((r) => {
        const err = r.name.trim().length < 2 ? "Enter a name" : !r.phone.trim() ? "Enter their WhatsApp number" : undefined;
        if (err) bad = true;
        return { ...r, error: err };
      });
      if (bad) {
        setRows(checked);
        return;
      }

      const res = await createGuests({
        guests: filled.map((r) => ({ name: r.name, phone: r.phone, maxGuests: r.maxGuests })),
      });
      if (!res.ok) return setError(res.error);
      setCreated(res.created);
      // keep only the rows that need fixing
      const failed = res.problems.map((p) => ({ ...filled[p.index], error: p.reason }));
      setRows(failed.length ? failed : [emptyDraft()]);
      if (failed.length) setError(`${failed.length} not created — fix the highlighted ${failed.length === 1 ? "row" : "rows"}.`);
      router.refresh();
    });

  return (
    <Card title="Create invite links">
      <p className="-mt-2 mb-4 text-xs text-navy/60">
        Use the WhatsApp number you&apos;ll send the invite to — guests must confirm with that same number. Each number
        can only be used once.
      </p>

      <ul className="grid gap-3">
        {rows.map((r, i) => (
          <li key={r.key} className={`rounded-2xl border p-3 ${r.error ? "border-burgundy/60 bg-burgundy/5" : "border-caramel/30 bg-white/50"}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-navy/50">Guest {i + 1}</span>
              {(rows.length > 1 || r.name || r.phone) && (
                <button
                  type="button"
                  onClick={() => remove(r.key)}
                  className="text-xs font-semibold text-burgundy hover:underline"
                  aria-label={`Remove guest ${i + 1}`}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_auto]">
              <div>
                <label htmlFor={`name-${r.key}`} className="mb-1 block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-navy/70">
                  Name
                </label>
                <input
                  id={`name-${r.key}`}
                  className="field py-2.5"
                  placeholder="e.g. Jean-Paul Mbarga"
                  autoComplete="off"
                  value={r.name}
                  onChange={(e) => update(r.key, { name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor={`phone-${r.key}`} className="mb-1 block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-navy/70">
                  WhatsApp number
                </label>
                <input
                  id={`phone-${r.key}`}
                  className="field py-2.5"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  placeholder="e.g. 677 12 34 56"
                  value={r.phone}
                  onChange={(e) => update(r.key, { phone: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor={`max-${r.key}`} className="mb-1 block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-navy/70">
                  People
                </label>
                <select
                  id={`max-${r.key}`}
                  className="field w-full py-2.5 sm:w-auto"
                  value={r.maxGuests}
                  onChange={(e) => update(r.key, { maxGuests: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? "1" : `Up to ${n}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {r.error && <p className="mt-2 text-sm text-burgundy">{r.error}</p>}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, emptyDraft()])}
          className="btn-outline rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          + Add another guest
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending || filled.length === 0}
          className="btn-gold rounded-full px-7 py-3.5 text-[0.75rem] font-semibold uppercase tracking-[0.22em] disabled:opacity-50"
        >
          {pending ? "Creating…" : filled.length > 1 ? `Create ${filled.length} links` : "Create link"}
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
                  const ok = await copy(created.map((g) => message(g.name, g.url)).join("\n\n— — —\n\n"));
                  setCopiedAll(ok);
                  setTimeout(() => setCopiedAll(false), 1800);
                }}
                className="btn-outline rounded-full px-4 py-2 text-xs font-semibold"
              >
                {copiedAll ? "Copied!" : "Copy all invitations"}
              </button>
            )}
          </div>
          <ul className="grid gap-3">
            {created.map((g) => (
              <LinkRow key={g.id} name={g.name} url={g.url} phone={g.phone} />
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function LinkRow({ name, url, phone }: { name: string; url: string; phone: string }) {
  const [copied, setCopied] = useState<"" | "link" | "msg">("");
  const flash = (k: "link" | "msg") => {
    setCopied(k);
    setTimeout(() => setCopied(""), 1600);
  };
  return (
    <li className="rounded-xl border border-caramel/25 bg-pearl p-3">
      <p className="font-display text-lg font-semibold text-navy">{name}</p>
      <p className="text-xs font-medium text-navy/70">{formatPhone(phone)}</p>
      <p className="mt-0.5 break-all text-xs text-navy/60">{url}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <SmallButton primary onClick={async () => (await copy(message(name, url))) && flash("msg")}>
          {copied === "msg" ? "Copied!" : "Copy invitation"}
        </SmallButton>
        <SmallButton onClick={async () => (await copy(url)) && flash("link")}>
          {copied === "link" ? "Copied!" : "Link only"}
        </SmallButton>
        <a
          href={whatsappShare(name, url, phone)}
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

function SmallButton({
  children,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? "rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-gold-light hover:bg-royal"
          : "rounded-full border border-caramel/60 px-3.5 py-1.5 text-xs font-semibold text-navy hover:bg-navy hover:text-pearl"
      }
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
        (!s || g.name.toLowerCase().includes(s) || (g.phone ?? "").includes(s.replace(/\D/g, "") || "~")) &&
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
          placeholder="Search name or number…"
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
  const [phone, setPhone] = useState(g.phone ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await updateGuest({ id: g.id, name, phone, maxGuests: max });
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
              <input className="field py-2" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
              <input
                className="field py-2"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="WhatsApp number"
                aria-label="WhatsApp number"
              />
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
                {g.phone ? formatPhone(g.phone) : <span className="text-burgundy">No number — add one so they can confirm</span>}
                {" · "}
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
            <SmallButton
              onClick={() => {
                setEditing(false);
                setName(g.name);
                setMax(g.maxGuests);
                setPhone(g.phone ?? "");
              }}
            >
              Cancel
            </SmallButton>
          </>
        ) : (
          <>
            <CopyButton text={message(g.name, g.url)} label="Copy invitation" primary />
            <CopyButton text={g.url} label="Link only" />
            <a
              href={whatsappShare(g.name, g.url, g.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#1f8f4e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#187540]"
            >
              WhatsApp
            </a>
            <a
              href={`/api/invitation?guest=${g.id}`}
              download
              title={g.rsvp ? "Invitation card with their pass code" : "Invitation card — no confirmation needed"}
              className="rounded-full bg-navy px-3.5 py-1.5 text-xs font-semibold text-pearl hover:bg-royal"
            >
              PDF invitation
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

function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <SmallButton
      primary={primary}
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
