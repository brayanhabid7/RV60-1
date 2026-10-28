import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Search,
  Type,
  Sun,
  Moon,
  Bookmark,
  ChevronDown,
  BookOpen,
  RotateCw,
  Smartphone,
  Columns,
  Download,
} from 'lucide-react';
import { BookMeta, ReadingSettings, ReadingTheme, RotationMode } from '../types/bible';
import { THEME_CONFIGS } from '../utils/themeStyles';

interface HeaderProps {
  currentBook: BookMeta | null;
  currentChapter: number;
  settings: ReadingSettings;
  onUpdateSettings: (partial: Partial<ReadingSettings>) => void;
  onOpenDrawer: (initialTab?: 'books' | 'favorites' | 'history' | 'backup') => void;
  onOpenSearch: () => void;
  onSelectChapter: (chapter: number) => void;
  onOpenInstallApk: () => void;
  favoritesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentBook,
  currentChapter,
  settings,
  onUpdateSettings,
  onOpenDrawer,
  onOpenSearch,
  onSelectChapter,
  onOpenInstallApk,
  favoritesCount,
}) => {
  const [showChapterMenu, setShowChapterMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showRotationMenu, setShowRotationMenu] = useState(false);

  const chapterDropdownRef = useRef<HTMLDivElement>(null);
  const settingsDropdownRef = useRef<HTMLDivElement>(null);
  const rotationDropdownRef = useRef<HTMLDivElement>(null);

  const themeConfig = THEME_CONFIGS[settings.theme];

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        chapterDropdownRef.current &&
        !chapterDropdownRef.current.contains(e.target as Node)
      ) {
        setShowChapterMenu(false);
      }
      if (
        settingsDropdownRef.current &&
        !settingsDropdownRef.current.contains(e.target as Node)
      ) {
        setShowSettingsMenu(false);
      }
      if (
        rotationDropdownRef.current &&
        !rotationDropdownRef.current.contains(e.target as Node)
      ) {
        setShowRotationMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const themes: { id: ReadingTheme; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Claro', icon: <Sun className="w-4 h-4 text-amber-500" /> },
    { id: 'sepia', label: 'Sepia', icon: <span className="w-3.5 h-3.5 rounded-full bg-[#E3D9C6] border border-[#A05C2C]/40 inline-block" /> },
    { id: 'dark', label: 'Oscuro', icon: <Moon className="w-4 h-4 text-slate-300" /> },
    { id: 'oled', label: 'OLED', icon: <Moon className="w-4 h-4 text-sky-400" /> },
  ];

  const rotationOptions: {
    id: RotationMode;
    label: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'auto',
      label: 'Auto (Dispositivo)',
      description: 'Sigue el sensor físico del teléfono o tablet',
      icon: <RotateCw className="w-4 h-4 text-blue-500" />,
    },
    {
      id: 'landscape',
      label: 'Horizontal (Paisaje)',
      description: 'Vista extendida a doble columna tipo libro',
      icon: <Columns className="w-4 h-4 text-emerald-500" />,
    },
    {
      id: 'portrait',
      label: 'Vertical (Retrato)',
      description: 'Lectura vertical optimizada de una columna',
      icon: <Smartphone className="w-4 h-4 text-purple-500" />,
    },
  ];

  const currentRotationIcon =
    settings.rotationMode === 'landscape' ? (
      <Columns className="w-4 h-4 text-emerald-500" />
    ) : settings.rotationMode === 'portrait' ? (
      <Smartphone className="w-4 h-4 text-purple-500" />
    ) : (
      <RotateCw className="w-4 h-4 text-blue-500" />
    );

  return (
    <header
      className={`sticky top-0 z-30 transition-colors border-b ${themeConfig.bg} ${themeConfig.border} ${themeConfig.text}`}
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Left: Drawer Button & App Title */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            onClick={() => onOpenDrawer('books')}
            className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${themeConfig.surfaceHover} text-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-500`}
            title="Abrir menú de libros y capítulos"
            aria-label="Menú de libros"
          >
            <Menu className="w-5 h-5 shrink-0" />
            <span className="hidden sm:inline font-semibold tracking-tight text-sm">
              Biblia RVR60
            </span>
          </button>

          <span className="hidden md:inline text-xs opacity-40">|</span>

          {/* Quick Book / Chapter Picker Trigger */}
          {currentBook && (
            <div className="relative" ref={chapterDropdownRef}>
              <button
                onClick={() => setShowChapterMenu(!showChapterMenu)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
                title="Cambiar capítulo"
              >
                <BookOpen className="w-4 h-4 opacity-70" />
                <span className="truncate max-w-[110px] sm:max-w-[190px]">
                  {currentBook.name} {currentChapter}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 opacity-60 ${
                    showChapterMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Chapter Dropdown Popover */}
              {showChapterMenu && (
                <div
                  className={`absolute left-0 mt-2 w-64 p-3 rounded-xl shadow-xl border ${themeConfig.surface} ${themeConfig.border} ${themeConfig.text} z-50`}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-inherit">
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-60">
                      {currentBook.name} · Capítulos
                    </span>
                    <button
                      onClick={() => {
                        setShowChapterMenu(false);
                        onOpenDrawer('books');
                      }}
                      className="text-xs text-blue-500 hover:underline font-medium"
                    >
                      Ver libros
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 max-h-52 overflow-y-auto pr-1">
                    {Array.from({ length: currentBook.totalChapters }, (_, i) => i + 1).map(
                      (cNum) => (
                        <button
                          key={cNum}
                          onClick={() => {
                            onSelectChapter(cNum);
                            setShowChapterMenu(false);
                          }}
                          className={`py-1.5 text-xs font-medium rounded text-center transition-colors ${
                            cNum === currentChapter
                              ? `${themeConfig.accent} text-white font-bold`
                              : `${themeConfig.surfaceHover}`
                          }`}
                        >
                          {cNum}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Actions (Rotation Mode, Search, Favorites, Install APK, Font & Theme) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Rotation Mode Selector Button */}
          <div className="relative" ref={rotationDropdownRef}>
            <button
              onClick={() => setShowRotationMenu(!showRotationMenu)}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
              title="Modo de rotación: Horizontal, Vertical o según el Dispositivo"
              aria-label="Seleccionar modo de rotación"
            >
              {currentRotationIcon}
              <span className="hidden md:inline font-semibold capitalize text-[11px]">
                {settings.rotationMode === 'landscape'
                  ? 'Horizontal'
                  : settings.rotationMode === 'portrait'
                  ? 'Vertical'
                  : 'Auto'}
              </span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {/* Rotation Popover */}
            {showRotationMenu && (
              <div
                className={`absolute right-0 mt-2 w-64 p-2 rounded-xl shadow-2xl border ${themeConfig.surface} ${themeConfig.border} ${themeConfig.text} z-50`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider px-2 py-1.5 opacity-60">
                  Modo de Rotación
                </div>
                <div className="space-y-1">
                  {rotationOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        onUpdateSettings({ rotationMode: opt.id });
                        setShowRotationMenu(false);
                      }}
                      className={`w-full p-2 rounded-lg text-left flex items-start gap-2.5 transition-colors ${
                        settings.rotationMode === opt.id
                          ? 'bg-blue-600/15 border border-blue-500/40 font-semibold'
                          : `${themeConfig.surfaceHover}`
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">{opt.icon}</div>
                      <div>
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          <span>{opt.label}</span>
                          {settings.rotationMode === opt.id && (
                            <span className="text-[10px] text-blue-500 font-bold">✓ Activo</span>
                          )}
                        </div>
                        <div className="text-[10px] opacity-60 leading-tight mt-0.5">
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Advanced Search Button */}
          <button
            onClick={onOpenSearch}
            className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
            title="Buscar versículos (Cmd+K)"
            aria-label="Buscar"
          >
            <Search className="w-4 h-4 opacity-75" />
            <span className="hidden lg:inline">Buscar</span>
          </button>

          {/* Quick Favorites Drawer Button */}
          <button
            onClick={() => onOpenDrawer('favorites')}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${themeConfig.surface} ${themeConfig.surfaceHover}`}
            title="Ver versículos favoritos"
            aria-label="Favoritos"
          >
            <Bookmark className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span className="text-xs font-semibold tabular-nums">{favoritesCount}</span>
          </button>

          {/* Install APK Button */}
          <button
            onClick={onOpenInstallApk}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all bg-blue-600 text-white hover:bg-blue-700 shadow-xs`}
            title="Instalar APK en Teléfonos y Tablets"
            aria-label="Instalar APK"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">APK</span>
          </button>

          {/* Reading Display Settings Popover (Font size, Theme) */}
          <div className="relative" ref={settingsDropdownRef}>
            <button
              onClick={() => setShowSettingsMenu(!showSettingsMenu)}
              className={`p-2 rounded-lg transition-colors flex items-center justify-center ${themeConfig.surface} ${themeConfig.surfaceHover}`}
              title="Ajustes de texto y apariencia"
              aria-label="Ajustes de lectura"
            >
              <Type className="w-4 h-4" />
            </button>

            {showSettingsMenu && (
              <div
                className={`absolute right-0 mt-2 w-72 p-4 rounded-xl shadow-2xl border ${themeConfig.surface} ${themeConfig.border} ${themeConfig.text} z-50`}
              >
                <div className="text-xs font-semibold uppercase tracking-wider mb-3 opacity-60">
                  Ajustes de Lectura
                </div>

                {/* Font Size Adjuster */}
                <div className="mb-4">
                  <div className="flex justify-between items-center text-xs mb-2">
                    <span className="font-medium">Tamaño de letra</span>
                    <span className="font-mono text-xs opacity-75">
                      {settings.fontSize}px
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onUpdateSettings({
                          fontSize: Math.max(14, settings.fontSize - 1),
                        })
                      }
                      disabled={settings.fontSize <= 14}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded border ${themeConfig.border} ${themeConfig.surfaceHover} disabled:opacity-30`}
                    >
                      A-
                    </button>
                    <button
                      onClick={() => onUpdateSettings({ fontSize: 18 })}
                      className={`px-3 py-1.5 text-xs font-medium rounded border ${themeConfig.border} ${themeConfig.surfaceHover}`}
                      title="Restablecer tamaño normal"
                    >
                      Normal
                    </button>
                    <button
                      onClick={() =>
                        onUpdateSettings({
                          fontSize: Math.min(32, settings.fontSize + 1),
                        })
                      }
                      disabled={settings.fontSize >= 32}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded border ${themeConfig.border} ${themeConfig.surfaceHover} disabled:opacity-30`}
                    >
                      A+
                    </button>
                  </div>
                </div>

                {/* Line Height Selector */}
                <div className="mb-4">
                  <div className="text-xs font-medium mb-2">Interlineado</div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {(['normal', 'relaxed', 'loose'] as const).map((lh) => (
                      <button
                        key={lh}
                        onClick={() => onUpdateSettings({ lineHeight: lh })}
                        className={`py-1 rounded text-center capitalize transition-colors ${
                          settings.lineHeight === lh
                            ? `${themeConfig.accent} text-white font-medium`
                            : `border ${themeConfig.border} ${themeConfig.surfaceHover}`
                        }`}
                      >
                        {lh === 'normal' ? 'Normal' : lh === 'relaxed' ? 'Cómodo' : 'Amplio'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Themes Palette */}
                <div className="mb-4">
                  <div className="text-xs font-medium mb-2">Modo visual</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {themes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => onUpdateSettings({ theme: t.id })}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border transition-all text-left ${
                          settings.theme === t.id
                            ? 'border-blue-500 ring-2 ring-blue-500/20 font-semibold'
                            : `${themeConfig.border} ${themeConfig.surfaceHover}`
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct link to APK installation in settings */}
                <div className="pt-3 border-t border-inherit">
                  <button
                    onClick={() => {
                      setShowSettingsMenu(false);
                      onOpenInstallApk();
                    }}
                    className="w-full py-2 px-3 rounded-lg border border-inherit text-xs font-semibold flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-500" />
                    <span>Instalar APK en móvil/tablet</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
