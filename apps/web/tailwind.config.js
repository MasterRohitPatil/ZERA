/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Calm warm paper + botanical forest green palette (zero blue, zero AI-neon)
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        sand: "#F5F3EE",
        ink: "#1C1917",
        muted: "#57534E",
        forest: "#1B4332",
        forestDark: "#143326",
        sage: "#ECF4EF",
        ochre: "#B45309",
        // Legacy semantic aliases remapped to the same warm forest system
        navy: "#1B4332",
        cyanbrand: "#2D6A4F",
        emeraldbrand: "#1B4332",
        amberbrand: "#B45309",
        paper: "#FAF9F6",
      },
      fontFamily: {
        sans: ['"DM Sans"', '"Noto Sans Devanagari"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
