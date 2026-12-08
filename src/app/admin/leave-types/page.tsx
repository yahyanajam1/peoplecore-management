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
import type { LeaveTypeItem, LeaveUnit } from "@/types/leave";

const COLOR_PRESETS = [
  "#4F46E5",
  "#DC2626",
  "#059669",
  "#D97706",
  "#0284C7",
  "#DB2777",
  "#475569",
  "#7C3AED",
];

const EMPTY_FORM = {
  code: "",
  name: "",
  description: "",
  isPaid: true,
  unit: "FULL_DAY" as LeaveUnit,
  allowHalfDay: true,
  color: "#4F46E5",
  requiresAttachmentAfterDays: 0,
  isActive: true,
};

export default function LeaveTypesPage() {
  const [items, setItems] = useState<LeaveTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function loadLeaveTypes() {
    try {
      const res = await fetch("/api/admin/leave-types");
      const json = await res.json();
      if (res.ok) {
        setItems(json.items || []);
      } else {
        setNotice({
          type: "error",
          message: json.error || "Failed to load leave types.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error loading leave types." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/leave-types");
        const json = await res.json();
        if (!active) return;
        if (res.ok) {
          setItems(json.items || []);
        } else {
          setNotice({
            type: "error",
            message: json.error || "Failed to load leave types.",
          });
        }
      } catch {
        if (active) {
          setNotice({
            type: "error",
            message: "Network error loading leave types.",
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

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(item: LeaveTypeItem) {
    setEditingId(item._id);
    setForm({
      code: item.code,
      name: item.name,
      description: item.description || "",
      isPaid: item.isPaid,
      unit: item.unit,
      allowHalfDay: item.allowHalfDay,
      color: item.color || "#4F46E5",
      requiresAttachmentAfterDays: item.requiresAttachmentAfterDays || 0,
      isActive: item.isActive,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    try {
      const url = editingId
        ? `/api/admin/leave-types/${editingId}`
        : "/api/admin/leave-types";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();

      if (!res.ok) {
        setNotice({
          type: "error",
          message: json.error || "Failed to save leave type.",
        });
        setSaving(false);
        return;
      }

      setModalOpen(false);
      setNotice({
        type: "success",
        message: editingId
          ? `Updated leave type ${json.item.code}.`
          : `Created leave type ${json.item.code}.`,
      });
      await loadLeaveTypes();
    } catch {
      setNotice({ type: "error", message: "Network error saving leave type." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: LeaveTypeItem) {
    if (
      !window.confirm(
        `Delete leave type "${item.name}" (${item.code})? Any policy rules using this type will also be removed.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/leave-types/${item._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setNotice({
          type: "error",
          message: json.error || "Failed to delete leave type.",
        });
        return;
      }
      setNotice({
        type: "success",
        message: `Deleted leave type ${item.code}.`,
      });
      await loadLeaveTypes();
    } catch {
      setNotice({
        type: "error",
        message: "Network error deleting leave type.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Leave Types"
        description="Define organization-wide leave categories, units, pay treatment, and attachment thresholds."
        actions={
          <button type="button" onClick={openCreate} className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            Add Leave Type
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

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        {loading ? (
          <div className="px-6 py-10 text-sm text-zinc-400">
            Loading leave types...
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-zinc-700">
              No leave types configured
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Add your first leave type (such as Casual Leave or Sick Leave) to
              get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                  <th className="px-5 py-3">Code & Name</th>
                  <th className="px-5 py-3">Compensation</th>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">Half-Day</th>
                  <th className="px-5 py-3">Attachment Rule</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-zinc-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-zinc-800">
                              {item.code}
                            </span>
                            <span className="font-medium text-zinc-900">
                              {item.name}
                            </span>
                          </div>
                          {item.description ? (
                            <div className="mt-0.5 text-xs text-zinc-500">
                              {item.description}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                          item.isPaid
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {item.isPaid ? "Paid" : "Unpaid (LOP)"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-zinc-600">
                      {item.unit}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-zinc-600">
                      {item.allowHalfDay ? "Allowed" : "Full day only"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-zinc-600">
                      {item.requiresAttachmentAfterDays > 0
                        ? `Required after ${item.requiresAttachmentAfterDays} day(s)`
                        : "Optional"}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill active={item.isActive} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                          title="Edit leave type"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                          title="Delete leave type"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Leave Type" : "Create Leave Type"}
        subtitle="Configure core leave attributes shared across policies."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Code</label>
              <input
                type="text"
                required
                maxLength={10}
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="CL"
                className={`${inputCls} font-mono uppercase`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Casual Leave"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Short-term personal or unforeseen time off"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Tracking Unit</label>
              <select
                value={form.unit}
                onChange={(e) =>
                  setForm({ ...form, unit: e.target.value as LeaveUnit })
                }
                className={inputCls}
              >
                <option value="FULL_DAY">Full Day</option>
                <option value="HALF_DAY">Half Day</option>
                <option value="HOURS">Hours</option>
              </select>
            </div>

            <div>
              <label className={labelCls}>
                Attachment Required After (Days)
              </label>
              <input
                type="number"
                min={0}
                value={form.requiresAttachmentAfterDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    requiresAttachmentAfterDays: Math.max(
                      0,
                      Number(e.target.value)
                    ),
                  })
                }
                className={inputCls}
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                0 = never mandatory. Set e.g. 2 for medical certificates on Sick
                Leave.
              </p>
            </div>
          </div>

          <div>
            <label className={labelCls}>Badge Color</label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, color: hex })}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    form.color === hex
                      ? "scale-110 border-zinc-900"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="ml-2 h-7 w-10 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <ToggleSwitch
              checked={form.isPaid}
              onChange={(v) => setForm({ ...form, isPaid: v })}
              label="Paid Leave"
              hint="Uncheck for Loss of Pay (LOP) or unpaid leave categories."
            />
            <ToggleSwitch
              checked={form.allowHalfDay}
              onChange={(v) => setForm({ ...form, allowHalfDay: v })}
              label="Allow Half-Day Sessions"
              hint="Employees can pick First Half / Second Half on start or end dates."
            />
            <ToggleSwitch
              checked={form.isActive}
              onChange={(v) => setForm({ ...form, isActive: v })}
              label="Active"
              hint="Inactive leave types cannot be added to new policies."
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={secondaryBtnCls}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Leave Type"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
