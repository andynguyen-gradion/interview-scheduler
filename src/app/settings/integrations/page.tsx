"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function IntegrationsPage() {
  const sp = useSearchParams();
  const connected = sp.get("connected");
  const error = sp.get("error");
  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Integrations</h1>
      {connected && (
        <div className="text-sm border rounded px-3 py-2" role="status">Connected: {connected}</div>
      )}
      {error && (
        <div className="text-sm border rounded px-3 py-2 text-red-600" role="status">Error: {error}</div>
      )}
      <div className="border rounded p-4 flex items-center justify-between">
        <div>
          <div className="font-medium">Google Calendar</div>
          <div className="text-sm text-gray-500">Connect to fetch availability and create events.</div>
        </div>
        <Link href="/api/integrations/google/calendar/connect" className="px-3 py-2 bg-black text-white rounded">
          {connected === "google" ? "Reconnect" : "Connect"}
        </Link>
      </div>
    </div>
  );
}


