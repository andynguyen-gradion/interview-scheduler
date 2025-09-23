"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type InterviewDto = { id: string; startAt: string; slug?: string | null };

export default function ReschedulePage() {
  const { token } = useParams<{ token: string }>();
  const [interview, setInterview] = useState<InterviewDto | null>(null);
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/public/reschedule/${token}`);
      if (res.ok) setInterview((await res.json()).interview);
    })();
  }, [token]);

  async function requestReschedule() {
    const res = await fetch(`/api/public/reschedule/${token}`, { method: "POST" });
    const j = await res.json();
    if (res.ok) {
      if (j.slug) router.push(`/book/${j.slug}`);
      else setMessage("Cancelled. Contact recruiter to rebook.");
    } else setMessage(j.error || "Failed");
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-3">Reschedule</h1>
      {interview && (
        <p className="mb-4">Current: {new Date(interview.startAt).toLocaleString()}</p>
      )}
      <button className="px-3 py-2 bg-black text-white rounded" onClick={requestReschedule}>Cancel and reschedule</button>
      {message && <p className="mt-3">{message}</p>}
    </div>
  );
}


