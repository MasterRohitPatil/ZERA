import type { Lang } from "./types";

interface CopyPack {
  tagline: string;
  loadDemo: string;
  resetSandbox: string;
  navGroups: { overview: string; merchant: string; insurer: string; console: string; help: string };
  nav: {
    overview: string;
    shopHome: string;
    passport: string;
    cover: string;
    ledger: string;
    claims: string;
    restart: string;
    insurerDesk: string;
    portfolio: string;
    economics: string;
    pilot: string;
    governance: string;
    grievance: string;
    privacy: string;
  };
  mobileNav: { home: string; cover: string; ledger: string; claim: string; restart: string };
  routes: Record<string, { title: string; subtitle: string }>;
  bandLabels: Record<"low" | "mid" | "high", string>;
  lossLabels: Record<string, string>;
}

const EN_ROUTES: CopyPack["routes"] = {
  "/": { title: "Zera Product Hub", subtitle: "Embedded merchant business cover, Dukaan Restart Passport & Soundbox continuity" },
  "/merchant": { title: "Paytm Merchant Home", subtitle: "Daily QR settlement signal, active cover status & quick shop actions" },
  "/merchant/passport": { title: "Dukaan Restart Passport", subtitle: "SHA-256 sealed, versioned shop credential used to pre-fill claims" },
  "/merchant/certificate": { title: "Printable Passport & Cover Certificate", subtitle: "Browser-ready certificate — use Print / Save as PDF" },
  "/merchant/cover": { title: "Cover Offer, Top-Ups & DPDP Consent", subtitle: "Upfront daily + annual total disclosure with separate unticked consents" },
  "/merchant/ledger": { title: "Settlement Deduction Ledger", subtitle: "Simulated settlement-linked mandate: zero overdraft, cap enforced, pause anytime" },
  "/merchant/claims": { title: "AI Voice Claim Studio", subtitle: "Speak in Hindi, Marathi, or English — Passport pre-fills FNOL for insurer review" },
  "/merchant/restart": { title: "Shop Restart, UPI QR & Soundbox", subtitle: "Custom personal/merchant Counter UPI QR & simulated Hindi payment alerts" },
  "/insurer": { title: "Licensed Insurer Adjudication Desk", subtitle: "Separate insurer portal: review sealed FNOLs and issue claim decisions" },
  "/console/portfolio": { title: "Paytm Ops Portfolio", subtitle: "Policies, claims funnel, loss ratio & ₹0 claims float held by Paytm" },
  "/console/economics": { title: "Unit Economics & Break-Even", subtitle: "Live sensitivity model backed by numbers.yaml and unit-tested formulas" },
  "/console/pilot": { title: "45-Day Randomized Pilot", subtitle: "Synthetic cohort testbench tracking kill metrics & Restart X-factor" },
  "/console/governance": { title: "Governance & Tamper-Evident Audit", subtitle: "AI schema firewall, banned-language checks & SHA-256 hash-chain verifier" },
  "/help/grievance": { title: "Grievance & Escalation Center", subtitle: "In-app complaints + official IRDAI Bima Bharosa & Ombudsman links" },
  "/help/privacy": { title: "DPDP Data Rights Center", subtitle: "Export your data as JSON, manage consent, or log a data erasure request" },
};

