// Tokens from the redesign spec, section 2.
export type Scheme = "light" | "dark";

export const COLORS = {
  light: {
    bg: "#FFFAF3",
    surface: "#FFFFFF",
    surfaceMuted: "#FDF1E0",
    border: "#EEE2CF",
    foreground: "#1C1A14",
    muted: "#615945",
    brandSoft: "#FFF1DC",
    brandText: "#87561C",
  },
  dark: {
    bg: "#14120C",
    surface: "#1E1B13",
    surfaceMuted: "#29251A",
    border: "#3A3424",
    foreground: "#F7F1E1",
    muted: "#BDB39A",
    brandSoft: "#3A2C1A",
    brandText: "#FCC988",
  },
} as const;

export const BRAND = "#FCC988";
export const BRAND_STRONG = "#E9AE6A";
export const ON_BRAND = "#1C1A14";
