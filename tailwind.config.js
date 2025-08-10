/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: 'class',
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
        p_regular_400: ["Poppins-Regular", "sans-serif"],
        p_medium_500: ["Poppins-Medium", "sans-serif"],
        p_semibold_600: ["Poppins-SemiBold", "sans-serif"],
        p_bold_700: ["Poppins-Bold", "sans-serif"],
        i_light_300: ["Inter_18pt-Light", "sans-serif"],
        i_regular_400: ["Inter_18pt-Regular", "sans-serif"],
        i_medium_500: ["Inter_28pt-Medium", "sans-serif"],
        i_semibold_600: ["Inter_28pt-SemiBold", "sans-serif"],
        b_regular_400: ["BeVietnamPro-Regular", "sans-serif"],
        b_medium_500: ["BeVietnamPro-Medium", "sans-serif"],
        b_semibold_600: ["BeVietnamPro-SemiBold", "sans-serif"],
      },
      colors: {
        primary: "#0F214D",
        secondary: { DEFAULT: "#2282BD", 100: "#103C57", 200: "#07396A" },
        white: { DEFAULT: "#FFFFFF", 100: "#F2EDE4" },
        grey: { DEFAULT: "#D9D9D9", 100: "#A5A5A5" },
        blue: {
          DEFAULT: "#2BA3EC",
          100: "#5CC6FF",
          200: "#050C1B",
        },
        green: {
          DEFAULT: "#34C759",
        },
        waterspout: { 
          DEFAULT: "#AAF1FF", 
          100: "#669199" 
        },
        destructive: "#F21B1B",
        light: {
          primary: "#FFFFFF",
          secondary: "#D9D9D9",
          text: "#0F214D",
          background: "#FFFFFF",
          card: "#D9D9D9",
          border: "#34C759",
        },
      },
      // Add textColor to make sure waterspout works with text- prefix
      textColor: {
        waterspout: {
          DEFAULT: "#AAF1FF",
          100: "#669199"
        }
      }
    },
  },
  plugins: [],
};