import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "./theme";

export { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE };

export const TOUR_FPS = 30;
export const TOUR_WIDTH = 1920;
export const TOUR_HEIGHT = 1080;
export const TOUR_TOTAL_FRAMES = 1350; // Exactly 45.00 seconds
export const TOUR_TRANSITION_FRAMES = 10;

// 8 beats with 7x10f overlap transitions = 1420 - 70 = 1350 frames (45.00s)
export const BEAT_DURATIONS = {
  b1Hook: 85, // 0.00s - 2.83s
  b2Button: 120, // 2.50s - 6.50s
  b3MacroReveal: 175, // 6.17s - 12.00s
  b4ModalPrompt: 240, // 11.67s - 19.67s
  b5BentoPan: 230, // 19.33s - 27.00s
  b6PulseRing: 190, // 26.67s - 33.00s
  b7FieldStack: 190, // 32.67s - 39.00s
  b8LogoFinale: 190, // 38.67s - 45.00s
} as const;

export const FRAMER_BLUE = "#3B82F6";
export const FRAMER_GLOW = "#22D3EE";
export const FRAMER_BLACK = "#02040A";
