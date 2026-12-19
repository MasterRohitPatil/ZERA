import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, FileText, Mic, ShieldAlert, Square } from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";
import type { ClaimDraft, ClaimSubmitResult } from "../types";

const SAMPLE_CARDS: Record<string, { title: string; tag: string }> = {
  fire_hi: { title: "Hindi: Shop Fire (₹50,000)", tag: "HI" },
  device_theft_en: { title: "English: Soundbox Stolen (₹4,000)", tag: "EN" },
  stock_water_mr: { title: "Marathi: Monsoon Stock (₹30,000)", tag: "MR" },
  stock_water_en: { title: "English: Rain Water Stock (₹30,000)", tag: "EN" },
};

export function VoiceClaimPage() {
  const navigate = useNavigate();
  const {
    lang,
    passport,
    policy,
    samples,
    claims,
    busy,
    seedDemo,
    transcribeAudio,
    draftClaim,
    submitClaim,
    replyClaim,
  } = useZera();

  const [transcript, setTranscript] = useState("");
  const [replyText, setReplyText] = useState("");
  const [draft, setDraft] = useState<ClaimDraft | null>(null);
  const [submitRes, setSubmitRes] = useState<ClaimSubmitResult | null>(null);
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const t = COPY[lang];

  if (!passport || !policy) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <ShieldAlert className="mx-auto h-10 w-10 text-amberbrand" />
        <h2 className="mt-3 text-xl font-extrabold text-navy">Active Cover Required to Report a Loss</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          {!passport
            ? "First load or create a Dukaan Passport and activate cover on the Cover & Consent page."
            : "Your Dukaan Passport is ready — activate voluntary cover on Cover & Consent before filing a claim."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {!passport && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void seedDemo()}
              className="rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              Load Demo Kirana
            </button>
          )}
          <Link
            to="/merchant/cover"
            className="rounded-xl bg-cyanbrand px-5 py-3 text-sm font-bold text-[#071A33] hover:bg-sky-400"
          >
            Go to Cover & Consent →
          </Link>
        </div>
      </div>
    );
  }

  async function startMic() {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("Browser microphone recording is unavailable here. Use one of the sample voice reports.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        try {
          const text = await transcribeAudio(blob, lang === "hi" ? "hi" : "en");
          setTranscript(text);
        } catch (err) {
          setMicError(err instanceof Error ? err.message : "Transcription failed; please use a sample or type.");
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setMicError("Microphone permission denied. Type your report or pick a sample below.");
    }
  }

  function stopMic() {
    recorderRef.current?.stop();
    setRecording(false);
  }

  async function handleDraft() {
    if (!transcript.trim()) return;
    setSubmitRes(null);
    const res = await draftClaim(transcript);
    setDraft(res);
  }

  async function handleSubmit() {
    if (!draft) return;
    const res = await submitClaim(draft.fnol);
    setSubmitRes(res);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Mic + Scenarios + Transcript */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-navy">1. Speak or Pick a Loss Scenario</h2>
                <p className="text-xs text-slate-500">
                  Groq Whisper Turbo transcribes Hindi, Marathi & English audio; demo chips work offline.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => (recording ? stopMic() : void startMic())}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                  recording ? "bg-red-600 hover:bg-red-700" : "bg-navy hover:bg-slate-800"
                }`}
              >
                {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recording ? "Stop Recording" : "Record Voice"}
              </button>
            </div>

            {micError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {micError}
              </div>
            )}

            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Sample Spoken Reports (Click to Populate)
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(samples).map(([key, text]) => {
                  const meta = SAMPLE_CARDS[key] ?? { title: key, tag: "TXT" };
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setTranscript(text);
                        setDraft(null);
                        setSubmitRes(null);
                      }}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-navy hover:bg-sky-50"
                    >
                      <span className="rounded-md bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                        {meta.tag}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">{meta.title}</div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">{text}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Merchant Transcript (Editable)
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Speak via microphone or click a sample scenario above..."
                className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-cyanbrand focus:outline-none"
              />
            </label>

            <button
              type="button"
              disabled={busy || transcript.trim().length < 3}
              onClick={() => void handleDraft()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-cyanbrand px-5 py-3 text-sm font-extrabold text-[#071A33] hover:bg-sky-400 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              Pre-fill FNOL from Dukaan Passport
            </button>
          </div>
        </div>

        {/* Right: Passport Pre-Fill vs AI FNOL Output */}
        <div className="lg:col-span-6 space-y-4">
          {draft ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-navy">2. Review Pre-filled FNOL</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-sky-50 px-3 py-1 font-mono text-[11px] font-bold text-navy">
                    extractor: {draft.source}
                  </span>
                  {draft.needs_review && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amberbrand">
                      <AlertTriangle className="h-3.5 w-3.5" /> Human Review Flagged
                    </span>
                  )}
                </div>
              </div>

              {/* Locked Passport Pre-fill */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Auto-Filled from Dukaan Passport (Locked Facts)
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-slate-500">Shop</span>
                    <div className="font-bold text-slate-900">{draft.prefill.shop_name}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Soundbox ID</span>
                    <div className="font-mono font-bold text-slate-900">{draft.prefill.device_id}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Passport</span>
                    <div className="font-bold text-slate-900">
                      v{draft.prefill.passport_version} ({draft.prefill.stock_band})
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Sum Insured</span>
                    <div className="font-bold tabular-nums text-emeraldbrand">
                      ₹{draft.prefill.sum_insured_inr.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Confidence */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>AI Extraction Confidence</span>
                  <span className="tabular-nums">{Math.round(draft.fnol.confidence * 100)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      draft.needs_review ? "bg-amberbrand" : "bg-emeraldbrand"
                    }`}
                    style={{ width: `${Math.round(draft.fnol.confidence * 100)}%` }}
                  />
                </div>
              </div>

              {/* Merchant Editable Fields */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Loss Type
                  <select
                    value={draft.fnol.loss_type}
                    onChange={(e) => setDraft({ ...draft, fnol: { ...draft.fnol, loss_type: e.target.value } })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {Object.entries(t.lossLabels).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Estimated Loss (₹)
                  <input
                    type="number"
                    min={0}
                    value={draft.fnol.estimated_loss_inr ?? ""}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        fnol: { ...draft.fnol, estimated_loss_inr: e.target.value ? Number(e.target.value) : null },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Structured Summary (Merchant Editable)
                <textarea
                  rows={2}
                  value={draft.fnol.description}
                  onChange={(e) => setDraft({ ...draft, fnol: { ...draft.fnol, description: e.target.value } })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                />
              </label>

              <button
                type="button"
                disabled={busy || draft.fnol.estimated_loss_inr == null}
                onClick={() => void handleSubmit()}
                className="min-h-[48px] w-full rounded-2xl bg-navy px-5 py-3 text-sm font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Confirm & Submit FNOL to Insurer
              </button>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <FileText className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-slate-800">FNOL Preview Appears Here</h3>
              <p className="mt-1 text-xs text-slate-500">
                Select a voice sample or record audio on the left, then click{" "}
                <b>Pre-fill FNOL from Dukaan Passport</b>. AI only structures the report — it never touches price or
                approvals.
              </p>
            </div>
          )}

          {submitRes && (
            <div className="rounded-3xl border border-emeraldbrand/50 bg-teal-50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-extrabold text-emeraldbrand">
                  <CheckCircle2 className="h-5 w-5" />
                  Insurer Ref: <span className="font-mono">{submitRes.insurer_ref}</span>
                </div>
                <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold text-emeraldbrand">
                  acknowledged_by_insurer
                </span>
              </div>
              <p className="text-xs text-slate-700">{submitRes.message}</p>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                <div className="rounded-lg bg-white p-2 text-emeraldbrand">1. Passport Pre-filled</div>
                <div className="rounded-lg bg-white p-2 text-emeraldbrand">2. Insurer ACK Issued</div>
                <div className="rounded-lg bg-white/70 p-2 text-slate-500">3. Insurer Review</div>
              </div>
              {submitRes.restart && (
                <button
                  type="button"
                  onClick={() => navigate("/merchant/restart")}
                  className="min-h-[48px] w-full rounded-xl bg-navy px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                >
                  Backup QR & Replacement Device Ready → Open Shop Restart
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Claims Ledger with Insurer Decision Timeline & Reply */}
      {claims.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-navy">Submitted FNOL History & Insurer Timeline ({claims.length})</h3>
          <div className="space-y-3">
            {claims.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-extrabold text-navy">{c.insurer_ref}</span> ·{" "}
                    <span className="capitalize font-semibold">{c.fnol.loss_type.replace(/_/g, " ")}</span> ·{" "}
                    <span className="font-bold tabular-nums">₹{(c.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")}</span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-emeraldbrand border border-slate-200">
                    {c.status}
                  </span>
                </div>
                <div className="text-slate-600">{c.fnol.description}</div>
                {c.events && c.events.length > 0 && (
                  <div className="space-y-1 border-t border-slate-200 pt-2">
                    {c.events.map((ev) => (
                      <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px]">
                        <span>
                          <b className="uppercase text-navy">{ev.actor_role}</b> · <span className="font-mono">{ev.status}</span> — {ev.note}
                          {ev.assessed_amount_inr != null && (
                            <b className="text-emeraldbrand"> (₹{ev.assessed_amount_inr.toLocaleString("en-IN")})</b>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {c.status === "needs_info" && (
                  <form
                    className="flex gap-2 pt-1"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!replyText.trim()) return;
                      await replyClaim(c.id, replyText);
                      setReplyText("");
                    }}
                  >
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Reply to insurer info request…"
                      className="flex-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button type="submit" disabled={busy} className="rounded-xl bg-navy px-3 py-1.5 font-bold text-white">
                      Send Reply
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
