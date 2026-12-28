import { createTheme } from "@mui/material/styles";

// 8 Bright, Vibrant Accent Color Presets
export const THEME_PRESETS = {
  sunset: {
    key: "sunset",
    name: "Sunset Orange",
    tagline: "Warm, energetic & bright",
    primary: "#f97316",
    dark: "#ea580c",
    deep: "#c2410c",
    light: "#fb923c",
    gradient: "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
    tintBg: "#fff3e8",
    tintSoft: "#fff7ed",
    tintBorder: "#fed7aa",
    canvasLight: "#fffaf5",
    darkTintBg: "rgba(249, 115, 22, 0.16)",
    darkTintBorder: "rgba(251, 146, 60, 0.35)",
    shadowRgba: "rgba(234, 88, 12, 0.28)",
  },
  emerald: {
    key: "emerald",
    name: "Fresh Emerald",
    tagline: "Lively green & crisp",
    primary: "#22c55e",
    dark: "#16a34a",
    deep: "#15803d",
    light: "#4ade80",
    gradient: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
    tintBg: "#dcfce7",
    tintSoft: "#f0fdf4",
    tintBorder: "#bbf7d0",
    canvasLight: "#f6fef9",
    darkTintBg: "rgba(34, 197, 94, 0.16)",
    darkTintBorder: "rgba(74, 222, 128, 0.35)",
    shadowRgba: "rgba(22, 163, 74, 0.28)",
  },
  electric: {
    key: "electric",
    name: "Electric Blue",
    tagline: "Bold, modern & vivid",
    primary: "#3b82f6",
    dark: "#2563eb",
    deep: "#1d4ed8",
    light: "#60a5fa",
    gradient: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
    tintBg: "#dbeafe",
    tintSoft: "#eff6ff",
    tintBorder: "#bfdbfe",
    canvasLight: "#f5f9ff",
    darkTintBg: "rgba(59, 130, 246, 0.18)",
    darkTintBorder: "rgba(96, 165, 250, 0.35)",
    shadowRgba: "rgba(37, 99, 235, 0.28)",
  },
  sky: {
    key: "sky",
    name: "Bright Sky",
    tagline: "Airy cyan & refreshing",
    primary: "#0ea5e9",
    dark: "#0284c7",
    deep: "#0369a1",
    light: "#38bdf8",
    gradient: "linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)",
    tintBg: "#e0f2fe",
    tintSoft: "#f0f9ff",
    tintBorder: "#bae6fd",
    canvasLight: "#f4fbff",
    darkTintBg: "rgba(14, 165, 233, 0.18)",
    darkTintBorder: "rgba(56, 189, 248, 0.35)",
    shadowRgba: "rgba(2, 132, 199, 0.28)",
  },
  violet: {
    key: "violet",
    name: "Vivid Violet",
    tagline: "Creative & radiant purple",
    primary: "#8b5cf6",
    dark: "#7c3aed",
    deep: "#6d28d9",
    light: "#a78bfa",
    gradient: "linear-gradient(135deg, #a855f7 0%, #6366f1 100%)",
    tintBg: "#ede9fe",
    tintSoft: "#f5f3ff",
    tintBorder: "#ddd6fe",
    canvasLight: "#faf8ff",
    darkTintBg: "rgba(139, 92, 246, 0.18)",
    darkTintBorder: "rgba(167, 139, 250, 0.35)",
    shadowRgba: "rgba(124, 58, 237, 0.28)",
  },
  pink: {
    key: "pink",
    name: "Coral Pink",
    tagline: "Playful & bright magenta",
    primary: "#ec4899",
    dark: "#db2777",
    deep: "#be185d",
    light: "#f472b6",
    gradient: "linear-gradient(135deg, #f472b6 0%, #db2777 100%)",
    tintBg: "#fce7f3",
    tintSoft: "#fdf2f8",
    tintBorder: "#fbcfe8",
    canvasLight: "#fff6fb",
    darkTintBg: "rgba(236, 72, 153, 0.18)",
    darkTintBorder: "rgba(244, 114, 182, 0.35)",
    shadowRgba: "rgba(219, 39, 119, 0.28)",
  },
  amber: {
    key: "amber",
    name: "Sunny Amber",
    tagline: "Golden, cheerful & warm",
    primary: "#f59e0b",
    dark: "#d97706",
    deep: "#b45309",
    light: "#fbbf24",
    gradient: "linear-gradient(135deg, #fbbf24 0%, #d97706 100%)",
    tintBg: "#fef3c7",
    tintSoft: "#fffbeb",
    tintBorder: "#fde68a",
    canvasLight: "#fffdf4",
    darkTintBg: "rgba(245, 158, 11, 0.18)",
    darkTintBorder: "rgba(251, 191, 36, 0.35)",
    shadowRgba: "rgba(217, 119, 6, 0.28)",
  },
  teal: {
    key: "teal",
    name: "Tropical Teal",
    tagline: "Bright mint & balanced",
    primary: "#14b8a6",
    dark: "#0d9488",
    deep: "#0f766e",
    light: "#2dd4bf",
    gradient: "linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%)",
    tintBg: "#ccfbf1",
    tintSoft: "#f0fdfa",
    tintBorder: "#99f6e4",
    canvasLight: "#f4fffe",
    darkTintBg: "rgba(20, 184, 166, 0.18)",
    darkTintBorder: "rgba(45, 212, 191, 0.35)",
    shadowRgba: "rgba(13, 148, 136, 0.28)",
  },
};

