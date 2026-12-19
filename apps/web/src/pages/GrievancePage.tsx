import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, MessageSquareWarning, Sparkles } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { GrievanceData } from "../types";

export function GrievancePage() {
  const { passport, publicRules, busy, seedDemo, pushToast, refreshMerchant } = useZera();
  const [data, setData] = useState<GrievanceData | null>(null);
  const [category, setCategory] = useState("deduction");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    if (!passport) return;
    try {
      setData(await api.getGrievances(passport.merchant_id));
    } catch (e) {
      pushToast("error", e instanceof Error ? e.message : "Failed to load grievances");
    }
  }, [passport, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const portals = data?.external_portals ?? publicRules?.grievance?.external_portals ?? [];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!passport) return;
    const res = await api.fileGrievance(passport.merchant_id, { category, subject, description });
    setData(res);
    setSubject("");
    setDescription("");
    await refreshMerchant();
    pushToast("success", "Complaint logged with Zera support desk");
  }

  async function escalate(gid: string) {
    if (!passport) return;
    setData(await api.escalateGrievance(passport.merchant_id, gid));
    await refreshMerchant();
    pushToast("info", "Escalation level updated");
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-4">
          {!passport ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm">
              <p className="text-sm text-stone-600">Load a demo merchant to test filing and escalating complaints.</p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void seedDemo()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyanbrand" /> Load Demo Kirana
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void submit(e)} className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-navy">
                <MessageSquareWarning className="h-4 w-4 text-cyanbrand" /> File an In-App Complaint (Level 1)
              </div>
              <label className="block text-xs font-semibold text-stone-700">
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="deduction">Settlement Deduction</option>
                  <option value="claim">Claim Delay / Decision</option>
                  <option value="device">Soundbox Replacement</option>
                  <option value="privacy">DPDP Data / Consent</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Subject
                <input
                  required
                  minLength={3}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of the issue"
                  className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-stone-700">
                Details
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm"
                />
              </label>
              <button type="submit" className="min-h-[44px] w-full rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800">
                Submit Complaint
              </button>
            </form>
          )}
        </div>

        {/* 3-Step Escalation Ladder + 2 Official External Links */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-navy">3-Step Grievance Escalation Ladder</h3>
            <ol className="space-y-2 text-xs text-stone-700">
              <li className="rounded-xl bg-stone-50 p-3"><b>Level 1:</b> Zera Merchant Support Desk (logged in-app).</li>
              <li className="rounded-xl bg-stone-50 p-3"><b>Level 2:</b> Licensed Insurer Grievance Redressal Officer (per IRDAI guidelines).</li>
              <li className="rounded-xl bg-stone-50 p-3"><b>Level 3:</b> External regulatory portals below (if unresolved by the insurer, timelines per IRDAI guidelines — confirm with counsel).</li>
            </ol>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-[#ECF4EF] p-6 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-navy">
              Official Government & Regulatory Portals
            </div>
            {portals.map((p) => (
              <a
                key={p.url}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 hover:border-navy"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-navy">
                    {p.name}
                    <ExternalLink className="h-3.5 w-3.5 text-cyanbrand" />
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-600">{p.note}</div>
                  <div className="mt-1 font-mono text-[10px] text-stone-500">{p.url} · Official external site</div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-navy" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {data && data.items.length > 0 && (
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-2.5">
          <h3 className="text-sm font-extrabold text-navy">My Complaints ({data.items.length})</h3>
          {data.items.map((g) => (
            <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
              <div>
                <div className="font-bold text-navy">
                  <span className="font-mono">{g.id}</span> · {g.subject}{" "}
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-stone-700">
                    Level {g.escalation_level} · {g.status}
                  </span>
                </div>
                <div className="mt-1 text-stone-600">{g.resolution_note}</div>
              </div>
              {g.escalation_level < 3 && (
                <button
                  type="button"
                  onClick={() => void escalate(g.id)}
                  className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-900 hover:bg-amber-100"
                >
                  Escalate to Level {g.escalation_level + 1} →
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
