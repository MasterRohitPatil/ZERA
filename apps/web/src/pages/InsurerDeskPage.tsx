import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Clock, Lock, MessageSquareWarning, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { ClaimRecord, PartnerGrievanceRow } from "../types";

const REASON_CODES = [
  ["policy_terms_verified", "Policy Terms Verified"],
  ["additional_docs_required", "Additional Documents Required"],
  ["excluded_peril", "Excluded Peril / Not Covered"],
  ["pre_inception_loss", "Loss Before Policy Start Date"],
  ["undeclared_stock", "Stock Not in Declared Band"],
];

export function InsurerDeskPage() {
  const { role, switchRole, pushToast, refreshMerchant } = useZera();
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [grievances, setGrievances] = useState<PartnerGrievanceRow[]>([]);
  const [grvNote, setGrvNote] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [reasonCode, setReasonCode] = useState("policy_terms_verified");
  const [requestedInfo, setRequestedInfo] = useState("");
  const [note, setNote] = useState("Reviewed Passport facts, FNOL details, and policy exclusions.");
  const [busy, setBusy] = useState(false);

  const loadQueue = useCallback(async () => {
    if (role !== "insurer") return;
    try {
      const [list, grvs] = await Promise.all([api.insurerClaims(), api.partnerGrievances()]);
      setClaims(list);
      setGrievances(grvs);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
        setAmount(String(list[0].fnol.estimated_loss_inr ?? 0));
      }
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to load insurer queue");
    }
  }, [role, selectedId, pushToast]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  if (role !== "insurer") {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <Lock className="mx-auto h-10 w-10 text-navy" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Licensed Insurer Portal (Role Guarded)</h2>
        <p className="mt-2 text-sm text-stone-600">
          Only tokens with role <code>insurer</code> can access claim adjudication. Paytm and merchants receive HTTP{" "}
          <b>403</b>.
        </p>
        <button
          type="button"
          onClick={() => void switchRole("insurer")}
          className="mt-5 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-stone-800"
        >
          Switch to Insurer Desk Role (Demo JWT)
        </button>
      </div>
    );
  }

  const selected = claims.find((c) => c.id === selectedId) ?? claims[0] ?? null;

  async function decide(decision: "approved" | "needs_info" | "declined") {
    if (!selected) return;
    setBusy(true);
    try {
      await api.insurerDecide(selected.id, {
        decision,
        assessed_amount_inr: decision === "approved" ? Number(amount || 0) : null,
        note,
        reason_code: reasonCode,
        requested_info: decision === "needs_info" ? requestedInfo : "",
      });
      setRequestedInfo("");
      await loadQueue();
      await refreshMerchant();
      pushToast("success", `Claim ${selected.insurer_ref} marked ${decision}`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Decision failed");
    } finally {
      setBusy(false);
    }
  }

  async function resolveGrv(gid: string) {
    const text = (grvNote[gid] || "Reviewed by Insurer GRO per IRDAI guidelines.").trim();
    setBusy(true);
    try {
      await api.partnerResolveGrievance(gid, text);
      await loadQueue();
      pushToast("success", `Complaint ${gid} resolved`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to resolve complaint");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
              <ClipboardCheck className="h-4 w-4 text-cyanbrand" /> Incoming FNOL Queue ({claims.length})
            </div>
            <button type="button" onClick={() => void loadQueue()} className="text-xs font-bold text-cyanbrand hover:underline">
              Refresh
            </button>
          </div>
          {claims.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-xs text-stone-500">
              No claims filed yet. Switch to Merchant, submit a Voice Claim, then return here to adjudicate.
            </div>
          ) : (
            <div className="space-y-2">
              {claims.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(c.id);
                    setAmount(String(c.fnol.estimated_loss_inr ?? 0));
                  }}
                  className={`w-full rounded-2xl border p-3.5 text-left text-xs transition ${
                    selected?.id === c.id ? "border-navy bg-[#ECF4EF]" : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-navy">{c.insurer_ref}</span>
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                      {c.status}
                    </span>
                  </div>
                  <div className="mt-1 font-bold text-stone-900">{c.passport?.shop_name ?? c.merchant_id}</div>
                  <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-stone-600 tabular-nums">
                    <span>
                      {c.fnol.loss_type.replace(/_/g, " ")} · Est. ₹{(c.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")}
                    </span>
                    {c.sla_days_remaining != null && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-stone-500">
                        <Clock className="h-3 w-3" /> {c.sla_days_remaining}d SLA
                      </span>
                    )}
                  </div>
                  {c.fraud_flags && c.fraud_flags.length > 0 && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                      <AlertTriangle className="h-3 w-3" /> {c.fraud_flags.length} risk flag(s)
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-lg font-extrabold text-navy">{selected.insurer_ref}</div>
                  <div className="text-xs text-stone-500">
                    Policy: {selected.policy_id} · Max Cover: <b>₹{(selected.max_cover_inr ?? 0).toLocaleString("en-IN")}</b> · SLA:{" "}
                    <b>{selected.sla_days_remaining ?? 30}d left</b>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                    selected.passport?.seal_valid ? "bg-[#ECF4EF] text-emeraldbrand" : "bg-red-50 text-red-700"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {selected.passport?.seal_valid ? "Passport SHA-256 Seal Valid" : "Seal Warning"}
                </span>
              </div>

              {selected.stage_tracker && selected.stage_tracker.length > 0 && (
                <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold uppercase tracking-wider text-stone-500">Live Claim Stage Timeline</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                        selected.delay_status === "delayed"
                          ? "bg-red-100 text-red-800"
                          : selected.delay_status === "waiting_merchant"
                            ? "bg-amber-100 text-amber-900"
                            : selected.delay_status === "completed"
                              ? "bg-[#ECF4EF] text-[#1B4332]"
                              : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {selected.delay_status === "waiting_merchant"
                        ? "Waiting Merchant"
                        : selected.delay_status === "on_track"
                          ? "On Track"
                          : selected.delay_status === "delayed"
                            ? "Delayed"
                            : "Completed"}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {selected.stage_tracker.map((st, idx) => (
                      <div key={st.key} className="text-center">
                        <div
                          className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                            st.state === "done"
                              ? "bg-[#1B4332] text-white"
                              : st.state === "active"
                                ? "bg-[#2D6A4F] text-white"
                                : st.state === "action_required"
                                  ? "bg-[#B45309] text-white"
                                  : st.state === "declined"
                                    ? "bg-red-700 text-white"
                                    : "bg-stone-200 text-stone-500"
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div className="mt-1 text-[10px] font-medium leading-tight text-stone-700">{st.label}</div>
                      </div>
                    ))}
                  </div>
                  {selected.estimated_time_note && (
                    <div className="text-[11px] text-stone-600">{selected.estimated_time_note}</div>
                  )}
                </div>
              )}

              {selected.fraud_flags && selected.fraud_flags.length > 0 && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <div className="flex items-center gap-1.5 font-extrabold">
                    <AlertTriangle className="h-4 w-4 text-amberbrand" /> Underwriter Review Signals
                  </div>
                  <ul className="mt-1 list-disc pl-5">
                    {selected.fraud_flags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-stone-50 p-4 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-stone-500">Shop</div>
                  <div className="font-bold">{selected.passport?.shop_name}</div>
                </div>
                <div>
                  <div className="text-stone-500">Soundbox</div>
                  <div className="font-mono font-bold">{selected.passport?.device_id}</div>
                </div>
                <div>
                  <div className="text-stone-500">Stock Band</div>
                  <div className="font-bold uppercase">{selected.passport?.stock_band}</div>
                </div>
                <div>
                  <div className="text-stone-500">AI Confidence</div>
                  <div className="font-bold tabular-nums">{Math.round((selected.fnol.confidence ?? 0) * 100)}%</div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 p-4 text-xs space-y-1.5">
                <div className="font-bold text-navy uppercase">Merchant Report ({selected.fnol.loss_type.replace(/_/g, " ")})</div>
                <p className="text-stone-700">{selected.fnol.description}</p>
                <div className="font-bold tabular-nums text-stone-900">
                  Estimated Loss: ₹{(selected.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")} · Loss Date: {selected.fnol.loss_date || "-"}
                </div>
                {selected.evidence && selected.evidence.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selected.evidence.map((ev, idx) => (
                      <span key={idx} className="rounded-full bg-[#ECF4EF] px-2.5 py-0.5 text-[10px] font-bold text-[#1B4332]">
                        {ev.kind}: {ev.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {selected.status === "insurer_approved" || selected.status === "insurer_declined" ? (
                <div
                  className={`rounded-2xl border p-4 text-xs ${
                    selected.status === "insurer_approved"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                      : "border-red-300 bg-red-50 text-red-950"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold uppercase">
                    <span className="inline-flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Final Decision Locked · {selected.status === "insurer_approved" ? "Approved" : "Declined"}
                    </span>
                    {selected.payout_utr && <span className="font-mono text-[11px]">UTR: {selected.payout_utr}</span>}
                  </div>
                  <p className="mt-1">
                    Reason code: <code>{selected.reason_code || "recorded"}</code> · Finalized atomically by the licensed insurer.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-stone-700">
                      Assessed Amount (₹, max ₹{(selected.max_cover_inr ?? 0).toLocaleString("en-IN")})
                      <input
                        type="number"
                        min={0}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-stone-700">
                      Decision Reason Code
                      <select
                        value={reasonCode}
                        onChange={(e) => setReasonCode(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                      >
                        {REASON_CODES.map(([code, lbl]) => (
                          <option key={code} value={code}>{lbl}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-semibold text-stone-700">
                      What Info Is Needed (if Requesting Info)
                      <input
                        value={requestedInfo}
                        onChange={(e) => setRequestedInfo(e.target.value)}
                        placeholder="e.g. Damage Photos, Police FIR"
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </label>
                    <label className="block text-xs font-semibold text-stone-700">
                      Insurer Note / Reason for Request or Decision
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-semibold text-stone-500">Quick Request Docs:</span>
                    {["Damage Photos", "Police FIR", "Stock Bills / GST Invoice"].map((doc) => (
                      <button
                        key={doc}
                        type="button"
                        onClick={() => {
                          setReasonCode("additional_docs_required");
                          setRequestedInfo(doc);
                          setNote(`Needed to verify the reported loss and complete insurer review.`);
                        }}
                        className="rounded-lg border border-stone-300 bg-stone-50 px-2 py-1 font-semibold text-stone-700 hover:bg-stone-100"
                      >
                        + {doc}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide("approved")}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emeraldbrand px-4 py-2 text-xs font-extrabold text-white hover:bg-[#143326] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve (Insurer Decision)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide("needs_info")}
                      className="min-h-[44px] flex-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      Request More Info
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide("declined")}
                      className="min-h-[44px] flex-1 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Decline with Reason
                    </button>
                  </div>
                </div>
              )}

              {selected.events && selected.events.length > 0 && (
                <div className="space-y-1.5 border-t border-stone-200 pt-3">
                  <div className="text-[11px] font-bold uppercase text-stone-500">Decision Timeline</div>
                  {selected.events.map((ev) => (
                    <div key={ev.id} className="rounded-xl bg-stone-50 px-3 py-2 text-xs">
                      <span className="font-bold uppercase text-navy">{ev.actor_role}</span> ·{" "}
                      <span className="font-mono">{ev.status}</span>
                      {ev.assessed_amount_inr != null && (
                        <span className="font-bold text-emeraldbrand"> · ₹{ev.assessed_amount_inr.toLocaleString("en-IN")}</span>
                      )}
                      <div className="text-stone-600">{ev.note}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              Select a claim from the queue to review Passport facts and issue a licensed insurer decision.
            </div>
          )}
        </div>
      </div>

      {/* Escalated Grievances (Insurer GRO Desk) */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
          <MessageSquareWarning className="h-4 w-4 text-amberbrand" /> Insurer GRO Grievance Desk ({grievances.length})
        </div>
        {grievances.length === 0 ? (
          <div className="text-xs text-stone-500">No merchant complaints in the GRO queue.</div>
        ) : (
          <div className="space-y-2">
            {grievances.map((g) => (
              <div key={g.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-navy">{g.id}</span> · <b>{g.shop_name || g.merchant_id}</b> · {g.subject}
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                    L{g.escalation_level} · {g.status}
                  </span>
                </div>
                <p className="text-stone-600">{g.description}</p>
                {g.status === "resolved" ? (
                  <div className="font-semibold text-emeraldbrand">Resolved: {g.resolution_note}</div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={grvNote[g.id] ?? ""}
                      onChange={(e) => setGrvNote((p) => ({ ...p, [g.id]: e.target.value }))}
                      placeholder="GRO resolution note…"
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void resolveGrv(g.id)}
                      className="rounded-xl bg-navy px-3 py-1.5 text-xs font-bold text-white"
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
  );
}