export const COPY: Record<Lang, CopyPack> = {
  en: {
    tagline: "Not just cover for the loss, but a way to restart the shop",
    loadDemo: "Load Demo Kirana",
    resetSandbox: "Reset Sandbox",
    navGroups: {
      overview: "Overview",
      merchant: "Merchant App",
      insurer: "Insurer Portal",
      console: "Paytm Ops Console",
      help: "Trust & Rights",
    },
    nav: {
      overview: "Product Hub",
      shopHome: "Shop Home & QR Ledger",
      passport: "Dukaan Passport",
      cover: "Cover & Top-Ups",
      ledger: "Deduction Ledger",
      claims: "Voice Claim Studio",
      restart: "Backup QR & Soundbox",
      insurerDesk: "Insurer Claims Desk",
      portfolio: "Ops Portfolio",
      economics: "Unit Economics & P&L",
      pilot: "45-Day A/B Pilot",
      governance: "Audit Chain & Rules",
      grievance: "Grievance & IRDAI",
      privacy: "DPDP Privacy Rights",
    },
    mobileNav: { home: "Home", cover: "Cover", ledger: "Ledger", claim: "Claim", restart: "QR" },
    routes: EN_ROUTES,
    bandLabels: {
      low: "Low Stock (Small Kirana)",
      mid: "Mid Stock (Standard Kirana)",
      high: "High Stock (Busy Mart)",
    },
    lossLabels: {
      fire: "Fire Damage",
      theft: "Shop Theft",
      stock_damage: "Stock / Water Damage",
      device_theft: "Soundbox / Device Stolen",
      device_damage: "Soundbox / Device Damaged",
    },
  },
  hi: {
    tagline: "सिर्फ नुकसान की भरपाई नहीं, दुकान फिर शुरू करने का तरीका",
    loadDemo: "डेमो किराना लोड करें",
    resetSandbox: "रीसेट करें",
    navGroups: {
      overview: "ओवरव्यू",
      merchant: "मर्चेंट ऐप",
      insurer: "बीमाकर्ता पोर्टल",
      console: "Paytm ऑप्स कंसोल",
      help: "विश्वास और अधिकार",
    },
    nav: {
      overview: "प्रोडक्ट हब",
      shopHome: "दुकान होम और QR लेजर",
      passport: "दुकान पासपोर्ट",
      cover: "कवर और टॉप-अप",
      ledger: "कटौती लेजर",
      claims: "वॉइस क्लेम स्टूडियो",
      restart: "बैकअप QR और साउंडबॉक्स",
      insurerDesk: "बीमाकर्ता क्लेम डेस्क",
      portfolio: "ऑप्स पोर्टफोलियो",
      economics: "यूनिट इकोनॉमिक्स",
      pilot: "45-दिन का पायलट",
      governance: "ऑडिट चेन और नियम",
      grievance: "शिकायत और IRDAI",
      privacy: "DPDP डेटा अधिकार",
    },
    mobileNav: { home: "होम", cover: "कवर", ledger: "लेजर", claim: "क्लेम", restart: "QR" },
    routes: EN_ROUTES,
    bandLabels: {
      low: "कम स्टॉक (छोटी किराना)",
      mid: "मध्यम स्टॉक (स्टैंडर्ड किराना)",
      high: "ज्यादा स्टॉक (बड़ी दुकान)",
    },
    lossLabels: {
      fire: "आग से नुकसान",
      theft: "दुकान में चोरी",
      stock_damage: "स्टॉक / पानी से नुकसान",
      device_theft: "साउंडबॉक्स चोरी",
      device_damage: "साउंडबॉक्स खराब",
    },
  },
  mr: {
    tagline: "फक्त नुकसानीची भरपाई नाही, दुकान पुन्हा सुरू करण्याचा मार्ग",
    loadDemo: "डेमो किराणा लोड करा",
    resetSandbox: "रीसेट करा",
    navGroups: {
      overview: "आढावा",
      merchant: "व्यापारी अ‍ॅप",
      insurer: "विमा कंपनी पोर्टल",
      console: "Paytm ऑप्स कन्सोल",
      help: "विश्वास व हक्क",
    },
    nav: {
      overview: "प्रॉडक्ट हब",
      shopHome: "दुकान होम व QR लेजर",
      passport: "दुकान पासपोर्ट",
      cover: "कव्हर व टॉप-अप",
      ledger: "कपात लेजर",
      claims: "व्हॉइस क्लेम स्टुडिओ",
      restart: "बॅकअप QR व साउंडबॉक्स",
      insurerDesk: "विमा क्लेम डेस्क",
      portfolio: "ऑप्स पोर्टफोलिओ",
      economics: "युनिट इकॉनॉमिक्स",
      pilot: "45-दिवसांचा पायलट",
      governance: "ऑडिट चेन व नियम",
      grievance: "तक्रार व IRDAI",
      privacy: "DPDP डेटा हक्क",
    },
    mobileNav: { home: "होम", cover: "कव्हर", ledger: "लेजर", claim: "क्लेम", restart: "QR" },
    routes: EN_ROUTES,
    bandLabels: {
      low: "कमी स्टॉक (छोटी किराणा)",
      mid: "मध्यम स्टॉक (स्टँडर्ड किराणा)",
      high: "जास्त स्टॉक (मोठे दुकान)",
    },
    lossLabels: {
      fire: "आगीमुळे नुकसान",
      theft: "दुकानात चोरी",
      stock_damage: "स्टॉक / पाण्याचे नुकसान",
      device_theft: "साउंडबॉक्स चोरी",
      device_damage: "साउंडबॉक्स खराब",
    },
  },
};
