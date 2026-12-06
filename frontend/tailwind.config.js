/** @type {import('tailwindcss').Config} */
// Anh xa token cua DESIGN_SYSTEM.md (src/styles/tokens.css) sang class Tailwind - cung bo ten voi
// App Khieu nai de 2 he dung chung 1 ngon ngu thiet ke (chi khac gam brand).
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "var(--brand-50)", 100: "var(--brand-100)", 200: "var(--brand-200)", 300: "var(--brand-300)",
          400: "var(--brand-400)", 500: "var(--brand-500)", 600: "var(--brand-600)", 700: "var(--brand-700)",
          800: "var(--brand-800)", 900: "var(--brand-900)",
        },
        ink: "var(--ink)",
        "ink-body": "var(--ink-body)",
        "ink-soft": "var(--ink-soft)",
        "ink-faint": "var(--ink-faint)",
        link: "var(--link)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        accent: "var(--accent)",
        "accent-dark": "var(--accent-dark)",
        "accent-soft": "var(--accent-soft)",
        "accent-ink": "var(--accent-ink)",
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        "field-bg": "var(--field-bg)",
        "field-border": "var(--field-border)",
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", '"SF Pro Text"', '"Inter"', '"Segoe UI"', "Roboto", "sans-serif"],
        display: ["-apple-system", "BlinkMacSystemFont", '"SF Pro Display"', '"Segoe UI"', "sans-serif"],
      },
      boxShadow: {
        // v1.206 giao dien Apple: bong mem thay vien
        card: "0 1px 2px rgba(0,0,0,.04), 0 6px 20px rgba(0,0,0,.05)",
        pop: "0 2px 6px rgba(0,0,0,.05), 0 18px 44px rgba(0,0,0,.10)",
        brand: "0 3px 10px rgba(21, 128, 63, 0.28)",
      },
      // v1.206 giao dien Apple: bo tron lon (o nhap 10, o con 16, the 20)
      borderRadius: {
        md: "8px",
        lg: "10px",
        xl: "16px",
        "2xl": "20px",
      },
      backgroundImage: {
        sidebar: "var(--sidebar-gradient)",
        hero: "linear-gradient(120deg, var(--brand-700) 0%, var(--brand-600) 50%, #1e9c5c 100%)",
      },
    },
  },
  plugins: [],
};
