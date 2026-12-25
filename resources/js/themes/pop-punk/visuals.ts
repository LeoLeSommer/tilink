import type { SymbolPlacement } from "@/themes/kit/symbolTypes";
import { POP_PUNK_COLORS } from "@/themes/pop-punk/palette";
import type { PopPunkSchemeId } from "@/themes/pop-punk/palette";
import type { PopPunkSymbolKind } from "@/themes/pop-punk/PopPunkSymbolIcon";

export type PopPunkFloatingSymbol = SymbolPlacement & {
  kind: PopPunkSymbolKind;
  scheme: PopPunkSchemeId;
  motion?: "drift" | "tilt" | "pulse";
};

export type PopPunkDecoration = {
  kind: PopPunkSymbolKind;
  scheme: PopPunkSchemeId;
  className: string;
};

type PopPunkVisuals = {
  symbols: readonly PopPunkFloatingSymbol[];
  preview: {
    backdrop: () => string;
    stripe: { className: string; backgroundImage: string };
    texture: { className: string; color: () => string };
    card: {
      texture: { className: string; color: () => string };
      boxShadow: string;
    };
    symbols: readonly PopPunkDecoration[];
  };
  profile: {
    stripe: boolean;
    symbols: readonly PopPunkDecoration[];
  };
};

const POP_PUNK_SYMBOLS: readonly PopPunkFloatingSymbol[] = [
  {
    kind: "bolt",
    scheme: "riot",
    left: "-4%",
    top: "3%",
    size: 250,
    rotate: -12,
    opacity: 0.92,
    delay: "0s",
    duration: "28s",
  },
  {
    kind: "cross",
    scheme: "blood",
    left: "30%",
    top: "20%",
    size: 34,
    rotate: -8,
    opacity: 1,
    delay: "-4s",
    duration: "12s",
    motion: "pulse",
  },
  {
    kind: "star",
    scheme: "acid",
    left: "12%",
    top: "36%",
    size: 140,
    rotate: 10,
    opacity: 0.95,
    delay: "-6s",
    duration: "26s",
    spin: true,
  },
  {
    kind: "checker",
    scheme: "hazard",
    left: "34%",
    top: "40%",
    size: 40,
    rotate: 16,
    opacity: 1,
    delay: "-9s",
    duration: "18s",
  },
  {
    kind: "cassette",
    scheme: "scream",
    left: "2%",
    top: "70%",
    size: 210,
    rotate: -14,
    opacity: 0.92,
    delay: "-3s",
    duration: "24s",
    motion: "tilt",
  },
  {
    kind: "mic",
    scheme: "vandal",
    left: "6%",
    top: "24%",
    size: 56,
    rotate: -10,
    opacity: 1,
    delay: "-7s",
    duration: "20s",
  },
  {
    kind: "vinyl",
    scheme: "static",
    left: "58%",
    top: "34%",
    size: 150,
    rotate: 0,
    opacity: 0.95,
    delay: "-14s",
    duration: "30s",
    spin: true,
  },
  {
    kind: "skull",
    scheme: "ghost",
    left: "84%",
    top: "56%",
    size: 240,
    rotate: 12,
    opacity: 0.92,
    delay: "-8s",
    duration: "32s",
    motion: "tilt",
  },
  {
    kind: "checker",
    scheme: "hazard",
    left: "26%",
    top: "58%",
    size: 48,
    rotate: 12,
    opacity: 1,
    delay: "-5s",
    duration: "21s",
  },
  {
    kind: "guitar",
    scheme: "venom",
    left: "60%",
    top: "88%",
    size: 130,
    rotate: -10,
    opacity: 0.95,
    delay: "-3.1s",
    duration: "26s",
    motion: "tilt",
  },
  {
    kind: "guitarClassic",
    scheme: "riot",
    left: "66%",
    top: "78%",
    size: 96,
    rotate: 14,
    opacity: 0.95,
    delay: "-10s",
    duration: "22s",
    motion: "tilt",
  },
  {
    kind: "cross",
    scheme: "riot",
    left: "90%",
    top: "14%",
    size: 120,
    rotate: 0,
    opacity: 0.95,
    delay: "-16s",
    duration: "26s",
    spin: true,
  },
  {
    kind: "guitar",
    scheme: "scream",
    left: "28%",
    top: "80%",
    size: 150,
    rotate: -10,
    opacity: 0.95,
    delay: "-20s",
    duration: "22s",
    motion: "tilt",
  },
  {
    kind: "bolt",
    scheme: "blood",
    left: "76%",
    top: "10%",
    size: 54,
    rotate: 0,
    opacity: 0.95,
    delay: "-19s",
    duration: "21s",
  },
  {
    kind: "mic",
    scheme: "static",
    left: "20%",
    top: "8%",
    size: 92,
    rotate: 12,
    opacity: 0.95,
    delay: "-4s",
    duration: "25s",
    motion: "tilt",
  },
  {
    kind: "star",
    scheme: "venom",
    left: "82%",
    top: "36%",
    size: 30,
    rotate: 10,
    opacity: 1,
    delay: "-1.2s",
    duration: "13s",
    motion: "pulse",
    spin: true,
  },
  {
    kind: "vinyl",
    scheme: "ghost",
    left: "48%",
    top: "68%",
    size: 130,
    rotate: 0,
    opacity: 0.95,
    delay: "-15s",
    duration: "28s",
    spin: true,
  },
  {
    kind: "checker",
    scheme: "riot",
    left: "62%",
    top: "60%",
    size: 52,
    rotate: -12,
    opacity: 1,
    delay: "-11s",
    duration: "20s",
  },
  {
    kind: "skull",
    scheme: "ghost",
    left: "8%",
    top: "52%",
    size: 76,
    rotate: -8,
    opacity: 0.95,
    delay: "-7s",
    duration: "23s",
    motion: "tilt",
  },
  {
    kind: "cross",
    scheme: "hazard",
    left: "92%",
    top: "82%",
    size: 46,
    rotate: 12,
    opacity: 0.95,
    delay: "-10s",
    duration: "21s",
    spin: true,
  },
  {
    kind: "cassette",
    scheme: "venom",
    left: "88%",
    top: "6%",
    size: 56,
    rotate: 14,
    opacity: 0.95,
    delay: "-17s",
    duration: "24s",
    motion: "tilt",
  },
  {
    kind: "star",
    scheme: "riot",
    left: "36%",
    top: "46%",
    size: 78,
    rotate: -14,
    opacity: 0.95,
    delay: "-13s",
    duration: "22s",
    spin: true,
  },
  {
    kind: "guitarClassic",
    scheme: "vandal",
    left: "6%",
    top: "90%",
    size: 70,
    rotate: 10,
    opacity: 0.95,
    delay: "-18s",
    duration: "20s",
    motion: "tilt",
  },
];

