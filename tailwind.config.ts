import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF3FF",
          100: "#DCE6FF",
          200: "#B9CCFF",
          300: "#8CAAF5",
          400: "#4F7BE6",
          500: "#2A5DD6",
          600: "#1747C5", // asosiy qirollik ko‘ki (logotipdan)
          700: "#1238A0",
          800: "#0E2C7D",
          900: "#0B1F5A",
        },
        accent: { 50: "#FFF0F0", 100: "#FFDADB", 500: "#E3262B", 600: "#C91E23", 700: "#A8171C" },
        navy: "#0B1B3F",
        surface: "#F3F5F9",
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      boxShadow: {
        card: "0 1px 2px rgba(11,27,63,.06), 0 4px 16px rgba(11,27,63,.06)",
        lift: "0 8px 30px rgba(23,71,197,.18)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "none" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { fadeUp: "fadeUp .5s ease both" },
    },
  },
  plugins: [],
};
export default config;
