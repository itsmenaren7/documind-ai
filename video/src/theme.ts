export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const TOTAL_DURATION_FRAMES = 900; // Exactly 30.00 seconds

export const SCENE_FRAMES = {
  scene1: { from: 0, duration: 120 }, // 0–4s
  scene2: { from: 120, duration: 120 }, // 4–8s
  scene3: { from: 240, duration: 150 }, // 8–13s
  scene4: { from: 390, duration: 150 }, // 13–18s
  scene5: { from: 540, duration: 150 }, // 18–23s
  scene6: { from: 690, duration: 120 }, // 23–27s
  scene7: { from: 810, duration: 90 }, // 27–30s
} as const;

export const COLORS = {
  bgPrimary: "#080B16",
  bgSecondary: "#0D1324",
  violet: "#8B5CF6",
  cyan: "#22D3EE",
  blue: "#3B82F6",
  mint: "#34D399",
  pink: "#EC4899",
  success: "#22C55E",
  warning: "#F59E0B",
  critical: "#F43F5E",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
} as const;

export const GLASS_SURFACE: React.CSSProperties = {
  background:
    "linear-gradient(145deg, rgba(16, 24, 48, 0.78), rgba(8, 11, 22, 0.86))",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  boxShadow:
    "0 24px 64px rgba(2, 6, 23, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
  backdropFilter: "blur(20px)",
};

export const FONT_SANS =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const FONT_MONO =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
