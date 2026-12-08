"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import {
  BannerNotice,
  SectionHeader,
  ToggleSwitch,
  inputCls,
  labelCls,
  primaryBtnCls,
} from "@/components/ui";
import type { SpecialLeaveConfigItem } from "@/types/leave";

export default function SpecialConfigsPage() {
  const [config, setConfig] = useState<SpecialLeaveConfigItem | null>(null);
  const [rolesText, setRolesText] = useState("");
  const [categoriesText, setCategoriesText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/special-configs");
        const json = await res.json();
        if (res.ok && json.item) {
          setConfig(json.item);
          setRolesText((json.item.wfh?.eligibleRoles || []).join(", "));
          setCategoriesText(
            (json.item.onDuty?.allowedCategories || []).join(", ")
          );
        } else {
          setNotice({
            type: "error",
            message: json.error || "Failed to load special configurations.",
          });
        }
      } catch {
        setNotice({
          type: "error",
          message: "Network error loading configurations.",
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    setNotice(null);

    const payload: SpecialLeaveConfigItem = {
      ...config,
      wfh: {
        ...config.wfh,
        eligibleRoles: rolesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
      onDuty: {
        ...config.onDuty,
        allowedCategories: categoriesText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    };

    try {
      const res = await fetch("/api/admin/special-configs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", message: json.error || "Save failed." });
      } else {
        setConfig(json.item);
        setNotice({
          type: "success",
          message: "Saved Comp-Off, WFH, and On-Duty rules.",
        });
      }
    } catch {
      setNotice({ type: "error", message: "Network error saving settings." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Comp-Off, WFH & On-Duty"
        description="Configure compensatory off earning/expiry rules, remote work quotas, and on-duty attendance settings."
      />

      {notice ? (
        <BannerNotice
          type={notice.type}
          message={notice.message}
          onDismiss={() => setNotice(null)}
        />
      ) : null}

      {loading || !config ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-400">
          Loading settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Comp-Off Settings */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Compensatory Off (Comp-Off)
                </h2>
                <p className="text-xs text-zinc-500">
                  Credits earned when employees work on holidays or weekly offs
                  (consumed FIFO).
                </p>
              </div>
              <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600">
                Order: {config.compOff.consumptionOrder}
              </span>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ToggleSwitch
                  checked={config.compOff.enabled}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      compOff: { ...config.compOff, enabled: v },
                    })
                  }
                  label="Enable Comp-Off"
                />
                <ToggleSwitch
                  checked={config.compOff.autoDetectFromAttendance}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      compOff: {
                        ...config.compOff,
                        autoDetectFromAttendance: v,
                      },
                    })
                  }
                  label="Auto-detect from attendance punches"
                />
                <ToggleSwitch
                  checked={config.compOff.allowManualRequest}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      compOff: { ...config.compOff, allowManualRequest: v },
                    })
                  }
                  label="Allow manual comp-off requests"
                />
                <ToggleSwitch
                  checked={config.compOff.encashable}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      compOff: { ...config.compOff, encashable: v },
                    })
                  }
                  label="Allow encashment of unused Comp-Off"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>Min Hours (Half-Day)</label>
                  <input
                    type="number"
                    min={1}
                    value={config.compOff.minHoursHalfDay}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        compOff: {
                          ...config.compOff,
                          minHoursHalfDay: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Min Hours (Full-Day)</label>
                  <input
                    type="number"
                    min={1}
                    value={config.compOff.minHoursFullDay}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        compOff: {
                          ...config.compOff,
                          minHoursFullDay: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Monthly Cap (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={config.compOff.monthlyCapDays}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        compOff: {
                          ...config.compOff,
                          monthlyCapDays: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Credit Expiry (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={config.compOff.expiryDays}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        compOff: {
                          ...config.compOff,
                          expiryDays: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* WFH Settings */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6">
            <div className="mb-4 border-b border-zinc-100 pb-3">
              <h2 className="text-base font-semibold text-zinc-900">
                Work From Home (WFH / Remote Work)
              </h2>
              <p className="text-xs text-zinc-500">
                Marks attendance as present without deducting paid leave
                balances.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ToggleSwitch
                  checked={config.wfh.enabled}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      wfh: { ...config.wfh, enabled: v },
                    })
                  }
                  label="Enable WFH Requests"
                />
                <ToggleSwitch
                  checked={config.wfh.requiresLocation}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      wfh: { ...config.wfh, requiresLocation: v },
                    })
                  }
                  label="Require Work Location"
                />
                <ToggleSwitch
                  checked={config.wfh.waiveGeoFencing}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      wfh: { ...config.wfh, waiveGeoFencing: v },
                    })
                  }
                  label="Waive Geo-Fencing"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Monthly Quota (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={config.wfh.monthlyQuota}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        wfh: {
                          ...config.wfh,
                          monthlyQuota: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Annual Quota (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={config.wfh.annualQuota}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        wfh: {
                          ...config.wfh,
                          annualQuota: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Notice Period (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={config.wfh.noticeDays}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        wfh: {
                          ...config.wfh,
                          noticeDays: Number(e.target.value),
                        },
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Eligible Roles / Departments (comma-separated)
                </label>
                <input
                  type="text"
                  value={rolesText}
                  onChange={(e) => setRolesText(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* On-Duty / Client Visit */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6">
            <div className="mb-4 border-b border-zinc-100 pb-3">
              <h2 className="text-base font-semibold text-zinc-900">
                On-Duty / Client Visit
              </h2>
              <p className="text-xs text-zinc-500">
                Present-but-away statuses for client meetings, field visits, and
                offsites.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ToggleSwitch
                  checked={config.onDuty.enabled}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      onDuty: { ...config.onDuty, enabled: v },
                    })
                  }
                  label="Enable On-Duty Requests"
                />
                <ToggleSwitch
                  checked={config.onDuty.requiresApproval}
                  onChange={(v) =>
                    setConfig({
                      ...config,
                      onDuty: { ...config.onDuty, requiresApproval: v },
                    })
                  }
                  label="Require Manager Approval"
                />
              </div>

              <div>
                <label className={labelCls}>
                  Allowed Categories (comma-separated)
                </label>
                <input
                  type="text"
                  value={categoriesText}
                  onChange={(e) => setCategoriesText(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className={primaryBtnCls}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
