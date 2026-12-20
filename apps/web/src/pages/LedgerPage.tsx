import { useState } from "react";
import { Link } from "react-router-dom";
import { PauseCircle, PlayCircle, ReceiptText, ShieldAlert, Sparkles } from "lucide-react";
import { useZera } from "../context/ZeraContext";

export function LedgerPage() {
  const { passport, policy, ledger, busy, seedDemo, simulateDeduction, setPause } = useZera();
  const [customAmt, setCustomAmt] = useState(1850);

  if (!passport || !policy || !ledger) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-amberbrand" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Activate Cover to Open the Deduction Ledger</h2>
        <p className="mt-1.5 text-sm text-stone-600">
          Every settlement-linked daily deduction appears here with zero overdraft and a hard annual cap.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {!passport && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void seedDemo()}
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white"
            >
              <Sparkles className="h-4 w-4 text-cyanbrand" /> Load Demo Kirana
            </button>
          )}
          <Link to="/app/cover" className="rounded-xl bg-cyanbrand px-5 py-3 text-sm font-bold text-white">
            Go to Cover & Consent →
          </Link>
        </div>
      </div>
    );
  }

  const paid = policy.paid_inr ?? 0;
  const total = policy.total_premium_inr;
  const pct = Math.min(100, Math.round((paid / total) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-[#ECF4EF] px-4 py-3 text-xs">
        <span className="font-bold text-navy">
          Simulated settlement-linked mandate · Production requires a real UPI/settlement mandate.
        </span>
        <span className="rounded-full bg-navy px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
          Policy: {policy.paused ? "paused" : policy.status}
        </span>
      </div>

      {/* Annual Cap Progress */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="md:col-span-2 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-stone-600">
            <span>Disclosed Annual Cap Progress</span>
            <span className="tabular-nums text-navy">
              ₹{paid.toLocaleString("en-IN")} / ₹{total.toLocaleString("en-IN")} ({pct}%)
            </span>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-stone-100">
            <div className="h-3 rounded-full bg-emeraldbrand transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Remaining cap: <b>₹{ledger.remaining_inr.toLocaleString("en-IN")}</b> · Min settlement threshold:{" "}
            <b>₹{ledger.rules.min_settlement_for_deduction_inr ?? 200}</b> · Zero catch-up debits.
          </p>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-stone-500">Consecutive Missed Days</div>
          <div className={`mt-1 text-2xl font-extrabold tabular-nums ${(policy.missed_days ?? 0) >= 7 ? "text-amberbrand" : "text-navy"}`}>
            {policy.missed_days ?? 0} days
          </div>
          <div className="mt-1 text-[11px] text-stone-500">Grace at {ledger.rules.grace_missed_days ?? 7}d · Lapse at {ledger.rules.lapse_missed_days ?? 14}d</div>
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div className="text-xs font-semibold text-stone-500">Merchant Control</div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void setPause(!policy.paused)}
            className={`mt-2 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
              policy.paused ? "bg-emeraldbrand text-white" : "border border-stone-300 bg-stone-50 text-navy hover:bg-stone-100"
            }`}
          >
            {policy.paused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
            {policy.paused ? "Resume Deductions" : "Pause Deductions"}
          </button>
        </div>
      </div>

      {/* Simulation Controls */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
        <div className="text-xs font-extrabold uppercase tracking-wider text-navy">
          Simulate Settlement Day (Creates Audit Event + Merchant Inbox Notice)
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void simulateDeduction(3420)}
            className="rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            Simulate ₹3,420 Normal Day (-₹{policy.daily_amount_inr})
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void simulateDeduction(0)}
            className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            Simulate ₹0 Shop-Closed Day (₹0 Debit)
          </button>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={customAmt}
              onChange={(e) => setCustomAmt(Number(e.target.value))}
              className="w-28 rounded-xl border border-stone-300 px-3 py-2 text-xs tabular-nums"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void simulateDeduction(customAmt)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-navy hover:bg-stone-50"
            >
              Run Custom
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-navy">
          <ReceiptText className="h-4 w-4 text-cyanbrand" /> Daily Deduction Ledger ({ledger.rows.length})
        </div>
        {ledger.rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-xs text-stone-500">
            Click a simulation button above to record your first daily settlement deduction.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3 text-right">Settlement</th>
                  <th className="py-2 pr-3 text-right">Deduction</th>
                  <th className="py-2 pr-3 text-right">Net Credit</th>
                  <th className="py-2 pr-3 text-right">Cumulative Paid</th>
                  <th className="py-2">Status & Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 tabular-nums">
                {ledger.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-mono">{r.day_date}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">₹{r.settlement_inr.toLocaleString("en-IN")}</td>
                    <td className={`py-2.5 pr-3 text-right font-bold ${r.deducted_inr > 0 ? "text-navy" : "text-stone-400"}`}>
                      {r.deducted_inr > 0 ? `-₹${r.deducted_inr}` : "₹0"}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-bold text-emeraldbrand">₹{r.net_credit_inr.toLocaleString("en-IN")}</td>
                    <td className="py-2.5 pr-3 text-right font-mono">
                      ₹{r.paid_total_inr.toLocaleString("en-IN")} <span className="text-stone-400">/ ₹{total.toLocaleString("en-IN")}</span>
                    </td>
                    <td className="py-2.5">
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                        {r.status}
                      </span>{" "}
                      <span className="text-[11px] text-stone-500">{r.note}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Linear Demo Flow Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-xs">
        <Link to="/app/cover" className="font-semibold text-stone-600 hover:text-[#1B4332]">
          ← 3. Cover &amp; Consent
        </Link>
        <Link
          to="/app/claims"
          className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
        >
          Next: 5. Voice Claim →
        </Link>
      </div>
    </div>
  );
}
