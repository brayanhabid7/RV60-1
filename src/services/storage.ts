import { FavoriteVerse, ReadingHistoryItem, ReadingSettings } from '../types/bible';

const STORAGE_KEYS = {
  FAVORITES: 'rvr60_favorites_v1',
  HISTORY: 'rvr60_history_v1',
  SETTINGS: 'rvr60_settings_v1',
  LOCATION: 'rvr60_location_v1',
};

const DEFAULT_SETTINGS: ReadingSettings = {
  theme: 'light',
  fontSize: 18,
  lineHeight: 'relaxed',
  showVerseNumbers: true,
  rotationMode: 'auto',
};

// Event listeners for real-time reactivity
type StorageListener = () => void;
const listeners: Set<StorageListener> = new Set();

export function subscribeStorage(callback: StorageListener): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error('Storage listener error:', e);
    }
  });
}

// Favorites
export function getFavorites(): FavoriteVerse[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITES);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading favorites:', err);
    return [];
  }
}

export function isFavorite(bookId: string, chapter: number, verse: number): boolean {
  const id = `${bookId}_${chapter}_${verse}`;
  const list = getFavorites();
  return list.some((f) => f.id === id);
}

export function toggleFavorite(
  bookId: string,
  bookName: string,
  chapter: number,
  verse: number,
  text: string,
  note?: string
): boolean {
  const id = `${bookId}_${chapter}_${verse}`;
  const list = getFavorites();
  const index = list.findIndex((f) => f.id === id);
  let isNowFavorite = false;

  if (index >= 0) {
    list.splice(index, 1);
    isNowFavorite = false;
  } else {
    list.unshift({
      id,
      bookId,
      bookName,
      chapter,
      verse,
      text,
      savedAt: Date.now(),
      note,
    });
    isNowFavorite = true;
  }

  try {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(list));
    notifyListeners();
  } catch (err) {
    console.error('Error saving favorites:', err);
  }

  return isNowFavorite;
}

export function removeFavorite(id: string): void {
  const list = getFavorites().filter((f) => f.id !== id);
  try {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(list));
    notifyListeners();
  } catch (err) {
    console.error('Error removing favorite:', err);
  }
}

// Reading History
export function getReadingHistory(): ReadingHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading history:', err);
    return [];
  }
}

export function recordReadingHistory(bookId: string, bookName: string, chapter: number): void {
  try {
    let list = getReadingHistory();
    // remove existing occurrence of same book & chapter so it bubbles to top
    list = list.filter((item) => !(item.bookId === bookId && item.chapter === chapter));
    list.unshift({
      bookId,
      bookName,
      chapter,
      visitedAt: Date.now(),
    });
    // keep max 40 entries
    if (list.length > 40) {
      list = list.slice(0, 40);
    }
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(list));
    notifyListeners();
  } catch (err) {
    console.error('Error saving history:', err);
  }
}

export function clearReadingHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
    notifyListeners();
  } catch (err) {
    console.error('Error clearing history:', err);
  }
}

// Settings
export function getReadingSettings(): ReadingSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveReadingSettings(partial: Partial<ReadingSettings>): ReadingSettings {
  const current = getReadingSettings();
  const updated = { ...current, ...partial };
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    notifyListeners();
  } catch (err) {
    console.error('Error saving settings:', err);
  }
  return updated;
}

// Last Location
export function getLastLocation(): { bookId: string; chapter: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCATION);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.bookId && parsed.chapter) return parsed;
    }
  } catch {
    // fallback
  }
  return { bookId: 'JUA', chapter: 1 }; // Default: Juan 1
}

export function saveLastLocation(bookId: string, chapter: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify({ bookId, chapter }));
  } catch (err) {
    console.error('Error saving location:', err);
  }
}

// Export / Import JSON Backup
export interface BibleBackupData {
  version: string;
  app: string;
  exportedAt: string;
  favorites: FavoriteVerse[];
  history: ReadingHistoryItem[];
  settings: ReadingSettings;
}

export function exportBackupJSON(): string {
  const backup: BibleBackupData = {
    version: '1.0',
    app: 'Santa Biblia RVR1960',
    exportedAt: new Date().toISOString(),
    favorites: getFavorites(),
    history: getReadingHistory(),
    settings: getReadingSettings(),
  };
  return JSON.stringify(backup, null, 2);
}

export function downloadBackupFile(): void {
  const data = exportBackupJSON();
  const dateStr = new Date().toISOString().split('T')[0];
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `biblia_rvr1960_respaldo_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importBackupJSON(jsonStr: string): {
  success: boolean;
  favoritesCount: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonStr);

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, favoritesCount: 0, error: 'Formato de archivo inválido.' };
    }

    // Support both direct array of favorites or full backup object
    let newFavorites: FavoriteVerse[] = [];
    if (Array.isArray(parsed)) {
      newFavorites = parsed;
    } else if (Array.isArray(parsed.favorites)) {
      newFavorites = parsed.favorites;
    } else {
      return {
        success: false,
        favoritesCount: 0,
        error: 'No se encontraron versículos favoritos en el archivo JSON.',
      };
    }

    // Validate favorite items
    const validFavorites = newFavorites.filter(
      (item) => item && item.bookId && item.chapter && item.verse && item.text
    );

    // Merge with current favorites avoiding duplicates
    const currentFavs = getFavorites();
    const existingIds = new Set(currentFavs.map((f) => f.id));
    const merged = [...currentFavs];

    let addedCount = 0;
    for (const fav of validFavorites) {
      const id = fav.id || `${fav.bookId}_${fav.chapter}_${fav.verse}`;
      if (!existingIds.has(id)) {
        merged.push({
          ...fav,
          id,
          savedAt: fav.savedAt || Date.now(),
        });
        existingIds.add(id);
        addedCount++;
      }
    }

    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(merged));

    // Restore settings and history if available
    if (parsed.settings && typeof parsed.settings === 'object') {
      saveReadingSettings(parsed.settings);
    }

    notifyListeners();

    return {
      success: true,
      favoritesCount: addedCount,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al procesar el archivo JSON.';
    return { success: false, favoritesCount: 0, error: msg };
  }
}
