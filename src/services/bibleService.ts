import { BookData, BookMeta, SearchResult, SearchScope, Testament } from '../types/bible';

// In-memory cache
let booksMetaCache: BookMeta[] | null = null;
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
 */
export async function getBooksMeta(): Promise<BookMeta[]> {
  if (booksMetaCache) return booksMetaCache;

  try {
    const res = await fetch('/data/books-meta.json');
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data: BookMeta[] = await res.json();
    booksMetaCache = data;
    return data;
  } catch (err) {
    console.error('Failed to load books metadata:', err);
    throw err;
  }
}

/**
 * Fetch a single book's content (chapters and verses)
 */
export async function getBook(bookId: string): Promise<BookData> {
  const cached = loadedBooksCache.get(bookId);
  if (cached) return cached;

  try {
    const res = await fetch(`/data/books/${bookId}.json`);
    if (!res.ok) throw new Error(`HTTP error ${res.status} for book ${bookId}`);
    const data: BookData = await res.json();
    loadedBooksCache.set(bookId, data);
    return data;
  } catch (err) {
    console.error(`Failed to load book ${bookId}:`, err);
    throw err;
  }
}

/**
 * Lazily load full Bible for fast global searching
 */
export async function loadFullBible(): Promise<Record<string, BookData>> {
  if (fullBibleCache) return fullBibleCache;
  if (isFullBibleLoading) {
    // Wait until resolved
    while (isFullBibleLoading) {
      await new Promise((r) => setTimeout(r, 100));
    }
    if (fullBibleCache) return fullBibleCache;
  }

  isFullBibleLoading = true;
  try {
    const res = await fetch('/data/bible-full.json');
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    fullBibleCache = data;
    // Populate individual cache too
    Object.keys(data).forEach((id) => {
      loadedBooksCache.set(id, data[id]);
    });
    return data;
  } finally {
    isFullBibleLoading = false;
  }
}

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
  const metaMap = new Map(metaList.map((m) => [m.id, m]));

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
