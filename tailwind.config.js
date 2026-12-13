/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#FEF3E7",
          100: "#FDE3C8",
          200: "#F9C68F",
          300: "#F5A651",
          400: "#F08A26",
          500: "#E86F0F",
          600: "#C75508",
          700: "#9E3F0A",
          800: "#7A300E",
          900: "#5F2810",
        },
        charcoal: "#26180E",
      },
      fontFamily: {
        display: ["Georgia", "Cambria", "serif"],
        body: ["system-ui", "Segoe UI", "Roboto", "sans-serif"],
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp .5s ease both",
      },
    },
  },
  plugins: [],
};
