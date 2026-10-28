import React, { useState, useMemo } from 'react';
import {
  X,
  Book,
  Bookmark,
  History,
  HardDrive,
  Search,
  Trash2,
  Download,
  Upload,
  ArrowRight,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  BookMeta,
  FavoriteVerse,
  ReadingHistoryItem,
  ReadingSettings,
  Testament,
} from '../types/bible';
import { THEME_CONFIGS } from '../utils/themeStyles';
import { normalizeSearchTerm } from '../services/bibleService';
import {
  downloadBackupFile,
  importBackupJSON,
  clearReadingHistory,
} from '../services/storage';

export type DrawerTab = 'books' | 'favorites' | 'history' | 'backup';

interface SidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  books: BookMeta[];
  currentBookId: string;
  currentChapter: number;
  onSelectBookChapter: (bookId: string, chapter: number) => void;
  favorites: FavoriteVerse[];
  onRemoveFavorite: (id: string) => void;
  history: ReadingHistoryItem[];
  settings: ReadingSettings;
  onOpenInstallApk: () => void;
  offlineCount: number;
  offlineDownloading: boolean;
  onPreloadOffline: () => void;
  isOnline: boolean;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onChangeTab,
  books,
  currentBookId,
  currentChapter,
  onSelectBookChapter,
  favorites,
  onRemoveFavorite,
  history,
  settings,
  onOpenInstallApk,
  offlineCount,
  offlineDownloading,
  onPreloadOffline,
  isOnline,
}) => {
  const [bookFilter, setBookFilter] = useState('');
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | Testament>('ALL');
  const [selectedBookForChapters, setSelectedBookForChapters] = useState<BookMeta | null>(null);

  // Favorites search filter
  const [favSearchQuery, setFavSearchQuery] = useState('');

  // Backup import state
  const [importStatus, setImportStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    message?: string;
  }>({ type: 'idle' });

  const themeConfig = THEME_CONFIGS[settings.theme];

  // Filter books
  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      if (testamentFilter !== 'ALL' && b.testament !== testamentFilter) return false;
      if (!bookFilter.trim()) return true;
      const normQuery = normalizeSearchTerm(bookFilter);
      const normName = normalizeSearchTerm(b.name);
      const normAbbr = normalizeSearchTerm(b.abbr);
      return normName.includes(normQuery) || normAbbr.includes(normQuery);
    });
  }, [books, testamentFilter, bookFilter]);

  // Filter favorites
  const filteredFavorites = useMemo(() => {
    if (!favSearchQuery.trim()) return favorites;
    const query = normalizeSearchTerm(favSearchQuery);
    return favorites.filter((f) => {
      const matchText = normalizeSearchTerm(f.text);
      const matchBook = normalizeSearchTerm(f.bookName);
      const ref = `${f.bookName} ${f.chapter}:${f.verse}`.toLowerCase();
      return matchText.includes(query) || matchBook.includes(query) || ref.includes(query);
    });
  }, [favorites, favSearchQuery]);

  // Handle JSON file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) {
        setImportStatus({ type: 'error', message: 'No se pudo leer el archivo.' });
        return;
      }
      const result = importBackupJSON(content);
      if (result.success) {
        setImportStatus({
          type: 'success',
          message: `Se importaron ${result.favoritesCount} versículos favoritos correctamente.`,
        });
      } else {
        setImportStatus({
          type: 'error',
          message: result.error || 'Error al restaurar archivo.',
        });
      }
    };
    reader.onerror = () => {
      setImportStatus({ type: 'error', message: 'Fallo al abrir archivo local.' });
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div
        className={`relative z-10 w-full max-w-md h-full flex flex-col shadow-2xl transition-transform border-r ${themeConfig.drawerBg} ${themeConfig.border} ${themeConfig.text}`}
      >
        {/* Top Drawer Bar */}
        <div className={`p-4 border-b flex items-center justify-between ${themeConfig.border}`}>
          <div className="flex items-center gap-2">
            <Book className="w-5 h-5 opacity-80" />
            <h2 className="font-bold text-base tracking-tight">Reina-Valera 1960</h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${themeConfig.surfaceHover}`}
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5 opacity-70" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className={`flex border-b text-xs font-semibold ${themeConfig.border}`}>
          <button
            onClick={() => {
              onChangeTab('books');
              setSelectedBookForChapters(null);
            }}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'books'
                ? `border-blue-500 font-bold ${themeConfig.accentText}`
                : `border-transparent opacity-65 hover:opacity-100`
            }`}
          >
            <Book className="w-4 h-4" />
            <span>Libros</span>
          </button>

          <button
            onClick={() => onChangeTab('favorites')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'favorites'
                ? `border-blue-500 font-bold ${themeConfig.accentText}`
                : `border-transparent opacity-65 hover:opacity-100`
            }`}
          >
            <Bookmark className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>Favoritos</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/15 text-amber-600 font-mono">
              {favorites.length}
            </span>
          </button>

          <button
            onClick={() => onChangeTab('history')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'history'
                ? `border-blue-500 font-bold ${themeConfig.accentText}`
                : `border-transparent opacity-65 hover:opacity-100`
            }`}
          >
            <History className="w-4 h-4" />
            <span>Historial</span>
          </button>

          <button
            onClick={() => onChangeTab('backup')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'backup'
                ? `border-blue-500 font-bold ${themeConfig.accentText}`
                : `border-transparent opacity-65 hover:opacity-100`
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>Respaldo</span>
          </button>
        </div>

        {/* Tab 1: Books & Chapters */}
        {activeTab === 'books' && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            {selectedBookForChapters ? (
              // Chapter Selector for chosen book
              <div className="p-4 flex flex-col h-full">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-inherit">
                  <div>
                    <h3 className="font-bold text-lg">{selectedBookForChapters.name}</h3>
                    <div className="text-xs opacity-60">
                      {selectedBookForChapters.testament === 'AT'
                        ? 'Antiguo Testamento'
                        : 'Nuevo Testamento'}{' '}
                      · {selectedBookForChapters.totalChapters} capítulos
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedBookForChapters(null)}
                    className="text-xs px-2.5 py-1.5 rounded-lg border border-inherit font-medium hover:opacity-80"
                  >
                    Volver a libros
                  </button>
                </div>

                <div className="text-xs font-semibold uppercase tracking-wider mb-2 opacity-65">
                  Selecciona un capítulo:
                </div>

                <div className="grid grid-cols-5 gap-2 overflow-y-auto flex-1 pr-1 pb-4">
                  {Array.from(
                    { length: selectedBookForChapters.totalChapters },
                    (_, i) => i + 1
                  ).map((cNum) => (
                    <button
                      key={cNum}
                      onClick={() => {
                        onSelectBookChapter(selectedBookForChapters.id, cNum);
                        onClose();
                      }}
                      className={`h-11 rounded-lg text-sm font-semibold transition-all flex items-center justify-center border ${
                        selectedBookForChapters.id === currentBookId && cNum === currentChapter
                          ? `${themeConfig.accent} text-white border-transparent shadow-sm scale-102`
                          : `border-inherit ${themeConfig.surface} ${themeConfig.surfaceHover}`
                      }`}
                    >
                      {cNum}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              // Book List View
              <div className="p-3 flex flex-col h-full">
                {/* Search book */}
                <div className="relative mb-3">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 opacity-40" />
                  <input
                    type="text"
                    value={bookFilter}
                    onChange={(e) => setBookFilter(e.target.value)}
                    placeholder="Filtrar por nombre (ej. Salmos, Juan)..."
                    className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-inherit bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500`}
                  />
                  {bookFilter && (
                    <button
                      onClick={() => setBookFilter('')}
                      className="absolute right-2.5 top-2.5 text-xs opacity-50 hover:opacity-100"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Filter pills */}
                <div className="flex gap-1.5 mb-3 text-xs">
                  <button
                    onClick={() => setTestamentFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg transition-colors font-medium ${
                      testamentFilter === 'ALL'
                        ? 'bg-blue-600 text-white font-semibold'
                        : `${themeConfig.surface} opacity-75 hover:opacity-100`
                    }`}
                  >
                    Todos (66)
                  </button>
                  <button
                    onClick={() => setTestamentFilter('AT')}
                    className={`px-3 py-1.5 rounded-lg transition-colors font-medium ${
                      testamentFilter === 'AT'
                        ? 'bg-blue-600 text-white font-semibold'
                        : `${themeConfig.surface} opacity-75 hover:opacity-100`
                    }`}
                  >
                    Antiguo (39)
                  </button>
                  <button
                    onClick={() => setTestamentFilter('NT')}
                    className={`px-3 py-1.5 rounded-lg transition-colors font-medium ${
                      testamentFilter === 'NT'
                        ? 'bg-blue-600 text-white font-semibold'
                        : `${themeConfig.surface} opacity-75 hover:opacity-100`
                    }`}
                  >
                    Nuevo (27)
                  </button>
                </div>

                {/* List of Books */}
                <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                  {filteredBooks.map((book) => {
                    const isSelected = book.id === currentBookId;
                    return (
                      <button
                        key={book.id}
                        onClick={() => setSelectedBookForChapters(book)}
                        className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center justify-between transition-colors group ${
                          isSelected
                            ? `${themeConfig.surface} ring-1 ring-blue-500/30 font-semibold`
                            : `${themeConfig.surfaceHover}`
                        }`}
                      >
                        <div>
                          <div className="text-sm font-medium flex items-center gap-2">
                            <span>{book.name}</span>
                            <span className="text-[10px] font-mono opacity-50 uppercase">
                              {book.abbr}
                            </span>
                          </div>
                          <div className="text-[11px] opacity-55">
                            {book.category} · {book.totalChapters}{' '}
                            {book.totalChapters === 1 ? 'capítulo' : 'capítulos'}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                          <span className="text-xs font-mono">{book.totalChapters} caps</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Favorites */}
        {activeTab === 'favorites' && (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col">
            <div className="relative mb-3 shrink-0">
              <Search className="w-4 h-4 absolute left-3 top-2.5 opacity-40" />
              <input
                type="text"
                value={favSearchQuery}
                onChange={(e) => setFavSearchQuery(e.target.value)}
                placeholder="Buscar en favoritos..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-inherit bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {filteredFavorites.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 opacity-60">
                <Bookmark className="w-12 h-12 mb-3 text-amber-500/40" />
                <p className="text-sm font-medium">Aún no tienes versículos favoritos</p>
                <p className="text-xs mt-1 max-w-xs">
                  Haz clic o toca cualquier versículo en el lector para guardarlo en tu base de
                  datos local.
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <div className="flex justify-between items-center text-xs opacity-60 pb-1">
                  <span>{filteredFavorites.length} versículos guardados</span>
                  <button
                    onClick={downloadBackupFile}
                    className="hover:underline flex items-center gap-1 font-medium text-blue-500"
                  >
                    <Download className="w-3 h-3" />
                    <span>Descargar copia</span>
                  </button>
                </div>

                {filteredFavorites.map((fav) => (
                  <div
                    key={fav.id}
                    className={`p-3 rounded-xl border border-inherit ${themeConfig.surface} transition-all`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <button
                        onClick={() => {
                          onSelectBookChapter(fav.bookId, fav.chapter);
                          onClose();
                        }}
                        className="text-xs font-bold text-blue-500 hover:underline flex items-center gap-1 text-left"
                        title="Ir a este capítulo"
                      >
                        <span>
                          {fav.bookName} {fav.chapter}:{fav.verse}
                        </span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </button>

                      <button
                        onClick={() => onRemoveFavorite(fav.id)}
                        className="p-1 rounded opacity-50 hover:opacity-100 hover:text-red-500 transition-colors"
                        title="Eliminar de favoritos"
                        aria-label="Eliminar favorito"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed opacity-85 italic">"{fav.text}"</p>

                    <div className="mt-2 text-[10px] opacity-40 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(fav.savedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: History */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col">
            <div className="flex justify-between items-center pb-2 mb-3 border-b border-inherit">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-60">
                Capítulos recientes
              </span>
              {history.length > 0 && (
                <button
                  onClick={clearReadingHistory}
                  className="text-xs text-red-500 hover:underline font-medium"
                >
                  Limpiar historial
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 opacity-60">
                <History className="w-12 h-12 mb-3 opacity-40" />
                <p className="text-sm font-medium">Historial vacío</p>
                <p className="text-xs mt-1">Los capítulos que leas se registrarán aquí.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {history.map((item, idx) => (
                  <button
                    key={`${item.bookId}_${item.chapter}_${idx}`}
                    onClick={() => {
                      onSelectBookChapter(item.bookId, item.chapter);
                      onClose();
                    }}
                    className={`w-full p-2.5 rounded-lg text-left flex items-center justify-between transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
                  >
                    <div>
                      <div className="text-xs font-semibold">
                        {item.bookName} {item.chapter}
                      </div>
                      <div className="text-[10px] opacity-50 flex items-center gap-1 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{new Date(item.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Local Database & Backup */}
        {activeTab === 'backup' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <h3 className="font-bold text-sm mb-1">Base de Datos Local</h3>
              <p className="text-xs opacity-65 leading-relaxed">
                Tus versículos favoritos, historial y la biblioteca bíblica completa se almacenan
                localmente en tu dispositivo para funcionar sin internet.
              </p>
            </div>

            {/* Offline Storage Status Card */}
            <div className={`p-4 rounded-xl border border-inherit ${themeConfig.surface}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 font-bold text-xs">
                  <HardDrive className="w-4 h-4 text-emerald-500" />
                  <span>Biblioteca Bíblica Offline</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  <span className="opacity-75">{isOnline ? 'En línea' : 'Sin conexión'}</span>
                </div>
              </div>

              {/* Progress and status */}
              <div className="space-y-1.5 mb-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Libros guardados en dispositivo:</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    {offlineCount} / 66
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                    style={{ width: `${Math.min(100, Math.round((offlineCount / 66) * 100))}%` }}
                  />
                </div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                  {offlineCount >= 66
                    ? '✓ Los 66 libros están 100% disponibles sin conexión a internet.'
                    : `Descargando libros al dispositivo (${Math.round((offlineCount / 66) * 100)}%)...`}
                </p>
              </div>

              {offlineCount < 66 && (
                <button
                  onClick={onPreloadOffline}
                  disabled={offlineDownloading}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {offlineDownloading
                      ? 'Descargando libros offline...'
                      : 'Descargar todos los libros offline'}
                  </span>
                </button>
              )}
            </div>

            {/* Status alerts */}
            {importStatus.type === 'success' && (
              <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importStatus.message}</span>
              </div>
            )}

            {importStatus.type === 'error' && (
              <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importStatus.message}</span>
              </div>
            )}

            {/* Export Card */}
            <div className={`p-4 rounded-xl border border-inherit ${themeConfig.surface}`}>
              <div className="flex items-center gap-2 mb-2 font-semibold text-xs">
                <Download className="w-4 h-4 text-blue-500" />
                <span>Exportar Copia de Seguridad</span>
              </div>
              <p className="text-xs opacity-65 mb-3">
                Genera un archivo JSON con todos tus favoritos, historial y preferencias para
                guardar en tu dispositivo o trasladar a otro navegador.
              </p>
              <button
                onClick={downloadBackupFile}
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Descargar archivo JSON</span>
              </button>
            </div>

            {/* Import Card */}
            <div className={`p-4 rounded-xl border border-inherit ${themeConfig.surface}`}>
              <div className="flex items-center gap-2 mb-2 font-semibold text-xs">
                <Upload className="w-4 h-4 text-emerald-500" />
                <span>Restaurar Copia de Seguridad</span>
              </div>
              <p className="text-xs opacity-65 mb-3">
                Sube un archivo JSON de respaldo previamente exportado para recuperar tus versículos
                favoritos.
              </p>
              <label className="w-full py-2 px-3 rounded-lg border border-inherit font-medium text-xs flex items-center justify-center gap-2 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                <Upload className="w-4 h-4" />
                <span>Seleccionar archivo JSON</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* APK Install Card */}
            <div className={`p-4 rounded-xl border border-blue-500/30 bg-blue-500/5`}>
              <div className="flex items-center gap-2 mb-2 font-bold text-xs text-blue-600 dark:text-blue-400">
                <Download className="w-4 h-4" />
                <span>Instalar APK en Teléfonos y Tablets</span>
              </div>
              <p className="text-xs opacity-70 mb-3">
                Instala la Santa Biblia RVR60 con ícono nativo, funcionamiento 100% offline y soporte
                de rotación en Android, iPad o tablet.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onOpenInstallApk();
                }}
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ver opciones de instalación APK</span>
              </button>
            </div>

            {/* Stats summary */}
            <div className="pt-2 border-t border-inherit text-xs opacity-55 space-y-1">
              <div>• Favoritos en memoria: {favorites.length}</div>
              <div>• Capítulos en historial: {history.length}</div>
              <div>• Versión de texto: Reina-Valera 1960 (RVR60)</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
