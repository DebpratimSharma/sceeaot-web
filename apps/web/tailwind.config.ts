import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./public/**/*.json",
  ],
  theme: {
    extend: {
      keyframes: {
        arrowSlide: {
          "0%": { transform: "translateX(0)" },
          "30%, 100%": { transform: "translateX(8px)" },
        },
      },
      animation: {
        "arrow-slide": "arrowSlide 2s linear infinite",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      fontFamily: {
        inter: ["var(--font-inter)", "sans-serif"],
        familjen: ["var(--font-familjen)", "sans-serif"],
        martian: ["var(--font-martian)", "monospace"],
        sans: ["var(--font-familjen)", "sans-serif"],
        display: ["var(--font-familjen)", "sans-serif"],
        body: ["var(--font-familjen)", "sans-serif"],
        mono: ["var(--font-martian)", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
