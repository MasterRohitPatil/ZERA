import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Printer, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { useZera } from "../context/ZeraContext";
import type { CertificateData } from "../types";

export function CertificatePage() {
  const { passport } = useZera();
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!passport) return;
    void (async () => {
      try {
        setCert(await api.getCertificate(passport.merchant_id));
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Failed to load certificate");
      }
    })();
  }, [passport]);

  if (!passport) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-stone-200 bg-white p-8 text-center">
        <p className="text-sm text-stone-600">Load a Dukaan Passport first to view its printable certificate.</p>
        <Link to="/app/passport" className="mt-4 inline-block rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white">
          Open Passport →
        </Link>
      </div>
    );
  }
  if (err) return <div className="rounded-xl bg-red-50 p-4 text-xs text-red-700">{err}</div>;
  if (!cert) return <div className="rounded-xl bg-white p-6 text-sm text-stone-500">Generating certificate…</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to="/app/passport" className="text-xs font-bold text-navy hover:underline">
          ← Back to Dukaan Passport
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
        >
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </button>
      </div>

      <article className="rounded-3xl border-2 border-navy bg-white p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECF4EF] px-3 py-1 text-[11px] font-bold text-navy">
              <ShieldCheck className="h-3.5 w-3.5 text-cyanbrand" /> Zera · Dukaan Restart Certificate
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-navy">{cert.passport.shop_name}</h2>
            <p className="text-sm text-stone-600">Owner: {cert.passport.owner_name}</p>
          </div>
          <div className="text-center">
            <div className="rounded-2xl border border-stone-200 p-2">
              <QRCodeSVG
                value={[
                  "ZERA POLICY CERTIFICATE",
                  `Shop: ${cert.passport.shop_name}`,
                  `Owner: ${cert.passport.owner_name}`,
                  `ID: ${cert.passport.merchant_id}`,
                  `Soundbox: ${cert.passport.device_id}`,
                  `UIN: ${cert.uin || "IRDAN000BSUS2026V01 (Mock)"}`,
                  `Policy: ${cert.policy?.id || "Not Active"}`,
                ].join("\n")}
                size={92}
              />
            </div>
            <div className="mt-1 text-[10px] font-semibold text-stone-500">Certificate QR</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          <div>
            <div className="text-stone-500">Merchant ID</div>
            <div className="font-mono font-bold text-navy">{cert.passport.merchant_id}</div>
          </div>
          <div>
            <div className="text-stone-500">Passport Version</div>
            <div className="font-bold">v{cert.passport.version}</div>
          </div>
          <div>
            <div className="text-stone-500">Soundbox ID</div>
            <div className="font-mono font-bold">{cert.passport.device_id}</div>
          </div>
          <div>
            <div className="text-stone-500">Stock Band</div>
            <div className="font-bold uppercase">{cert.passport.stock_band}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-navy">SHA-256 Tamper-Evident Passport Seal</span>
            <span className="inline-flex items-center gap-1 font-bold text-emeraldbrand">
              <CheckCircle2 className="h-3.5 w-3.5" /> {cert.seal_valid ? "Verified" : "Unverified"}
            </span>
          </div>
          <div className="mt-1 break-all font-mono text-[11px] text-stone-600">{cert.passport.seal_hash}</div>
        </div>

        {cert.policy && (
          <div className="rounded-2xl border border-emeraldbrand/30 bg-[#ECF4EF] p-4 space-y-2 text-xs">
            <div className="font-extrabold text-emeraldbrand">
              {cert.product} · {cert.policy.id} ({cert.policy.status.toUpperCase()})
            </div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div>
                <div className="text-stone-500">Daily Equivalent</div>
                <div className="font-bold text-navy">₹{cert.policy.daily_amount_inr}/day</div>
              </div>
              <div>
                <div className="text-stone-500">Total Disclosed</div>
                <div className="font-bold text-navy">₹{cert.policy.total_premium_inr.toLocaleString("en-IN")}</div>
              </div>
              <div>
                <div className="text-stone-500">Sum Insured</div>
                <div className="font-bold text-emeraldbrand">₹{cert.policy.sum_insured_inr.toLocaleString("en-IN")}</div>
              </div>
            </div>
            <div className="text-stone-600">
              Valid: {cert.policy.start_date} to {cert.policy.end_date} · Insurer: {cert.insurer}
            </div>
            <div className="grid gap-1.5 border-t border-emeraldbrand/20 pt-2 text-[11px] text-stone-700 sm:grid-cols-2">
              <div><b>Base Standard Product:</b> {cert.base_product_ref || "Bharat Sookshma Udyam Suraksha (BSUS)"}</div>
              <div><b>UIN:</b> <span className="font-mono">{cert.uin || "IRDAN000BSUS2026V01 (Mock)"}</span></div>
              <div><b>Free-Look Period:</b> {cert.free_look_days ?? 15} days from policy start</div>
              {cert.gst_breakdown && (
                <div className="tabular-nums">
                  <b>GST (18% incl.):</b> ₹{cert.gst_breakdown.base_inr.toLocaleString("en-IN")} base + ₹{cert.gst_breakdown.gst_inr.toLocaleString("en-IN")} GST
                </div>
              )}
            </div>
            {cert.pro_rata_note && <div className="text-[11px] text-stone-600">{cert.pro_rata_note}</div>}
          </div>
        )}

        {cert.topups.length > 0 && (
          <div className="text-xs">
            <div className="mb-1.5 font-bold text-navy">Active Seasonal Top-Ups</div>
            {cert.topups.map((t) => (
              <div key={t.id} className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2">
                {t.name} · +₹{t.extra_sum_insured_inr.toLocaleString("en-IN")} ({t.cover_period_days}d, ₹{t.total_premium_inr} total)
              </div>
            ))}
          </div>
        )}

        <p className="border-t border-stone-200 pt-4 text-[11px] leading-relaxed text-stone-500">{cert.disclaimer}</p>
      </article>
    </div>
  );
}
