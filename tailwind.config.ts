import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

// Design tokens live in app/styles/tokens.css as CSS custom properties (the
// single source of truth). Here we map them to Tailwind utilities so components
// can use `bg-surface`, `text-ink-muted`, `border-hairline`, etc.
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "bg-app": "var(--bg-app)",
        surface: "var(--surface)",
        paper: "var(--paper)",
        ink: {
          DEFAULT: "var(--ink)",
          secondary: "var(--ink-secondary)",
          muted: "var(--ink-muted)",
        },
        hairline: "var(--hairline)",
        "line-strong": "var(--line-strong)",
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
          tint: "var(--primary-tint)",
        },
        // Workflow status colors (always rendered as icon + label, never color-only).
        "locked-fg": "var(--locked-fg)",
        "locked-bg": "var(--locked-bg)",
        "active-fg": "var(--active-fg)",
        "active-bg": "var(--active-bg)",
        "prog-fg": "var(--prog-fg)",
        "prog-bg": "var(--prog-bg)",
        "await-fg": "var(--await-fg)",
        "await-bg": "var(--await-bg)",
        "signed-fg": "var(--signed-fg)",
        "signed-bg": "var(--signed-bg)",
        "return-fg": "var(--return-fg)",
        "return-bg": "var(--return-bg)",
        // Form-view field tints.
        "field-editable-bg": "var(--field-editable-bg)",
        "field-editable-line": "var(--field-editable-line)",
        "avatar-bg": "var(--avatar-bg)",
      },
      fontFamily: {
        sans: ["var(--font-plex-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"],
        serif: ["var(--font-plex-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        md: "8px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,.04), 0 1px 3px rgba(0,0,0,.05)",
        doc: "0 1px 3px rgba(0,0,0,.06), 0 10px 30px rgba(0,0,0,.04)",
        modal: "0 12px 40px rgba(0,0,0,.18)",
      },
      letterSpacing: {
        micro: "0.04em",
        idtag: "0.02em",
      },
      transitionTimingFunction: {
        settle: "cubic-bezier(.16, 1, .3, 1)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
