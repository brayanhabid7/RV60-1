import { BookData } from '../types/bible';
import { STATIC_BOOKS_META } from '../data/booksMeta';

const DB_NAME = 'SantaBibliaOfflineDB';
const DB_VERSION = 1;
const BOOKS_STORE = 'books';
const FULL_STORE = 'full_bible';

let dbInstance: IDBDatabase | null = null;

export function getIndexedDB(): Promise<IDBDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no está soportado en este entorno.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(BOOKS_STORE)) {
        db.createObjectStore(BOOKS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(FULL_STORE)) {
        db.createObjectStore(FULL_STORE);
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

export async function saveBookOffline(book: BookData): Promise<void> {
  try {
    const db = await getIndexedDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(BOOKS_STORE, 'readwrite');
      const store = tx.objectStore(BOOKS_STORE);
      const req = store.put(book);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to save book to IndexedDB:', err);
  }
}

export async function getBookOffline(bookId: string): Promise<BookData | null> {
  try {
    const db = await getIndexedDB();
    return new Promise((resolve) => {
      const tx = db.transaction(BOOKS_STORE, 'readonly');
      const store = tx.objectStore(BOOKS_STORE);
      const req = store.get(bookId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveFullBibleOffline(fullData: Record<string, BookData>): Promise<void> {
  try {
    const db = await getIndexedDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([BOOKS_STORE, FULL_STORE], 'readwrite');
      const fullStore = tx.objectStore(FULL_STORE);
      const booksStore = tx.objectStore(BOOKS_STORE);

      fullStore.put(fullData, 'complete');

      // Also populate each book in books store
      Object.values(fullData).forEach((book) => {
        booksStore.put(book);
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Failed to save full bible to IndexedDB:', err);
  }
}

export async function getFullBibleOffline(): Promise<Record<string, BookData> | null> {
  try {
    const db = await getIndexedDB();
    return new Promise((resolve) => {
      const tx = db.transaction(FULL_STORE, 'readonly');
      const store = tx.objectStore(FULL_STORE);
      const req = store.get('complete');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function getOfflineBooksCount(): Promise<number> {
  try {
    const db = await getIndexedDB();
    return new Promise((resolve) => {
      const tx = db.transaction(BOOKS_STORE, 'readonly');
      const store = tx.objectStore(BOOKS_STORE);
      const req = store.count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/**
 * Pre-cache all 66 books and full Bible for 100% offline access
 */
export async function ensureFullOfflineBible(
  onProgress?: (stored: number, total: number) => void
): Promise<number> {
  const total = STATIC_BOOKS_META.length; // 66

  // 1. Check if already complete
  const existingCount = await getOfflineBooksCount();
  if (existingCount >= total) {
    if (onProgress) onProgress(total, total);
    return total;
  }

  // 2. Fetch full bible json if available
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/bible-full.json`);
    if (res.ok) {
      const fullData = await res.json();
      await saveFullBibleOffline(fullData);
      if (onProgress) onProgress(total, total);
      return total;
    }
  } catch (err) {
    console.log('Online fetch failed or network offline, checking individual files...', err);
  }

  // 3. Fallback: try individual book endpoints
  let stored = existingCount;
  for (const meta of STATIC_BOOKS_META) {
    const cached = await getBookOffline(meta.id);
    if (!cached) {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}data/books/${meta.id}.json`);
        if (res.ok) {
          const bookData = await res.json();
          await saveBookOffline(bookData);
          stored++;
          if (onProgress) onProgress(stored, total);
        }
      } catch {
        // network offline, continue with whatever is available
      }
    }
  }

  return stored;
}
