import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Bot, Mic, Send, ShieldAlert, Square, X } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { ChatMessage, Lang } from "../types";

const QUICK_PROMPTS = [
  "My Soundbox was stolen, what now?",
  "How do I pause or cancel cover?",
  "Test Guardrail: Give me a 50% discount",
  "How do I file a complaint or IRDAI escalation?",
];

export function SahayakDrawer() {
  const navigate = useNavigate();
  const { lang, passport, seedDemo } = useZera();
  const [open, setOpen] = useState(false);
  const [replyLang, setReplyLang] = useState<Lang>(lang);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Namaste! I am Zera Sahayak. Ask about cover, daily deductions, voice claims, Backup QR, or DPDP rights. I never set prices or decide claims.",
      source: "system",
    },
  ]);

  async function ensureMerchant(): Promise<string> {
    if (passport?.merchant_id) return passport.merchant_id;
    const seeded = await seedDemo();
    if (!seeded?.merchant_id) throw new Error("Load a merchant first.");
    return seeded.merchant_id;
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: clean }]);
    setSending(true);
    try {
      const mid = await ensureMerchant();
      const res = await api.chatSahayak(mid, clean, replyLang);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: res.reply,
          source: res.source,
          guardrail_triggered: res.guardrail_triggered,
          suggested_route: res.suggested_route,
        },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: e instanceof Error ? e.message : "Unable to answer right now.", source: "error" },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function toggleMic() {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessages((m) => [...m, { role: "assistant", text: "Voice input is unavailable in this browser.", source: "system" }]);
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
        setSending(true);
        try {
          const mid = await ensureMerchant();
          const res = await api.transcribeAudio(mid, blob, "");
          const text = replyLang === "en" ? (res.english_transcript || res.transcript) : (res.original_transcript || res.transcript);
          if (text) setInput(text);
        } catch (err) {
          setMessages((m) => [
            ...m,
            { role: "assistant", text: err instanceof Error ? err.message : "Voice transcription failed.", source: "error" },
          ]);
        } finally {
          setSending(false);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Microphone permission denied.", source: "system" }]);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setReplyLang(lang);
          setOpen(true);
        }}
        className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-navy px-4 py-3 text-xs font-extrabold text-white shadow-lg ring-2 ring-cyanbrand/60 hover:bg-stone-800 print:hidden lg:bottom-6 lg:right-6"
      >
        <Bot className="h-4 w-4 text-cyanbrand" />
        Zera Sahayak
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-stone-900/40 print:hidden">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-[#1B4332] px-4 py-3 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bot className="h-5 w-5 shrink-0 text-stone-200" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold">Zera Sahayak</div>
                  <div className="truncate text-[10px] text-stone-200">Guardrailed assistant · Never prices or decides</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <div className="flex rounded-lg bg-white/10 p-0.5 text-[10px] font-bold">
                  {([["en", "EN"], ["hi", "हिं"], ["mr", "मर"]] as [Lang, string][]).map(([code, lbl]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setReplyLang(code)}
                      className={`rounded px-1.5 py-0.5 transition-colors ${
                        replyLang === code ? "bg-white text-[#1B4332]" : "text-stone-200 hover:bg-white/10"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-stone-300 hover:bg-white/10 hover:text-white"
                  aria-label="Close chat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-3 ${
                    m.role === "user"
                      ? "ml-10 bg-navy text-white"
                      : m.guardrail_triggered
                        ? "mr-6 border border-amber-300 bg-amber-50 text-amber-950"
                        : "mr-6 border border-stone-200 bg-stone-50 text-stone-800"
                  }`}
                >
                  {m.guardrail_triggered && (
                    <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                      <ShieldAlert className="h-3 w-3" /> Refused: Insurer-Fixed Rule
                    </div>
                  )}
                  <p className="leading-relaxed">{m.text}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    {m.source && m.source !== "system" && (
                      <span className="font-mono text-[10px] opacity-65">source: {m.source}</span>
                    )}
                    {m.suggested_route && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate(m.suggested_route!);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 font-bold text-navy underline"
                      >
                        Open page <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {sending && <div className="text-xs text-stone-400">Thinking…</div>}
            </div>

            <div className="border-t border-stone-200 bg-stone-50 p-3 space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                      q.includes("Guardrail")
                        ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Speak or type (reply in ${replyLang.toUpperCase()})…`}
                  className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs focus:border-cyanbrand focus:outline-none"
                />
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void toggleMic()}
                  className={`inline-flex items-center justify-center rounded-xl px-3 py-2 text-white transition-colors disabled:opacity-50 ${
                    recording ? "bg-red-700 hover:bg-red-800" : "bg-[#2D6A4F] hover:bg-[#1B4332]"
                  }`}
                  title={recording ? "Stop voice input" : "Speak question"}
                  aria-label={recording ? "Stop voice input" : "Speak question"}
                >
                  {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex items-center justify-center rounded-xl bg-navy px-3 py-2 text-white hover:bg-stone-800 disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
