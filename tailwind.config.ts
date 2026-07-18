import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Noto Sans JP'", "'Inter'", "sans-serif"],
      },
      colors: {
        // kakunin (TestAPP 由来) の Navy デザイントークン
        brand: {
          50: "#F2F4F8",
          100: "#E5EAF5",
          200: "#B9C2DB",
          300: "#7E8FB8",
          400: "#4E63A0",
          500: "#1E3A8A",
          600: "#1A2F73",
          700: "#11204C",
          800: "#0E1A3D",
          900: "#0A1228",
          light: "#B9C2DB",
          dark: "#11204C",
          primary: "#1E3A8A",
        },
        line: "#06C755",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in-from-bottom": {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "slide-in-from-right": {
          "0%": { transform: "translateX(8px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out",
        "slide-in-bottom": "slide-in-from-bottom 0.3s ease-out",
        "slide-in-right": "slide-in-from-right 0.3s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
