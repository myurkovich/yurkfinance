import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FAF8F5",
        navy: {
          50: "#EEF2F7",
          100: "#D8E2EE",
          200: "#B1C5DD",
          500: "#244775",
          600: "#19365E",
          700: "#0F2547",
          800: "#0B1B34",
          900: "#071224",
        },
        forest: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          200: "#A7F3D0",
          500: "#10B981",
          600: "#15803D",
          700: "#166534",
          800: "#14532D",
        },
      },
    },
  },
  plugins: [],
};

export default config;
