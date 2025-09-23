"use client";
import Link from "next/link";

export default function IntegrationsPage() {
  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Integrations</h1>
      <div className="border rounded p-4 flex items-center justify-between">
        <div>
          <div className="font-medium">Google Calendar</div>
          <div className="text-sm text-gray-500">Connect to fetch availability and create events.</div>
        </div>
        <Link href="/api/integrations/google/calendar/connect" className="px-3 py-2 bg-black text-white rounded">
          Connect
        </Link>
      </div>
    </div>
  );
}


