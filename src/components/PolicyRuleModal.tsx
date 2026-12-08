"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  Modal,
  ToggleSwitch,
  inputCls,
  labelCls,
  primaryBtnCls,
  secondaryBtnCls,
} from "@/components/ui";
import type {
  AccrualType,
  EligibleGender,
  EncashTiming,
  LeaveTypeItem,
  PolicyCycle,
  PolicyRuleItem,
} from "@/types/leave";

function resolveTypeId(rule: PolicyRuleItem): string {
  return typeof rule.leaveTypeId === "string"
    ? rule.leaveTypeId
    : rule.leaveTypeId._id;
}

export function PolicyRuleModal({
  open,
  onClose,
  onSave,
  availableTypes,
  existingRule,
  usedTypeIds,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (rule: PolicyRuleItem) => void;
  availableTypes: LeaveTypeItem[];
  existingRule: PolicyRuleItem | null;
  usedTypeIds: string[];
}) {
  const [form, setForm] = useState<PolicyRuleItem>(() => {
    if (existingRule) {
      return {
        ...existingRule,
        leaveTypeId: resolveTypeId(existingRule),
        blackoutPeriods: existingRule.blackoutPeriods || [],
      };
    }
    const firstUnused = availableTypes.find(
      (t) => !usedTypeIds.includes(t._id)
    );
    return {
      leaveTypeId: firstUnused?._id || "",
      accrualType: "MONTHLY",
      accrualAmount: 1,
      daysWorkedPerCredit: 20,
      cycle: "CALENDAR_YEAR",
      proRataForNewJoiners: true,
      carryForwardMax: 0,
      encashMax: 0,
      encashTiming: "NONE",
      lapseUnusedAtCycleEnd: true,
      maxBalanceCap: 0,
      negativeBalanceAllowed: false,
      negativeBalanceLimit: 0,
      probationAllowed: true,
      minServiceDays: 0,
      eligibleGenders: "ALL",
      sandwichRuleEnabled: false,
      minNoticeDays: 0,
      maxConsecutiveDays: 0,
      backdatingLimitDays: 7,
      blackoutPeriods: [],
      teamCapacityWarningThreshold: 0,
      allowEmployeeCancelApproved: true,
    };
  });

  const [blackoutDraft, setBlackoutDraft] = useState({
    name: "",
    startDate: "",
    endDate: "",
  });

  function addBlackout() {
    if (
      !blackoutDraft.name.trim() ||
      !blackoutDraft.startDate ||
      !blackoutDraft.endDate
    ) {
      return;
    }
    setForm((prev) => ({
      ...prev,
      blackoutPeriods: [...prev.blackoutPeriods, { ...blackoutDraft }],
    }));
    setBlackoutDraft({ name: "", startDate: "", endDate: "" });
  }

  function removeBlackout(index: number) {
    setForm((prev) => ({
      ...prev,
      blackoutPeriods: prev.blackoutPeriods.filter((_, i) => i !== index),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.leaveTypeId) return;
    onSave(form);
  }

  const selectableTypes = existingRule
    ? availableTypes
    : availableTypes.filter((t) => !usedTypeIds.includes(t._id));

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      title={existingRule ? "Edit Leave Type Rule" : "Add Leave Type Rule"}
      subtitle="Configure accrual, carry-forward, eligibility, sandwich rule, and blackout limits."
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Leave Type Selection */}
        <div>
          <label className={labelCls}>Leave Type</label>
          <select
            required
            disabled={Boolean(existingRule)}
            value={
              typeof form.leaveTypeId === "string"
                ? form.leaveTypeId
                : form.leaveTypeId._id
            }
            onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })}
            className={`${inputCls} disabled:bg-zinc-100`}
          >
            <option value="">Select a leave type...</option>
            {selectableTypes.map((lt) => (
              <option key={lt._id} value={lt._id}>
                {lt.code} — {lt.name}
              </option>
            ))}
          </select>
        </div>

        {/* Section A: Accrual & Cycle */}
        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            Accrual & Cycle
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Accrual Schedule</label>
              <select
                value={form.accrualType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    accrualType: e.target.value as AccrualType,
                  })
                }
                className={inputCls}
              >
                <option value="UPFRONT">Upfront (Full Quota)</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="BY_DAYS_WORKED">By Days Worked</option>
                <option value="NONE">None (Event / Ad-hoc)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Accrual Amount (Days)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={form.accrualAmount}
                onChange={(e) =>
                  setForm({ ...form, accrualAmount: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Policy Cycle</label>
              <select
                value={form.cycle}
                onChange={(e) =>
                  setForm({ ...form, cycle: e.target.value as PolicyCycle })
                }
                className={inputCls}
              >
                <option value="CALENDAR_YEAR">Calendar Year (Jan–Dec)</option>
                <option value="FINANCIAL_YEAR">Financial Year (Apr–Mar)</option>
                <option value="JOINING_ANNIVERSARY">
                  Joining Anniversary
                </option>
              </select>
            </div>
          </div>

          {form.accrualType === "BY_DAYS_WORKED" ? (
            <div className="sm:w-1/2">
              <label className={labelCls}>Days Worked Per Credit</label>
              <input
                type="number"
                min={1}
                value={form.daysWorkedPerCredit}
                onChange={(e) =>
                  setForm({
                    ...form,
                    daysWorkedPerCredit: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          ) : null}

          <ToggleSwitch
            checked={form.proRataForNewJoiners}
            onChange={(v) => setForm({ ...form, proRataForNewJoiners: v })}
            label="Pro-rata quota for new joiners"
            hint="Calculates proportional entitlement based on joining date."
          />
        </div>

        {/* Section B: Carry Forward, Encashment & Caps */}
        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            Carry Forward, Encashment & Balance Caps
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className={labelCls}>Carry Forward Max</label>
              <input
                type="number"
                min={0}
                value={form.carryForwardMax}
                onChange={(e) =>
                  setForm({ ...form, carryForwardMax: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Encashment Max</label>
              <input
                type="number"
                min={0}
                value={form.encashMax}
                onChange={(e) =>
                  setForm({ ...form, encashMax: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Encashment Timing</label>
              <select
                value={form.encashTiming}
                onChange={(e) =>
                  setForm({
                    ...form,
                    encashTiming: e.target.value as EncashTiming,
                  })
                }
                className={inputCls}
              >
                <option value="NONE">None</option>
                <option value="YEAR_END">Year End</option>
                <option value="ON_EXIT">On Exit</option>
                <option value="BOTH">Year End & Exit</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Max Balance Cap (0 = none)</label>
              <input
                type="number"
                min={0}
                value={form.maxBalanceCap}
                onChange={(e) =>
                  setForm({ ...form, maxBalanceCap: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ToggleSwitch
              checked={form.lapseUnusedAtCycleEnd}
              onChange={(v) => setForm({ ...form, lapseUnusedAtCycleEnd: v })}
              label="Lapse unused balance at cycle end"
              hint="Balances exceeding carry-forward limit expire on year-end job."
            />
            <ToggleSwitch
              checked={form.negativeBalanceAllowed}
              onChange={(v) => setForm({ ...form, negativeBalanceAllowed: v })}
              label="Allow negative balance"
              hint="Permits advance leave up to a configured limit."
            />
          </div>

          {form.negativeBalanceAllowed ? (
            <div className="sm:w-1/3">
              <label className={labelCls}>Negative Balance Limit (Days)</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={form.negativeBalanceLimit}
                onChange={(e) =>
                  setForm({
                    ...form,
                    negativeBalanceLimit: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          ) : null}
        </div>

        {/* Section C: Eligibility & Application Rules */}
        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            Eligibility & Application Validation
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Eligible Genders</label>
              <select
                value={form.eligibleGenders}
                onChange={(e) =>
                  setForm({
                    ...form,
                    eligibleGenders: e.target.value as EligibleGender,
                  })
                }
                className={inputCls}
              >
                <option value="ALL">All Employees</option>
                <option value="FEMALE">Female Only</option>
                <option value="MALE">Male Only</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Minimum Service (Days)</label>
              <input
                type="number"
                min={0}
                value={form.minServiceDays}
                onChange={(e) =>
                  setForm({ ...form, minServiceDays: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Team Capacity Warning (Off)</label>
              <input
                type="number"
                min={0}
                value={form.teamCapacityWarningThreshold}
                onChange={(e) =>
                  setForm({
                    ...form,
                    teamCapacityWarningThreshold: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Min Notice Period (Days)</label>
              <input
                type="number"
                min={0}
                value={form.minNoticeDays}
                onChange={(e) =>
                  setForm({ ...form, minNoticeDays: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Max Consecutive Days (0=none)</label>
              <input
                type="number"
                min={0}
                value={form.maxConsecutiveDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maxConsecutiveDays: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Backdating Limit (Days)</label>
              <input
                type="number"
                min={0}
                value={form.backdatingLimitDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    backdatingLimitDays: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ToggleSwitch
              checked={form.probationAllowed}
              onChange={(v) => setForm({ ...form, probationAllowed: v })}
              label="Allowed in probation"
            />
            <ToggleSwitch
              checked={form.sandwichRuleEnabled}
              onChange={(v) => setForm({ ...form, sandwichRuleEnabled: v })}
              label="Sandwich rule"
            />
            <ToggleSwitch
              checked={form.allowEmployeeCancelApproved}
              onChange={(v) =>
                setForm({ ...form, allowEmployeeCancelApproved: v })
              }
              label="Self-cancel approved"
            />
          </div>
        </div>

        {/* Section D: Blackout Periods */}
        <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
            Blackout Periods
          </h3>
          {form.blackoutPeriods.length > 0 ? (
            <div className="space-y-2">
              {form.blackoutPeriods.map((bp, idx) => (
                <div
                  key={`${bp.name}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-zinc-900">{bp.name}</span>
                    <span className="ml-2 font-mono text-zinc-500">
                      {bp.startDate} to {bp.endDate}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBlackout(idx)}
                    className="text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-400">
              No blackout dates configured for this leave type.
            </p>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Period name (e.g. Q4 Close)"
              value={blackoutDraft.name}
              onChange={(e) =>
                setBlackoutDraft({ ...blackoutDraft, name: e.target.value })
              }
              className={inputCls}
            />
            <input
              type="date"
              value={blackoutDraft.startDate}
              onChange={(e) =>
                setBlackoutDraft({
                  ...blackoutDraft,
                  startDate: e.target.value,
                })
              }
              className={inputCls}
            />
            <input
              type="date"
              value={blackoutDraft.endDate}
              onChange={(e) =>
                setBlackoutDraft({ ...blackoutDraft, endDate: e.target.value })
              }
              className={inputCls}
            />
            <button
              type="button"
              onClick={addBlackout}
              className={secondaryBtnCls}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Period
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-zinc-200 pt-4">
          <button type="button" onClick={onClose} className={secondaryBtnCls}>
            Cancel
          </button>
          <button type="submit" className={primaryBtnCls}>
            {existingRule ? "Save Rule" : "Add Rule to Policy"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
