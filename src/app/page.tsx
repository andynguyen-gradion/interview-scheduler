import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen font-sans">
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-lg font-semibold">AI Interview Scheduler</div>
          <nav className="flex items-center gap-4 text-sm">
            <a className="hover:underline" href="/dashboard">Dashboard</a>
            <a className="hover:underline" href="/settings/links">Booking Links</a>
            <Link className="px-3 py-1.5 rounded bg-black text-white" href="/api/auth/signin">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-16">
        <section className="text-center space-y-4">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Schedule interviews in minutes, not days</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Connect Google Calendar, share a booking link, and let candidates pick a time that works. Auto reminders and one‑click rescheduling included.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link className="px-5 py-2.5 rounded bg-black text-white" href="/api/auth/signin">Get started</Link>
            <a className="px-5 py-2.5 rounded border" href="/settings/links">Create a link</a>
          </div>
        </section>

        <section className="mt-16 grid sm:grid-cols-3 gap-6">
          <Feature title="Smart availability" desc="We check your calendar and suggest the best slots inside working hours." />
          <Feature title="Auto reminders" desc="T‑24h and T‑1h reminders reduce no‑shows for both sides." />
          <Feature title="One‑click reschedule" desc="Candidates can change a time via secure magic links." />
        </section>

        <section className="mt-16 grid md:grid-cols-3 gap-6">
          <Step n="1" title="Connect calendar" desc="/settings/integrations → Google Calendar" />
          <Step n="2" title="Create a link" desc="/settings/links → pick duration & timezone" />
          <Step n="3" title="Share & book" desc="Send /book/[slug] to candidates" />
        </section>
      </main>

      <footer className="border-t">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-gray-600 flex items-center justify-between">
          <span>© {new Date().getFullYear()} Interview Scheduler</span>
          <a className="hover:underline" href="/dashboard">Dashboard</a>
        </div>
      </footer>
    </div>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="border rounded p-5">
      <div className="font-medium mb-1">{title}</div>
      <div className="text-sm text-gray-600">{desc}</div>
    </div>
  );
}

function Step({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="rounded border p-5">
      <div className="text-xs text-gray-500 mb-1">Step {n}</div>
      <div className="font-medium mb-1">{title}</div>
      <div className="text-sm text-gray-600">{desc}</div>
    </div>
  );
}
