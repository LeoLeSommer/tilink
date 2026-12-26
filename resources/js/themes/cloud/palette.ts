import type { NeutralColors } from "@/themes/themeTypes";

export const CLOUD_PRIMARY = "#8C5F1C";

export const CLOUD_NEUTRALS = {
  background: "#D9C49A",
  foreground: "#3A2E20",
  card: "#FFF8EA",
  muted: "#F2E7D2",
  mutedForeground: "#524534",
  border: "#E2D2B4",
  destructive: "#A9564E",
  shadow: "#3A2E20",
} as const satisfies NeutralColors;

export const CLOUD_ACCENTS = [
  "#DBA53F",
  "#C97A4A",
  "#CF8E8E",
  "#A98AB0",
  "#A3A066",
  "#7F96A6",
] as const;

export const CLOUD_POSTER = "/textures/cloud-poster.webp";

export const CLOUD_VIDEO = {
  high: {
    mp4: "/textures/cloud-1080.mp4",
    webm: "/textures/cloud-1080.webm",
  },
  low: {
    mp4: "/textures/cloud-720.mp4",
    webm: "/textures/cloud-720.webm",
  },
} as const;

export const CLOUD_VEIL =
  "radial-gradient(120% 96% at 50% 40%, transparent 54%, rgb(40 26 10 / .32) 100%), radial-gradient(62% 52% at 20% 10%, rgb(255 228 174 / .30), transparent 70%), linear-gradient(180deg, rgb(255 244 222 / .16) 0%, rgb(255 240 214 / .06) 42%, rgb(58 40 16 / .18) 100%)";

export const CLOUD_CARD = {
  backgroundImage: "none",
  borderRadius: "28px",
  boxShadow:
    "0 12px 40px rgba(80, 55, 25, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
} as const;

export const CLOUD_GLASS_SURFACE = "rgba(255, 252, 244, 0.55)";

export const CLOUD_PREVIEW = {
  backgroundPosition: "50% 44%",
  cardBackground: CLOUD_GLASS_SURFACE,
  cardShadow:
    "0 12px 40px rgba(80, 55, 25, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.8)",
} as const;