export const THEME_PRESET_LIST = Object.values(THEME_PRESETS);

export const BRAND_GRADIENTS = {
  green: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
  orange: "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)",
  indigo: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
  cyan: "linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)",
};

export const getPaletteTokens = (presetKey = "sunset", isDark = false) => {
  const preset = THEME_PRESETS[presetKey] || THEME_PRESETS.sunset;
  return {
    preset,
    isDark,
    orange: preset.primary,
    orangeDark: preset.dark,
    orangeDeep: isDark ? preset.light : preset.deep,
    primary: preset.primary,
    primaryDark: preset.dark,
    primaryDeep: isDark ? preset.light : preset.deep,
    primaryLight: preset.light,
    primaryGradient: preset.gradient,
    tintBg: isDark ? preset.darkTintBg : preset.tintBg,
    tintSoft: isDark ? preset.darkTintBg : preset.tintSoft,
    tintBorder: isDark ? preset.darkTintBorder : preset.tintBorder,
    peachBg: isDark ? preset.darkTintBg : preset.tintBg,
    peachSoft: isDark ? preset.darkTintBg : preset.tintSoft,
    peachBorder: isDark ? preset.darkTintBorder : preset.tintBorder,
    canvas: isDark ? "#0f172a" : preset.canvasLight,
    surface: isDark ? "#1e293b" : "#ffffff",
    surfaceAlt: isDark ? "#162033" : "#f8fafc",
    border: isDark ? "#334155" : "#e2e8f0",
    textPrimary: isDark ? "#f8fafc" : "#0f172a",
    textSecondary: isDark ? "#cbd5e1" : "#475569",
    textMuted: isDark ? "#94a3b8" : "#64748b",
    danger: "#ef4444",
    dangerDark: "#dc2626",
    dangerSoft: isDark ? "rgba(239, 68, 68, 0.16)" : "#fef2f2",
  };
};

// Backwards-compatible default constant
export const BRAND_COLORS = getPaletteTokens("sunset", false);

export const getSidebarStyles = (tokens = BRAND_COLORS, collapsed = false) => ({
  container: {
    width: collapsed ? "72px" : "240px",
    minWidth: collapsed ? "72px" : "240px",
    backgroundColor: tokens.surface,
    borderRight: `1px solid ${tokens.tintBorder}`,
    padding: "1.25rem 0.85rem",
    display: "flex",
    flexDirection: "column",
    minHeight: "100%",
    boxSizing: "border-box",
    boxShadow: tokens.isDark
      ? "2px 0 16px rgba(0, 0, 0, 0.35)"
      : "2px 0 12px rgba(15, 23, 42, 0.05)",
    transition: "width 0.25s ease, min-width 0.25s ease, background-color 0.25s ease",
    fontFamily: "'Segoe UI', Roboto, Tahoma, Geneva, Verdana, sans-serif",
  },
  brandBox: {
    marginBottom: "1.25rem",
    paddingBottom: "1rem",
    borderBottom: `1px solid ${tokens.tintBorder}`,
  },
  brandBadge: {
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    background: tokens.primaryGradient,
    color: "#ffffff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    fontSize: "1rem",
    boxShadow: `0 4px 10px ${tokens.preset.shadowRgba}`,
    flexShrink: 0,
  },
  roleTag: {
    fontSize: "0.7rem",
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: tokens.primaryDeep,
    backgroundColor: tokens.tintBg,
    border: `1px solid ${tokens.tintBorder}`,
    padding: "2px 8px",
    borderRadius: "999px",
    display: "inline-block",
    marginTop: "6px",
  },
  link: {
    color: tokens.textSecondary,
    textDecoration: "none",
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "0.62rem 0.9rem",
    borderRadius: "10px",
    fontSize: "0.92rem",
    fontWeight: 600,
    transition: "all 0.2s ease",
    marginBottom: "0.35rem",
  },
  activeLink: {
    background: tokens.primaryGradient,
    color: "#ffffff",
    fontWeight: 700,
    boxShadow: `0 4px 12px ${tokens.preset.shadowRgba}`,
  },
  toggleBtn: {
    cursor: "pointer",
    marginBottom: "1rem",
    padding: "0.35rem",
    borderRadius: "8px",
    backgroundColor: tokens.tintBg,
    border: `1px solid ${tokens.tintBorder}`,
    color: tokens.primaryDeep,
    textAlign: "center",
    fontWeight: 800,
    fontSize: "0.85rem",
  },
  logoutBtn: {
    marginTop: "0.6rem",
    padding: "0.65rem 1rem",
    background: tokens.dangerSoft,
    color: tokens.isDark ? "#fca5a5" : tokens.dangerDark,
    border: `1px solid ${tokens.isDark ? "rgba(248,113,113,0.4)" : "#fecaca"}`,
    borderRadius: "10px",
    cursor: "pointer",
    width: "100%",
    fontWeight: 700,
    fontSize: "0.88rem",
    transition: "all 0.2s ease",
  },
});

