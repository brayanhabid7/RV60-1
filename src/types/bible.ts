export type Testament = 'AT' | 'NT';

export type BookCategory =
  | 'Pentateuco'
  | 'Históricos'
  | 'Poéticos'
  | 'Profetas Mayores'
  | 'Profetas Menores'
  | 'Evangelios'
  | 'Histórico'
  | 'Epístolas Paulinas'
  | 'Epístolas Generales'
  | 'Profético';

export interface BookMeta {
  id: string;
  order: number;
  name: string;
  rawKey: string;
  testament: Testament;
  category: BookCategory;
  abbr: string;
  totalChapters: number;
}

export interface Verse {
  verse: number;
  text: string;
}

export interface BookData extends BookMeta {
  chapters: Record<number, Verse[]>;
}

export interface FavoriteVerse {
  id: string; // bookId_chapter_verse
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  savedAt: number;
  note?: string;
}

export interface ReadingHistoryItem {
  bookId: string;
  bookName: string;
  chapter: number;
  visitedAt: number;
}

export type ReadingTheme = 'light' | 'sepia' | 'dark' | 'oled';
export type LineHeightOption = 'normal' | 'relaxed' | 'loose';
export type RotationMode = 'auto' | 'landscape' | 'portrait';

export interface ReadingSettings {
  theme: ReadingTheme;
  fontSize: number; // in pixels, e.g. 18
  lineHeight: LineHeightOption;
  showVerseNumbers: boolean;
  rotationMode: RotationMode;
}

export interface SearchResult {
  bookId: string;
  bookName: string;
  testament: Testament;
  chapter: number;
  verse: number;
  text: string;
}

export type SearchScope = 'ALL' | 'AT' | 'NT' | 'CURRENT';
