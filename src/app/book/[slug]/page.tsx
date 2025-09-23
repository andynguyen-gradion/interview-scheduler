"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Slot = { start: string; end: string; local?: { start: string; end: string } };

export default function BookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [link, setLink] = useState<{
    slug: string;
    title?: string | null;
    durationMin: number;
    timeZone: string;
    workingHours?: { days?: number[]; start?: string; end?: string } | null;
    bufferMin: number;
    minLeadMin: number;
    days: number;
  } | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const linkRes = await fetch(`/api/public/booking-links/${slug}`);
        if (!linkRes.ok) throw new Error("Link not found");
        const linkJson = await linkRes.json();
        setLink(linkJson.link);
        const slotsRes = await fetch(`/api/public/booking-links/${slug}/slots`);
        const slotsJson = await slotsRes.json();
        setSlots(slotsJson.slots ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "Local", []);

  const grouped = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const d = new Date(s.start);
      const key = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return Array.from(map.entries());
  }, [slots]);

  if (loading) return <div className="p-6">Loading…</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!link) return <div className="p-6">Not found</div>;

  async function book(slot: Slot) {
    setMessage(null);
    if (!name || !email) {
      setMessage("Please enter your name and email");
      return;
    }
    setSubmitting(true);
    const res = await fetch(`/api/public/booking-links/${slug}/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateName: name, candidateEmail: email, start: slot.start, end: slot.end }),
    });
    if (res.ok) {
      setMessage("Booked! Check your email for confirmation.");
    } else {
      const j = await res.json().catch(() => ({}));
      if (res.status === 409 && j.error === "slot_conflict") {
        setMessage("That slot just got taken. Refreshing options…");
        const slotsRes = await fetch(`/api/public/booking-links/${slug}/slots`);
        const slotsJson = await slotsRes.json();
        setSlots(slotsJson.slots ?? []);
      } else {
        setMessage(`Failed to book: ${j.error || res.status}`);
      }
    }
    setSubmitting(false);
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{link.title || "Book an interview"}</h1>
        <p className="text-sm text-gray-600">Duration: {link.durationMin} min · Times shown in {tz}</p>
      </div>

      <form className="grid grid-cols-2 gap-3" onSubmit={(e) => e.preventDefault()}>
        <input
          className="border rounded px-3 py-2"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2"
          placeholder="Your email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </form>

      {message && (
        <div className="text-sm px-3 py-2 rounded border" role="status">{message}</div>
      )}

      {grouped.length === 0 ? (
        <div>No available slots in the next {link.days} days.</div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([day, items]) => (
            <div key={day}>
              <div className="font-medium mb-2">{day}</div>
              <div className="grid grid-cols-2 gap-3">
                {items.map((s) => (
                  <button
                    key={s.start}
                    disabled={submitting}
                    className="border rounded px-3 py-2 hover:bg-gray-50 text-left disabled:opacity-50"
                    onClick={() => book(s)}
                  >
                    <div className="text-sm text-gray-600">
                      {new Date(s.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(s.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


