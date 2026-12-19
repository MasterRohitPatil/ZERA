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
  "/": { title: "Zera", subtitle: "Simple business cover and fast shop restart for small merchants" },
  "/login": { title: "Sign in to Zera", subtitle: "Access your shop account, register a new store, or open a partner portal" },
  "/app": { title: "Dashboard", subtitle: "Your shop status, protection summary, and daily payment view" },
  "/app/passport": { title: "Dukaan Passport", subtitle: "Dated shop record used to pre-fill claims without paperwork" },
  "/app/certificate": { title: "Certificate", subtitle: "Print or save your Dukaan Passport and cover summary as PDF" },
  "/app/cover": { title: "Cover & Consent", subtitle: "Clear daily and annual pricing with separate optional data consent" },
  "/app/ledger": { title: "Deduction Ledger", subtitle: "Every settlement-linked daily deduction, capped at your disclosed total" },
  "/app/claims": { title: "Voice Claim", subtitle: "Speak what happened in your language — your Passport fills the rest" },
  "/app/restart": { title: "Backup QR & Soundbox", subtitle: "Keep accepting UPI payments if your Soundbox is stolen or damaged" },
  "/insurer": { title: "Insurer Claims Desk", subtitle: "Licensed insurer review queue and claim decision tools" },
  "/console/portfolio": { title: "Ops Portfolio", subtitle: "Active policies, claims funnel, and ₹0 claims float held by Paytm" },
  "/console/economics": { title: "Unit Economics", subtitle: "Interactive pricing, yield, break-even, and logistics model" },
  "/console/pilot": { title: "45-Day Pilot", subtitle: "Simulated A/B cohort testing kill metrics and shop-restart impact" },
  "/console/governance": { title: "Audit & Rules", subtitle: "AI guardrails, insurer rules boundary, and hash-chain verifier" },
  "/help/grievance": { title: "Complaints & IRDAI", subtitle: "In-app complaint log and official regulatory grievance portals" },
  "/help/privacy": { title: "Privacy & DPDP", subtitle: "Download your data, manage consent, or request data erasure" },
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
