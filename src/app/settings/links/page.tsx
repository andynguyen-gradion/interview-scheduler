"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type BookingLink = {
  id: string;
  slug: string;
  title: string | null;
  durationMin: number;
  timeZone?: string;
};

export default function BookingLinksSettings() {
  const [links, setLinks] = useState<BookingLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [durationMin, setDurationMin] = useState<number>(30);
  const [timeZone, setTimeZone] = useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/booking-links", { cache: "no-store" });
    const j = await res.json();
    setLinks(j.links || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function createLink(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/booking-links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title || undefined, durationMin, timeZone }),
    });
    if (res.ok) {
      setTitle("");
      setDurationMin(30);
      await load();
      setMessage("Created");
    } else {
      const j = await res.json().catch(() => ({}));
      setMessage(j.error || "Failed");
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Booking Links</h1>

      <form onSubmit={createLink} className="border rounded p-4 space-y-3">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Title (optional)</label>
          <input className="w-full border rounded px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., 30-min Interview" />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">Duration (min)</label>
            <input type="number" min={15} step={5} className="w-full border rounded px-3 py-2" value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} />
          </div>
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">Time zone</label>
            <input className="w-full border rounded px-3 py-2" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} />
          </div>
        </div>
        <button type="submit" className="px-3 py-2 bg-black text-white rounded">Create link</button>
        {message && <span className="ml-3 text-sm">{message}</span>}
      </form>

      <div className="space-y-2">
        <h2 className="text-xl font-medium">Your links</h2>
        {loading && <div>Loading…</div>}
        {!loading && links.length === 0 && <div className="text-gray-600">No links yet.</div>}
        {links.map((l) => (
          <div key={l.id} className="border rounded p-3 flex items-center justify-between">
            <div>
              <div className="font-medium">{l.title || l.slug}</div>
              <div className="text-sm text-gray-600">{l.durationMin} min · {l.timeZone || ""}</div>
            </div>
            <Link href={`/book/${l.slug}`} className="text-blue-600">Open</Link>
          </div>
        ))}
      </div>
    </div>
  );
}


