import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        // One family everywhere. Figures align through tabular numerals, not a monospace face.
        mono: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#111513",
        body: "#4a524e",
        line: "#e4e7e5",
        panel: "#f3f4f3",
        brand: { DEFAULT: "#1b7a30", hover: "#145c24", soft: "#e9f4ec", ink: "#14532d" },
      },
    },
  },
  plugins: [],
};

export default config;
