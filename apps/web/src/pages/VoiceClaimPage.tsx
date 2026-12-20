import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChevronDown, FileText, Info, Mic, Paperclip, ShieldAlert, Square, X } from "lucide-react";
import { useZera } from "../context/ZeraContext";
import { COPY } from "../i18n";
import type { ClaimDraft, ClaimSubmitResult, EvidenceItem, Lang } from "../types";

const SAMPLE_CARDS: Record<string, { title: string; tag: string }> = {
  fire_hi: { title: "Hindi: Shop Fire (₹50,000)", tag: "HI" },
  device_theft_en: { title: "English: Soundbox Stolen (₹4,000)", tag: "EN" },
  stock_water_mr: { title: "Marathi: Monsoon Stock (₹30,000)", tag: "MR" },
  stock_water_en: { title: "English: Rain Water Stock (₹30,000)", tag: "EN" },
};

const SAMPLE_ENGLISH: Record<string, string> = {
  fire_hi: "Last night a fire broke out in the shop, burning goods worth about 50,000 rupees.",
  device_theft_en: "My soundbox was stolen from the counter yesterday night, around 4,000 rupees.",
  stock_water_mr: "Rainwater entered the shop and damaged rice and sugar, loss about 30,000 rupees.",
  stock_water_en: "Rain water entered the shop and damaged rice and sugar, loss about 30,000 rupees.",
};

