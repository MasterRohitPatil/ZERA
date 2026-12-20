import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { AlertOctagon, CheckCircle2, Clock, Copy, Maximize2, QrCode, Sparkles, Truck, Volume2, X } from "lucide-react";
import { useZera } from "../context/ZeraContext";

function playChimeAndSpeak(amount: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    }
  } catch {
    /* ignore audio errors */
  }
  try {
    if ("speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(`Paytm par ${amount} rupaye prapt hue`);
      utter.lang = "hi-IN";
      utter.rate = 0.95;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  } catch {
    /* ignore tts errors */
  }
}

export function RestartPage() {
  const navigate = useNavigate();
  const {
    passport,
    policy,
    tickets,
    latestRestart,
    backupPayments,
    busy,
    seedDemo,
    saveUpi,
    triggerRestart,
    simulateBackupPayment,
    logout,
  } = useZera();

  const [standeeOpen, setStandeeOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [upiInput, setUpiInput] = useState(passport?.upi_id ?? "");
  const [customAmt, setCustomAmt] = useState(250);
  const [lastAlert, setLastAlert] = useState<number | null>(null);

  useEffect(() => {
    if (passport?.upi_id !== undefined) {
      setUpiInput(passport.upi_id ?? "");
    }
  }, [passport?.upi_id]);

  if (!passport) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <QrCode className="mx-auto h-10 w-10 text-navy" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Load a Shop to Display Its Backup QR</h2>
        <p className="mt-1.5 text-sm text-stone-600">
          Each Dukaan Passport generates a shop-linked Backup UPI QR and Soundbox replacement tracker.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void seedDemo()}
            className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white"
          >
            <Sparkles className="h-4 w-4 text-cyanbrand" /> Load Demo Kirana
          </button>
          <Link to="/app/passport" className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800">
            Create Passport →
          </Link>
        </div>
      </div>
    );
  }

  const activeTicket = tickets[0] ?? latestRestart ?? null;
  const ticketDone = activeTicket?.status === "delivered";
  const ticketDispatched = activeTicket?.status === "dispatched" || ticketDone;
  const opsNote = (activeTicket?.detail as { ops_note?: string } | undefined)?.ops_note;
  const activeUpi = passport.upi_id?.trim() || `zera.demo.${passport.merchant_id}@paytm`;
  // No preset am= parameter so personal and business UPI apps open a normal "pay to" screen.
  const qrPayload = `upi://pay?pa=${activeUpi}&pn=${encodeURIComponent(passport.shop_name)}&cu=INR`;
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
      /* ignore */
    }
  }

  async function triggerPaymentAlert(amt: number) {
    setLastAlert(amt);
    playChimeAndSpeak(amt);
    await simulateBackupPayment(amt);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Real/Custom Counter UPI QR Standee */}
      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-3xl border-2 border-navy bg-white p-6 text-center shadow-sm">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECF4EF] px-3.5 py-1 text-xs font-extrabold text-emeraldbrand">
            <QrCode className="h-4 w-4" /> Backup Shop UPI QR · No Amount Preset
          </div>

          <div className="mt-4 flex justify-center">
            <div className="rounded-3xl border-2 border-navy bg-white p-4 shadow-sm">
              <QRCodeSVG value={qrPayload} size={196} level="M" />
            </div>
          </div>

          <h2 className="mt-3 text-lg font-extrabold text-navy">{passport.shop_name}</h2>
          <div className="mt-0.5 font-mono text-xs text-stone-600">UPI ID: {activeUpi}</div>

          {/* Personal/Custom UPI ID input (saved in git-ignored local SQLite) */}
          <form
            className="mx-auto mt-4 flex max-w-md gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              await saveUpi(upiInput);
            }}
          >
            <input
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="yourname@okaxis (personal or business)"
              className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-mono focus:border-cyanbrand focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800"
            >
              Update QR
            </button>
          </form>
          <p className="mx-auto mt-1.5 max-w-md text-[11px] text-stone-500">
            Demo uses a personal UPI ID saved only in your local git-ignored DB. Real shops use their Paytm merchant ID.
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setStandeeOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Full-Screen Standee
            </button>
            <button
              type="button"
              onClick={() => void copyUri()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
            >
              <Copy className="h-3.5 w-3.5" /> {copied ? "Copied UPI URI" : "Copy UPI URI"}
            </button>
          </div>
        </div>
      </div>

      {/* Right: Phone-as-Temporary-Soundbox + Replacement Ticket */}
      <div className="lg:col-span-6 space-y-4">
        {/* Phone-as-Soundbox */}
        <div className="rounded-3xl border border-cyanbrand/50 bg-[#1B4332] p-5 text-white shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Volume2 className="h-5 w-5 text-stone-200" />
              Phone-as-Temporary-Soundbox
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-stone-200">
              Simulated Alert
            </span>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-200 font-semibold">Listening for Backup Counter Payments…</span>
              <span className="font-extrabold tabular-nums text-emerald-300">
                Today: ₹{(backupPayments?.total_inr ?? 0).toLocaleString("en-IN")}
              </span>
            </div>
            {lastAlert != null && (
              <div className="mt-2 rounded-xl bg-emerald-500/20 px-3 py-2 font-bold text-emerald-200">
                🔊 “Paytm par ₹{lastAlert} prapt hue” (simulated voice + chime)
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void triggerPaymentAlert(150)}
              className="rounded-xl bg-cyanbrand px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#143326]"
            >
              Simulate ₹150
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void triggerPaymentAlert(480)}
              className="rounded-xl bg-[#ECF4EF] px-3.5 py-2 text-xs font-extrabold text-[#1B4332] hover:bg-[#E1EFE6]"
            >
              Simulate ₹480
            </button>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                value={customAmt}
                onChange={(e) => setCustomAmt(Number(e.target.value))}
                className="w-20 rounded-xl bg-white/15 px-2.5 py-2 text-xs tabular-nums text-white placeholder-white/60"
              />
              <button
                type="button"
                disabled={busy || customAmt <= 0}
                onClick={() => void triggerPaymentAlert(customAmt)}
                className="rounded-xl border border-white/25 px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
              >
                Speak
              </button>
            </div>
          </div>

          {backupPayments && backupPayments.items.length > 0 && (
            <div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">
              {backupPayments.items.map((p) => (
                <div key={p.id} className="flex justify-between rounded-lg bg-white/10 px-2.5 py-1">
                  <span className="text-stone-200">{p.payer_label} (sim)</span>
                  <span className="font-bold tabular-nums text-emerald-300">+₹{p.amount_inr}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Replacement Ticket */}
        {activeTicket ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
                <Truck className="h-4 w-4 text-cyanbrand" /> Soundbox Replacement Ticket
              </div>
              <span className="rounded-full bg-[#ECF4EF] px-3 py-0.5 font-mono text-xs font-bold text-navy">
                {activeTicket.ticket_id ?? activeTicket.id}
              </span>
            </div>
            <div className="grid gap-2 text-xs">
              <div className="flex items-start gap-2 rounded-xl bg-[#ECF4EF] p-2.5 text-emeraldbrand font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> 1. Counter Backup QR Active
              </div>
              <div className="flex items-start gap-2 rounded-xl bg-[#ECF4EF] p-2.5 text-navy font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> 2. Replacement Logged ({passport.device_id})
              </div>
              <div className={`flex items-start gap-2 rounded-xl p-2.5 ${ticketDispatched ? "bg-[#ECF4EF] text-emeraldbrand font-bold" : "bg-stone-50 text-stone-700"}`}>
                {ticketDispatched ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldbrand" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0 text-amberbrand" />
                )}
                <span>
                  <b>
                    3. Field Dispatch ({ticketDone ? "Delivered" : ticketDispatched ? "Dispatched" : `${etaRange[0]}–${etaRange[1]} working days`}):
                  </b>{" "}
                  {opsNote || etaNote}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 space-y-3">
            <div className="flex items-start gap-2.5 text-amber-950 text-xs">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-amberbrand" />
              <div>
                <div className="font-extrabold">Soundbox Stolen or Damaged?</div>
                <div>Open a replacement hardware ticket while continuing collections on the QR above.</div>
              </div>
            </div>
            <button
              type="button"
              disabled={busy || !policy}
              onClick={() => void triggerRestart()}
              className="min-h-[44px] w-full rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {policy ? "Request Replacement Soundbox Ticket" : "Activate Cover First to Request Replacement"}
            </button>
          </div>
        )}
      </div>

      {standeeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/75 p-4">
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setStandeeOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              aria-label="Close standee"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="text-xs font-extrabold uppercase tracking-wider text-cyanbrand">Paytm · Zera Backup QR</div>
            <h3 className="mt-1 text-xl font-extrabold text-navy">{passport.shop_name}</h3>
            <div className="mt-4 flex justify-center">
              <div className="rounded-2xl border-4 border-navy p-4">
                <QRCodeSVG value={qrPayload} size={230} level="M" />
              </div>
            </div>
            <div className="mt-3 font-mono text-xs text-stone-600">{activeUpi}</div>
            <p className="mt-2 text-xs text-stone-500">Scan with any UPI app to pay directly.</p>
          </div>
        </div>
      )}
      {/* Linear Demo Flow Navigation */}
      <div className="lg:col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-xs">
        <Link to="/app/claims" className="font-semibold text-stone-600 hover:text-[#1B4332]">
          ← 5. Voice Claim
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/certificate"
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 font-semibold text-[#1C1917] hover:bg-stone-50"
          >
            View Policy Certificate
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login?mode=partner");
            }}
            className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
          >
            Done with Merchant → Switch to Insurer / Ops
          </button>
        </div>
      </div>
    </div>
  );
}
