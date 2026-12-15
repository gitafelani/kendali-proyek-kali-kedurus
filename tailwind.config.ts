import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pu: {
          navy: "#13294B",
          yellow: "#FDB913",
          light: "#F4F6F9",
        },
      },
    },
  },
  plugins: [],
};
export default config;
