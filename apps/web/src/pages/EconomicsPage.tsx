import { useEffect, useState } from "react";
import { AlertTriangle, Calculator, RotateCcw, TrendingUp } from "lucide-react";
import { api } from "../api";
import type { EconomicsData } from "../types";

export function EconomicsPage() {
  const [dailyInr, setDailyInr] = useState(20);
  const [yieldPct, setYieldPct] = useState(10);
  const [deviceCost, setDeviceCost] = useState(0);
  const [lossRate, setLossRate] = useState(0);
  const [data, setData] = useState<EconomicsData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setErr(null);
        setData(await api.getEconomics(dailyInr, yieldPct, deviceCost, lossRate));
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load economics");
      }
    })();
  }, [dailyInr, yieldPct, deviceCost, lossRate]);

  function resetBaseCase() {
    setDailyInr(20);
    setYieldPct(10);
    setDeviceCost(0);
    setLossRate(0);
  }

  if (err) {
    return <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">{err}</div>;
  }
  if (!data) {
    return <div className="rounded-2xl bg-white p-6 text-sm text-stone-500">Loading unit economics...</div>;
  }

  const maxBar = Math.max(
    1,
    ...data.years.flatMap((y) => [y.revenue_cr, y.opex_cr, Math.abs(y.contribution_cr)])
  );

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-stone-500">Paytm Beachhead</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-navy">1.64 Cr</div>
          <div className="mt-1 text-xs text-stone-500">Subscription merchants (5.2 Cr registered)</div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-stone-500">2% Opt-in (12m Hyp.)</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-navy">
            ~₹{Math.round(data.market.year1.paytm_cr)} Cr
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Paytm upside on ~₹{Math.round(data.market.year1.gwp_cr)} Cr insurer GWP
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-stone-500">5% Opt-in (24m Hyp.)</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-navy">
            ~₹{Math.round(data.market.year2.paytm_cr)} Cr
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Paytm upside on ~₹{Math.round(data.market.year2.gwp_cr)} Cr insurer GWP
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold text-stone-500">Break-Even Scale</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-emeraldbrand">
            {data.breakeven_policies.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Active policies at ₹{dailyInr}/d & {yieldPct}% yield
          </div>
        </div>
      </div>

      {/* Live Sensitivity Sliders */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-navy">
            <Calculator className="h-4 w-4 text-cyanbrand" />
            Live Sensitivity Controls (Backed by numbers.yaml)
          </div>
          <button
            type="button"
            onClick={resetBaseCase}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Base Case
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-stone-700">
            Daily Equivalent: <span className="font-extrabold tabular-nums text-navy">₹{dailyInr}/day</span> (₹
            {(dailyInr * 365).toLocaleString("en-IN")}/yr)
            <input
              type="range"
              min={10}
              max={30}
              step={5}
              value={dailyInr}
              onChange={(e) => setDailyInr(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B4332]"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            IRDAI Yield: <span className="font-extrabold tabular-nums text-navy">{yieldPct}%</span>
            <input
              type="range"
              min={5}
              max={15}
              step={1}
              value={yieldPct}
              onChange={(e) => setYieldPct(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B4332]"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            Device Logistics Cost: <span className="font-extrabold tabular-nums text-navy">₹{deviceCost}</span>
            <input
              type="range"
              min={0}
              max={2500}
              step={250}
              value={deviceCost}
              onChange={(e) => setDeviceCost(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B4332]"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            Annual Device Loss Rate: <span className="font-extrabold tabular-nums text-navy">{lossRate}%</span>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={lossRate}
              onChange={(e) => setLossRate(Number(e.target.value))}
              className="mt-2 w-full accent-[#1B4332]"
            />
          </label>
        </div>
      </div>

      {/* Chart + 3-Year P&L Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-navy">3-Year Paytm Economics Trajectory (INR Cr)</h3>
          <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-navy" /> Paytm Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-stone-400" /> Opex
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emeraldbrand" /> Contribution (+ / -)
            </span>
          </div>

          <svg viewBox="0 0 360 220" className="w-full h-56" role="img" aria-label="3-year economics bar chart">
            <line x1="25" y1="150" x2="345" y2="150" stroke="#CBD5E1" strokeWidth="1" />
            {data.years.map((y, idx) => {
              const gx = 45 + idx * 105;
              const revH = Math.max(3, (y.revenue_cr / maxBar) * 115);
              const opexH = Math.max(3, (y.opex_cr / maxBar) * 115);
              const contribH = Math.max(3, (Math.abs(y.contribution_cr) / maxBar) * 55);
              const isPos = y.contribution_cr >= 0;
              return (
                <g key={y.year}>
                  <rect x={gx} y={150 - revH} width="22" height={revH} rx="4" fill="#1B4332" />
                  <rect x={gx + 26} y={150 - opexH} width="22" height={opexH} rx="4" fill="#94A3B8" />
                  <rect
                    x={gx + 52}
                    y={isPos ? 150 - contribH : 150}
                    width="22"
                    height={contribH}
                    rx="4"
                    fill={isPos ? "#1B4332" : "#B91C1C"}
                  />
                  <text x={gx + 36} y="208" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
                    Year {y.year}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-[11px] uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Metric (INR Crore)</th>
                  {data.years.map((y) => (
                    <th key={y.year} className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      Year {y.year}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-700">Avg active policies</td>
                  {data.years.map((y) => (
                    <td key={y.year} className="px-4 py-3 text-right font-semibold">
                      {y.avg_policies.toLocaleString("en-IN")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-700">Gross written premium (insurer's)</td>
                  {data.years.map((y) => (
                    <td key={y.year} className="px-4 py-3 text-right">
                      {y.gwp_cr.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-700">Paytm intermediary revenue</td>
                  {data.years.map((y) => (
                    <td key={y.year} className="px-4 py-3 text-right font-bold text-navy">
                      {y.revenue_cr.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-700">Operating cost (planning est.)</td>
                  {data.years.map((y) => (
                    <td key={y.year} className="px-4 py-3 text-right">
                      {y.opex_cr.toFixed(2)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-stone-50 font-extrabold">
                  <td className="px-4 py-3 text-stone-900">Operating contribution</td>
                  {data.years.map((y) => (
                    <td
                      key={y.year}
                      className={`px-4 py-3 text-right ${y.contribution_cr >= 0 ? "text-emeraldbrand" : "text-red-700"}`}
                    >
                      {y.contribution_cr < 0
                        ? `(${Math.abs(y.contribution_cr).toFixed(2)})`
                        : y.contribution_cr.toFixed(2)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-4 text-xs shadow-sm">
            <div className="flex items-center gap-2 font-bold text-stone-700">
              <TrendingUp className="h-4 w-4 text-emeraldbrand" />
              Year-3 Logistics Stress Test ({data.device_logistics_sensitivity.year3_replacements.toLocaleString("en-IN")}{" "}
              replacements × ₹{deviceCost})
            </div>
            <div className="tabular-nums font-extrabold text-navy">
              Cost: ₹{data.device_logistics_sensitivity.year3_logistics_cost_cr.toFixed(2)} Cr → Adj. Contribution:{" "}
              <span
                className={
                  data.device_logistics_sensitivity.adjusted_year3_contribution_cr >= 0
                    ? "text-emeraldbrand"
                    : "text-red-700"
                }
              >
                ₹{data.device_logistics_sensitivity.adjusted_year3_contribution_cr.toFixed(2)} Cr
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amberbrand" />
            <div>
              <span className="font-bold">Verdict: </span>
              {data.verdict} (45-day pilot target invites 5,000–10,000 merchants; Year-1 500 average active policies
              reflects partial-year ramp and attrition.)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
