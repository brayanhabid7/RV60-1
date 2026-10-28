import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, ArrowRight, BookOpen } from 'lucide-react';
import { BookMeta, SearchResult, SearchScope, ReadingSettings } from '../types/bible';
import { THEME_CONFIGS } from '../utils/themeStyles';
import { searchBible, normalizeSearchTerm } from '../services/bibleService';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBook: BookMeta | null;
  onSelectResult: (bookId: string, chapter: number, verse: number) => void;
  settings: ReadingSettings;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  currentBook,
  onSelectResult,
  settings,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('ALL');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const themeConfig = THEME_CONFIGS[settings.theme];

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
      setTotalCount(0);
      setHasSearched(false);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Execute search
  const handlePerformSearch = async (searchTerm: string, searchScope: SearchScope) => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setResults([]);
      setTotalCount(0);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await searchBible(
        searchTerm,
        searchScope,
        currentBook ? currentBook.id : undefined,
        80
      );
      setResults(res.results);
      setTotalCount(res.totalCount);
    } catch (err) {
      console.error('Error during search:', err);
    } finally {
      setLoading(false);
    }
  };

  // Debounced search on query change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) {
        handlePerformSearch(query, scope);
      } else {
        setResults([]);
        setTotalCount(0);
        setHasSearched(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query, scope, currentBook]);

  // Helper to highlight matching words in verse text
  const renderHighlightedText = (text: string, rawQuery: string) => {
    const cleanTerms = rawQuery
      .trim()
      .split(/\s+/)
      .filter((t) => t.length > 0)
      .map((t) => normalizeSearchTerm(t));

    if (cleanTerms.length === 0) return text;

    // Split text into tokens while preserving casing
    const words = text.split(/(\s+|[.,;:"'«»()!?¿¡])/);

    return words.map((token, idx) => {
      const norm = normalizeSearchTerm(token);
      const isMatch = cleanTerms.some((term) => norm.includes(term));
      if (isMatch && norm.length > 0) {
        return (
          <mark
            key={idx}
            className="bg-amber-400/35 text-inherit rounded-xs px-0.5 font-semibold"
          >
            {token}
          </mark>
        );
      }
      return <React.Fragment key={idx}>{token}</React.Fragment>;
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className={`relative z-10 w-full max-w-2xl rounded-2xl shadow-2xl border flex flex-col max-h-[85vh] my-auto overflow-hidden ${themeConfig.drawerBg} ${themeConfig.border} ${themeConfig.text}`}
      >
        {/* Search Input Bar */}
        <div className={`p-4 border-b flex items-center gap-3 ${themeConfig.border}`}>
          <Search className="w-5 h-5 opacity-50 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por palabra o frase (ej. 'amor de Dios', 'pastor', 'fe')..."
            className="flex-1 bg-transparent text-sm sm:text-base focus:outline-none placeholder:opacity-40"
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin opacity-60 shrink-0" />}
          {query && !loading && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md opacity-50 hover:opacity-100 text-xs"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg border border-inherit text-xs opacity-75 hover:opacity-100 ${themeConfig.surfaceHover}`}
          >
            Esc
          </button>
        </div>

        {/* Scope Filters */}
        <div className={`px-4 py-2 border-b flex items-center gap-1.5 text-xs overflow-x-auto ${themeConfig.border} ${themeConfig.surface}`}>
          <span className="opacity-50 text-[11px] mr-1 hidden sm:inline">Filtrar:</span>

          <button
            onClick={() => setScope('ALL')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
              scope === 'ALL'
                ? 'bg-blue-600 text-white font-semibold'
                : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            Toda la Biblia
          </button>

          <button
            onClick={() => setScope('AT')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
              scope === 'AT'
                ? 'bg-blue-600 text-white font-semibold'
                : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            Antiguo Testamento
          </button>

          <button
            onClick={() => setScope('NT')}
            className={`px-2.5 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
              scope === 'NT'
                ? 'bg-blue-600 text-white font-semibold'
                : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            Nuevo Testamento
          </button>

          {currentBook && (
            <button
              onClick={() => setScope('CURRENT')}
              className={`px-2.5 py-1 rounded-md transition-colors font-medium whitespace-nowrap ${
                scope === 'CURRENT'
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Solo en {currentBook.name}
            </button>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {hasSearched && (
            <div className="text-xs opacity-60 pb-1 flex justify-between items-center">
              <span>
                {totalCount > 0
                  ? `${totalCount} versículo${totalCount === 1 ? '' : 's'} encontrado${totalCount === 1 ? '' : 's'}`
                  : 'No se encontraron resultados'}
              </span>
              {totalCount > results.length && (
                <span className="text-[11px] opacity-75">
                  Mostrando los primeros {results.length}
                </span>
              )}
            </div>
          )}

          {!hasSearched && query.trim().length < 2 && (
            <div className="py-12 text-center opacity-50 flex flex-col items-center justify-center">
              <BookOpen className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm font-medium">Búsqueda avanzada de la Biblia RVR60</p>
              <p className="text-xs mt-1 max-w-sm">
                Escribe al menos 2 letras para buscar en los 66 libros bíblicos y 31,102 versículos.
              </p>
            </div>
          )}

          {results.map((res, i) => (
            <button
              key={`${res.bookId}_${res.chapter}_${res.verse}_${i}`}
              onClick={() => {
                onSelectResult(res.bookId, res.chapter, res.verse);
                onClose();
              }}
              className={`w-full p-3 rounded-xl border border-inherit text-left transition-all ${themeConfig.surface} ${themeConfig.surfaceHover} group`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-blue-500 group-hover:underline">
                  {res.bookName} {res.chapter}:{res.verse}
                </span>
                <span className="text-[10px] font-mono opacity-50 uppercase flex items-center gap-1">
                  {res.testament === 'AT' ? 'Antiguo T.' : 'Nuevo T.'}
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </span>
              </div>
              <p className="text-xs leading-relaxed opacity-85">
                {renderHighlightedText(res.text, query)}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