export const SIDEBAR_STYLES = {
  container: (collapsed = false) => getSidebarStyles(BRAND_COLORS, collapsed).container,
  brandBox: getSidebarStyles(BRAND_COLORS, false).brandBox,
  brandBadge: getSidebarStyles(BRAND_COLORS, false).brandBadge,
  roleTag: getSidebarStyles(BRAND_COLORS, false).roleTag,
  link: getSidebarStyles(BRAND_COLORS, false).link,
  activeLink: getSidebarStyles(BRAND_COLORS, false).activeLink,
  toggleBtn: getSidebarStyles(BRAND_COLORS, false).toggleBtn,
  logoutBtn: getSidebarStyles(BRAND_COLORS, false).logoutBtn,
};

export const createAppTheme = (presetKey = "sunset", isDark = false) => {
  const tokens = getPaletteTokens(presetKey, isDark);

  return createTheme({
    palette: {
      mode: isDark ? "dark" : "light",
      primary: {
        main: tokens.primary,
        dark: tokens.primaryDark,
        light: tokens.primaryLight,
        contrastText: "#ffffff",
      },
      secondary: {
        main: "#6366f1",
        light: "#3b82f6",
        contrastText: "#ffffff",
      },
      success: {
        main: "#16a34a",
        light: "#22c55e",
        dark: "#15803d",
        contrastText: "#ffffff",
      },
      info: {
        main: "#0284c7",
        light: "#22d3ee",
        contrastText: "#ffffff",
      },
      warning: {
        main: "#ea580c",
        light: "#fb923c",
        contrastText: "#ffffff",
      },
      error: {
        main: "#dc2626",
        light: "#ef4444",
        contrastText: "#ffffff",
      },
      background: {
        default: tokens.canvas,
        paper: tokens.surface,
      },
      text: {
        primary: tokens.textPrimary,
        secondary: tokens.textSecondary,
      },
      divider: tokens.border,
    },
    shape: {
      borderRadius: 12,
    },
    typography: {
      fontFamily: "'Segoe UI', Roboto, Tahoma, Geneva, Verdana, sans-serif",
      h4: {
        fontWeight: 800,
        color: tokens.textPrimary,
      },
      h5: {
        fontWeight: 800,
        "@media (max-width:600px)": { fontSize: "1.2rem" },
        "@media (min-width:600px)": { fontSize: "1.5rem" },
        "@media (min-width:900px)": { fontSize: "1.75rem" },
      },
      h6: {
        fontWeight: 700,
      },
      button: {
        textTransform: "none",
        fontWeight: 700,
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            fontSize: "0.92rem",
            boxShadow: "none",
            "&:hover": {
              boxShadow: `0 4px 12px ${tokens.preset.shadowRgba}`,
            },
          },
          containedPrimary: {
            background: tokens.primaryGradient,
            color: "#ffffff",
            "&:hover": {
              filter: "brightness(0.95)",
              background: tokens.primaryGradient,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderColor: tokens.border,
          },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            "& th": {
              backgroundColor: tokens.tintSoft,
              color: tokens.textSecondary,
              fontWeight: 700,
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 8,
            "&.Mui-selected": {
              color: tokens.primaryDeep,
            },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            backgroundColor: tokens.primaryDark,
            height: 3,
            borderRadius: 3,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            "& .MuiOutlinedInput-root": {
              borderRadius: 10,
              backgroundColor: tokens.surface,
              "&.Mui-focused fieldset": {
                borderColor: tokens.primary,
              },
            },
            "& .MuiInputLabel-root.Mui-focused": {
              color: tokens.primaryDeep,
            },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: tokens.primary,
            },
          },
        },
      },
    },
  });
};

const theme = createAppTheme("sunset", false);
export default theme;
