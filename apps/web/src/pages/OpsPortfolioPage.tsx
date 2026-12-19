import { useEffect, useState } from "react";
import { Briefcase, Lock, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { OpsPortfolio } from "../types";

export function OpsPortfolioPage() {
  const { role, switchRole, pushToast } = useZera();
  const [data, setData] = useState<OpsPortfolio | null>(null);

  useEffect(() => {
    if (role !== "ops") return;
    void (async () => {
      try {
        setData(await api.opsPortfolio());
      } catch (e) {
        pushToast("error", e instanceof Error ? e.message : "Failed to load ops portfolio");
      }
    })();
  }, [role, pushToast]);

  if (role !== "ops") {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <Lock className="mx-auto h-10 w-10 text-navy" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Paytm Ops Portfolio (Role Guarded)</h2>
        <p className="mt-2 text-sm text-stone-600">
          Only tokens with role <code>ops</code> can inspect the aggregate portfolio dashboard.
        </p>
        <button
          type="button"
          onClick={() => void switchRole("ops")}
          className="mt-5 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-stone-800"
        >
          Switch to Paytm Ops Role (Demo JWT)
        </button>
      </div>
    );
  }

  if (!data) return <div className="rounded-2xl bg-white p-6 text-sm text-stone-500">Loading portfolio…</div>;

  const s = data.synthetic_pilot_cohort;

  return (
    <div className="space-y-6">
      {/* Zero Claims Float Hero Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emeraldbrand/40 bg-[#ECF4EF] p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-8 w-8 shrink-0 text-emeraldbrand" />
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emeraldbrand">
              Regulatory Custody Invariant
            </div>
            <h2 className="text-2xl font-extrabold tabular-nums text-navy">
              ₹{data.claims_float_held_by_paytm_inr} Claims Float Held by Paytm
            </h2>
            <p className="mt-1 text-xs text-stone-700">{data.note}</p>
          </div>
        </div>
        <span className="rounded-full bg-navy px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          Live DB + Synthetic Baseline
        </span>
      </div>

      {/* Live DB Counts */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-stone-600">
          <Briefcase className="h-4 w-4 text-cyanbrand" /> Live Sandbox Telemetry (SQLite)
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Merchants Onboarded", data.live.merchants],
            ["Active / Grace Policies", data.live.active_policies],
            ["Claims Filed", data.live.claims_filed],
            ["Sahayak Guardrails Blocked", data.live.sahayak_guardrails_triggered],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-stone-500">{label}</div>
              <div className="mt-1 text-2xl font-extrabold tabular-nums text-navy">{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Synthetic Baseline Cohort */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-navy">Synthetic Pilot Cohort Claims Funnel</h3>
          <span className="rounded-full bg-[#ECF4EF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
            Synthetic Data
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs tabular-nums">
          <div className="rounded-2xl bg-stone-50 p-4">
            <div className="text-stone-500">Active Policies</div>
            <div className="mt-1 text-xl font-extrabold text-navy">{s.active_policies.toLocaleString("en-IN")}</div>
          </div>
          <div className="rounded-2xl bg-stone-50 p-4">
            <div className="text-stone-500">Annualised GWP (Insurer's)</div>
            <div className="mt-1 text-xl font-extrabold text-navy">₹{s.annualised_gwp_cr} Cr</div>
          </div>
          <div className="rounded-2xl bg-stone-50 p-4">
            <div className="text-stone-500">Estimated Loss Ratio</div>
            <div className="mt-1 text-xl font-extrabold text-emeraldbrand">{s.estimated_loss_ratio_pct}%</div>
          </div>
          <div className="rounded-2xl bg-stone-50 p-4">
            <div className="text-stone-500">Insurer Ack Median</div>
            <div className="mt-1 text-xl font-extrabold text-navy">{s.avg_claim_ack_minutes} min</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center text-xs sm:grid-cols-4 tabular-nums">
          <div className="rounded-xl border border-stone-200 p-3">
            <div className="text-stone-500">Filed</div>
            <div className="font-extrabold text-navy">{s.claims_filed}</div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3">
            <div className="text-stone-500">Under Review</div>
            <div className="font-extrabold text-amberbrand">{s.claims_under_review}</div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3">
            <div className="text-stone-500">Approved</div>
            <div className="font-extrabold text-emeraldbrand">{s.claims_approved}</div>
          </div>
          <div className="rounded-xl border border-stone-200 p-3">
            <div className="text-stone-500">Declined</div>
            <div className="font-extrabold text-red-700">{s.claims_declined}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
