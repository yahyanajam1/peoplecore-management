"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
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
import { PolicyRuleModal } from "@/components/PolicyRuleModal";
import type {
  EmployeeAssignmentItem,
  LeavePolicyItem,
  LeaveTypeItem,
  PolicyRuleItem,
} from "@/types/leave";

function parseCsv(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function LeavePoliciesPage() {
  const [policies, setPolicies] = useState<LeavePolicyItem[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<
    "rules" | "filters" | "assignments"
  >("rules");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Create policy modal
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newPolicyName, setNewPolicyName] = useState("");
  const [newPolicyDesc, setNewPolicyDesc] = useState("");

  // Rule modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleIndex, setEditingRuleIndex] = useState<number | null>(null);

  // Filter form state for selected policy
  const [filterDraft, setFilterDraft] = useState({
    name: "",
    description: "",
    locations: "",
    departments: "",
    grades: "",
    genders: "ALL",
    employmentTypes: "FULL_TIME",
    isActive: true,
  });

  // Employee assignment draft
  const [assignmentDraft, setAssignmentDraft] =
    useState<EmployeeAssignmentItem>({
      employeeId: "",
      employeeName: "",
      department: "",
      location: "",
      effectiveFrom: new Date().toISOString().slice(0, 10),
    });

  function syncFilterDraft(pol: LeavePolicyItem | null) {
    if (!pol) return;
    setFilterDraft({
      name: pol.name,
      description: pol.description || "",
      locations: (pol.applicableFilters?.locations || []).join(", "),
      departments: (pol.applicableFilters?.departments || []).join(", "),
      grades: (pol.applicableFilters?.grades || []).join(", "),
      genders: (pol.applicableFilters?.genders || ["ALL"]).join(", "),
      employmentTypes: (
        pol.applicableFilters?.employmentTypes || ["FULL_TIME"]
      ).join(", "),
      isActive: pol.isActive,
    });
  }

  function selectPolicy(pol: LeavePolicyItem) {
    setSelectedId(pol._id);
    syncFilterDraft(pol);
  }

  async function loadAll(preferredId?: string) {
    try {
      const [polRes, ltRes] = await Promise.all([
        fetch("/api/admin/policies"),
        fetch("/api/admin/leave-types"),
      ]);
      const polJson = await polRes.json();
      const ltJson = await ltRes.json();

      if (polRes.ok && ltRes.ok) {
        const list: LeavePolicyItem[] = polJson.items || [];
        setPolicies(list);
        setLeaveTypes(ltJson.items || []);

        const targetPol =
          list.find((p) => p._id === preferredId) ||
          list.find((p) => p._id === selectedId) ||
          list[0] ||
          null;
        setSelectedId(targetPol?._id || "");
        syncFilterDraft(targetPol);
      } else {
        setNotice({
          type: "error",
          message: polJson.error || ltJson.error || "Failed to load policies.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error loading policies." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [polRes, ltRes] = await Promise.all([
          fetch("/api/admin/policies"),
          fetch("/api/admin/leave-types"),
        ]);
        const polJson = await polRes.json();
        const ltJson = await ltRes.json();
        if (!active) return;

        if (polRes.ok && ltRes.ok) {
          const list: LeavePolicyItem[] = polJson.items || [];
          setPolicies(list);
          setLeaveTypes(ltJson.items || []);
          const first = list[0] || null;
          setSelectedId(first?._id || "");
          syncFilterDraft(first);
        } else {
          setNotice({
            type: "error",
            message:
              polJson.error || ltJson.error || "Failed to load policies.",
          });
        }
      } catch {
        if (active) {
          setNotice({
            type: "error",
            message: "Network error loading policies.",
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

  const selectedPolicy = policies.find((p) => p._id === selectedId) || null;

  async function handleCreatePolicy(e: React.FormEvent) {
    e.preventDefault();
    if (!newPolicyName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPolicyName.trim(),
          description: newPolicyDesc.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({
          type: "error",
          message: json.error || "Failed to create policy.",
        });
        setSaving(false);
        return;
      }
      setNewModalOpen(false);
      setNewPolicyName("");
      setNewPolicyDesc("");
      setNotice({
        type: "success",
        message: `Created policy "${json.item.name}".`,
      });
      await loadAll(json.item._id);
    } catch {
      setNotice({ type: "error", message: "Network error creating policy." });
    } finally {
      setSaving(false);
    }
  }

  async function patchSelectedPolicy(
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    if (!selectedPolicy) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/policies/${selectedPolicy._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({
          type: "error",
          message: json.error || "Failed to update policy.",
        });
        return;
      }
      setPolicies((prev) =>
        prev.map((p) => (p._id === json.item._id ? json.item : p))
      );
      setNotice({ type: "success", message: successMsg });
    } catch {
      setNotice({ type: "error", message: "Network error updating policy." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePolicy(policy: LeavePolicyItem) {
    if (!window.confirm(`Delete leave policy "${policy.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/policies/${policy._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json();
        setNotice({
          type: "error",
          message: json.error || "Failed to delete policy.",
        });
        return;
      }
      setNotice({
        type: "success",
        message: `Deleted policy "${policy.name}".`,
      });
      await loadAll();
    } catch {
      setNotice({ type: "error", message: "Network error deleting policy." });
    }
  }

  function normalizeRuleForSave(rule: PolicyRuleItem) {
    return {
      ...rule,
      leaveTypeId:
        typeof rule.leaveTypeId === "string"
          ? rule.leaveTypeId
          : rule.leaveTypeId._id,
    };
  }

  async function handleSaveRule(rule: PolicyRuleItem) {
    if (!selectedPolicy) return;
    const currentRules = selectedPolicy.rules.map(normalizeRuleForSave);
    const cleanRule = normalizeRuleForSave(rule);

    const nextRules =
      editingRuleIndex !== null
        ? currentRules.map((r, i) => (i === editingRuleIndex ? cleanRule : r))
        : [...currentRules, cleanRule];

    setRuleModalOpen(false);
    await patchSelectedPolicy(
      { rules: nextRules },
      editingRuleIndex !== null
        ? "Updated leave type rule."
        : "Added leave type rule to policy."
    );
  }

  async function handleRemoveRule(index: number) {
    if (!selectedPolicy) return;
    if (!window.confirm("Remove this leave type rule from the policy?")) return;
    const nextRules = selectedPolicy.rules
      .filter((_, i) => i !== index)
      .map(normalizeRuleForSave);
    await patchSelectedPolicy({ rules: nextRules }, "Removed rule from policy.");
  }

  async function handleSaveFilters(e: React.FormEvent) {
    e.preventDefault();
    await patchSelectedPolicy(
      {
        name: filterDraft.name,
        description: filterDraft.description,
        isActive: filterDraft.isActive,
        applicableFilters: {
          locations: parseCsv(filterDraft.locations),
          departments: parseCsv(filterDraft.departments),
          grades: parseCsv(filterDraft.grades),
          genders: parseCsv(filterDraft.genders),
          employmentTypes: parseCsv(filterDraft.employmentTypes),
        },
      },
      "Saved policy details and applicability filters."
    );
  }

  async function handleAddAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (
      !selectedPolicy ||
      !assignmentDraft.employeeId.trim() ||
      !assignmentDraft.employeeName.trim()
    ) {
      return;
    }
    const next = [...(selectedPolicy.assignments || []), { ...assignmentDraft }];
    setAssignmentDraft({
      employeeId: "",
      employeeName: "",
      department: "",
      location: "",
      effectiveFrom: new Date().toISOString().slice(0, 10),
    });
    await patchSelectedPolicy(
      { assignments: next },
      "Assigned employee to leave policy."
    );
  }

  async function handleRemoveAssignment(idx: number) {
    if (!selectedPolicy) return;
    const next = selectedPolicy.assignments.filter((_, i) => i !== idx);
    await patchSelectedPolicy(
      { assignments: next },
      "Removed employee assignment."
    );
  }

  function resolveLeaveTypeDisplay(rule: PolicyRuleItem) {
    if (typeof rule.leaveTypeId !== "string") return rule.leaveTypeId;
    return leaveTypes.find((lt) => lt._id === rule.leaveTypeId) || null;
  }

  const usedTypeIds = (selectedPolicy?.rules || []).map((r) =>
    typeof r.leaveTypeId === "string" ? r.leaveTypeId : r.leaveTypeId._id
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Leave Policies & Rules"
        description="Bundle leave types into location/department policies with accrual, carry-forward, eligibility, and sandwich rules."
        actions={
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className={primaryBtnCls}
          >
            <Plus className="h-4 w-4" />
            New Policy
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
          Loading policies...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Policy List */}
          <div className="space-y-2 lg:col-span-4">
            <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Configured Policies ({policies.length})
            </div>
            {policies.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">
                No policies found. Create one to begin.
              </div>
            ) : (
              policies.map((pol) => {
                const selected = pol._id === selectedId;
                return (
                  <div
                    key={pol._id}
                    onClick={() => selectPolicy(pol)}
                    className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                      selected
                        ? "border-zinc-900 bg-white shadow-xs"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-zinc-900">
                        {pol.name}
                      </div>
                      <StatusPill active={pol.isActive} />
                    </div>
                    {pol.description ? (
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-500">
                        {pol.description}
                      </p>
                    ) : null}
                    <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                      <span>{pol.rules?.length || 0} leave type rules</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePolicy(pol);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete policy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Policy Detail Workspace */}
          <div className="lg:col-span-8">
            {!selectedPolicy ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
                Select a policy to inspect or edit its rules.
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 pt-4">
                  <div className="flex gap-5">
                    {(
                      [
                        { id: "rules", label: "Leave Type Rules" },
                        { id: "filters", label: "Applicability Filters" },
                        { id: "assignments", label: "Employee Assignments" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
                          activeTab === tab.id
                            ? "border-zinc-900 text-zinc-900"
                            : "border-transparent text-zinc-500 hover:text-zinc-800"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tab 1: Leave Type Rules */}
                {activeTab === "rules" ? (
                  <div className="p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900">
                          Rules for {selectedPolicy.name}
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Accrual, carry-forward, encashment, eligibility,
                          sandwich rule, and blackout dates.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={usedTypeIds.length >= leaveTypes.length}
                        onClick={() => {
                          setEditingRuleIndex(null);
                          setRuleModalOpen(true);
                        }}
                        className={primaryBtnCls}
                      >
                        <Plus className="h-4 w-4" />
                        Add Rule
                      </button>
                    </div>

                    {selectedPolicy.rules.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-zinc-200 py-10 text-center text-sm text-zinc-500">
                        No leave types attached to this policy yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
                        {selectedPolicy.rules.map((rule, idx) => {
                          const lt = resolveLeaveTypeDisplay(rule);
                          return (
                            <div
                              key={`${lt?.code || idx}-${idx}`}
                              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{
                                      backgroundColor: lt?.color || "#4F46E5",
                                    }}
                                  />
                                  <span className="font-mono text-xs font-semibold text-zinc-700">
                                    {lt?.code || "TYPE"}
                                  </span>
                                  <span className="text-sm font-semibold text-zinc-900">
                                    {lt?.name || "Leave Type"}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-600">
                                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                                    Accrual: {rule.accrualType} (
                                    {rule.accrualAmount}d)
                                  </span>
                                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                                    Cycle: {rule.cycle}
                                  </span>
                                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                                    CF Max: {rule.carryForwardMax}d
                                  </span>
                                  <span className="rounded bg-zinc-100 px-2 py-0.5">
                                    Encash: {rule.encashMax}d
                                  </span>
                                  {rule.sandwichRuleEnabled ? (
                                    <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                                      Sandwich Rule ON
                                    </span>
                                  ) : null}
                                  {rule.minNoticeDays > 0 ? (
                                    <span className="rounded bg-zinc-100 px-2 py-0.5">
                                      Notice: {rule.minNoticeDays}d
                                    </span>
                                  ) : null}
                                  {rule.blackoutPeriods?.length > 0 ? (
                                    <span className="rounded bg-zinc-100 px-2 py-0.5">
                                      {rule.blackoutPeriods.length} Blackout(s)
                                    </span>
                                  ) : null}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRuleIndex(idx);
                                    setRuleModalOpen(true);
                                  }}
                                  className={secondaryBtnCls}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Configure
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRule(idx)}
                                  className="rounded-lg border border-zinc-200 p-2 text-zinc-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                  title="Remove rule"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Tab 2: Applicability Filters */}
                {activeTab === "filters" ? (
                  <form onSubmit={handleSaveFilters} className="space-y-4 p-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelCls}>Policy Name</label>
                        <input
                          type="text"
                          required
                          value={filterDraft.name}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              name: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Description</label>
                        <input
                          type="text"
                          value={filterDraft.description}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              description: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className={labelCls}>
                          Locations (comma-separated)
                        </label>
                        <input
                          type="text"
                          placeholder="Bangalore, Delhi, Remote"
                          value={filterDraft.locations}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              locations: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          Departments (comma-separated)
                        </label>
                        <input
                          type="text"
                          placeholder="Engineering, Product, HR"
                          value={filterDraft.departments}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              departments: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          Grades / Bands (comma-separated)
                        </label>
                        <input
                          type="text"
                          placeholder="L1, L2, L3, M1"
                          value={filterDraft.grades}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              grades: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          Employment Types (comma-separated)
                        </label>
                        <input
                          type="text"
                          placeholder="FULL_TIME, CONTRACT, INTERN"
                          value={filterDraft.employmentTypes}
                          onChange={(e) =>
                            setFilterDraft({
                              ...filterDraft,
                              employmentTypes: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>
                        Applicable Genders (comma-separated)
                      </label>
                      <input
                        type="text"
                        placeholder="ALL"
                        value={filterDraft.genders}
                        onChange={(e) =>
                          setFilterDraft({
                            ...filterDraft,
                            genders: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>

                    <ToggleSwitch
                      checked={filterDraft.isActive}
                      onChange={(v) =>
                        setFilterDraft({ ...filterDraft, isActive: v })
                      }
                      label="Policy Active"
                      hint="Inactive policies are ignored during employee eligibility resolution."
                    />

                    <div className="flex justify-end border-t border-zinc-200 pt-4">
                      <button
                        type="submit"
                        disabled={saving}
                        className={primaryBtnCls}
                      >
                        <Save className="h-4 w-4" />
                        {saving ? "Saving..." : "Save Applicability"}
                      </button>
                    </div>
                  </form>
                ) : null}

                {/* Tab 3: Employee Assignments */}
                {activeTab === "assignments" ? (
                  <div className="space-y-5 p-5">
                    <form
                      onSubmit={handleAddAssignment}
                      className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 sm:grid-cols-5"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Emp ID (EMP-1003)"
                        value={assignmentDraft.employeeId}
                        onChange={(e) =>
                          setAssignmentDraft({
                            ...assignmentDraft,
                            employeeId: e.target.value,
                          })
                        }
                        className={`${inputCls} font-mono`}
                      />
                      <input
                        type="text"
                        required
                        placeholder="Employee Name"
                        value={assignmentDraft.employeeName}
                        onChange={(e) =>
                          setAssignmentDraft({
                            ...assignmentDraft,
                            employeeName: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                      <input
                        type="text"
                        placeholder="Department"
                        value={assignmentDraft.department}
                        onChange={(e) =>
                          setAssignmentDraft({
                            ...assignmentDraft,
                            department: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                      <input
                        type="date"
                        required
                        value={assignmentDraft.effectiveFrom}
                        onChange={(e) =>
                          setAssignmentDraft({
                            ...assignmentDraft,
                            effectiveFrom: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                      <button type="submit" className={primaryBtnCls}>
                        <Plus className="h-4 w-4" />
                        Assign
                      </button>
                    </form>

                    <div className="overflow-x-auto rounded-lg border border-zinc-200">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                            <th className="px-4 py-2.5">Employee ID</th>
                            <th className="px-4 py-2.5">Name</th>
                            <th className="px-4 py-2.5">Department</th>
                            <th className="px-4 py-2.5">Effective From</th>
                            <th className="px-4 py-2.5 text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {(selectedPolicy.assignments || []).length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-4 py-6 text-center text-xs text-zinc-400"
                              >
                                No explicit employee assignments yet.
                              </td>
                            </tr>
                          ) : (
                            selectedPolicy.assignments.map((a, idx) => (
                              <tr key={`${a.employeeId}-${idx}`}>
                                <td className="px-4 py-2.5 font-mono text-xs text-zinc-700">
                                  {a.employeeId}
                                </td>
                                <td className="px-4 py-2.5 font-medium text-zinc-900">
                                  {a.employeeName}
                                </td>
                                <td className="px-4 py-2.5 text-xs text-zinc-500">
                                  {a.department || "—"}
                                </td>
                                <td className="px-4 py-2.5 font-mono text-xs text-zinc-600">
                                  {a.effectiveFrom}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveAssignment(idx)}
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
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Policy Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Create Leave Policy"
        subtitle="Create a policy container, then attach leave type rules and applicability filters."
      >
        <form onSubmit={handleCreatePolicy} className="space-y-4">
          <div>
            <label className={labelCls}>Policy Name</label>
            <input
              type="text"
              required
              value={newPolicyName}
              onChange={(e) => setNewPolicyName(e.target.value)}
              placeholder="e.g. Contractors & Interns Policy"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input
              type="text"
              value={newPolicyDesc}
              onChange={(e) => setNewPolicyDesc(e.target.value)}
              placeholder="Applicable locations, grades, or employment types"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={() => setNewModalOpen(false)}
              className={secondaryBtnCls}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              {saving ? "Creating..." : "Create Policy"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Policy Rule Modal */}
      {ruleModalOpen ? (
        <PolicyRuleModal
          key={`${selectedId}-${editingRuleIndex ?? "new"}`}
          open={ruleModalOpen}
          onClose={() => setRuleModalOpen(false)}
          onSave={handleSaveRule}
          availableTypes={leaveTypes}
          existingRule={
            editingRuleIndex !== null && selectedPolicy
              ? selectedPolicy.rules[editingRuleIndex] || null
              : null
          }
          usedTypeIds={usedTypeIds}
        />
      ) : null}
    </div>
  );
}
