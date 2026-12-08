"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { inputCls, labelCls, primaryBtnCls } from "@/components/ui";

export function RoleLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@company.com");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please verify the server is running.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f7f8fa] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to welcome
        </Link>

        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight text-zinc-900">
              PeopleCore
            </div>
            <div className="text-xs text-zinc-500">
              PeopleOps workspace
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-7 shadow-xs">
          <div className="mb-6">
            <h1 className="text-lg font-semibold text-zinc-900">
              PeopleOps Lead Sign In
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Access people records, leave programs, policies, and approval workflows.
            </p>
          </div>

          {error ? (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className={labelCls}>Work Email</label>
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="password" className={labelCls}>Password</label>
              <div className="relative">
                <input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-10`} />
                <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 hover:text-zinc-600" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={`${primaryBtnCls} mt-2 w-full py-2.5`}>
              <Lock className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign in to PeopleOps"}
            </button>
          </form>

          <div className="mt-6 border-t border-zinc-100 pt-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Demo PeopleOps account</span>
              <button type="button" onClick={() => { setEmail("admin@company.com"); setPassword("Admin@123"); }} className="font-medium text-indigo-600 hover:text-indigo-700">Fill credentials</button>
            </div>
            <div className="mt-1.5 rounded-md bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-600">admin@company.com &middot; Admin@123</div>
          </div>

          <p className="mt-5 text-center text-sm text-zinc-500">
            New to PeopleCore?{" "}
            <Link
              href="/register"
              className="font-medium text-indigo-600 hover:text-indigo-700"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
