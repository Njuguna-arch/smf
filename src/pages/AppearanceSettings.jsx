import React from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Stack,
  TextField,
  LinearProgress,
  Divider,
} from "@mui/material";
import PaletteIcon from "@mui/icons-material/Palette";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useAppTheme } from "../context/ThemeContext";
import { THEME_PRESET_LIST, BRAND_GRADIENTS } from "../theme";

const MODE_OPTIONS = [
  {
    key: "light",
    label: "Bright Light",
    desc: "Crisp white cards & bright tinted canvas",
    icon: <LightModeIcon />,
    previewBg: "#fffaf5",
    previewCard: "#ffffff",
    previewLine: "#cbd5e1",
  },
  {
    key: "dark",
    label: "Dark Mode",
    desc: "Deep slate surfaces with glowing bright accents",
    icon: <DarkModeIcon />,
    previewBg: "#0f172a",
    previewCard: "#1e293b",
    previewLine: "#475569",
  },
  {
    key: "system",
    label: "Match Device",
    desc: "Automatically follows your OS light/dark mode",
    icon: <SettingsBrightnessIcon />,
    previewBg: "linear-gradient(135deg, #fffaf5 50%, #0f172a 50%)",
    previewCard: "linear-gradient(135deg, #ffffff 50%, #1e293b 50%)",
    previewLine: "#94a3b8",
  },
];

