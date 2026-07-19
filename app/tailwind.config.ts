import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: "#F6F1E8",
          warm: "#FBF7F0",
          muted: "#EFE8DC",
          line: "#E2D8C8",
          deep: "#E8DFD0",
        },
        ink: {
          primary: "#1A1714",
          body: "#4A453E",
          muted: "#7A7368",
          inverse: "#FFFEFB",
        },
        brand: {
          teal: "#0D9488",
          cyan: "#0891B2",
          amber: "#D97706",
          ink: "#1A1714",
          // legacy aliases kept so existing classNames don't break mid-migration
          purple: "#0D9488",
          blue: "#0891B2",
          pink: "#D97706",
        },
        glass: {
          DEFAULT: "rgba(255,254,251,0.72)",
          light: "rgba(255,254,251,0.85)",
          heavy: "rgba(255,254,251,0.92)",
          border: "rgba(226,216,200,0.9)",
        },
        surface: {
          dark: "rgba(26,23,20,0.06)",
          darker: "rgba(26,23,20,0.12)",
          warm: "#FBF7F0",
          muted: "#EFE8DC",
          hover: "#E8DFD0",
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        display: ['"Fraunces"', "Georgia", "serif"],
      },
      borderRadius: {
        xl: "16px",
        "2xl": "20px",
        "3xl": "28px",
      },
      boxShadow: {
        glass: "0 8px 28px rgba(26,23,20,0.08), inset 0 1px 0 rgba(255,255,255,0.5)",
        "soft-lift": "0 10px 28px rgba(26,23,20,0.08)",
        "magazine-glow": "0 0 40px rgba(13,148,136,0.22), 0 12px 32px rgba(26,23,20,0.1)",
        glow: "0 0 32px rgba(13,148,136,0.28)",
        "glow-blue": "0 0 32px rgba(8,145,178,0.25)",
        elevated: "0 16px 48px rgba(26,23,20,0.14)",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "scale-in": "scaleIn 0.2s ease-out",
        shimmer: "shimmer 2s infinite",
        "float-slow": "float 8s ease-in-out infinite",
        "pulse-glow": "pulseGlow 3.5s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-16px)" },
        },
        pulseGlow: {
          "0%,100%": { boxShadow: "0 0 22px rgba(13,148,136,0.18)" },
          "50%": { boxShadow: "0 0 40px rgba(13,148,136,0.35)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
