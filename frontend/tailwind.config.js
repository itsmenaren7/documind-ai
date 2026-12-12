/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        midnight: "#080B16",
        navy: "#0D1324",
        violet: {
          400: "#A78BFA",
          500: "#8B5CF6",
          600: "#7C3AED",
        },
        cyanx: {
          400: "#22D3EE",
          500: "#06B6D4",
        },
        mint: "#34D399",
        pinkx: "#EC4899",
        brand: {
          50: "#EEF2FF",
          400: "#60A5FA",
          500: "#3B82F6",
          600: "#8B5CF6",
          700: "#7C3AED",
        },
      },
      boxShadow: {
        glass:
          "0 8px 32px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        "glass-hover":
          "0 14px 40px rgba(139, 92, 246, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
        "violet-glow": "0 0 28px rgba(139, 92, 246, 0.28)",
        "cyan-glow": "0 0 28px rgba(34, 211, 238, 0.22)",
      },
    },
  },
  plugins: [],
};
