// react-admin ColorButtons의 팔레트(MUI colors의 900·700·500·300·100)다(G18).
// 글자색·형광펜은 본문 HTML에 저장되고 Astryx 토큰이 없는 web·모바일도 보이므로 고정 색을 쓴다.
export const paletteHues = ["gray", "red", "orange", "yellow", "green", "blue", "purple"] as const;
export const paletteShades = [900, 700, 500, 300, 100] as const;

export type PaletteHue = (typeof paletteHues)[number];
export type PaletteShade = (typeof paletteShades)[number];

export const palette: Record<PaletteHue, Record<PaletteShade, string>> = {
  gray: { 900: "#212121", 700: "#616161", 500: "#9e9e9e", 300: "#e0e0e0", 100: "#f5f5f5" },
  red: { 900: "#b71c1c", 700: "#d32f2f", 500: "#f44336", 300: "#e57373", 100: "#ffcdd2" },
  orange: { 900: "#e65100", 700: "#f57c00", 500: "#ff9800", 300: "#ffb74d", 100: "#ffe0b2" },
  yellow: { 900: "#f57f17", 700: "#fbc02d", 500: "#ffeb3b", 300: "#fff176", 100: "#fff9c4" },
  green: { 900: "#1b5e20", 700: "#388e3c", 500: "#4caf50", 300: "#81c784", 100: "#c8e6c9" },
  blue: { 900: "#0d47a1", 700: "#1976d2", 500: "#2196f3", 300: "#64b5f6", 100: "#bbdefb" },
  purple: { 900: "#4a148c", 700: "#7b1fa2", 500: "#9c27b0", 300: "#ba68c8", 100: "#e1bee7" },
};