const POP_PUNK_STRIPE = {
  className: "pointer-events-none absolute inset-x-0 top-0 z-0 h-2",
  backgroundImage: `linear-gradient(90deg, ${POP_PUNK_COLORS.pink} 0 33.3%, ${POP_PUNK_COLORS.yellow} 33.3% 66.6%, ${POP_PUNK_COLORS.red} 66.6% 100%)`,
};

export const POP_PUNK_VISUALS: PopPunkVisuals = {
  symbols: POP_PUNK_SYMBOLS,
  preview: {
    backdrop: () =>
      [
        `radial-gradient(90% 95% at 6% 0%, ${POP_PUNK_COLORS.pink}66, transparent 62%)`,
        `radial-gradient(85% 90% at 96% 6%, ${POP_PUNK_COLORS.yellow}4d, transparent 62%)`,
        `radial-gradient(90% 85% at 52% 110%, ${POP_PUNK_COLORS.red}4d, transparent 65%)`,
      ].join(", "),
    stripe: POP_PUNK_STRIPE,
    texture: {
      className: "theme-preview-cracks",
      color: () => POP_PUNK_COLORS.pink,
    },
    card: {
      texture: {
        className: "theme-profile-cracks",
        color: () => POP_PUNK_COLORS.pink,
      },
      boxShadow: `0 0 0 2px ${POP_PUNK_COLORS.pink}`,
    },
    symbols: [
      {
        kind: "bolt",
        scheme: "riot",
        className: "pointer-events-none absolute -top-5 -left-5 size-24",
      },
      {
        kind: "cassette",
        scheme: "scream",
        className: "pointer-events-none absolute -bottom-4 left-2 size-20",
      },
      {
        kind: "mic",
        scheme: "vandal",
        className: "pointer-events-none absolute top-2 right-14 size-9",
      },
      {
        kind: "star",
        scheme: "acid",
        className: "pointer-events-none absolute bottom-2 left-24 size-7",
      },
      {
        kind: "cross",
        scheme: "blood",
        className: "pointer-events-none absolute top-2 left-20 size-8",
      },
      {
        kind: "skull",
        scheme: "ghost",
        className: "pointer-events-none absolute top-1 right-24 size-8",
      },
    ],
  },
  profile: {
    stripe: true,
    symbols: [
      {
        kind: "skull",
        scheme: "ghost",
        className:
          "pointer-events-none absolute -top-6 -right-12 size-32 -rotate-12",
      },
      {
        kind: "bolt",
        scheme: "riot",
        className:
          "pointer-events-none absolute -top-4 -left-4 size-20 -rotate-12",
      },
    ],
  },
};
