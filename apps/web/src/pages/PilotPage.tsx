import { CheckCircle2, FlaskConical, Languages, Target } from "lucide-react";
import { useZera } from "../context/ZeraContext";

export function PilotPage() {
  const { pilot } = useZera();

  if (!pilot) {
    return <div className="rounded-2xl bg-white p-6 text-sm text-stone-500">Loading pilot design...</div>;
  }

  const { targets, cohort } = pilot;
  const [control, treatment] = cohort.arms;

  const comparisons = [
    {
      label: "Opt-In Rate (Target ≥15%)",
      cVal: `${control.optin_pct}%`,
      tVal: `${treatment.optin_pct}%`,
      cPct: Math.min(100, (control.optin_pct / 25) * 100),
      tPct: Math.min(100, (treatment.optin_pct / 25) * 100),
    },
    {
      label: "Day-60 Active Retention (Kill Target ≥70%)",
      cVal: `${control.day60_active_pct}%`,
      tVal: `${treatment.day60_active_pct}%`,
      cPct: control.day60_active_pct,
      tPct: treatment.day60_active_pct,
    },
    {
      label: "FNOL Claim-Form Time (Lower Is Better)",
      cVal: `${control.median_fnol_seconds}s`,
      tVal: `${treatment.median_fnol_seconds}s`,
      cPct: 90,
      tPct: Math.round((treatment.median_fnol_seconds / control.median_fnol_seconds) * 90),
    },
    {
      label: "QR Reactivation Speed (Lower Is Better)",
      cVal: `${Math.round(control.median_qr_reactivation_minutes / 60)} hrs`,
      tVal: `${treatment.median_qr_reactivation_minutes} min`,
      cPct: 95,
      tPct: 8,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-[#ECF4EF] p-4 text-xs">
        <div className="flex items-center gap-2 font-bold text-navy">
          <FlaskConical className="h-4 w-4 text-cyanbrand" />
          {cohort.label}
        </div>
        <span className="rounded-full bg-navy px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          SYNTHETIC COHORT SIMULATION
        </span>
      </div>

      {/* Kill Criteria */}
      <div className="grid gap-4 sm:grid-cols-3 text-xs">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-stone-500 font-semibold">Pilot Scope</div>
          <div className="mt-1 text-xl font-extrabold text-navy">
            {cohort.invited_total.toLocaleString("en-IN")} merchants · {cohort.duration_days}d
          </div>
          <div className="mt-1 text-stone-500">{cohort.cities.join(", ")}</div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-stone-500 font-semibold">Kill Metric: Invited Opt-in</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-emeraldbrand">
            ≥{targets.kill_optin_pct.value}% target
          </div>
          <div className="mt-1 text-stone-500">Below this, stop or iterate once</div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-stone-500 font-semibold">Kill Metric: Day-60 Active</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-emeraldbrand">
            ≥{targets.kill_retention_day60_pct.value}% target
          </div>
          <div className="mt-1 text-stone-500">Must retain past initial onboarding</div>
        </div>
      </div>

      {/* A/B Arms */}
      <div className="grid gap-4 md:grid-cols-2">
        {[control, treatment].map((arm, idx) => (
          <div
            key={arm.id}
            className={`rounded-3xl border p-5 shadow-sm ${
              idx === 1 ? "border-emeraldbrand/50 bg-[#ECF4EF]" : "border-stone-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                {idx === 0 ? "Control Arm" : "Treatment (X-Factor Arm)"}
              </span>
              {idx === 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emeraldbrand px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <CheckCircle2 className="h-3 w-3" /> Beats Kill Metrics
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-extrabold text-stone-900">{arm.name}</h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs tabular-nums">
              <div className="rounded-xl bg-white p-3 border border-stone-100">
                <div className="text-stone-500">Opt-in Rate</div>
                <div className="text-base font-extrabold text-navy">{arm.optin_pct}%</div>
              </div>
              <div className="rounded-xl bg-white p-3 border border-stone-100">
                <div className="text-stone-500">Day-60 Retention</div>
                <div
                  className={`text-base font-extrabold ${
                    arm.day60_active_pct >= 70 ? "text-emeraldbrand" : "text-amberbrand"
                  }`}
                >
                  {arm.day60_active_pct}%
                </div>
              </div>
              <div className="rounded-xl bg-white p-3 border border-stone-100">
                <div className="text-stone-500">FNOL Completion</div>
                <div className="text-base font-extrabold text-navy">{arm.median_fnol_seconds}s</div>
              </div>
              <div className="rounded-xl bg-white p-3 border border-stone-100">
                <div className="text-stone-500">QR Reactivation</div>
                <div className="text-base font-extrabold text-navy">
                  {arm.median_qr_reactivation_minutes < 60
                    ? `${arm.median_qr_reactivation_minutes} min`
                    : `${Math.round(arm.median_qr_reactivation_minutes / 60)} hrs`}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Visual A/B Bars */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-navy">X-Factor Test: Basic vs Restart Passport</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {comparisons.map((c) => (
            <div key={c.label} className="space-y-1.5 text-xs">
              <div className="font-bold text-stone-800">{c.label}</div>
              <div className="flex items-center gap-2">
                <span className="w-16 text-stone-500">Basic</span>
                <div className="h-3 flex-1 rounded-full bg-stone-100">
                  <div className="h-3 rounded-full bg-stone-400" style={{ width: `${c.cPct}%` }} />
                </div>
                <span className="w-14 text-right font-bold tabular-nums">{c.cVal}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 font-semibold text-emeraldbrand">Restart</span>
                <div className="h-3 flex-1 rounded-full bg-stone-100">
                  <div className="h-3 rounded-full bg-emeraldbrand" style={{ width: `${c.tPct}%` }} />
                </div>
                <span className="w-14 text-right font-bold tabular-nums text-emeraldbrand">{c.tVal}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Language Guardrails */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-navy mb-3">
          <Languages className="h-4 w-4 text-cyanbrand" />
          Guardrails by Language (Hindi / Marathi / English)
        </div>
        <div className="grid gap-3 sm:grid-cols-3 text-xs tabular-nums">
          {cohort.language_guardrails.map((g) => (
            <div key={g.language} className="rounded-2xl bg-stone-50 p-4 border border-stone-100">
              <div className="text-sm font-extrabold text-navy">{g.label}</div>
              <div className="mt-1.5 text-stone-700">Voice completion: {g.voice_completion_pct}%</div>
              <div className="text-stone-700">Comprehension: {g.comprehension_pass_pct}%</div>
              <div className="text-stone-500">Insurer ack: {g.insurer_ack_median_minutes} min</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-stone-500">
          <Target className="h-3.5 w-3.5 text-stone-400" />
          X-factor rule: Restart arm must beat basic on FNOL completion time, QR reactivation, and Day-60 retention.
        </div>
      </div>
    </div>
  );
}