const VOICE_GUIDE: Record<Lang, { heading: string; intro: string; items: string[]; example: string }> = {
  en: {
    heading: "What to say in your voice report",
    intro: "Speak naturally for 10–15 seconds. Mention these 4 details (your shop name & Soundbox ID are auto-filled from your Passport):",
    items: [
      "What happened (fire, theft, water/stock damage, or Soundbox stolen/damaged)",
      "When it happened (today, yesterday night, or approximate date)",
      "Rough loss amount in rupees (e.g. around ₹4,000 or ₹50,000)",
      "What items or device were affected (e.g. rice bags, shelves, Soundbox)",
    ],
    example: "Example: “Yesterday night my Soundbox was stolen from the counter, around 4,000 rupees.”",
  },
  hi: {
    heading: "वॉइस रिपोर्ट में क्या बोलना है",
    intro: "10–15 सेकंड सामान्य रूप से बोलें। ये 4 बातें बताएं (दुकान का नाम और साउंडबॉक्स ID पासपोर्ट से अपने आप भर जाएंगे):",
    items: [
      "क्या हुआ (आग, चोरी, पानी/स्टॉक नुकसान, या साउंडबॉक्स चोरी/खराब)",
      "कब हुआ (आज, कल रात, या अनुमानित तारीख)",
      "अनुमानित नुकसान कितने रुपये का हुआ (जैसे ₹4,000 या ₹50,000)",
      "कौन सा सामान या डिवाइस प्रभावित हुआ (जैसे चावल, शेल्व्स, साउंडबॉक्स)",
    ],
    example: "उदाहरण: “कल रात दुकान में आग लग गई, करीब पचास हज़ार का माल जल गया।”",
  },
  mr: {
    heading: "व्हॉइस रिपोर्टमध्ये काय बोलावे",
    intro: "10–15 सेकंद नैसर्गिकपणे बोला. ही 4 माहिती सांगा (दुकानाचे नाव व साउंडबॉक्स ID पासपोर्टवरून आपोआप भरले जातील):",
    items: [
      "काय घडले (आग, चोरी, पाण्याचे/स्टॉकचे नुकसान, किंवा साउंडबॉक्स चोरी/खराब)",
      "केव्हा घडले (आज, काल रात्री, किंवा अंदाजे तारीख)",
      "अंदाजे किती रुपयांचे नुकसान झाले (उदा. ₹4,000 किंवा ₹30,000)",
      "कोणते सामान किंवा डिव्हाइस खराब झाले (उदा. तांदूळ, साखर, साउंडबॉक्स)",
    ],
    example: "उदाहरण: “पावसाचे पाणी दुकानात शिरले आणि तांदूळ खराब झाला, अंदाजे तीस हजार नुकसान झाले.”",
  },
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
  const [englishText, setEnglishText] = useState("");
  const [regionalText, setRegionalText] = useState("");
  const [detectedLang, setDetectedLang] = useState<string>("en");
  const [viewLang, setViewLang] = useState<"en" | "regional">("en");
  const [evidenceKind, setEvidenceKind] = useState("Damage Photo");
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [replyKind, setReplyKind] = useState("Damage Photo");
  const [replyEvidence, setReplyEvidence] = useState<EvidenceItem[]>([]);
  const [replyText, setReplyText] = useState("");
  const [showSamples, setShowSamples] = useState(false);
  const [draft, setDraft] = useState<ClaimDraft | null>(null);
  const [submitRes, setSubmitRes] = useState<ClaimSubmitResult | null>(null);
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const t = COPY[lang];
  const guide = VOICE_GUIDE[lang];

  if (!passport || !policy) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <ShieldAlert className="mx-auto h-9 w-9 text-[#B45309]" />
        <h2 className="mt-3 text-lg font-extrabold text-[#1C1917]">Active cover required to file a claim</h2>
        <p className="mt-1.5 text-sm text-stone-600">
          {!passport
            ? "Sign in or load a demo shop, then activate cover before reporting a loss."
            : "Your Dukaan Passport is ready — activate voluntary cover before filing a claim."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {!passport && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void seedDemo()}
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#143326]"
            >
              Load demo shop
            </button>
          )}
          <Link
            to="/app/cover"
            className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#1C1917] hover:bg-stone-50"
          >
            Go to Cover &amp; Consent →
          </Link>
        </div>
      </div>
    );
  }

  async function startMic() {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("Microphone recording is unavailable in this browser. Expand sample reports or type below.");
      setShowSamples(true);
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
          const res = await transcribeAudio(blob, "");
          const eng = res.english_transcript || res.transcript;
          const orig = res.original_transcript || res.transcript;
          setEnglishText(eng);
          setRegionalText(orig);
          setDetectedLang(res.detected_language || "en");
          setViewLang("en");
          setTranscript(eng);
        } catch (err) {
          setMicError(err instanceof Error ? err.message : "Transcription failed; please type or pick a sample.");
          setShowSamples(true);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setMicError("Microphone permission denied. Type your report or pick a sample below.");
      setShowSamples(true);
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
    const res = await submitClaim(draft.fnol, evidence);
    setSubmitRes(res);
    setEvidence([]);
  }

  return (
    <div className="space-y-6">
      {/* Voice Input Helper Info Box */}
      <div className="rounded-2xl border border-stone-200 bg-[#ECF4EF] p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1B4332]" />
          <div className="space-y-2 text-xs text-[#1C1917]">
            <div className="text-sm font-bold text-[#1B4332]">{guide.heading}</div>
            <p className="text-stone-700">{guide.intro}</p>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {guide.items.map((item) => (
                <li key={item} className="flex items-start gap-2 rounded-lg bg-white/80 px-3 py-2 text-stone-700">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="font-medium text-stone-600 italic">{guide.example}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Mic + Transcript + Collapsible Samples */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#1C1917]">1. Record or type your report</h2>
                <p className="text-xs text-stone-500">Supports Hindi, Marathi, and English.</p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => (recording ? stopMic() : void startMic())}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors ${
                  recording ? "bg-red-700 hover:bg-red-800" : "bg-[#1B4332] hover:bg-[#143326]"
                }`}
              >
                {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recording ? "Stop recording" : "Record voice"}
              </button>
            </div>

            {micError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {micError}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-stone-700">
                  Report transcript (editable)
                  {regionalText && regionalText !== englishText && (
                    <span className="ml-2 rounded bg-[#ECF4EF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1B4332]">
                      detected: {detectedLang.toUpperCase()}
                    </span>
                  )}
                </span>
                <div className="inline-flex rounded-lg border border-stone-200 bg-[#FAF9F6] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setViewLang("en");
                      if (englishText) setTranscript(englishText);
                    }}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      viewLang === "en" ? "bg-[#1B4332] text-white" : "text-stone-600 hover:bg-white"
                    }`}
                  >
                    English (Default)
                  </button>
                  <button
                    type="button"
                    disabled={!regionalText}
                    onClick={() => {
                      setViewLang("regional");
                      if (regionalText) setTranscript(regionalText);
                    }}
                    className={`rounded-md px-2 py-0.5 transition-colors disabled:opacity-40 ${
                      viewLang === "regional" ? "bg-[#1B4332] text-white" : "text-stone-600 hover:bg-white"
                    }`}
                  >
                    Regional Script (हिंदी / मराठी)
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={transcript}
                onChange={(e) => {
                  const val = e.target.value;
                  setTranscript(val);
                  if (viewLang === "en") setEnglishText(val);
                  else setRegionalText(val);
                }}
                placeholder="Speak using Record voice (Hindi, Marathi, or English), or type here…"
                className="w-full rounded-xl border border-stone-300 bg-[#FAF9F6] p-3.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={busy || transcript.trim().length < 3}
              onClick={() => void handleDraft()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-45"
            >
              <FileText className="h-4 w-4" />
              Pre-fill claim from Dukaan Passport
            </button>

            {/* Collapsible sample reports */}
            <div className="border-t border-stone-100 pt-3">
              <button
                type="button"
                onClick={() => setShowSamples((s) => !s)}
                className="flex w-full items-center justify-between text-xs font-semibold text-stone-600 hover:text-[#1B4332]"
              >
                <span>Or try a sample report (for quick testing)</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showSamples ? "rotate-180" : ""}`} />
              </button>
              <div className="accordion-body" data-open={showSamples}>
                <div className="accordion-inner grid gap-2 pt-3 sm:grid-cols-2">
                  {Object.entries(samples).map(([key, text]) => {
                    const meta = SAMPLE_CARDS[key] ?? { title: key, tag: "TXT" };
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          const eng = SAMPLE_ENGLISH[key] ?? text;
                          setEnglishText(eng);
                          setRegionalText(text);
                          setDetectedLang(key.endsWith("_hi") ? "hi" : key.endsWith("_mr") ? "mr" : "en");
                          setViewLang("en");
                          setTranscript(eng);
                          setDraft(null);
                          setSubmitRes(null);
                        }}
                        className="flex items-start gap-2 rounded-xl border border-stone-200 bg-[#FAF9F6] p-2.5 text-left transition-colors hover:border-[#1B4332]"
                      >
                        <span className="rounded bg-[#1B4332] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {meta.tag}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1C1917]">{meta.title}</div>
                          <div className="mt-0.5 truncate text-[11px] text-stone-500">{text}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Passport Pre-Fill vs AI FNOL Output */}
        <div className="lg:col-span-6 space-y-4">
          {draft ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#1C1917]">2. Review claim details</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-stone-200 bg-[#F5F3EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-stone-700">
                    {draft.source}
                  </span>
                  {draft.needs_review && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
                      <AlertTriangle className="h-3.5 w-3.5" /> Needs review
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  Auto-filled from Dukaan Passport (locked)
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="text-stone-500">Shop</span>
                    <div className="font-semibold text-[#1C1917]">{draft.prefill.shop_name}</div>
                  </div>
                  <div>
                    <span className="text-stone-500">Soundbox</span>
                    <div className="font-mono font-semibold text-[#1C1917]">{draft.prefill.device_id}</div>
                  </div>
                  <div>
                    <span className="text-stone-500">Passport</span>
                    <div className="font-semibold text-[#1C1917]">
                      v{draft.prefill.passport_version} ({draft.prefill.stock_band})
                    </div>
                  </div>
                  <div>
                    <span className="text-stone-500">Sum insured</span>
                    <div className="font-bold tabular-nums text-[#1B4332]">
                      ₹{draft.prefill.sum_insured_inr.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-stone-600">
                  <span>Extraction confidence</span>
                  <span className="tabular-nums">{Math.round(draft.fnol.confidence * 100)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className={`h-full rounded-full ${draft.needs_review ? "bg-[#B45309]" : "bg-[#1B4332]"}`}
                    style={{ width: `${Math.round(draft.fnol.confidence * 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Loss type
                  <select
                    value={draft.fnol.loss_type}
                    onChange={(e) => setDraft({ ...draft, fnol: { ...draft.fnol, loss_type: e.target.value } })}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
                  >
                    {Object.entries(t.lossLabels).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-stone-700">
                  Estimated loss (₹)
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
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-stone-700">
                Date of loss
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={draft.fnol.loss_date ?? new Date().toISOString().slice(0, 10)}
                    onChange={(e) =>
                      setDraft({ ...draft, fnol: { ...draft.fnol, loss_date: e.target.value } })
                    }
                    className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        fnol: { ...draft.fnol, loss_date: new Date().toISOString().slice(0, 10) },
                      })
                    }
                    className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-[#1B4332] hover:bg-stone-100"
                  >
                    Use Today
                  </button>
                </div>
              </label>

              {(() => {
                const chosen = draft.fnol.loss_date ?? new Date().toISOString().slice(0, 10);
                if (policy && chosen < policy.start_date) {
                  return (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                      <b>Pre-inception date:</b> Policy started on <span className="font-mono">{policy.start_date}</span>. Losses before policy start date are excluded — click <b>Use Today</b> if reporting today’s loss.
                    </div>
                  );
                }
                return null;
              })()}

              <label className="block text-xs font-semibold text-stone-700">
                Summary (editable)
                <textarea
                  rows={2}
                  value={draft.fnol.description}
                  onChange={(e) => setDraft({ ...draft, fnol: { ...draft.fnol, description: e.target.value } })}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white p-3 text-sm"
                />
              </label>

              <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
                    <Paperclip className="h-3.5 w-3.5 text-[#1B4332]" /> Supporting Evidence (optional)
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={evidenceKind}
                      onChange={(e) => setEvidenceKind(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px]"
                    >
                      <option>Damage Photo</option>
                      <option>Police FIR</option>
                      <option>Stock Bill / Invoice</option>
                      <option>Fire Brigade Report</option>
                    </select>
                    <label className="cursor-pointer rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] hover:bg-stone-50">
                      Attach File
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setEvidence((prev) => [...prev.slice(-4), { name: file.name, kind: evidenceKind }]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
                {evidence.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {evidence.map((ev, idx) => (
                      <span key={`${ev.name}-${idx}`} className="inline-flex items-center gap-1 rounded-full bg-[#ECF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                        {ev.kind}: {ev.name}
                        <button type="button" onClick={() => setEvidence((p) => p.filter((_, i) => i !== idx))} aria-label="Remove file">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-[10px] text-stone-500">Metadata saved for insurer review (demo mode; production uploads go to encrypted India-region storage).</div>
              </div>

              <button
                type="button"
                disabled={busy || draft.fnol.estimated_loss_inr == null}
                onClick={() => void handleSubmit()}
                className="min-h-[46px] w-full rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#143326] disabled:opacity-45"
              >
                Confirm &amp; send to insurer
              </button>
            </div>
          ) : (
            <div className="flex h-full min-h-[260px] flex-col justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
              <FileText className="mx-auto h-9 w-9 text-stone-300" />
              <h3 className="mt-3 text-sm font-bold text-[#1C1917]">Your claim summary will appear here</h3>
              <p className="mx-auto mt-1 max-w-xs text-xs text-stone-500">
                Record or type what happened, then click <b>Pre-fill claim from Dukaan Passport</b>. AI only helps
                structure text — the insurer alone decides claims.
              </p>
            </div>
          )}

          {submitRes && (
            <div className="rounded-2xl border border-[#1B4332]/30 bg-[#ECF4EF] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#1B4332]">
                  <CheckCircle2 className="h-5 w-5" />
                  Ref: <span className="font-mono">{submitRes.insurer_ref}</span>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1B4332]">
                  acknowledged
                </span>
              </div>
              <p className="text-xs text-stone-700">{submitRes.message}</p>
              {submitRes.restart && (
                <button
                  type="button"
                  onClick={() => navigate("/app/restart")}
                  className="min-h-[42px] w-full rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  Open Backup QR &amp; Replacement Tracker →
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Claims History & Insurer Timeline */}
      {claims.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#1C1917]">Your claims &amp; insurer updates ({claims.length})</h3>
          <div className="space-y-3">
            {claims.map((c) => (
              <div key={c.id} className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-[#1B4332]">{c.insurer_ref}</span> ·{" "}
                    <span className="capitalize font-semibold">{c.fnol.loss_type.replace(/_/g, " ")}</span> ·{" "}
                    <span className="font-bold tabular-nums">₹{(c.fnol.estimated_loss_inr ?? 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {c.sla_days_remaining != null && c.status !== "insurer_approved" && c.status !== "insurer_declined" && (
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600 tabular-nums">
                        IRDAI SLA: {c.sla_days_remaining}d left
                      </span>
                    )}
                    {c.payout_utr && (
                      <span className="rounded-full bg-[#ECF4EF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1B4332]">
                        UTR: {c.payout_utr}
                      </span>
                    )}
                    <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                      {c.status}
                    </span>
                  </div>
                </div>
                <div className="text-stone-600">{c.fnol.description}</div>

                {/* Live 5-Stage Timeline & Historical ETA */}
                {c.stage_tracker && c.stage_tracker.length > 0 && (
                  <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold uppercase tracking-wider text-stone-500">Live Claim Stage Timeline</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                          c.delay_status === "delayed"
                            ? "bg-red-100 text-red-800"
                            : c.delay_status === "waiting_merchant"
                              ? "bg-amber-100 text-amber-900"
                              : c.delay_status === "completed"
                                ? "bg-[#ECF4EF] text-[#1B4332]"
                                : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {c.delay_status === "waiting_merchant"
                          ? "Waiting on you"
                          : c.delay_status === "on_track"
                            ? "On track"
                            : c.delay_status === "delayed"
                              ? "Delayed"
                              : "Completed"}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {c.stage_tracker.map((st, idx) => (
                        <div key={st.key} className="text-center">
                          <div
                            className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                              st.state === "done"
                                ? "bg-[#1B4332] text-white"
                                : st.state === "active"
                                  ? "bg-[#2D6A4F] text-white ring-2 ring-[#1B4332]/25"
                                  : st.state === "action_required"
                                    ? "bg-[#B45309] text-white ring-2 ring-amber-200"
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
                    {c.estimated_time_note && (
                      <div className="text-[11px] text-stone-600">{c.estimated_time_note}</div>
                    )}
                  </div>
                )}

                {c.evidence && c.evidence.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.evidence.map((ev, idx) => (
                      <span key={idx} className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                        <Paperclip className="mr-1 inline h-3 w-3" />{ev.kind}: {ev.name}
                      </span>
                    ))}
                  </div>
                )}
                {c.events && c.events.length > 0 && (
                  <div className="space-y-1 border-t border-stone-200 pt-2">
                    {c.events.map((ev) => (
                      <div key={ev.id} className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-stone-700">
                        <b className="uppercase text-[#1B4332]">{ev.actor_role}</b> · <span className="font-mono">{ev.status}</span> — {ev.note}
                        {ev.assessed_amount_inr != null && (
                          <b className="text-[#1B4332]"> (₹{ev.assessed_amount_inr.toLocaleString("en-IN")})</b>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {c.status === "needs_info" && (
                  <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <div className="text-[11px] font-bold text-amber-950">
                      Action Needed from You: <span className="underline">{c.requested_info || "Supporting details requested"}</span>
                    </div>
                    {c.request_reason && (
                      <div className="text-[11px] text-amber-900">
                        <b>Insurer’s reason:</b> {c.request_reason}
                      </div>
                    )}
                    <form
                      className="space-y-2"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!replyText.trim() && replyEvidence.length === 0) return;
                        await replyClaim(c.id, replyText, replyEvidence);
                        setReplyText("");
                        setReplyEvidence([]);
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={replyKind}
                          onChange={(e) => setReplyKind(e.target.value)}
                          className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-[11px]"
                        >
                          <option>Damage Photo</option>
                          <option>Police FIR</option>
                          <option>Stock Bill / Invoice</option>
                          <option>Fire Brigade Report</option>
                        </select>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100">
                          <Paperclip className="h-3 w-3" /> Attach Requested File
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setReplyEvidence((prev) => [...prev.slice(-4), { name: file.name, kind: replyKind }]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      {replyEvidence.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {replyEvidence.map((ev, idx) => (
                            <span
                              key={`${ev.name}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332] border border-amber-300"
                            >
                              {ev.kind}: {ev.name}
                              <button
                                type="button"
                                onClick={() => setReplyEvidence((p) => p.filter((_, i) => i !== idx))}
                                aria-label="Remove file"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Add a note or explanation (optional if file attached)…"
                          className="flex-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busy || (!replyText.trim() && replyEvidence.length === 0)}
                          className="rounded-xl bg-[#1B4332] px-3 py-1.5 font-semibold text-white disabled:opacity-45"
                        >
                          Send
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Linear Demo Flow Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-xs">
        <Link to="/app/ledger" className="font-semibold text-stone-600 hover:text-[#1B4332]">
          ← 4. Deduction Ledger
        </Link>
        <Link
          to="/app/restart"
          className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
        >
          Next: 6. Restart &amp; Backup QR →
        </Link>
      </div>
    </div>
  );
}
