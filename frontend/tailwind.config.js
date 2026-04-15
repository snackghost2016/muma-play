/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        muma: {
          bg: "#0C0714",
          card: "#150D24",
          "card-hover": "#1C1230",
          surface: "#1A0F2E",
          input: "#201540",
          accent: "#A855F7",
          "accent-soft": "rgba(168,85,247,0.15)",
          teal: "#14B8A6",
          coral: "#F97066",
          amber: "#F59E0B",
          pink: "#EC4899",
          live: "#EF4444",
          "text-primary": "#F1E8FF",
          "text-secondary": "#9B8BBF",
          "text-muted": "#6B5B8A",
          border: "rgba(168,85,247,0.12)",
          "border-hover": "rgba(168,85,247,0.25)",
        },
      },
      fontFamily: {
        sans: ["Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "sans-serif"],
      },
    },
  },
  plugins: [],
};
