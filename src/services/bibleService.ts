import { BookData, BookMeta, SearchResult, SearchScope, Testament } from '../types/bible';
import { STATIC_BOOKS_META } from '../data/booksMeta';
import {
  getBookOffline,
  saveBookOffline,
  getFullBibleOffline,
  saveFullBibleOffline,
  ensureFullOfflineBible,
  getOfflineBooksCount,
} from './offlineStorage';

// In-memory cache
let booksMetaCache: BookMeta[] = STATIC_BOOKS_META;
const loadedBooksCache = new Map<string, BookData>();
let fullBibleCache: Record<string, BookData> | null = null;
let isFullBibleLoading = false;

// Normalize accents and lower-case for robust Spanish text search
export function normalizeSearchTerm(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Fetch list of all 66 books with metadata
 * Always available synchronously from static data, with optional network refresh
 */
export async function getBooksMeta(): Promise<BookMeta[]> {
  if (booksMetaCache && booksMetaCache.length === 66) return booksMetaCache;

  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/books-meta.json`);
    if (res.ok) {
      const data: BookMeta[] = await res.json();
      booksMetaCache = data;
      return data;
    }
  } catch {
    // Network offline: static fallback is already loaded
  }

  booksMetaCache = STATIC_BOOKS_META;
  return STATIC_BOOKS_META;
}

/**
 * Fetch a single book's content (chapters and verses)
 * Checks: 1. Memory -> 2. IndexedDB -> 3. Network -> 4. Full Bible Offline fallback
 */
export async function getBook(bookId: string): Promise<BookData> {
  // 1. Check in-memory cache
  const cached = loadedBooksCache.get(bookId);
  if (cached) return cached;

  // 2. Check IndexedDB offline storage
  try {
    const offlineBook = await getBookOffline(bookId);
    if (offlineBook) {
      loadedBooksCache.set(bookId, offlineBook);
      return offlineBook;
    }
  } catch (err) {
    console.warn('IndexedDB check failed:', err);
  }

  // 3. Fetch from network
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/books/${bookId}.json`);
    if (res.ok) {
      const data: BookData = await res.json();
      loadedBooksCache.set(bookId, data);
      // Save in background to IndexedDB
      saveBookOffline(data).catch(() => {});
      return data;
    }
  } catch (netErr) {
    console.log(`Network fetch failed for book ${bookId}, checking full offline bible...`, netErr);
  }

  // 4. Fallback: check full offline bible
  try {
    const full = await getFullBibleOffline();
    if (full && full[bookId]) {
      const bookData = full[bookId];
      loadedBooksCache.set(bookId, bookData);
      return bookData;
    }
  } catch {
    // ignore
  }

  throw new Error(`No se pudo cargar el libro ${bookId} ni desde la red ni desde la memoria offline.`);
}

/**
 * Lazily load full Bible for fast global searching
 * Checks: 1. Memory -> 2. IndexedDB -> 3. Network
 */
export async function loadFullBible(): Promise<Record<string, BookData>> {
  if (fullBibleCache) return fullBibleCache;
  if (isFullBibleLoading) {
    while (isFullBibleLoading) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (fullBibleCache) return fullBibleCache;
  }

  isFullBibleLoading = true;
  try {
    // Check IndexedDB first
    const offlineFull = await getFullBibleOffline();
    if (offlineFull) {
      fullBibleCache = offlineFull;
      Object.keys(offlineFull).forEach((id) => {
        loadedBooksCache.set(id, offlineFull[id]);
      });
      return offlineFull;
    }

    // Otherwise fetch network
    const res = await fetch(`${import.meta.env.BASE_URL}data/bible-full.json`);
    if (res.ok) {
      const data = await res.json();
      fullBibleCache = data;
      Object.keys(data).forEach((id) => {
        loadedBooksCache.set(id, data[id]);
      });
      // Save to IndexedDB
      saveFullBibleOffline(data).catch(() => {});
      return data;
    }

    throw new Error('No se pudo cargar el texto completo de la Biblia.');
  } finally {
    isFullBibleLoading = false;
  }
}

/**
 * Background auto-download to guarantee 100% offline availability
 */
export async function autoPreloadOfflineBible(
  onProgress?: (stored: number, total: number) => void
): Promise<number> {
  return ensureFullOfflineBible(onProgress);
}

export { getOfflineBooksCount };

/**
 * Advanced keyword search with testament/book filters
 */
export async function searchBible(
  query: string,
  scope: SearchScope = 'ALL',
  currentBookId?: string,
  limit: number = 80
): Promise<{ results: SearchResult[]; totalCount: number }> {
  const cleanQuery = query.trim();
  if (!cleanQuery || cleanQuery.length < 2) {
    return { results: [], totalCount: 0 };
  }

  const normalizedQuery = normalizeSearchTerm(cleanQuery);
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);

  const full = await loadFullBible();
  const metaList = await getBooksMeta();

  const results: SearchResult[] = [];
  let totalCount = 0;

  for (const meta of metaList) {
    // Scope filters
    if (scope === 'AT' && meta.testament !== 'AT') continue;
    if (scope === 'NT' && meta.testament !== 'NT') continue;
    if (scope === 'CURRENT' && currentBookId && meta.id !== currentBookId) continue;

    const book = full[meta.id];
    if (!book || !book.chapters) continue;

    const chapterKeys = Object.keys(book.chapters).map((n) => parseInt(n)).sort((a, b) => a - b);

    for (const cNum of chapterKeys) {
      const verses = book.chapters[cNum] || [];
      for (const v of verses) {
        const normVerse = normalizeSearchTerm(v.text);

        // Check if all terms match
        const matches = terms.every((t) => normVerse.includes(t));
        if (matches) {
          totalCount++;
          if (results.length < limit) {
            results.push({
              bookId: meta.id,
              bookName: meta.name,
              testament: meta.testament,
              chapter: cNum,
              verse: v.verse,
              text: v.text,
            });
          }
        }
      }
    }
  }

  return { results, totalCount };
}

/**
 * Determine adjacent chapters (Prev / Next) across book borders
 */
export function getAdjacentChapters(
  books: BookMeta[],
  currentBookId: string,
  currentChapter: number
): {
  prev: { bookId: string; bookName: string; chapter: number } | null;
  next: { bookId: string; bookName: string; chapter: number } | null;
} {
  const currentIdx = books.findIndex((b) => b.id === currentBookId);
  if (currentIdx === -1) return { prev: null, next: null };

  const currentBook = books[currentIdx];

  // Previous chapter calculation
  let prev = null;
  if (currentChapter > 1) {
    prev = {
      bookId: currentBook.id,
      bookName: currentBook.name,
      chapter: currentChapter - 1,
    };
  } else if (currentIdx > 0) {
    const prevBook = books[currentIdx - 1];
    prev = {
      bookId: prevBook.id,
      bookName: prevBook.name,
      chapter: prevBook.totalChapters,
    };
  }

  // Next chapter calculation
  let next = null;
  if (currentChapter < currentBook.totalChapters) {
    next = {
      bookId: currentBook.id,
      bookName: currentBook.name,
      chapter: currentChapter + 1,
    };
  } else if (currentIdx < books.length - 1) {
    const nextBook = books[currentIdx + 1];
    next = {
      bookId: nextBook.id,
      bookName: nextBook.name,
      chapter: 1,
    };
  }

  return { prev, next };
}
