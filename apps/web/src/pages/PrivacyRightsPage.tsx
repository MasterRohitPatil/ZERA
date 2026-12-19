import { useCallback, useEffect, useState } from "react";
import { Download, Lock, Sparkles, Trash2 } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { PrivacyRequest } from "../types";

export function PrivacyRightsPage() {
  const { passport, consents, busy, seedDemo, toggleConsent, pushToast, refreshMerchant } = useZera();
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    if (!passport) return;
    setRequests(await api.getPrivacyRequests(passport.merchant_id));
  }, [passport]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!passport) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <Lock className="mx-auto h-10 w-10 text-navy" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">DPDP Privacy Rights Center</h2>
        <p className="mt-2 text-sm text-stone-600">Load a demo merchant to inspect consent, JSON export, and erasure request controls.</p>
        <button
          type="button"
          disabled={busy}
          onClick={() => void seedDemo()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyanbrand" /> Load Demo Kirana
        </button>
      </div>
    );
  }

  async function downloadJson() {
    if (!passport) return;
    const payload = await api.exportPrivacyData(passport.merchant_id);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zera-dpdp-export-${passport.merchant_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await refreshMerchant();
    pushToast("success", "Exported portable JSON data copy");
  }

  async function requestErasure() {
    if (!passport) return;
    const list = await api.requestErasure(passport.merchant_id, note);
    setRequests(list);
    setNote("");
    await refreshMerchant();
    pushToast("info", "Erasure request logged & settlement consent withdrawn");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-navy">1. Download My Data (DPDP Portability)</h2>
          <p className="text-xs text-stone-600">
            Download a JSON bundle of your Passport, consents, policies, deductions, claims, complaints, and audit log.
          </p>
          <button
            type="button"
            onClick={() => void downloadJson()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
          >
            <Download className="h-4 w-4" /> Download My Data (JSON)
          </button>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-navy">2. Manage Active Consents</h2>
          <label className="flex items-center justify-between rounded-2xl border border-stone-200 p-3.5 text-xs">
            <span>
              <b className="block text-stone-900">Optional Settlement-Data Consent</b>
              <span className="text-stone-500">Withdrawing re-locks QR charts immediately.</span>
            </span>
            <input
              type="checkbox"
              checked={consents.settlement_data}
              onChange={(e) => void toggleConsent("settlement_data", e.target.checked)}
              className="h-5 w-5"
            />
          </label>
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
          <h2 className="text-base font-extrabold text-amber-950">3. Request Data Erasure</h2>
          <p className="text-xs leading-relaxed text-amber-900">
            Submitting an erasure request immediately withdraws optional settlement-data consent. <b>Honest statutory note:</b>{" "}
            active policy and claim records must be retained as required by insurance law, so this creates a tracked
            request ticket rather than deleting regulated records.
          </p>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional reason or note…"
            className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => void requestErasure()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" /> Submit Erasure Request Ticket
          </button>
        </div>

        {requests.length > 0 && (
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-navy">Logged Privacy Requests</h3>
            {requests.map((r) => (
              <div key={r.id} className="rounded-2xl bg-stone-50 p-3 text-xs">
                <div className="font-mono font-bold text-navy">{r.id} · {r.status}</div>
                <div className="mt-0.5 text-stone-600">{r.note}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
