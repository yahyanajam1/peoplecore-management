import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  ShieldCheck,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.10),transparent_36%),linear-gradient(to_bottom,_#fafafa,_#f4f5f7)]" />
        <div className="absolute -left-32 top-[12%] h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl" />
        <div className="absolute -right-28 bottom-[8%] h-96 w-96 rounded-full bg-sky-300/25 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#94a3b8_0.7px,transparent_0.7px)] [background-size:26px_26px] opacity-[0.14]" />
        <div className="absolute left-[14%] top-[16%] h-14 w-14 rotate-12 rounded-2xl border border-indigo-300/30" />
        <div className="absolute bottom-[18%] right-[14%] h-24 w-24 rounded-full border border-sky-400/25" />
      </div>

      <section className="w-full max-w-3xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm">
            <CalendarCheck2 className="h-6 w-6" />
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">
            PeopleCore
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
            Welcome
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-500">
            Manage your people, leave, and workplace policies in one place.
          </p>
        </div>

        <div className="mx-auto max-w-sm">
          <Link
            href="/login"
            className="group block rounded-xl border border-zinc-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
          >
            <div className="mb-5 flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-zinc-900">
              PeopleOps Lead
            </h2>
            <p className="mt-1.5 min-h-10 text-sm leading-5 text-zinc-500">
              Manage people records, leave programs, and approval workflows.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600">
              Continue to PeopleCore
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>

        <p className="mt-8 text-center text-xs text-zinc-400">
          Secure leave and attendance management
        </p>
      </section>
    </main>
  );
}
