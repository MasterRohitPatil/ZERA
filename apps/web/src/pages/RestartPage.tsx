import { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { AlertOctagon, CheckCircle2, Clock, Copy, Maximize2, QrCode, Sparkles, Truck, X } from "lucide-react";
import { useZera } from "../context/ZeraContext";

export function RestartPage() {
  const { passport, policy, tickets, latestRestart, busy, seedDemo, triggerRestart } = useZera();
  const [standeeOpen, setStandeeOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!passport) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <QrCode className="mx-auto h-10 w-10 text-navy" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Load a Shop to Display Its Backup QR</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Each Dukaan Passport generates a shop-linked Backup UPI QR and Soundbox replacement tracker.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void seedDemo()}
            className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            <Sparkles className="h-4 w-4 text-cyanbrand" />
            Load Demo Kirana
          </button>
          <Link
            to="/merchant/passport"
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            Create Passport →
          </Link>
        </div>
      </div>
    );
  }

  const activeTicket = latestRestart ?? tickets[0] ?? null;
  const qrPayload =
    activeTicket?.backup_qr_payload ??
    `upi://pay?pa=zera.demo.${passport.merchant_id}@paytm&pn=${encodeURIComponent(passport.shop_name)}&cu=INR`;
  const etaRange = activeTicket?.eta_working_days ?? activeTicket?.detail?.eta_working_days ?? [2, 5];
  const etaNote =
    activeTicket?.eta_note ??
    activeTicket?.detail?.eta_note ??
    "Timing depends on Paytm service capacity in your area.";

  async function copyUri() {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error in headless browser */
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Paytm-style Counter Backup UPI QR Standee */}
      <div className="lg:col-span-6">
        <div className="rounded-3xl border-2 border-navy bg-white p-6 text-center shadow-sm">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-extrabold text-emeraldbrand">
            <QrCode className="h-4 w-4" />
            Backup Shop UPI QR · Keep Taking Payments Today
          </div>

          <div className="mt-5 flex justify-center">
            <div className="rounded-3xl border-2 border-navy bg-white p-5 shadow-sm">
              <QRCodeSVG value={qrPayload} size={200} level="M" />
            </div>
          </div>

          <h2 className="mt-4 text-lg font-extrabold text-navy">{passport.shop_name}</h2>
          <div className="mt-1 font-mono text-xs text-slate-600">
            VPA: zera.demo.{passport.merchant_id}@paytm
          </div>
          <p className="mx-auto mt-2 max-w-md text-xs text-slate-600">
            Demo UPI QR linked to your Passport. When a Soundbox is stolen or damaged, show this at the counter so
            daily customer sales do not stop.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setStandeeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full-Screen Counter Standee
            </button>
            <button
              type="button"
              onClick={() => void copyUri()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied UPI URI" : "Copy UPI URI"}
            </button>
          </div>
        </div>
      </div>

      {/* Right: Soundbox Replacement Logistics Tracker */}
      <div className="lg:col-span-6 space-y-4">
        {activeTicket ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-extrabold text-navy">
                <Truck className="h-5 w-5 text-cyanbrand" />
                Soundbox Replacement Ticket
              </div>
              <span className="rounded-full bg-sky-50 px-3 py-1 font-mono text-xs font-bold text-navy">
                {activeTicket.ticket_id ?? activeTicket.id}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-emeraldbrand/30 bg-teal-50 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emeraldbrand" />
                <div className="text-xs">
                  <div className="font-bold text-emeraldbrand">1. Counter Backup QR Active</div>
                  <div className="text-slate-700">Customer UPI collections routed cleanly without waiting for hardware.</div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
                <div className="text-xs">
                  <div className="font-bold text-navy">2. Replacement Request Logged ({passport.device_id})</div>
                  <div className="text-slate-700">Ticket queued with Paytm field service team.</div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amberbrand" />
                <div className="text-xs">
                  <div className="font-bold text-slate-900">
                    3. Field Replacement Dispatch ({etaRange[0]}–{etaRange[1]} working days)
                  </div>
                  <div className="text-slate-600">{etaNote}</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 space-y-4">
            <div className="flex items-start gap-3 text-amber-950">
              <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0 text-amberbrand" />
              <div>
                <h3 className="text-base font-extrabold">Soundbox Stolen or Damaged?</h3>
                <p className="mt-1 text-xs leading-relaxed">
                  Filing a device claim in the Voice Claim Studio automatically opens a replacement ticket, or you can
                  request a replacement Soundbox directly here if cover is active.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy || !policy}
                onClick={() => void triggerRestart()}
                className="min-h-[48px] flex-1 rounded-xl bg-navy px-4 py-3 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {policy ? "Request Replacement Soundbox Ticket" : "Activate Cover First to Request Replacement"}
              </button>
              <Link
                to="/merchant/claims"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-amber-300 bg-white px-4 py-3 text-xs font-bold text-amber-900 hover:bg-amber-100"
              >
                File Device Claim →
              </Link>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-xs text-slate-600 space-y-2">
          <div className="font-extrabold uppercase tracking-wider text-navy">Why Standalone Insurtechs Cannot Do This</div>
          <p className="leading-relaxed">
            A standalone insurer can only reimburse money after assessment. Because Paytm controls the merchant’s QR
            identity and Soundbox service network, Zera keeps the shop collecting digital payments on Day 0 while
            replacement hardware is dispatched.
          </p>
        </div>
      </div>

      {/* Full-Screen Counter Standee Modal */}
      {standeeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4">
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setStandeeOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close standee"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="text-xs font-extrabold uppercase tracking-wider text-cyanbrand">
              Paytm · Zera Backup QR
            </div>
            <h3 className="mt-1 text-xl font-extrabold text-navy">{passport.shop_name}</h3>
            <div className="mt-4 flex justify-center">
              <div className="rounded-2xl border-4 border-navy p-4">
                <QRCodeSVG value={qrPayload} size={230} level="M" />
              </div>
            </div>
            <div className="mt-3 font-mono text-xs text-slate-500">zera.demo.{passport.merchant_id}@paytm</div>
            <p className="mt-2 text-xs text-slate-600">Scan with any UPI app to pay directly to the shop.</p>
          </div>
        </div>
      )}
    </div>
  );
}