const AppearanceSettings = () => {
  const { presetKey, mode, isDark, tokens, setPresetKey, setMode, resetTheme } =
    useAppTheme();

  return (
    <Box sx={{ maxWidth: 1120, mx: "auto", pb: 5 }}>
      {/* Dynamic Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background: tokens.primaryGradient,
          boxShadow: `0 10px 26px ${tokens.preset.shadowRgba}`,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <PaletteIcon />
            <Typography
              variant="overline"
              sx={{ fontWeight: 700, letterSpacing: 1.2, opacity: 0.92 }}
            >
              Appearance Settings
            </Typography>
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>
            Colors &amp; Display Mode
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.92, mt: 0.5 }}>
            Personalize your portal with bright colors and light or dark mode. Changes apply instantly and save automatically.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<RestartAltIcon />}
          onClick={resetTheme}
          sx={{
            bgcolor: "rgba(255,255,255,0.22)",
            color: "#fff",
            fontWeight: 700,
            borderRadius: 2.5,
            "&:hover": { bgcolor: "rgba(255,255,255,0.32)" },
          }}
        >
          Reset Default
        </Button>
      </Paper>

      {/* 1. DISPLAY MODE PICKER */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          borderRadius: 3,
          border: `1px solid ${tokens.border}`,
          bgcolor: tokens.surface,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5, color: tokens.textPrimary }}>
          Display Mode
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2.5 }}>
          Currently active:{" "}
          <strong style={{ color: tokens.primaryDeep }}>
            {mode === "system" ? `Match Device (${isDark ? "Dark" : "Light"})` : mode === "dark" ? "Dark Mode" : "Bright Light"}
          </strong>
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: 2,
          }}
        >
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.key;
            return (
              <Box
                key={opt.key}
                role="button"
                tabIndex={0}
                onClick={() => setMode(opt.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setMode(opt.key);
                  }
                }}
                sx={{
                  p: 2,
                  borderRadius: 3,
                  cursor: "pointer",
                  border: "2px solid",
                  borderColor: active ? tokens.primary : tokens.border,
                  bgcolor: active ? tokens.tintSoft : tokens.surfaceAlt,
                  boxShadow: active ? `0 6px 18px ${tokens.preset.shadowRgba}` : "none",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    borderColor: tokens.primary,
                    transform: "translateY(-2px)",
                  },
                }}
              >
                {/* Mini Visual Preview */}
                <Box
                  sx={{
                    height: 76,
                    borderRadius: 2,
                    background: opt.previewBg,
                    p: 1.25,
                    mb: 1.5,
                    border: `1px solid ${tokens.border}`,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <Box
                    sx={{
                      width: "48%",
                      height: 10,
                      borderRadius: 5,
                      background: tokens.primaryGradient,
                    }}
                  />
                  <Box
                    sx={{
                      height: 30,
                      borderRadius: 1.5,
                      background: opt.previewCard,
                      p: 0.8,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.8,
                    }}
                  >
                    <Box sx={{ width: 16, height: 16, borderRadius: "50%", background: tokens.primary }} />
                    <Box sx={{ flex: 1, height: 7, borderRadius: 4, bgcolor: opt.previewLine }} />
                  </Box>
                </Box>

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.4 }}>
                  <Stack direction="row" spacing={0.8} alignItems="center">
                    <Box sx={{ color: active ? tokens.primaryDeep : tokens.textSecondary, display: "flex" }}>
                      {opt.icon}
                    </Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                      {opt.label}
                    </Typography>
                  </Stack>
                  {active && <CheckCircleIcon sx={{ color: tokens.primary }} fontSize="small" />}
                </Box>
                <Typography variant="caption" sx={{ color: tokens.textMuted, display: "block" }}>
                  {opt.desc}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Paper>

      {/* 2. BRIGHT COLOR PALETTE PICKER */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          borderRadius: 3,
          border: `1px solid ${tokens.border}`,
          bgcolor: tokens.surface,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
          <AutoAwesomeIcon sx={{ color: tokens.primary }} />
          <Typography variant="h6" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
            Bright Color Theme
          </Typography>
        </Stack>
        <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2.5 }}>
          Pick a vibrant accent color for your sidebar, buttons, tabs, highlights, and banners.
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(1, 1fr)",
              sm: "repeat(2, 1fr)",
              md: "repeat(4, 1fr)",
            },
            gap: 2,
          }}
        >
          {THEME_PRESET_LIST.map((preset) => {
            const active = presetKey === preset.key;
            return (
              <Box
                key={preset.key}
                role="button"
                tabIndex={0}
                onClick={() => setPresetKey(preset.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPresetKey(preset.key);
                  }
                }}
                sx={{
                  p: 1.75,
                  borderRadius: 3,
                  cursor: "pointer",
                  border: "2px solid",
                  borderColor: active ? preset.primary : tokens.border,
                  bgcolor: active
                    ? isDark
                      ? preset.darkTintBg
                      : preset.tintSoft
                    : tokens.surfaceAlt,
                  boxShadow: active ? `0 8px 20px ${preset.shadowRgba}` : "none",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    borderColor: preset.primary,
                    transform: "translateY(-2px)",
                  },
                }}
              >
                {/* Bright Gradient Swatch */}
                <Box
                  sx={{
                    height: 62,
                    borderRadius: 2,
                    background: preset.gradient,
                    mb: 1.4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    px: 1.5,
                    color: "#fff",
                  }}
                >
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: "8px",
                      bgcolor: "rgba(255,255,255,0.28)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                    }}
                  >
                    E
                  </Box>
                  {active && (
                    <CheckCircleIcon sx={{ color: "#fff", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.25))" }} />
                  )}
                </Box>

                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: tokens.textPrimary }}>
                  {preset.name}
                </Typography>
                <Typography variant="caption" sx={{ color: tokens.textMuted, display: "block", mb: 1 }}>
                  {preset.tagline}
                </Typography>

                <Stack direction="row" spacing={0.6}>
                  {[preset.light, preset.primary, preset.dark, preset.tintBg].map((hex, i) => (
                    <Box
                      key={`${preset.key}-${i}`}
                      sx={{
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        bgcolor: hex,
                        border: "1px solid rgba(15,23,42,0.12)",
                      }}
                    />
                  ))}
                </Stack>
              </Box>
            );
          })}
        </Box>
      </Paper>

      {/* 3. LIVE PREVIEW */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 3,
          border: `1px solid ${tokens.border}`,
          bgcolor: tokens.surface,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5, color: tokens.textPrimary }}>
          Live Preview
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.textMuted, mb: 2 }}>
          Here is how cards, buttons, pills, and progress bars look with your selected theme.
        </Typography>

        <Divider sx={{ mb: 2.5 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
            gap: 1.5,
            mb: 2.5,
          }}
        >
          {[
            { label: "Active Theme", value: tokens.preset.name, grad: tokens.primaryGradient },
            { label: "Paid Students", value: "96%", grad: BRAND_GRADIENTS.green },
            { label: "Attendance", value: "94%", grad: BRAND_GRADIENTS.indigo },
            { label: "Mode", value: isDark ? "Dark" : "Light", grad: BRAND_GRADIENTS.cyan },
          ].map((c) => (
            <Box
              key={c.label}
              sx={{
                p: 2,
                borderRadius: 2.5,
                color: "#fff",
                background: c.grad,
                boxShadow: "0 6px 16px rgba(15,23,42,0.14)",
              }}
            >
              <Typography variant="caption" sx={{ opacity: 0.92, fontWeight: 600 }}>
                {c.label}
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, mt: 0.25 }}>
                {c.value}
              </Typography>
            </Box>
          ))}
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2 }}>
          <Button variant="contained">Primary Button</Button>
          <Button variant="outlined" sx={{ borderColor: tokens.primary, color: tokens.primaryDeep }}>
            Outlined Button
          </Button>
          <Chip
            label="Active Pill"
            sx={{
              background: tokens.primaryGradient,
              color: "#fff",
              fontWeight: 700,
            }}
          />
          <Chip
            label="Soft Badge"
            sx={{
              bgcolor: tokens.tintBg,
              color: tokens.primaryDeep,
              border: `1px solid ${tokens.tintBorder}`,
              fontWeight: 700,
            }}
          />
          <TextField size="small" placeholder="Search input preview..." sx={{ minWidth: 210 }} />
        </Stack>

        <Box sx={{ maxWidth: 420 }}>
          <LinearProgress
            variant="determinate"
            value={78}
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: tokens.tintBg,
              "& .MuiLinearProgress-bar": {
                background: tokens.primaryGradient,
                borderRadius: 5,
              },
            }}
          />
        </Box>
      </Paper>
    </Box>
  );
};

export default AppearanceSettings;
