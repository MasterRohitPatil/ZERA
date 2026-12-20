import { useCallback, useEffect, useState } from "react";
import { Briefcase, Lock, MessageSquareWarning, ShieldCheck, Truck } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { OpsPortfolio, OpsTicketRow, PartnerGrievanceRow } from "../types";

export function OpsPortfolioPage() {
  const { role, switchRole, pushToast } = useZera();
  const [data, setData] = useState<OpsPortfolio | null>(null);
  const [tickets, setTickets] = useState<OpsTicketRow[]>([]);
  const [grievances, setGrievances] = useState<PartnerGrievanceRow[]>([]);
  const [grvNote, setGrvNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    if (role !== "ops") return;
    try {
      const [p, t, g] = await Promise.all([api.opsPortfolio(), api.opsTickets(), api.partnerGrievances()]);
      setData(p);
      setTickets(t);
      setGrievances(g);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to load ops portfolio");
    }
  }, [role, pushToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function updateTicket(tid: string, status: "dispatched" | "delivered") {
    setBusy(true);
    try {
      await api.opsUpdateTicket(tid, { status, note: status === "dispatched" ? "Courier picked up replacement Soundbox." : "Replacement Soundbox delivered & activated." });
      await loadAll();
      pushToast("success", `Ticket ${tid} marked ${status}`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to update ticket");
    } finally {
      setBusy(false);
    }
  }

  async function resolveGrievance(gid: string) {
    const note = (grvNote[gid] || "Resolved by Paytm Ops support desk.").trim();
    setBusy(true);
    try {
      await api.partnerResolveGrievance(gid, note);
      await loadAll();
      pushToast("success", `Complaint ${gid} resolved`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to resolve complaint");
    } finally {
      setBusy(false);
    }
  }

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
  const f = data.live_funnel;
  const pr = data.premium_remittance;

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
          Live DB + Simulated Benchmark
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

      {/* Live Conversion Funnel & Premium Remittance */}
      {f && pr && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-navy">Live Conversion Funnel (Real SQLite)</div>
            <div className="grid grid-cols-5 gap-2 text-center text-xs tabular-nums">
              {[
                ["Onboarded", f.onboarded],
                ["Consented", f.consented_terms],
                ["Active", f.active_policies],
                ["Claimed", f.claims_filed],
                ["Approved", f.claims_approved],
              ].map(([lbl, cnt]) => (
                <div key={String(lbl)} className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-2.5">
                  <div className="text-[10px] text-stone-500">{lbl}</div>
                  <div className="mt-0.5 text-lg font-extrabold text-navy">{cnt}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-2 text-xs tabular-nums">
            <div className="font-extrabold uppercase tracking-wider text-navy">Premium Remittance</div>
            <div className="flex justify-between">
              <span className="text-stone-600">Simulated Collected</span>
              <span className="font-bold">₹{pr.collected_inr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Passed to Insurer</span>
              <span className="font-bold text-emeraldbrand">₹{pr.remitted_to_insurer_inr.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2">
              <span className="font-bold">Held by Paytm</span>
              <span className="font-extrabold text-emeraldbrand">₹{pr.held_by_paytm_inr}</span>
            </div>
          </div>
        </div>
      )}

      {/* Live Registered Merchants Table (Real SQLite) */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-navy">Live Registered Merchants (Real SQLite)</h3>
          <span className="rounded-full bg-[#ECF4EF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-emeraldbrand">
            Live DB · {data.live_merchants?.length ?? 0}
          </span>
        </div>
        {!data.live_merchants || data.live_merchants.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-5 text-center text-xs text-stone-500">
            No merchants registered yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="py-2 pr-3">Shop</th>
                  <th className="py-2 pr-3">Owner</th>
                  <th className="py-2 pr-3">Soundbox</th>
                  <th className="py-2 pr-3">Band</th>
                  <th className="py-2 pr-3">Policy</th>
                  <th className="py-2 pr-3 text-right">Paid / Cap</th>
                  <th className="py-2 text-right">Claims</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.live_merchants.map((m) => (
                  <tr key={m.merchant_id}>
                    <td className="py-2.5 pr-3 font-bold text-navy">{m.shop_name}</td>
                    <td className="py-2.5 pr-3 text-stone-700">{m.owner_name}</td>
                    <td className="py-2.5 pr-3 font-mono text-stone-700">{m.device_id}</td>
                    <td className="py-2.5 pr-3 uppercase font-semibold">{m.stock_band}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          m.policy_status === "active"
                            ? "bg-[#ECF4EF] text-emeraldbrand"
                            : m.policy_status === "grace"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {m.policy_status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">
                      ₹{m.paid_inr.toLocaleString("en-IN")} / ₹{m.total_premium_inr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{m.claims_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Process & Delay Watchtower */}
      {data.process_tracker && data.process_tracker.length > 0 && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-navy">Process &amp; Delay Watchtower (Live Claims &amp; Tickets)</h3>
            <div className="flex gap-1.5 text-[10px] font-bold">
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800">
                Delayed: {data.process_tracker.filter((i) => i.delay_status === "delayed").length}
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                Waiting Merchant: {data.process_tracker.filter((i) => i.delay_status === "waiting_merchant").length}
              </span>
              <span className="rounded-full bg-[#ECF4EF] px-2.5 py-0.5 text-[#1B4332]">
                On Track: {data.process_tracker.filter((i) => i.delay_status === "on_track").length}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Ref</th>
                  <th className="py-2 pr-3">Shop</th>
                  <th className="py-2 pr-3">Current Stage</th>
                  <th className="py-2 pr-3">Delay Watch</th>
                  <th className="py-2">Rough ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.process_tracker.map((item) => (
                  <tr key={`${item.kind}-${item.ref}`}>
                    <td className="py-2 pr-3 uppercase font-bold text-stone-500">{item.kind}</td>
                    <td className="py-2 pr-3 font-mono font-bold text-navy">{item.ref}</td>
                    <td className="py-2 pr-3 text-stone-800">{item.shop_name}</td>
                    <td className="py-2 pr-3 font-semibold">{item.stage}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.delay_status === "delayed"
                            ? "bg-red-100 text-red-800"
                            : item.delay_status === "waiting_merchant"
                              ? "bg-amber-100 text-amber-900"
                              : item.delay_status === "completed"
                                ? "bg-[#ECF4EF] text-[#1B4332]"
                                : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {item.delay_status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-2 text-[11px] text-stone-600">{item.eta_note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Actionable Replacement Soundbox Tickets & Grievance Queues */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
            <Truck className="h-4 w-4 text-cyanbrand" /> Soundbox Replacement Queue ({tickets.length})
          </div>
          {tickets.length === 0 ? (
            <div className="text-xs text-stone-500">No replacement tickets open.</div>
          ) : (
            <div className="space-y-2">
              {tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-navy">{t.id}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                      {t.status}
                    </span>
                  </div>
                  <div className="text-stone-700">
                    <b>{t.shop_name || t.merchant_id}</b> · Device <span className="font-mono">{t.detail?.device_id || "-"}</span>
                  </div>
                  {t.status !== "delivered" && (
                    <div className="flex gap-2">
                      {t.status === "requested" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void updateTicket(t.id, "dispatched")}
                          className="rounded-lg bg-navy px-3 py-1 font-bold text-white"
                        >
                          Mark Dispatched
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void updateTicket(t.id, "delivered")}
                        className="rounded-lg bg-emeraldbrand px-3 py-1 font-bold text-white"
                      >
                        Mark Delivered
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
            <MessageSquareWarning className="h-4 w-4 text-amberbrand" /> Merchant Grievance Queue ({grievances.length})
          </div>
          {grievances.length === 0 ? (
            <div className="text-xs text-stone-500">No complaints filed.</div>
          ) : (
            <div className="space-y-2">
              {grievances.map((g) => (
                <div key={g.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-navy">{g.id}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                      L{g.escalation_level} · {g.status}
                    </span>
                  </div>
                  <div className="text-stone-800"><b>{g.shop_name || g.merchant_id}</b> · {g.subject}</div>
                  {g.status === "resolved" ? (
                    <div className="font-semibold text-emeraldbrand">Resolved: {g.resolution_note}</div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={grvNote[g.id] ?? ""}
                        onChange={(e) => setGrvNote((p) => ({ ...p, [g.id]: e.target.value }))}
                        placeholder="Resolution note…"
                        className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void resolveGrievance(g.id)}
                        className="rounded-lg bg-navy px-3 py-1 font-bold text-white"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Synthetic Baseline Cohort */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-navy">Synthetic Pilot Cohort Claims Funnel (Benchmark)</h3>
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-stone-600">
            Simulated Benchmark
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
