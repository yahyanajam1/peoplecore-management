"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  BannerNotice,
  Modal,
  SectionHeader,
  StatusPill,
  ToggleSwitch,
  inputCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "@/components/ui";
import type {
  HolidayCalendarItem,
  HolidayEntry,
  WeeklyOffItem,
  WeeklyOffPattern,
} from "@/types/leave";

const WEEK_DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

function parseCsv(v: string): string[] {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function HolidaysAndWeeklyOffsPage() {
  const [tab, setTab] = useState<"calendars" | "weekly-offs">("calendars");
  const [calendars, setCalendars] = useState<HolidayCalendarItem[]>([]);
  const [weeklyOffs, setWeeklyOffs] = useState<WeeklyOffItem[]>([]);
  const [selectedCalId, setSelectedCalId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Calendar Modal
  const [calModalOpen, setCalModalOpen] = useState(false);
  const [editingCalId, setEditingCalId] = useState<string | null>(null);
  const [calForm, setCalForm] = useState({
    name: "",
    year: 2026,
    legalEntity: "Acme Tech India Pvt Ltd",
    state: "",
    locations: "",
    optionalHolidayQuota: 2,
    isActive: true,
  });

  // Add Holiday Entry state
  const [holidayDraft, setHolidayDraft] = useState<HolidayEntry>({
    date: "2026-01-26",
    name: "",
    type: "MANDATORY",
    applicableLocations: [],
    isRecurring: false,
  });
  const [holidayLocText, setHolidayLocText] = useState("");

  // Weekly Off Modal
  const [woModalOpen, setWoModalOpen] = useState(false);
  const [editingWoId, setEditingWoId] = useState<string | null>(null);
  const [woForm, setWoForm] = useState({
    name: "",
    description: "",
    locations: "",
    patternType: "FIXED" as WeeklyOffPattern,
    offDays: ["SATURDAY", "SUNDAY"] as string[],
    alternateWeeks: "2, 4",
    isActive: true,
  });

  async function loadData(preferredCalId?: string) {
    try {
      const [calRes, woRes] = await Promise.all([
        fetch("/api/admin/holidays"),
        fetch("/api/admin/weekly-offs"),
      ]);
      const calJson = await calRes.json();
      const woJson = await woRes.json();

      if (calRes.ok && woRes.ok) {
        const calList: HolidayCalendarItem[] = calJson.items || [];
        setCalendars(calList);
        setWeeklyOffs(woJson.items || []);

        setSelectedCalId((prev) => {
          if (preferredCalId) return preferredCalId;
          if (calList.some((c) => c._id === prev)) return prev;
          return calList[0]?._id || "";
        });
      } else {
        setNotice({
          type: "error",
          message: calJson.error || woJson.error || "Failed to load calendars.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error loading calendars." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [calRes, woRes] = await Promise.all([
          fetch("/api/admin/holidays"),
          fetch("/api/admin/weekly-offs"),
        ]);
        const calJson = await calRes.json();
        const woJson = await woRes.json();
        if (!active) return;

        if (calRes.ok && woRes.ok) {
          const calList: HolidayCalendarItem[] = calJson.items || [];
          setCalendars(calList);
          setWeeklyOffs(woJson.items || []);
          setSelectedCalId(calList[0]?._id || "");
        } else {
          setNotice({
            type: "error",
            message: calJson.error || woJson.error || "Failed to load calendars.",
          });
        }
      } catch {
        if (active) {
          setNotice({
            type: "error",
            message: "Network error loading calendars.",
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

  const selectedCal = calendars.find((c) => c._id === selectedCalId) || null;

  function openNewCalendar() {
    setEditingCalId(null);
    setCalForm({
      name: "",
      year: new Date().getFullYear(),
      legalEntity: "Acme Tech India Pvt Ltd",
      state: "",
      locations: "",
      optionalHolidayQuota: 2,
      isActive: true,
    });
    setCalModalOpen(true);
  }

  function openEditCalendar(cal: HolidayCalendarItem) {
    setEditingCalId(cal._id);
    setCalForm({
      name: cal.name,
      year: cal.year,
      legalEntity: cal.legalEntity,
      state: cal.state,
      locations: cal.locations.join(", "),
      optionalHolidayQuota: cal.optionalHolidayQuota,
      isActive: cal.isActive,
    });
    setCalModalOpen(true);
  }

  async function saveCalendar(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingCalId
        ? `/api/admin/holidays/${editingCalId}`
        : "/api/admin/holidays";
      const method = editingCalId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...calForm,
          locations: parseCsv(calForm.locations),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", message: json.error || "Save failed." });
        return;
      }
      setCalModalOpen(false);
      setNotice({
        type: "success",
        message: editingCalId
          ? `Updated calendar "${json.item.name}".`
          : `Created calendar "${json.item.name}".`,
      });
      await loadData(json.item._id);
    } catch {
      setNotice({ type: "error", message: "Network error saving calendar." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteCalendar(cal: HolidayCalendarItem) {
    if (!window.confirm(`Delete holiday calendar "${cal.name}"?`)) return;
    const res = await fetch(`/api/admin/holidays/${cal._id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "success", message: `Deleted "${cal.name}".` });
      await loadData();
    }
  }

  async function addHolidayEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCal || !holidayDraft.name.trim() || !holidayDraft.date) return;

    const entry: HolidayEntry = {
      ...holidayDraft,
      name: holidayDraft.name.trim(),
      applicableLocations: parseCsv(holidayLocText).length
        ? parseCsv(holidayLocText)
        : selectedCal.locations,
    };

    const nextHolidays = [...selectedCal.holidays, entry].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const res = await fetch(`/api/admin/holidays/${selectedCal._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holidays: nextHolidays }),
    });
    const json = await res.json();
    if (res.ok) {
      setCalendars((prev) =>
        prev.map((c) => (c._id === json.item._id ? json.item : c))
      );
      setHolidayDraft({
        date: `${selectedCal.year}-01-01`,
        name: "",
        type: "MANDATORY",
        applicableLocations: [],
        isRecurring: false,
      });
      setHolidayLocText("");
      setNotice({ type: "success", message: `Added holiday "${entry.name}".` });
    } else {
      setNotice({ type: "error", message: json.error || "Failed to add holiday." });
    }
  }

  async function removeHolidayEntry(idx: number) {
    if (!selectedCal) return;
    const nextHolidays = selectedCal.holidays.filter((_, i) => i !== idx);
    const res = await fetch(`/api/admin/holidays/${selectedCal._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ holidays: nextHolidays }),
    });
    const json = await res.json();
    if (res.ok) {
      setCalendars((prev) =>
        prev.map((c) => (c._id === json.item._id ? json.item : c))
      );
      setNotice({ type: "success", message: "Removed holiday." });
    }
  }

  function openNewWeeklyOff() {
    setEditingWoId(null);
    setWoForm({
      name: "",
      description: "",
      locations: "",
      patternType: "FIXED",
      offDays: ["SATURDAY", "SUNDAY"],
      alternateWeeks: "2, 4",
      isActive: true,
    });
    setWoModalOpen(true);
  }

  function openEditWeeklyOff(wo: WeeklyOffItem) {
    setEditingWoId(wo._id);
    setWoForm({
      name: wo.name,
      description: wo.description || "",
      locations: wo.locations.join(", "),
      patternType: wo.patternType,
      offDays: wo.offDays,
      alternateWeeks: (wo.alternateWeeks || []).join(", "),
      isActive: wo.isActive,
    });
    setWoModalOpen(true);
  }

  async function saveWeeklyOff(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingWoId
        ? `/api/admin/weekly-offs/${editingWoId}`
        : "/api/admin/weekly-offs";
      const method = editingWoId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: woForm.name,
          description: woForm.description,
          locations: parseCsv(woForm.locations),
          patternType: woForm.patternType,
          offDays: woForm.offDays,
          alternateWeeks:
            woForm.patternType === "ALTERNATE_SATURDAYS"
              ? parseCsv(woForm.alternateWeeks).map(Number).filter(Boolean)
              : [],
          isActive: woForm.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", message: json.error || "Save failed." });
        return;
      }
      setWoModalOpen(false);
      setNotice({
        type: "success",
        message: editingWoId
          ? "Updated weekly-off policy."
          : "Created weekly-off policy.",
      });
      await loadData();
    } catch {
      setNotice({ type: "error", message: "Network error saving weekly-off." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteWeeklyOff(wo: WeeklyOffItem) {
    if (!window.confirm(`Delete weekly-off policy "${wo.name}"?`)) return;
    const res = await fetch(`/api/admin/weekly-offs/${wo._id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "success", message: `Deleted "${wo.name}".` });
      await loadData();
    }
  }

  function toggleOffDay(day: string) {
    setWoForm((prev) => ({
      ...prev,
      offDays: prev.offDays.includes(day)
        ? prev.offDays.filter((d) => d !== day)
        : [...prev.offDays, day],
    }));
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Holiday Calendars & Weekly Offs"
        description="Configure location-scoped mandatory/optional holidays and weekly off schedules."
        actions={
          tab === "calendars" ? (
            <button
              type="button"
              onClick={openNewCalendar}
              className={primaryBtnCls}
            >
              <Plus className="h-4 w-4" />
              New Calendar
            </button>
          ) : (
            <button
              type="button"
              onClick={openNewWeeklyOff}
              className={primaryBtnCls}
            >
              <Plus className="h-4 w-4" />
              New Weekly-Off Policy
            </button>
          )
        }
      />

      {notice ? (
        <BannerNotice
          type={notice.type}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {/* Tabs */}
      <div className="flex gap-6 border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setTab("calendars")}
          className={`border-b-2 pb-2.5 text-sm font-medium transition-colors ${
            tab === "calendars"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Holiday Calendars ({calendars.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("weekly-offs")}
          className={`border-b-2 pb-2.5 text-sm font-medium transition-colors ${
            tab === "weekly-offs"
              ? "border-zinc-900 text-zinc-900"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          Weekly-Off Policies ({weeklyOffs.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-400">
          Loading...
        </div>
      ) : tab === "calendars" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Calendar List */}
          <div className="space-y-2.5 lg:col-span-4">
            {calendars.map((cal) => (
              <div
                key={cal._id}
                onClick={() => setSelectedCalId(cal._id)}
                className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                  cal._id === selectedCalId
                    ? "border-zinc-900 bg-white shadow-xs"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-zinc-900">{cal.name}</div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {cal.legalEntity} &middot; {cal.year}
                    </div>
                  </div>
                  <StatusPill active={cal.isActive} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    {cal.holidays.length} holidays &middot; Pick{" "}
                    {cal.optionalHolidayQuota} optional
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditCalendar(cal);
                      }}
                      className="rounded p-1 text-zinc-400 hover:text-zinc-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCalendar(cal);
                      }}
                      className="rounded p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Holiday Entries for Selected Calendar */}
          <div className="lg:col-span-8">
            {!selectedCal ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
                Select or create a holiday calendar.
              </div>
            ) : (
              <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">
                      {selectedCal.name} ({selectedCal.year})
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Locations: {selectedCal.locations.join(", ") || "All"}{" "}
                      &middot; Optional holiday quota:{" "}
                      {selectedCal.optionalHolidayQuota}
                    </p>
                  </div>
                </div>

                {/* Add Holiday Inline Form */}
                <form
                  onSubmit={addHolidayEntry}
                  className="grid grid-cols-1 gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <input
                      type="date"
                      required
                      value={holidayDraft.date}
                      onChange={(e) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          date: e.target.value,
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      required
                      placeholder="Holiday name"
                      value={holidayDraft.name}
                      onChange={(e) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          name: e.target.value,
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <select
                      value={holidayDraft.type}
                      onChange={(e) =>
                        setHolidayDraft({
                          ...holidayDraft,
                          type: e.target.value as "MANDATORY" | "OPTIONAL",
                        })
                      }
                      className={inputCls}
                    >
                      <option value="MANDATORY">Mandatory</option>
                      <option value="OPTIONAL">Optional</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Locations"
                      value={holidayLocText}
                      onChange={(e) => setHolidayLocText(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-600">
                      <input
                        type="checkbox"
                        checked={holidayDraft.isRecurring}
                        onChange={(e) =>
                          setHolidayDraft({
                            ...holidayDraft,
                            isRecurring: e.target.checked,
                          })
                        }
                        className="rounded border-zinc-300"
                      />
                      Recurring
                    </label>
                    <button type="submit" className={primaryBtnCls}>
                      Add
                    </button>
                  </div>
                </form>

                {/* Holidays Table */}
                <div className="overflow-x-auto rounded-lg border border-zinc-200">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Holiday Name</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Locations</th>
                        <th className="px-4 py-2.5">Recurring</th>
                        <th className="px-4 py-2.5 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {selectedCal.holidays.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-6 text-center text-xs text-zinc-400"
                          >
                            No holidays in this calendar yet.
                          </td>
                        </tr>
                      ) : (
                        selectedCal.holidays.map((h, idx) => (
                          <tr key={`${h.date}-${h.name}-${idx}`}>
                            <td className="px-4 py-2.5 font-mono text-xs text-zinc-700">
                              {h.date}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-zinc-900">
                              {h.name}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${
                                  h.type === "MANDATORY"
                                    ? "bg-zinc-900 text-white"
                                    : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20"
                                }`}
                              >
                                {h.type}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-zinc-500">
                              {(h.applicableLocations || []).join(", ") || "All"}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-zinc-500">
                              {h.isRecurring ? "Yearly" : "One-time"}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => removeHolidayEntry(idx)}
                                className="rounded p-1 text-zinc-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Weekly Off Policies Table */
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                <th className="px-5 py-3">Policy Name</th>
                <th className="px-5 py-3">Pattern</th>
                <th className="px-5 py-3">Off Days</th>
                <th className="px-5 py-3">Locations</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {weeklyOffs.map((wo) => (
                <tr key={wo._id} className="hover:bg-zinc-50/60">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-zinc-900">{wo.name}</div>
                    {wo.description ? (
                      <div className="text-xs text-zinc-500">
                        {wo.description}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-700">
                    {wo.patternType}
                    {wo.alternateWeeks?.length
                      ? ` (Weeks ${wo.alternateWeeks.join(", ")})`
                      : ""}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-600">
                    {wo.offDays.join(", ")}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-zinc-500">
                    {wo.locations.join(", ") || "All"}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusPill active={wo.isActive} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditWeeklyOff(wo)}
                      className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWeeklyOff(wo)}
                      className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Holiday Calendar Modal */}
      <Modal
        open={calModalOpen}
        onClose={() => setCalModalOpen(false)}
        title={
          editingCalId ? "Edit Holiday Calendar" : "Create Holiday Calendar"
        }
      >
        <form onSubmit={saveCalendar} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Calendar Name</label>
              <input
                type="text"
                required
                value={calForm.name}
                onChange={(e) =>
                  setCalForm({ ...calForm, name: e.target.value })
                }
                placeholder="Bangalore Office 2026"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Year</label>
              <input
                type="number"
                required
                value={calForm.year}
                onChange={(e) =>
                  setCalForm({ ...calForm, year: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Legal Entity</label>
              <input
                type="text"
                value={calForm.legalEntity}
                onChange={(e) =>
                  setCalForm({ ...calForm, legalEntity: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>State / Region</label>
              <input
                type="text"
                value={calForm.state}
                onChange={(e) =>
                  setCalForm({ ...calForm, state: e.target.value })
                }
                placeholder="Karnataka"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Locations (comma-separated)</label>
              <input
                type="text"
                value={calForm.locations}
                onChange={(e) =>
                  setCalForm({ ...calForm, locations: e.target.value })
                }
                placeholder="Bangalore"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Optional Holiday Quota</label>
              <input
                type="number"
                min={0}
                value={calForm.optionalHolidayQuota}
                onChange={(e) =>
                  setCalForm({
                    ...calForm,
                    optionalHolidayQuota: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <ToggleSwitch
            checked={calForm.isActive}
            onChange={(v) => setCalForm({ ...calForm, isActive: v })}
            label="Calendar Active"
          />

          <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={() => setCalModalOpen(false)}
              className={secondaryBtnCls}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? "Saving..." : "Save Calendar"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Weekly Off Modal */}
      <Modal
        open={woModalOpen}
        onClose={() => setWoModalOpen(false)}
        title={
          editingWoId ? "Edit Weekly-Off Policy" : "Create Weekly-Off Policy"
        }
      >
        <form onSubmit={saveWeeklyOff} className="space-y-4">
          <div>
            <label className={labelCls}>Policy Name</label>
            <input
              type="text"
              required
              value={woForm.name}
              onChange={(e) => setWoForm({ ...woForm, name: e.target.value })}
              placeholder="Standard 5-Day Week"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input
              type="text"
              value={woForm.description}
              onChange={(e) =>
                setWoForm({ ...woForm, description: e.target.value })
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Pattern Type</label>
              <select
                value={woForm.patternType}
                onChange={(e) =>
                  setWoForm({
                    ...woForm,
                    patternType: e.target.value as WeeklyOffPattern,
                  })
                }
                className={inputCls}
              >
                <option value="FIXED">Fixed Weekly Offs</option>
                <option value="ALTERNATE_SATURDAYS">Alternate Saturdays</option>
                <option value="ROTATING">Rotating Shift Offs</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Locations (comma-separated)</label>
              <input
                type="text"
                value={woForm.locations}
                onChange={(e) =>
                  setWoForm({ ...woForm, locations: e.target.value })
                }
                placeholder="Bangalore, Delhi"
                className={inputCls}
              />
            </div>
          </div>

          {woForm.patternType === "ALTERNATE_SATURDAYS" ? (
            <div>
              <label className={labelCls}>
                Off Saturday Week Numbers (e.g. 2, 4)
              </label>
              <input
                type="text"
                value={woForm.alternateWeeks}
                onChange={(e) =>
                  setWoForm({ ...woForm, alternateWeeks: e.target.value })
                }
                className={inputCls}
              />
            </div>
          ) : null}

          <div>
            <label className={labelCls}>Off Days</label>
            <div className="flex flex-wrap gap-2">
              {WEEK_DAYS.map((day) => {
                const selected = woForm.offDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleOffDay(day)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <ToggleSwitch
            checked={woForm.isActive}
            onChange={(v) => setWoForm({ ...woForm, isActive: v })}
            label="Policy Active"
          />

          <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={() => setWoModalOpen(false)}
              className={secondaryBtnCls}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? "Saving..." : "Save Weekly-Off Policy"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
