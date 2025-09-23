"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Slot = { start: string; end: string; local?: { start: string; end: string } };

export default function BookingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [loading, setLoading] = useState(true);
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

  if (loading) return <div className="p-6">Loading…</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!link) return <div className="p-6">Not found</div>;

  async function book(slot: Slot) {
    const name = prompt("Your name");
    const email = prompt("Your email");
    if (!name || !email) return;
    const res = await fetch(`/api/public/booking-links/${slug}/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateName: name, candidateEmail: email, start: slot.start, end: slot.end }),
    });
    if (res.ok) {
      alert("Booked! Check your email for confirmation.");
    } else {
      const j = await res.json().catch(() => ({}));
      if (res.status === 409 && j.error === "slot_conflict") {
        alert("That slot just got taken. Refreshing options…");
        const slotsRes = await fetch(`/api/public/booking-links/${slug}/slots`);
        const slotsJson = await slotsRes.json();
        setSlots(slotsJson.slots ?? []);
        return;
      }
      alert(`Failed to book: ${j.error || res.status}`);
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-2">{link.title || "Book an interview"}</h1>
      <p className="text-sm text-gray-600 mb-4">Duration: {link.durationMin} min</p>
      <div className="grid grid-cols-2 gap-3">
        {slots.length === 0 && <div>No available slots in the next {link.days} days.</div>}
        {slots.map((s) => (
          <button
            key={s.start}
            className="border rounded px-3 py-2 hover:bg-gray-50 text-left"
            onClick={() => book(s)}
          >
            <div className="font-medium">{new Date(s.start).toLocaleDateString()}</div>
            <div className="text-sm text-gray-600">{new Date(s.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(s.end).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
          </button>
        ))}
      </div>
    </div>
  );
}


