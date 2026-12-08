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
import type { ApprovalWorkflowItem } from "@/types/leave";

type WorkflowDraft = Omit<ApprovalWorkflowItem, "_id">;

const EMPTY_WORKFLOW: WorkflowDraft = {
  name: "",
  description: "",
  isDefault: false,
  isActive: true,
  steps: [{ level: 1, approverRole: "REPORTING_MANAGER", customApproverEmail: "" }],
  conditionalRules: [],
  slaDays: 3,
  onSlaExpiry: "AUTO_ESCALATE",
  allowDelegation: true,
  requireCommentOnReject: true,
  allowBulkApprove: true,
};

export default function ApprovalWorkflowsPage() {
  const [items, setItems] = useState<ApprovalWorkflowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WorkflowDraft>(EMPTY_WORKFLOW);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function loadWorkflows() {
    try {
      const res = await fetch("/api/admin/workflows");
      const json = await res.json();
      if (res.ok) {
        setItems(json.items || []);
      } else {
        setNotice({
          type: "error",
          message: json.error || "Failed to load workflows.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error loading workflows." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/workflows");
        const json = await res.json();
        if (!active) return;
        if (res.ok) {
          setItems(json.items || []);
        } else {
          setNotice({
            type: "error",
            message: json.error || "Failed to load workflows.",
          });
        }
      } catch {
        if (active) {
          setNotice({
            type: "error",
            message: "Network error loading workflows.",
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
    setForm(EMPTY_WORKFLOW);
    setModalOpen(true);
  }

  function openEdit(item: ApprovalWorkflowItem) {
    setEditingId(item._id);
    setForm({
      name: item.name,
      description: item.description || "",
      isDefault: item.isDefault,
      isActive: item.isActive,
      steps: item.steps || [],
      conditionalRules: item.conditionalRules || [],
      slaDays: item.slaDays,
      onSlaExpiry: item.onSlaExpiry,
      allowDelegation: item.allowDelegation,
      requireCommentOnReject: item.requireCommentOnReject,
      allowBulkApprove: item.allowBulkApprove,
    });
    setModalOpen(true);
  }

  function addStep() {
    setForm((prev) => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          level: prev.steps.length + 1,
          approverRole: "HR",
          customApproverEmail: "",
        },
      ],
    }));
  }

  function removeStep(idx: number) {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps
        .filter((_, i) => i !== idx)
        .map((s, i) => ({ ...s, level: i + 1 })),
    }));
  }

  function addConditionalRule() {
    setForm((prev) => ({
      ...prev,
      conditionalRules: [
        ...prev.conditionalRules,
        {
          conditionType: "DAYS_GREATER_THAN",
          thresholdDays: 5,
          leaveTypeCode: "",
          action: "ADD_HR_APPROVAL",
          description: "",
        },
      ],
    }));
  }

  function removeConditionalRule(idx: number) {
    setForm((prev) => ({
      ...prev,
      conditionalRules: prev.conditionalRules.filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const url = editingId
        ? `/api/admin/workflows/${editingId}`
        : "/api/admin/workflows";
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
          message: json.error || "Failed to save workflow.",
        });
        return;
      }
      setModalOpen(false);
      setNotice({
        type: "success",
        message: editingId
          ? `Updated workflow "${json.item.name}".`
          : `Created workflow "${json.item.name}".`,
      });
      await loadWorkflows();
    } catch {
      setNotice({ type: "error", message: "Network error saving workflow." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ApprovalWorkflowItem) {
    if (!window.confirm(`Delete workflow "${item.name}"?`)) return;
    const res = await fetch(`/api/admin/workflows/${item._id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice({ type: "success", message: `Deleted "${item.name}".` });
      await loadWorkflows();
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Approval Workflows"
        description="Configure multi-level approval chains, conditional HR routing, SLA escalation, and delegation rules."
        actions={
          <button type="button" onClick={openCreate} className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            New Workflow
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

      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-400">
          Loading approval workflows...
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((wf) => (
            <div
              key={wf._id}
              className="rounded-xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold text-zinc-900">
                      {wf.name}
                    </h3>
                    {wf.isDefault ? (
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        Default
                      </span>
                    ) : null}
                    <StatusPill active={wf.isActive} />
                  </div>
                  {wf.description ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      {wf.description}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(wf)}
                    className={secondaryBtnCls}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(wf)}
                    className="rounded-lg border border-zinc-200 p-2 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 md:grid-cols-3">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-zinc-500">
                    Approval Levels
                  </div>
                  <div className="space-y-1">
                    {wf.steps.map((s) => (
                      <div
                        key={s.level}
                        className="flex items-center gap-2 text-xs text-zinc-800"
                      >
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                          L{s.level}
                        </span>
                        <span>{s.approverRole.replaceAll("_", " ")}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-zinc-500">
                    Conditional Routing
                  </div>
                  {wf.conditionalRules.length === 0 ? (
                    <div className="text-xs text-zinc-400">None configured</div>
                  ) : (
                    <div className="space-y-1 text-xs text-zinc-700">
                      {wf.conditionalRules.map((cr, idx) => (
                        <div key={idx}>
                          {cr.conditionType === "DAYS_GREATER_THAN"
                            ? `Days > ${cr.thresholdDays}`
                            : `Type = ${cr.leaveTypeCode}`}{" "}
                          &rarr; {cr.action.replaceAll("_", " ")}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-zinc-500">
                    SLA & Governance
                  </div>
                  <div className="space-y-1 text-xs text-zinc-700">
                    <div>
                      SLA: {wf.slaDays} day(s) &middot;{" "}
                      {wf.onSlaExpiry.replaceAll("_", " ")}
                    </div>
                    <div>
                      Delegation: {wf.allowDelegation ? "Enabled" : "Disabled"}{" "}
                      &middot; Bulk Approve:{" "}
                      {wf.allowBulkApprove ? "Enabled" : "Disabled"}
                    </div>
                    <div>
                      Reject Comment:{" "}
                      {wf.requireCommentOnReject ? "Mandatory" : "Optional"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
        title={
          editingId ? "Edit Approval Workflow" : "Create Approval Workflow"
        }
        subtitle="Define sequential approvers, conditional routing, and SLA behavior."
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Workflow Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Standard Leave Approval"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className={inputCls}
              />
            </div>
          </div>

          {/* Approval Levels */}
          <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Sequential Approval Levels
              </h3>
              <button
                type="button"
                onClick={addStep}
                className={secondaryBtnCls}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Level
              </button>
            </div>
            {form.steps.map((step, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
              >
                <div className="font-mono text-xs font-semibold text-zinc-600 sm:col-span-2">
                  Level {step.level}
                </div>
                <div className="sm:col-span-5">
                  <select
                    value={step.approverRole}
                    onChange={(e) => {
                      const next = [...form.steps];
                      next[idx] = {
                        ...next[idx],
                        approverRole: e.target
                          .value as WorkflowDraft["steps"][number]["approverRole"],
                      };
                      setForm({ ...form, steps: next });
                    }}
                    className={inputCls}
                  >
                    <option value="REPORTING_MANAGER">
                      L1 Reporting Manager
                    </option>
                    <option value="SKIP_LEVEL_MANAGER">
                      L2 Skip-Level Manager
                    </option>
                    <option value="HR">HR Partner / PeopleOps Lead</option>
                    <option value="CUSTOM_USER">Custom Approver</option>
                  </select>
                </div>
                <div className="sm:col-span-4">
                  {step.approverRole === "CUSTOM_USER" ? (
                    <input
                      type="email"
                      placeholder="approver@company.com"
                      value={step.customApproverEmail}
                      onChange={(e) => {
                        const next = [...form.steps];
                        next[idx] = {
                          ...next[idx],
                          customApproverEmail: e.target.value,
                        };
                        setForm({ ...form, steps: next });
                      }}
                      className={inputCls}
                    />
                  ) : (
                    <span className="text-xs text-zinc-400">
                      Resolved from employee org hierarchy
                    </span>
                  )}
                </div>
                <div className="text-right sm:col-span-1">
                  {form.steps.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeStep(idx)}
                      className="rounded p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Conditional Routing */}
          <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Conditional Routing Rules
              </h3>
              <button
                type="button"
                onClick={addConditionalRule}
                className={secondaryBtnCls}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Condition
              </button>
            </div>
            {form.conditionalRules.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No conditional overrides configured.
              </p>
            ) : (
              form.conditionalRules.map((cr, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-4">
                    <select
                      value={cr.conditionType}
                      onChange={(e) => {
                        const next = [...form.conditionalRules];
                        next[idx] = {
                          ...next[idx],
                          conditionType: e.target.value as
                            | "DAYS_GREATER_THAN"
                            | "LEAVE_TYPE_IS",
                        };
                        setForm({ ...form, conditionalRules: next });
                      }}
                      className={inputCls}
                    >
                      <option value="DAYS_GREATER_THAN">
                        Leave Days Greater Than
                      </option>
                      <option value="LEAVE_TYPE_IS">Leave Type Code Is</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    {cr.conditionType === "DAYS_GREATER_THAN" ? (
                      <input
                        type="number"
                        min={1}
                        value={cr.thresholdDays}
                        onChange={(e) => {
                          const next = [...form.conditionalRules];
                          next[idx] = {
                            ...next[idx],
                            thresholdDays: Number(e.target.value),
                          };
                          setForm({ ...form, conditionalRules: next });
                        }}
                        className={inputCls}
                      />
                    ) : (
                      <input
                        type="text"
                        placeholder="ML"
                        value={cr.leaveTypeCode}
                        onChange={(e) => {
                          const next = [...form.conditionalRules];
                          next[idx] = {
                            ...next[idx],
                            leaveTypeCode: e.target.value.toUpperCase(),
                          };
                          setForm({ ...form, conditionalRules: next });
                        }}
                        className={`${inputCls} font-mono uppercase`}
                      />
                    )}
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={cr.action}
                      onChange={(e) => {
                        const next = [...form.conditionalRules];
                        next[idx] = {
                          ...next[idx],
                          action: e.target.value as
                            | "ADD_HR_APPROVAL"
                            | "ROUTE_STRAIGHT_TO_HR",
                        };
                        setForm({ ...form, conditionalRules: next });
                      }}
                      className={inputCls}
                    >
                      <option value="ADD_HR_APPROVAL">Add HR Approval</option>
                      <option value="ROUTE_STRAIGHT_TO_HR">
                        Route Straight to HR
                      </option>
                    </select>
                  </div>
                  <div className="text-right sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeConditionalRule(idx)}
                      className="rounded p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* SLA & Toggles */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>SLA Window (Days)</label>
              <input
                type="number"
                min={0}
                value={form.slaDays}
                onChange={(e) =>
                  setForm({ ...form, slaDays: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Action on SLA Expiry</label>
              <select
                value={form.onSlaExpiry}
                onChange={(e) =>
                  setForm({
                    ...form,
                    onSlaExpiry: e.target
                      .value as WorkflowDraft["onSlaExpiry"],
                  })
                }
                className={inputCls}
              >
                <option value="NONE">No Automatic Action</option>
                <option value="AUTO_ESCALATE">Auto-Escalate to Next Level</option>
                <option value="AUTO_APPROVE">Auto-Approve</option>
                <option value="AUTO_REJECT">Auto-Reject</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ToggleSwitch
              checked={form.allowDelegation}
              onChange={(v) => setForm({ ...form, allowDelegation: v })}
              label="Allow Approver Delegation"
              hint="Routes requests to delegate when approver is on leave."
            />
            <ToggleSwitch
              checked={form.requireCommentOnReject}
              onChange={(v) => setForm({ ...form, requireCommentOnReject: v })}
              label="Mandatory Comment on Reject"
            />
            <ToggleSwitch
              checked={form.allowBulkApprove}
              onChange={(v) => setForm({ ...form, allowBulkApprove: v })}
              label="Allow Bulk Approve"
            />
            <ToggleSwitch
              checked={form.isDefault}
              onChange={(v) => setForm({ ...form, isDefault: v })}
              label="Set as Default Workflow"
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
              {saving ? "Saving..." : "Save Workflow"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
