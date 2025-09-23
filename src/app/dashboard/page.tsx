import { headers } from "next/headers";
import Link from "next/link";

export default async function Dashboard() {
  const h = await headers();
  const base = process.env.APP_URL || "";
  const res = await fetch(`${base}/api/admin/analytics`, {
    headers: { cookie: h.get("cookie") || "" },
    cache: "no-store",
  });
  const data = res.ok ? await res.json() : { stats: {} };

  const linksRes = await fetch(`${base}/api/booking-links`, { headers: { cookie: h.get("cookie") || "" }, cache: "no-store" });
  const links: Array<{ id: string; slug: string; title: string | null; durationMin: number }> = linksRes.ok ? (await linksRes.json()).links : [];

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <section className="grid grid-cols-3 gap-4">
        <Stat label="Time to schedule (median)" value={`${data.stats?.medianTimeToScheduleHrs ?? "-"} h`} />
        <Stat label="Reschedule rate" value={`${data.stats?.rescheduleRatePct ?? 0}%`} />
        <Stat label="Interviews last 7d" value={data.stats?.count7d ?? 0} />
      </section>
      <section>
        <h2 className="text-xl font-medium mb-2">Your booking links</h2>
        <div className="space-y-2">
          {links.map((l) => (
            <div key={l.id} className="border rounded p-3 flex items-center justify-between">
              <div>
                <div className="font-medium">{l.title || l.slug}</div>
                <div className="text-sm text-gray-600">Duration: {l.durationMin} min</div>
              </div>
              <Link className="text-blue-600" href={`/book/${l.slug}`}>Open</Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border rounded p-4">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}


