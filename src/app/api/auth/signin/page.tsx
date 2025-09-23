"use client";
import Link from "next/link";

export default function SignInPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-sm border rounded p-6 space-y-4 text-center">
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="text-sm text-gray-600">Use your Google account to continue.</p>
        <Link href="/api/auth/signin/google" className="inline-flex items-center justify-center px-4 py-2 rounded bg-black text-white">
          Continue with Google
        </Link>
      </div>
    </div>
  );
}


