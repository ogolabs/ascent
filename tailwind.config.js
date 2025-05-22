/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    fontSize: {
      xs: ["12px", "120%"],
      sm: ["14px", "120%"],
      base: ["16px", "120%"],
      lg: ["20px", "120%"],
      xl: ["24px", "120%"],
      "2xl": ["28px", "120%"],
      "3xl": ["32", "120%"],
      "4xl": ["40px", "120%"],
      "5xl": ["48px", "120%"],
    },
    extend: {
      fontFamily: {
        m_regular: ["Montserrat_regular", "sans-serif"],
        m_semibold: ["Montserrat_semibold", "sans-serif"],
        ms_bold: ["MerriweatherSans_bold", "sans-serif"],
        ms_semibold: ["MerriweatherSans_semibold", "sans-serif"],
      },
      colors: {
        primary: "#0F214D",
        secondary: { DEFAULT: "#2282BD", 100: "#103C57" },
        white: { DEFAULT: "#FFFFFF", 100: "#F2EDE4" },
        gray: { DEFAULT: "#D9D9D9", 100: "#A5A5A5" },
        blue: {
          DEFAULT: "#2BA3EC",
          100: "#5CC6FF",
          200: "#050C1BFA",
        },
        green: {
          DEFAULT: "#34C759",
        },
        waterspout: { DEFAULT: "#AAF1FF", 100: "#669199" },
        destructive: "#F21B1B",
      },
    },
  },
  plugins: [],
};
