import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import {
  THEME_PRESETS,
  getPaletteTokens,
  createAppTheme,
} from "../theme";

const PRESET_KEY = "es_theme_preset";
const MODE_KEY = "es_theme_mode";

const ThemeSettingsContext = createContext({
  presetKey: "sunset",
  mode: "light",
  isDark: false,
  tokens: getPaletteTokens("sunset", false),
  setPresetKey: () => {},
  setMode: () => {},
  resetTheme: () => {},
});

const getSystemPrefersDark = () => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

export const AppThemeProvider = ({ children }) => {
  const [presetKey, setPresetKeyState] = useState(() => {
    try {
      const saved = localStorage.getItem(PRESET_KEY);
      return saved && THEME_PRESETS[saved] ? saved : "sunset";
    } catch {
      return "sunset";
    }
  });

  const [mode, setModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      return saved === "light" || saved === "dark" || saved === "system"
        ? saved
        : "light";
    } catch {
      return "light";
    }
  });

  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e) => setSystemDark(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
    mq.addListener(handler);
    return () => mq.removeListener(handler);
  }, []);

  const isDark = mode === "dark" || (mode === "system" && systemDark);
  const tokens = useMemo(() => getPaletteTokens(presetKey, isDark), [presetKey, isDark]);
  const muiTheme = useMemo(() => createAppTheme(presetKey, isDark), [presetKey, isDark]);

  // Persist and sync CSS custom properties on :root
  useEffect(() => {
    try {
      localStorage.setItem(PRESET_KEY, presetKey);
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // ignore storage quota errors
    }

    const root = document.documentElement;
    root.setAttribute("data-theme-mode", isDark ? "dark" : "light");
    root.setAttribute("data-theme-color", presetKey);

    root.style.setProperty("--es-orange", tokens.primary);
    root.style.setProperty("--es-orange-dark", tokens.primaryDark);
    root.style.setProperty("--es-orange-deep", tokens.primaryDeep);
    root.style.setProperty("--es-primary", tokens.primary);
    root.style.setProperty("--es-primary-dark", tokens.primaryDark);
    root.style.setProperty("--es-primary-deep", tokens.primaryDeep);
    root.style.setProperty("--es-primary-light", tokens.primaryLight);
    root.style.setProperty("--es-primary-gradient", tokens.primaryGradient);
    root.style.setProperty("--es-peach-bg", tokens.tintBg);
    root.style.setProperty("--es-peach-soft", tokens.tintSoft);
    root.style.setProperty("--es-peach-border", tokens.tintBorder);
    root.style.setProperty("--es-canvas", tokens.canvas);
    root.style.setProperty("--es-surface", tokens.surface);
    root.style.setProperty("--es-surface-alt", tokens.surfaceAlt);
    root.style.setProperty("--es-border", tokens.border);
    root.style.setProperty("--es-text", tokens.textPrimary);
    root.style.setProperty("--es-text-secondary", tokens.textSecondary);
    root.style.setProperty("--es-text-muted", tokens.textMuted);
  }, [presetKey, mode, isDark, tokens]);

  const setPresetKey = (key) => {
    if (THEME_PRESETS[key]) setPresetKeyState(key);
  };

  const setMode = (nextMode) => {
    if (nextMode === "light" || nextMode === "dark" || nextMode === "system") {
      setModeState(nextMode);
    }
  };

  const resetTheme = () => {
    setPresetKeyState("sunset");
    setModeState("light");
  };

  const value = useMemo(
    () => ({ presetKey, mode, isDark, tokens, setPresetKey, setMode, resetTheme }),
    [presetKey, mode, isDark, tokens]
  );

  return (
    <ThemeSettingsContext.Provider value={value}>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeSettingsContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAppTheme = () => useContext(ThemeSettingsContext);
