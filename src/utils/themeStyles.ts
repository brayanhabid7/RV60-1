import { ReadingTheme } from '../types/bible';

export interface ThemeColors {
  id: ReadingTheme;
  name: string;
  bg: string;
  surface: string;
  surfaceHover: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  verseNumColor: string;
  highlightBg: string;
  drawerBg: string;
}

export const THEME_CONFIGS: Record<ReadingTheme, ThemeColors> = {
  light: {
    id: 'light',
    name: 'Claro',
    bg: 'bg-white',
    surface: 'bg-slate-50',
    surfaceHover: 'hover:bg-slate-100',
    border: 'border-slate-200',
    text: 'text-slate-900',
    textMuted: 'text-slate-500',
    accent: 'bg-blue-600',
    accentText: 'text-blue-600',
    verseNumColor: 'text-blue-600/80',
    highlightBg: 'bg-amber-100 text-amber-950',
    drawerBg: 'bg-white',
  },
  sepia: {
    id: 'sepia',
    name: 'Sepia',
    bg: 'bg-[#FAF6EE]',
    surface: 'bg-[#F2ECE0]',
    surfaceHover: 'hover:bg-[#E8DFD0]',
    border: 'border-[#E3D9C6]',
    text: 'text-[#2D261E]',
    textMuted: 'text-[#7A6E5F]',
    accent: 'bg-[#8F4E24]',
    accentText: 'text-[#8F4E24]',
    verseNumColor: 'text-[#A05C2C]',
    highlightBg: 'bg-[#FFE8B2] text-[#4A3206]',
    drawerBg: 'bg-[#FAF6EE]',
  },
  dark: {
    id: 'dark',
    name: 'Oscuro',
    bg: 'bg-[#0F172A]',
    surface: 'bg-[#1E293B]',
    surfaceHover: 'hover:bg-[#334155]',
    border: 'border-slate-800',
    text: 'text-slate-100',
    textMuted: 'text-slate-400',
    accent: 'bg-blue-500',
    accentText: 'text-blue-400',
    verseNumColor: 'text-blue-400',
    highlightBg: 'bg-amber-500/25 text-amber-200',
    drawerBg: 'bg-[#0F172A]',
  },
  oled: {
    id: 'oled',
    name: 'Noche OLED',
    bg: 'bg-black',
    surface: 'bg-[#121212]',
    surfaceHover: 'hover:bg-[#1E1E1E]',
    border: 'border-[#27272A]',
    text: 'text-zinc-100',
    textMuted: 'text-zinc-500',
    accent: 'bg-sky-500',
    accentText: 'text-sky-400',
    verseNumColor: 'text-sky-400',
    highlightBg: 'bg-amber-500/20 text-amber-200',
    drawerBg: 'bg-black',
  },
};
