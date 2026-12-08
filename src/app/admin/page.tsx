"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  GitBranch,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import {
  BannerNotice,
  SectionHeader,
  secondaryBtnCls,
} from "@/components/ui";

interface OverviewResponse {
  stats: {
    leaveTypesTotal: number;
    leaveTypesActive: number;
    policiesTotal: number;
    policiesActive: number;
    totalRules: number;
    calendarsTotal: number;
    totalHolidays: number;
    weeklyOffsTotal: number;
    workflowsTotal: number;
    compOffEnabled: boolean;
    wfhEnabled: boolean;
  };
  recentLogs: {
    _id: string;
    adminEmail: string;
    module: string;
    action: string;
    summary: string;
    createdAt: string;
  }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function fetchOverview() {
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (res.ok) {
        setData(json);
      } else {
        setNotice({
          type: "error",
          message: json.error || "Unable to load overview.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error loading overview." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/overview");
        const json = await res.json();
        if (!active) return;
        if (res.ok) {
          setData(json);
        } else {
          setNotice({
            type: "error",
            message: json.error || "Unable to load overview.",
          });
        }
      } catch {
        if (active) {
          setNotice({
            type: "error",
            message: "Network error loading overview.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function handleResetDefaults() {
    if (
      !window.confirm(
        "Restore default seed configurations? Existing leave configuration records will be replaced with defaults."
      )
    ) {
      return;
    }
    setResetting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/seed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setNotice({
          type: "error",
          message: json.error || "Failed to restore defaults.",
        });
      } else {
        setNotice({
          type: "success",
          message: "Default leave configurations restored in MongoDB.",
        });
        await fetchOverview();
      }
    } catch {
      setNotice({ type: "error", message: "Network error resetting data." });
    } finally {
      setResetting(false);
    }
  }

  const stats = data?.stats;

  const modules = [
    {
      title: "Leave Types",
      href: "/admin/leave-types",
      icon: Tag,
      metric: stats
        ? `${stats.leaveTypesActive} active / ${stats.leaveTypesTotal} total`
        : "—",
      detail: "Paid/unpaid types, units, half-day support, attachment thresholds",
    },
    {
      title: "Leave Policies & Rules",
      href: "/admin/policies",
      icon: Layers,
      metric: stats
        ? `${stats.policiesTotal} policies · ${stats.totalRules} rules`
        : "—",
      detail:
        "Accrual cycles, carry-forward, encashment, sandwich rule, notice & blackouts",
    },
    {
      title: "Holiday Calendars & Weekly Offs",
      href: "/admin/holidays",
      icon: CalendarDays,
      metric: stats
        ? `${stats.calendarsTotal} calendars · ${stats.totalHolidays} holidays · ${stats.weeklyOffsTotal} weekly-offs`
        : "—",
      detail:
        "Location-scoped mandatory & optional holidays plus Sat/Sun or alternate off patterns",
    },
    {
      title: "Approval Workflows",
      href: "/admin/workflows",
      icon: GitBranch,
      metric: stats ? `${stats.workflowsTotal} configured` : "—",
      detail:
        "Multi-level manager/HR routing, conditional escalations, SLA auto-actions",
    },
    {
      title: "Comp-Off & WFH / On-Duty",
      href: "/admin/special-configs",
      icon: SlidersHorizontal,
      metric: stats
        ? `Comp-Off ${stats.compOffEnabled ? "On" : "Off"} · WFH ${stats.wfhEnabled ? "On" : "Off"}`
        : "—",
      detail:
        "Attendance credit thresholds, FIFO expiry, WFH quotas, geo-fence waivers",
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Leave Configuration Overview"
        description="Central workspace for configuring leave rules, calendars, and approval policies."
        actions={
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={resetting}
            className={secondaryBtnCls}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {resetting ? "Restoring..." : "Restore Defaults"}
          </button>
        }
      />

      {notice ? (
        <BannerNotice
          type={notice.type}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {/* Top KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">Leave Types</div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900">
            {loading ? "—" : stats?.leaveTypesActive ?? 0}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {stats ? `${stats.leaveTypesTotal} configured` : "Loading..."}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">
            Active Policies
          </div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900">
            {loading ? "—" : stats?.policiesActive ?? 0}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {stats ? `${stats.totalRules} type rules mapped` : "Loading..."}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">
            Holidays & Offs
          </div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900">
            {loading ? "—" : stats?.totalHolidays ?? 0}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {stats
              ? `${stats.calendarsTotal} calendars · ${stats.weeklyOffsTotal} off rules`
              : "Loading..."}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <div className="text-xs font-medium text-zinc-500">
            Approval Workflows
          </div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900">
            {loading ? "—" : stats?.workflowsTotal ?? 0}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            Multi-level & SLA rules
          </div>
        </div>
      </div>

      {/* Configuration Modules */}
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-900">
            Configuration Modules
          </h2>
        </div>
        <div className="divide-y divide-zinc-200">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-zinc-50"
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-semibold text-zinc-900">
                        {mod.title}
                      </span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600">
                        {mod.metric}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">{mod.detail}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Configuration Audit Trail */}
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-900">
            Recent Configuration Changes
          </h2>
        </div>
        {loading ? (
          <div className="px-5 py-8 text-sm text-zinc-400">
            Loading audit history...
          </div>
        ) : !data?.recentLogs?.length ? (
          <div className="px-5 py-8 text-sm text-zinc-400">
            No configuration changes recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                  <th className="px-5 py-2.5">Module</th>
                  <th className="px-5 py-2.5">Action</th>
                  <th className="px-5 py-2.5">Summary</th>
                  <th className="px-5 py-2.5">Changed by</th>
                  <th className="px-5 py-2.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.recentLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-50/60">
                    <td className="px-5 py-2.5 font-mono text-xs text-zinc-700">
                      {log.module}
                    </td>
                    <td className="px-5 py-2.5">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-zinc-700">{log.summary}</td>
                    <td className="px-5 py-2.5 text-xs text-zinc-500">
                      {log.adminEmail}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs text-zinc-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
