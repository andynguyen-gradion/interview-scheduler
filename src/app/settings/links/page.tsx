"use client";
import { useEffect, useMemo, useState } from "react";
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
  const [timeZones, setTimeZones] = useState<string[]>([]);
  const [tzOpen, setTzOpen] = useState(false);
  const [tzQuery, setTzQuery] = useState("");
  const filteredTimeZones = useMemo(() => {
    const q = tzQuery.toLowerCase();
    return q ? timeZones.filter((t) => t.toLowerCase().includes(q)) : timeZones;
  }, [tzQuery, timeZones]);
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
    // Populate time zone options from the runtime, fallback to common list
    const tzs = ((Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") || [
      "UTC",
      "America/Los_Angeles",
      "America/Chicago",
      "America/New_York",
      "Europe/London",
      "Europe/Berlin",
      "Asia/Singapore",
      "Asia/Ho_Chi_Minh",
      "Asia/Bangkok",
      "Asia/Tokyo",
      "Australia/Sydney",
    ]) as string[];
    setTimeZones(tzs);
    setTzQuery(timeZone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Booking Links</h1>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/dashboard" className="px-3 py-1.5 border rounded">Dashboard</Link>
          <Link href="/settings/integrations" className="px-3 py-1.5 border rounded">Integrations</Link>
        </div>
      </div>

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
          <div className="flex-1 relative">
            <label className="block text-sm text-gray-600 mb-1">Time zone</label>
            <div className="flex">
              <input
                className="w-full border rounded px-3 py-2"
                placeholder="Search time zones"
                value={tzQuery}
                onChange={(e) => { setTzQuery(e.target.value); setTzOpen(true); }}
                onFocus={() => setTzOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const exact = timeZones.find((t) => t.toLowerCase() === tzQuery.toLowerCase());
                    const pick = exact || filteredTimeZones[0];
                    if (pick) {
                      setTimeZone(pick);
                      setTzQuery(pick);
                    }
                    setTzOpen(false);
                  } else if (e.key === "Escape") {
                    setTzQuery(timeZone);
                    setTzOpen(false);
                  }
                }}
              />
            </div>
            {tzOpen && (
              <div className="absolute z-10 mt-1 w-full max-h-60 overflow-auto rounded border bg-white shadow">
                {filteredTimeZones.length === 0 && (
                  <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
                )}
                {filteredTimeZones.map((tz) => (
                  <button
                    type="button"
                    key={tz}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 active:bg-gray-100 cursor-pointer transition"
                    onClick={() => { setTimeZone(tz); setTzQuery(tz); setTzOpen(false); }}
                  >
                    {tz}
                  </button>
                ))}
              </div>
            )}
            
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


