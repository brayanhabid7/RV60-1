import React, { useState, useEffect, useRef } from 'react';
import {
  Bookmark,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Share2,
  X,
} from 'lucide-react';
import { BookData, BookMeta, ReadingSettings, Verse } from '../types/bible';
import { THEME_CONFIGS } from '../utils/themeStyles';
import { isFavorite, toggleFavorite } from '../services/storage';

interface BibleReaderProps {
  book: BookData | null;
  bookMeta: BookMeta | null;
  chapter: number;
  allBooks: BookMeta[];
  settings: ReadingSettings;
  effectiveOrientation: 'portrait' | 'landscape';
  onNavigateChapter: (bookId: string, chapter: number) => void;
  targetVerse?: number | null;
  onClearTargetVerse?: () => void;
  adjacent: {
    prev: { bookId: string; bookName: string; chapter: number } | null;
    next: { bookId: string; bookName: string; chapter: number } | null;
  };
}

export const BibleReader: React.FC<BibleReaderProps> = ({
  book,
  bookMeta,
  chapter,
  settings,
  effectiveOrientation,
  onNavigateChapter,
  targetVerse,
  onClearTargetVerse,
  adjacent,
}) => {
  const [selectedVerse, setSelectedVerse] = useState<Verse | null>(null);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const verseRefs = useRef<Record<number, HTMLParagraphElement | null>>({});

  const themeConfig = THEME_CONFIGS[settings.theme];
  const verses: Verse[] = book?.chapters?.[chapter] || [];

  // Scroll to target verse if requested (from search or favorites)
  useEffect(() => {
    if (targetVerse && verseRefs.current[targetVerse]) {
      const el = verseRefs.current[targetVerse];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setSelectedVerse(verses.find((v) => v.verse === targetVerse) || null);
      if (onClearTargetVerse) {
        const timer = setTimeout(() => onClearTargetVerse(), 2000);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setSelectedVerse(null);
    }
  }, [book?.id, chapter, targetVerse]);

  // Keyboard navigation: Left/Right arrows for Prev/Next chapter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && adjacent.prev) {
        onNavigateChapter(adjacent.prev.bookId, adjacent.prev.chapter);
      } else if (e.key === 'ArrowRight' && adjacent.next) {
        onNavigateChapter(adjacent.next.bookId, adjacent.next.chapter);
      } else if (e.key === 'Escape' && selectedVerse) {
        setSelectedVerse(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adjacent, selectedVerse, onNavigateChapter]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleCopyVerse = (v: Verse) => {
    if (!bookMeta) return;
    const ref = `«${v.text}»\n— ${bookMeta.name} ${chapter}:${v.verse} (RVR1960)`;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    showToast(`Copiado: ${bookMeta.name} ${chapter}:${v.verse}`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleFavorite = (v: Verse) => {
    if (!bookMeta) return;
    const added = toggleFavorite(bookMeta.id, bookMeta.name, chapter, v.verse, v.text);
    showToast(
      added
        ? `Añadido a favoritos: ${bookMeta.name} ${chapter}:${v.verse}`
        : `Eliminado de favoritos: ${bookMeta.name} ${chapter}:${v.verse}`
    );
  };

  const handleShareVerse = async (v: Verse) => {
    if (!bookMeta) return;
    const textToShare = `«${v.text}» — ${bookMeta.name} ${chapter}:${v.verse} (RVR1960)`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${bookMeta.name} ${chapter}:${v.verse}`,
          text: textToShare,
        });
      } catch {
        // Fallback to copy
        handleCopyVerse(v);
      }
    } else {
      handleCopyVerse(v);
    }
  };

  // Line height CSS calculation
  const getLineHeightClass = () => {
    if (settings.lineHeight === 'loose') return 'leading-loose';
    if (settings.lineHeight === 'normal') return 'leading-normal';
    return 'leading-relaxed';
  };

  if (!book || !bookMeta) {
    return (
      <div className="py-24 text-center opacity-60">
        <p className="text-sm">Cargando libro...</p>
      </div>
    );
  }

  return (
    <main className="flex-1 pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 py-2 px-4 rounded-xl shadow-xl bg-slate-900 text-white text-xs font-medium flex items-center gap-2 animate-fade-in border border-slate-700">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Reader Container */}
      <article
        className={`${
          effectiveOrientation === 'landscape'
            ? 'max-w-5xl mx-auto px-6 sm:px-10 pt-6 sm:pt-10'
            : 'max-w-2xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12'
        }`}
      >
        {/* Book & Chapter Headline */}
        <header className="mb-6 sm:mb-10 text-center border-b pb-5 sm:pb-7 border-inherit">
          <div className="text-xs uppercase tracking-widest font-semibold opacity-50 mb-1.5 flex items-center justify-center gap-2">
            <span>
              {bookMeta.testament === 'AT' ? 'Antiguo Testamento' : 'Nuevo Testamento'} ·{' '}
              {bookMeta.category}
            </span>
            {effectiveOrientation === 'landscape' && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold font-sans">
                Vista Horizontal
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">
            {bookMeta.name}
          </h1>
          <div className="text-sm sm:text-base font-semibold opacity-70">
            Capítulo {chapter}
          </div>
        </header>

        {/* Verses Flow (2-column layout in landscape on tablets and wide screens) */}
        <div
          className={`select-text ${getLineHeightClass()} ${
            effectiveOrientation === 'landscape'
              ? 'md:columns-2 gap-8 lg:gap-12 [column-fill:balance] space-y-3'
              : 'space-y-3 sm:space-y-4'
          }`}
          style={{ fontSize: `${settings.fontSize}px` }}
        >
          {verses.map((v) => {
            const isFav = isFavorite(bookMeta.id, chapter, v.verse);
            const isSelected = selectedVerse?.verse === v.verse;
            const isTarget = targetVerse === v.verse;

            return (
              <p
                key={v.verse}
                ref={(el) => {
                  verseRefs.current[v.verse] = el;
                }}
                onClick={() => setSelectedVerse(isSelected ? null : v)}
                className={`break-inside-avoid relative group rounded-lg px-2 sm:px-3 py-1 -mx-2 sm:-mx-3 cursor-pointer transition-all ${
                  isSelected
                    ? `${themeConfig.surface} ring-1 ring-blue-500/40`
                    : isTarget
                    ? 'ring-2 ring-amber-500/60 bg-amber-500/10'
                    : isFav
                    ? 'bg-amber-500/5'
                    : 'hover:bg-black/2 dark:hover:bg-white/2'
                }`}
              >
                {/* Verse Number */}
                {settings.showVerseNumbers && (
                  <sup
                    className={`font-mono text-[0.65em] font-bold mr-1.5 select-none ${
                      isFav ? 'text-amber-500 font-extrabold' : themeConfig.verseNumColor
                    }`}
                  >
                    {v.verse}
                  </sup>
                )}

                {/* Verse Text */}
                <span className="leading-inherit">{v.text}</span>

                {/* Star marker if favorite */}
                {isFav && (
                  <span
                    className="inline-block ml-1.5 text-amber-500 align-middle opacity-80"
                    title="Versículo guardado en favoritos"
                  >
                    ★
                  </span>
                )}
              </p>
            );
          })}
        </div>

        {/* Next / Previous Chapter Navigation Buttons */}
        <nav
          aria-label="Navegación de capítulos"
          className="mt-12 sm:mt-16 pt-8 border-t border-inherit flex items-center justify-between gap-3"
        >
          {adjacent.prev ? (
            <button
              onClick={() => onNavigateChapter(adjacent.prev!.bookId, adjacent.prev!.chapter)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-inherit text-xs sm:text-sm font-semibold transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
            >
              <ChevronLeft className="w-4 h-4" />
              <div className="text-left">
                <span className="hidden sm:block text-[10px] uppercase opacity-50">Anterior</span>
                <span>
                  {adjacent.prev.bookName} {adjacent.prev.chapter}
                </span>
              </div>
            </button>
          ) : (
            <div />
          )}

          {adjacent.next ? (
            <button
              onClick={() => onNavigateChapter(adjacent.next!.bookId, adjacent.next!.chapter)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-inherit text-xs sm:text-sm font-semibold transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
            >
              <div className="text-right">
                <span className="hidden sm:block text-[10px] uppercase opacity-50">Siguiente</span>
                <span>
                  {adjacent.next.bookName} {adjacent.next.chapter}
                </span>
              </div>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div />
          )}
        </nav>
      </article>

      {/* Contextual Action Bar when a verse is selected */}
      {selectedVerse && (
        <aside
          aria-label="Herramientas del versículo seleccionado"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md p-2.5 rounded-2xl shadow-2xl border backdrop-blur-md flex items-center justify-between gap-2 bg-slate-900/95 text-white border-slate-700/80 animate-fade-in"
        >
          <div className="flex items-center gap-2 pl-2 truncate">
            <span className="font-bold text-xs truncate">
              {bookMeta.name} {chapter}:{selectedVerse.verse}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Toggle Favorite */}
            <button
              onClick={() => handleToggleFavorite(selectedVerse)}
              className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors ${
                isFavorite(bookMeta.id, chapter, selectedVerse.verse)
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-white/10 hover:bg-white/20'
              }`}
              title="Guardar en favoritos"
            >
              <Bookmark className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isFavorite(bookMeta.id, chapter, selectedVerse.verse) ? 'Guardado' : 'Favorito'}
              </span>
            </button>

            {/* Copy Verse */}
            <button
              onClick={() => handleCopyVerse(selectedVerse)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium flex items-center gap-1 transition-colors"
              title="Copiar versículo con referencia"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span className="hidden sm:inline">{copied ? 'Copiado' : 'Copiar'}</span>
            </button>

            {/* Share */}
            <button
              onClick={() => handleShareVerse(selectedVerse)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs transition-colors"
              title="Compartir"
            >
              <Share2 className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              onClick={() => setSelectedVerse(null)}
              className="p-1.5 rounded-lg opacity-60 hover:opacity-100 transition-opacity ml-1"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}
    </main>
  );
};
