import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { ink: "#17252d", teal: "#176b68", sand: "#f5f3ed" } } },
  plugins: [],
};
export default config;
