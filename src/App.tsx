import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BookData, BookMeta, ReadingSettings } from './types/bible';
import {
  getBooksMeta,
  getBook,
  getAdjacentChapters,
  autoPreloadOfflineBible,
  getOfflineBooksCount,
} from './services/bibleService';
import {
  getFavorites,
  getReadingHistory,
  getReadingSettings,
  saveReadingSettings,
  getLastLocation,
  saveLastLocation,
  recordReadingHistory,
  removeFavorite,
  subscribeStorage,
} from './services/storage';
import { useDeviceOrientation } from './hooks/useDeviceOrientation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Header } from './components/Header';
import { SidebarDrawer, DrawerTab } from './components/SidebarDrawer';
import { BibleReader } from './components/BibleReader';
import { SearchModal } from './components/SearchModal';
import { InstallApkModal } from './components/InstallApkModal';
import { THEME_CONFIGS } from './utils/themeStyles';

export default function App() {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [currentBookId, setCurrentBookId] = useState<string>('JUA');
  const [currentChapter, setCurrentChapter] = useState<number>(1);
  const [currentBookData, setCurrentBookData] = useState<BookData | null>(null);
  const [targetVerse, setTargetVerse] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Drawer & Modals state
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('books');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [installApkOpen, setInstallApkOpen] = useState<boolean>(false);

  // Offline availability & connection state
  const isOnline = useOnlineStatus();
  const [offlineCount, setOfflineCount] = useState<number>(0);
  const [offlineDownloading, setOfflineDownloading] = useState<boolean>(false);

  // Persistence reactive states
  const [favorites, setFavorites] = useState(getFavorites);
  const [history, setHistory] = useState(getReadingHistory);
  const [settings, setSettings] = useState<ReadingSettings>(getReadingSettings);

  // Device orientation & rotation mode hook
  const { effectiveOrientation } = useDeviceOrientation(settings.rotationMode);

  // Subscribe to storage changes
  useEffect(() => {
    const unsub = subscribeStorage(() => {
      setFavorites(getFavorites());
      setHistory(getReadingHistory());
      setSettings(getReadingSettings());
    });
    return unsub;
  }, []);

  // Sync theme changes with body element classes
  useEffect(() => {
    const themeConfig = THEME_CONFIGS[settings.theme];
    document.body.className = `${themeConfig.bg} ${themeConfig.text} min-h-screen transition-colors duration-200`;
  }, [settings.theme]);

  // Initial load: Books meta & last visited location
  useEffect(() => {
    async function init() {
      try {
        const meta = await getBooksMeta();
        setBooks(meta);

        const last = getLastLocation();
        const validBook = meta.find((b) => b.id === last.bookId) || meta[0];
        const validChapter = Math.min(
          Math.max(1, last.chapter || 1),
          validBook.totalChapters
        );

        setCurrentBookId(validBook.id);
        setCurrentChapter(validChapter);

        const bookContent = await getBook(validBook.id);
        setCurrentBookData(bookContent);
        recordReadingHistory(validBook.id, validBook.name, validChapter);
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Background offline preloading into IndexedDB
  useEffect(() => {
    getOfflineBooksCount().then((cnt) => {
      setOfflineCount(cnt);
    });

    setOfflineDownloading(true);
    autoPreloadOfflineBible((stored) => {
      setOfflineCount(stored);
    })
      .then((finalCount) => {
        setOfflineCount(finalCount);
      })
      .catch((err) => {
        console.log('Offline preloading background:', err);
      })
      .finally(() => {
        setOfflineDownloading(false);
      });
  }, []);

  const handleForcePreloadOffline = async () => {
    setOfflineDownloading(true);
    try {
      const finalCount = await autoPreloadOfflineBible((stored) => {
        setOfflineCount(stored);
      });
      setOfflineCount(finalCount);
    } finally {
      setOfflineDownloading(false);
    }
  };

  // Load book content when currentBookId changes
  const loadBookContent = useCallback(async (bookId: string, chapter: number) => {
    try {
      const data = await getBook(bookId);
      setCurrentBookData(data);
      saveLastLocation(bookId, chapter);
      recordReadingHistory(bookId, data.name, chapter);
    } catch (err) {
      console.error('Failed to load book data:', err);
    }
  }, []);

  // Handle navigation to a new chapter/book
  const handleNavigateChapter = useCallback(
    (bookId: string, chapter: number, verse?: number) => {
      setCurrentBookId(bookId);
      setCurrentChapter(chapter);
      if (verse) {
        setTargetVerse(verse);
      } else {
        setTargetVerse(null);
      }

      const bookMeta = books.find((b) => b.id === bookId);
      if (bookMeta) {
        saveLastLocation(bookId, chapter);
        recordReadingHistory(bookId, bookMeta.name, chapter);
      }

      loadBookContent(bookId, chapter);
    },
    [books, loadBookContent]
  );

  // Update reading settings
  const handleUpdateSettings = (partial: Partial<ReadingSettings>) => {
    const updated = saveReadingSettings(partial);
    setSettings(updated);
  };

  // Keyboard shortcut for search (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const currentBookMeta = useMemo(() => {
    return books.find((b) => b.id === currentBookId) || null;
  }, [books, currentBookId]);

  // Document title sync
  useEffect(() => {
    if (currentBookMeta) {
      document.title = `${currentBookMeta.name} ${currentChapter} — Santa Biblia RVR1960`;
    }
  }, [currentBookMeta, currentChapter]);

  // Adjacent chapters (previous and next)
  const adjacent = useMemo(() => {
    if (!books.length || !currentBookId) {
      return { prev: null, next: null };
    }
    return getAdjacentChapters(books, currentBookId, currentChapter);
  }, [books, currentBookId, currentChapter]);

  const themeConfig = THEME_CONFIGS[settings.theme];

  return (
    <div className={`min-h-screen flex flex-col ${themeConfig.bg} ${themeConfig.text} transition-colors`}>
      {/* Offline Status Bar when disconnected */}
      {!isOnline && (
        <aside
          aria-label="Aviso de modo sin conexión"
          className="bg-amber-600 text-white text-xs font-semibold py-1.5 px-3 text-center flex items-center justify-center gap-2 shadow-xs z-20 shrink-0"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span>Modo sin conexión activo — Los 66 libros de la Biblia están 100% disponibles.</span>
        </aside>
      )}

      {/* Top Application Bar */}
      <Header
        currentBook={currentBookMeta}
        currentChapter={currentChapter}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenDrawer={(tab = 'books') => {
          setDrawerTab(tab);
          setDrawerOpen(true);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onSelectChapter={(cNum) => handleNavigateChapter(currentBookId, cNum)}
        onOpenInstallApk={() => setInstallApkOpen(true)}
        favoritesCount={favorites.length}
      />

      {/* Main Bible Reader Canvas */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center opacity-60">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-medium">Cargando Santa Biblia Reina-Valera 1960...</p>
        </div>
      ) : (
        <BibleReader
          book={currentBookData}
          bookMeta={currentBookMeta}
          chapter={currentChapter}
          allBooks={books}
          settings={settings}
          effectiveOrientation={effectiveOrientation}
          onNavigateChapter={handleNavigateChapter}
          targetVerse={targetVerse}
          onClearTargetVerse={() => setTargetVerse(null)}
          adjacent={adjacent}
        />
      )}

      {/* Slide-out Lateral Menu (Drawer) */}
      <SidebarDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeTab={drawerTab}
        onChangeTab={setDrawerTab}
        books={books}
        currentBookId={currentBookId}
        currentChapter={currentChapter}
        onSelectBookChapter={handleNavigateChapter}
        favorites={favorites}
        onRemoveFavorite={removeFavorite}
        history={history}
        settings={settings}
        onOpenInstallApk={() => setInstallApkOpen(true)}
        offlineCount={offlineCount}
        offlineDownloading={offlineDownloading}
        onPreloadOffline={handleForcePreloadOffline}
        isOnline={isOnline}
      />

      {/* Advanced Keyword Search Modal */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        currentBook={currentBookMeta}
        onSelectResult={(bId, chap, vNum) => {
          handleNavigateChapter(bId, chap, vNum);
        }}
        settings={settings}
      />

      {/* Install APK & Mobile Modal */}
      <InstallApkModal
        isOpen={installApkOpen}
        onClose={() => setInstallApkOpen(false)}
        settings={settings}
      />
    </div>
  );
}
