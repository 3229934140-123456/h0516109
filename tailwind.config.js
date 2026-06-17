/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#FFF4EE",
          100: "#FFE3D4",
          200: "#FFC4A4",
          300: "#FFA674",
          400: "#FF8745",
          500: "#FF6B35",
          600: "#E6521C",
          700: "#B83F13",
          800: "#8A2E0C",
          900: "#5C1E06",
        },
        deep: {
          50: "#E8EEF6",
          100: "#CCD9ED",
          200: "#99B3DB",
          300: "#668DC9",
          400: "#3367B7",
          500: "#1E3A5F",
          600: "#182F4D",
          700: "#12243B",
          800: "#0C1A28",
          900: "#060D16",
        },
        bg: {
          DEFAULT: "#0F172A",
          card: "#1E293B",
          hover: "#273449",
          border: "#334155",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "system-ui", "sans-serif"],
        sans: ["'Noto Sans SC'", "'Noto Sans'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 24px -6px rgba(255, 107, 53, 0.45)",
        glowSoft: "0 0 32px -10px rgba(255, 107, 53, 0.25)",
        card: "0 8px 32px -12px rgba(0, 0, 0, 0.5)",
        cardHover: "0 16px 48px -16px rgba(255, 107, 53, 0.35)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #FF6B35 0%, #FF8C42 50%, #FFB347 100%)",
        "deep-gradient": "linear-gradient(135deg, #1E3A5F 0%, #3367B7 100%)",
        "hero-mesh":
          "radial-gradient(at 20% 20%, rgba(255,107,53,0.15) 0, transparent 50%), radial-gradient(at 80% 0%, rgba(51,103,183,0.2) 0, transparent 50%), radial-gradient(at 60% 90%, rgba(16,185,129,0.1) 0, transparent 50%)",
        "glass-gradient":
          "linear-gradient(135deg, rgba(30,41,59,0.75) 0%, rgba(15,23,42,0.75) 100%)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out forwards",
        "fade-in-up": "fadeInUp 0.6s ease-out forwards",
        "slide-in-right": "slideInRight 0.3s ease-out forwards",
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "float": "float 6s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};
