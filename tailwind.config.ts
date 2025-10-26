import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./node_modules/@tremor/**/*.{js,ts,tsx}"
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        border: colors.slate[200],
        background: colors.slate[50],
        foreground: colors.slate[900],
        brand: {
          DEFAULT: "#1d4ed8",
          dark: "#1e3a8a",
          light: "#60a5fa"
        }
      }
    }
  },
  plugins: []
};

export default config;
