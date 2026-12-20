import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, Scale, ScrollText, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { AuditRow, AuditVerifyResult } from "../types";

export function GovernancePage() {
  const { role, switchRole, passport, audit, auditVerify, runAuditVerify, publicRules, busy, seedDemo, pushToast } = useZera();
  const [filter, setFilter] = useState<"all" | "consent" | "claim" | "policy">("all");
  const [partnerAudit, setPartnerAudit] = useState<AuditRow[]>([]);
  const [partnerVerify, setPartnerVerify] = useState<AuditVerifyResult | null>(null);
  const [loadingPartner, setLoadingPartner] = useState(false);

  const isPartner = role === "ops" || role === "insurer";

  const loadPartnerAudit = useCallback(async () => {
    if (!isPartner) return;
    setLoadingPartner(true);
    try {
      const [rows, ver] = await Promise.all([api.getAllAudit(), api.verifyAudit()]);
      setPartnerAudit(rows);
      setPartnerVerify(ver);
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to load audit chain");
    } finally {
      setLoadingPartner(false);
    }
  }, [isPartner, pushToast]);

  useEffect(() => {
    void loadPartnerAudit();
  }, [loadPartnerAudit]);

  const activeRows = isPartner ? partnerAudit : audit;
  const activeVerify = isPartner ? (partnerVerify ?? auditVerify) : auditVerify;

  const filtered = activeRows.filter((row) => {
    if (filter === "all") return true;
    if (filter === "consent") return row.event.startsWith("consent_") || row.event.startsWith("dpdp_");
    if (filter === "claim") return row.event.startsWith("claim_") || row.event === "restart_started" || row.event === "insurer_claim_decided";
    return row.event.startsWith("policy_") || row.event.startsWith("passport_") || row.event === "offer_dismissed" || row.event === "offer_nudges_reset" || row.event === "sahayak_guardrail_triggered";
  });

  async function handleVerify() {
    if (isPartner) {
      await loadPartnerAudit();
    } else {
      await runAuditVerify();
    }
  }

  async function handleTamperDemo() {
    try {
      const res = await api.tamperAuditDemo();
      pushToast("warning", res.message);
      await loadPartnerAudit();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Switch to Ops role to run tamper demo");
    }
  }

  async function handleRestoreDemo() {
    try {
      const res = await api.restoreAuditDemo();
      pushToast("success", `Restored ${res.restored_count} record(s). Audit chain verified: ${res.verify.valid ? "VALID" : "BROKEN"}.`);
      await loadPartnerAudit();
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to restore audit chain");
    }
  }

  return (
    <div className="space-y-6">
      {/* AI & Regulatory Architecture Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy">
            <Scale className="h-4 w-4 text-cyanbrand" /> IRDAI Intermediary Route
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            Paytm distributes via an IRDAI-authorised corporate agent or broker tie-up (to be confirmed by counsel). A
            licensed general insurer sets terms, underwrites, adjudicates, and pays claims. Paytm holds ₹0 claims float.
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy">
            <Lock className="h-4 w-4 text-emeraldbrand" /> AI Schema Firewall
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            <code>sanitize_fnol()</code> strips every output key outside{" "}
            <code className="text-[11px]">loss_type, loss_date, description, estimated_loss_inr, confidence</code>.
            Sahayak blocks discount & approval injections before calling any model.
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy">
            <ShieldCheck className="h-4 w-4 text-navy" /> Insurer Rules Boundary (Mock)
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            Product: <b>{publicRules?.product.name ?? "Dukaan Kavach Basic (mock)"}</b> · Min shop age:{" "}
            <b>{publicRules?.eligibility.min_shop_age_months ?? 3} months</b> · Blocks{" "}
            <i>"instant payout"</i>, <i>"guaranteed"</i>, and <i>"free"</i>.
          </p>
        </div>
      </div>

      {/* Tamper-Evident Hash Chain Verifier */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-navy">Tamper-Evident SHA-256 Audit Chain</h2>
            <p className="text-xs text-stone-500">
              Every record hashes <code>prev_hash + event + payload + timestamp</code>. Not blockchain — public one-way verification safe for audit trails.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || loadingPartner}
              onClick={() => void handleVerify()}
              className="rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              Verify Audit Chain
            </button>
            {role === "ops" ? (
              <>
                <button
                  type="button"
                  disabled={busy || loadingPartner}
                  onClick={() => void handleTamperDemo()}
                  className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  Simulate Tampering (Demo)
                </button>
                {activeVerify && !activeVerify.valid && (
                  <button
                    type="button"
                    disabled={busy || loadingPartner}
                    onClick={() => void handleRestoreDemo()}
                    className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    Restore Clean Chain
                  </button>
                )}
              </>
            ) : role === "merchant" ? (
              <button
                type="button"
                onClick={() => void switchRole("ops")}
                className="rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                Switch to Ops to Test Tamper
              </button>
            ) : null}
          </div>
        </div>

        {activeVerify && (
          <div
            className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs ${
              activeVerify.valid
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-red-300 bg-red-50 text-red-950"
            }`}
          >
            {activeVerify.valid ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            )}
            <div>
              <div className="font-extrabold uppercase">
                {activeVerify.valid
                  ? `VERIFIED · ${activeVerify.checked_rows} Records · 0 Tampered`
                  : `BROKEN AT RECORD #${activeVerify.broken_at_id}`}
              </div>
              <div className="mt-0.5">{activeVerify.reason}</div>
            </div>
          </div>
        )}
      </div>

      {/* Audit Ledger Blocks */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
            <ScrollText className="h-4 w-4 text-cyanbrand" />{" "}
            {isPartner ? "All-Merchant Audit Chain (Live SQLite)" : "Activity & Consent Hash Chain"} ({filtered.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "consent", "claim", "policy"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1 text-xs font-bold capitalize ${
                  filter === f ? "bg-navy text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {!isPartner && !passport ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center">
            <p className="text-xs text-stone-600">Load Demo Kirana to inspect live hash-chained audit records.</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void seedDemo()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyanbrand" /> Load Demo Kirana
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-xs text-stone-500">
            {loadingPartner ? "Loading live audit records…" : "No audit records match this filter yet."}
          </div>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((row) => (
              <div key={row.id} className="rounded-2xl border border-stone-200 bg-stone-50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-1.5 font-mono font-bold text-navy">
                    <span>#{row.id} · {row.event}</span>
                    {row.actor_role && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-bold uppercase ${
                          row.actor_role === "insurer"
                            ? "bg-amber-100 text-amber-900"
                            : row.actor_role === "ops"
                              ? "bg-stone-800 text-white"
                              : row.actor_role === "merchant"
                                ? "bg-[#ECF4EF] text-[#1B4332]"
                                : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {row.actor_role}{row.actor_id ? `:${row.actor_id}` : ""}
                      </span>
                    )}
                    {isPartner && row.merchant_id && (
                      <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                        {row.merchant_id}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[10px] text-stone-500">{row.created_at}</span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-emeraldbrand">
                  prev: {(row.prev_hash || "GENESIS").slice(0, 12)} → hash: {(row.row_hash || "").slice(0, 16)}…
                </div>
                {Object.keys(row.payload).length > 0 && (
                  <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-stone-600">
                    {JSON.stringify(row.payload)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
