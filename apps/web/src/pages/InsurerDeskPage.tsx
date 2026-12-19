import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Lock, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { ClaimRecord } from "../types";

export function InsurerDeskPage() {
  const { role, switchRole, pushToast, refreshMerchant } = useZera();
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [note, setNote] = useState("Reviewed Passport facts, FNOL details, and policy exclusions.");
  const [busy, setBusy] = useState(false);

  const loadQueue = useCallback(async () => {
    if (role !== "insurer") return;
    try {
      const list = await api.insurerClaims();
      setClaims(list);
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
      });
      await loadQueue();
      await refreshMerchant();
      pushToast("success", `Claim ${selected.insurer_ref} marked ${decision}`);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Decision failed");
    } finally {
      setBusy(false);
    }
  }

  return (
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
                <div className="mt-0.5 text-stone-600 tabular-nums">
                  {c.fnol.loss_type.replace(/_/g, " ")} · Est. ₹{(c.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")}
                </div>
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
                <div className="text-xs text-stone-500">Policy: {selected.policy_id} · Status: {selected.status}</div>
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

            <div className="rounded-2xl border border-stone-200 p-4 text-xs space-y-1">
              <div className="font-bold text-navy uppercase">Merchant Report ({selected.fnol.loss_type.replace(/_/g, " ")})</div>
              <p className="text-stone-700">{selected.fnol.description}</p>
              <div className="font-bold tabular-nums text-stone-900">
                Estimated Loss: ₹{(selected.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-stone-700">
                Assessed Amount (₹, for Approval)
                <input
                  type="number"
                  min={0}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Insurer Note / Reason
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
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
  );
}
