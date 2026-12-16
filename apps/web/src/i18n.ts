import type { Lang } from "./types";

export const COPY: Record<
  Lang,
  {
    tagline: string;
    loadDemo: string;
    resetSandbox: string;
    navGroups: {
      overview: string;
      merchant: string;
      console: string;
    };
    nav: {
      overview: string;
      shopHome: string;
      passport: string;
      cover: string;
      claims: string;
      restart: string;
      economics: string;
      pilot: string;
      governance: string;
    };
    mobileNav: {
      home: string;
      passport: string;
      cover: string;
      claim: string;
      restart: string;
    };
    routes: Record<string, { title: string; subtitle: string }>;
    bandLabels: Record<"low" | "mid" | "high", string>;
    lossLabels: Record<string, string>;
  }
> = {
  en: {
    tagline: "Not just cover for the loss, but a way to restart the shop",
    loadDemo: "Load Demo Kirana",
    resetSandbox: "Reset Sandbox",
    navGroups: {
      overview: "Overview",
      merchant: "Merchant App",
      console: "Paytm & Pilot Console",
    },
    nav: {
      overview: "Product Hub",
      shopHome: "Shop Home & QR Ledger",
      passport: "Dukaan Passport",
      cover: "Cover & DPDP Consent",
      claims: "Voice Claim Studio",
      restart: "Backup QR & Restart",
      economics: "Unit Economics & P&L",
      pilot: "45-Day A/B Pilot",
      governance: "Governance & Audit",
    },
    mobileNav: {
      home: "Home",
      passport: "Passport",
      cover: "Cover",
      claim: "Claim",
      restart: "Restart QR",
    },
    routes: {
      "/": {
        title: "Zera Product Hub",
        subtitle: "Embedded merchant business cover, Dukaan Restart Passport & instant Soundbox continuity",
      },
      "/merchant": {
        title: "Paytm Merchant Home",
        subtitle: "Daily QR settlement signal, active cover status & quick shop actions",
      },
      "/merchant/passport": {
        title: "Dukaan Restart Passport",
        subtitle: "Dated, versioned shop credential used to pre-fill claims without paperwork",
      },
      "/merchant/cover": {
        title: "Cover Offer & DPDP Consent",
        subtitle: "Upfront daily + annual total disclosure with separate unticked consents",
      },
      "/merchant/claims": {
        title: "AI Voice Claim Studio",
        subtitle: "Speak in Hindi, Marathi, or English — Passport pre-fills FNOL for insurer review",
      },
      "/merchant/restart": {
        title: "Shop Restart & Backup QR",
        subtitle: "Counter UPI QR continuity & Soundbox replacement dispatch tracker",
      },
      "/console/economics": {
        title: "Unit Economics & Break-Even",
        subtitle: "Live sensitivity model backed by numbers.yaml and unit-tested formulas",
      },
      "/console/pilot": {
        title: "45-Day Randomized Pilot",
        subtitle: "Synthetic cohort testbench tracking kill metrics & Restart X-factor",
      },
      "/console/governance": {
        title: "Governance, IRDAI & Audit Ledger",
        subtitle: "AI schema firewall, banned-language checks, and immutable event log",
      },
    },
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
      console: "Paytm और पायलट कंसोल",
    },
    nav: {
      overview: "प्रोडक्ट हब",
      shopHome: "दुकान होम और QR लेजर",
      passport: "दुकान पासपोर्ट",
      cover: "कवर और DPDP सहमति",
      claims: "वॉइस क्लेम स्टूडियो",
      restart: "बैकअप QR और रीस्टार्ट",
      economics: "यूनिट इकोनॉमिक्स",
      pilot: "45-दिन का A/B पायलट",
      governance: "गवर्नेंस और ऑडिट",
    },
    mobileNav: {
      home: "होम",
      passport: "पासपोर्ट",
      cover: "कवर",
      claim: "क्लेम",
      restart: "बैकअप QR",
    },
    routes: {
      "/": {
        title: "Zera प्रोडक्ट हब",
        subtitle: "दुकान व्यवसाय कवर, दुकान रीस्टार्ट पासपोर्ट और बैकअप QR निरंतरता",
      },
      "/merchant": {
        title: "Paytm मर्चेंट होम",
        subtitle: "दैनिक QR सेटलमेंट सिग्नल, सक्रिय कवर स्थिति और त्वरित कार्रवाई",
      },
      "/merchant/passport": {
        title: "दुकान रीस्टार्ट पासपोर्ट",
        subtitle: "बिना कागज़ी झंझट के क्लेम प्री-फिल करने वाला संस्करणित दुकान प्रमाणपत्र",
      },
      "/merchant/cover": {
        title: "कवर ऑफर और DPDP सहमति",
        subtitle: "दैनिक और वार्षिक कुल प्रीमियम का स्पष्ट खुलासा और अलग सहमतियां",
      },
      "/merchant/claims": {
        title: "AI वॉइस क्लेम स्टूडियो",
        subtitle: "हिंदी, मराठी या अंग्रेजी में बोलें — पासपोर्ट अपने आप FNOL भरता है",
      },
      "/merchant/restart": {
        title: "दुकान रीस्टार्ट और बैकअप QR",
        subtitle: "काउंटर UPI QR निरंतरता और साउंडबॉक्स रिप्लेसमेंट ट्रैकर",
      },
      "/console/economics": {
        title: "यूनिट इकोनॉमिक्स और ब्रेक-ईवन",
        subtitle: "numbers.yaml और यूनिट-टेस्टेड फ़ॉर्मूलों पर आधारित लाइव मॉडल",
      },
      "/console/pilot": {
        title: "45-दिन का रैंडमाइज्ड पायलट",
        subtitle: "किल मेट्रिक्स और रीस्टार्ट X-फैक्टर की सिंथेटिक टेस्टबेंच रिपोर्ट",
      },
      "/console/governance": {
        title: "गवर्नेंस, IRDAI और ऑडिट लेजर",
        subtitle: "AI स्कीमा फ़ायरवॉल, भाषा नियम और अपरिवर्तनीय ईवेंट लॉग",
      },
    },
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
};
