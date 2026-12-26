import type { NeutralColors } from "@/themes/themeTypes";

export const SAKURA_PRIMARY = "#A84363";

export const SAKURA_NEUTRALS = {
  background: "#F2ECE1",
  foreground: "#352824",
  card: "#FAF3E6",
  muted: "#EDE1CE",
  mutedForeground: "#70594B",
  border: "#DECDB3",
  destructive: "#A9564E",
  shadow: "#352824",
} as const satisfies NeutralColors;

export const SAKURA_ACCENTS = [
  "#C25070",
  "#C97A5A",
  "#A87BA0",
  "#8FA36A",
  "#6B86AD",
  "#C49A4A",
] as const;

export const SAKURA_PAPER = "/textures/sakura-paper.webp";
export const SAKURA_BRANCH_PROFILE = "/textures/sakura-branch-1.webp";
export const SAKURA_BRANCH_CARD = "/textures/sakura-branch-2.webp";
export const SAKURA_POSTER = "/textures/sakura-sky-poster.webp";

export const SAKURA_VIDEO = {
  high: {
    mp4: "/textures/sakura-sky-1080.mp4",
    webm: "/textures/sakura-sky-1080.webm",
  },
  low: {
    mp4: "/textures/sakura-sky-720.mp4",
    webm: "/textures/sakura-sky-720.webm",
  },
} as const;

export const SAKURA_PETAL_COLORS = [
  "#F7B6C8",
  "#F29AB4",
  "#FFD3DF",
  "#EE8FAB",
  "#FADCE5",
  "#E784A4",
] as const;

export const SAKURA_VEIL =
  "radial-gradient(90% 70% at 50% 46%, rgb(255 255 255 / 0.26) 0%, rgb(255 255 255 / 0) 62%), linear-gradient(180deg, rgb(255 240 244 / 0.22) 0%, rgb(255 255 255 / 0) 34%, rgb(36 58 82 / 0.16) 100%)";

export const SAKURA_PREVIEW = {
  backgroundPosition: "50% 42%",
  cardBackground: SAKURA_NEUTRALS.card,
  cardPaper: `linear-gradient(165deg, rgb(255 253 248 / 0.38) 0%, rgb(250 243 230 / 0) 46%, rgb(214 190 160 / 0.18) 100%), url(${SAKURA_PAPER})`,
  cardPaperPosition: "center",
  cardPaperSize: "cover, 560px auto",
  cardShadow:
    "0 8px 28px -16px rgb(18 38 60 / 0.6), 0 0 0 1px rgb(150 115 82 / 0.25)",
} as const;
