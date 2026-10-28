import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  Tablet,
  Download,
  CheckCircle2,
  Share2,
  ExternalLink,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import QRCode from 'qrcode';
import { ReadingSettings } from '../types/bible';
import { THEME_CONFIGS } from '../utils/themeStyles';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallApkModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReadingSettings;
}

export const InstallApkModal: React.FC<InstallApkModalProps> = ({
  isOpen,
  onClose,
  settings,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const themeConfig = THEME_CONFIGS[settings.theme];

  const appUrl = typeof window !== 'undefined' ? window.location.href : '';

  useEffect(() => {
    if (appUrl) {
      QRCode.toDataURL(appUrl, {
        width: 180,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR generation failed:', err));
    }
  }, [appUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(appUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadApkPackage = () => {
    const pkgData = {
      name: 'Santa Biblia Reina-Valera 1960',
      packageId: 'com.santabiblia.rvr1960',
      version: '1.0.0',
      target: 'Android APK / Tablet / Phone',
      appUrl: appUrl,
      manifest: {
        id: '/',
        name: 'Santa Biblia Reina-Valera 1960',
        short_name: 'BibliaRVR60',
        display: 'standalone',
        orientation: 'any',
        start_url: appUrl,
        theme_color: '#0f172a',
        background_color: '#0f172a',
      },
      twaConfig: {
        packageId: 'com.santabiblia.rvr1960',
        host: typeof window !== 'undefined' ? window.location.host : '',
        name: 'Santa Biblia Reina-Valera 1960',
        launcherName: 'BibliaRVR60',
        themeColor: '#0f172a',
        navigationColor: '#0f172a',
        backgroundColor: '#0f172a',
        enableNotifications: false,
        startUrl: '/',
      },
      instructions: [
        '1. EN ANDROID (Recomendado directo): Abre este enlace en Chrome y toca "Instalar aplicación" para generar el WebAPK nativo.',
        '2. VÍA BUBBLEWRAP CLI: Ejecuta "bubblewrap init --manifest=' + appUrl + '/manifest.webmanifest" y luego "bubblewrap build" para compilar el archivo .apk firmado.',
        '3. VÍA PWABUILDER: Ingresa ' + appUrl + ' en pwabuilder.com y descarga el paquete APK para Android.',
      ],
    };

    const blob = new Blob([JSON.stringify(pkgData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'biblia_rvr1960_apk_config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className={`relative z-10 w-full max-w-lg rounded-2xl shadow-2xl border flex flex-col my-auto overflow-hidden ${themeConfig.drawerBg} ${themeConfig.border} ${themeConfig.text}`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between ${themeConfig.border}`}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
              APK
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base">Instalar en Teléfonos y Tablets</h2>
              <p className="text-[11px] opacity-60">Instalación nativa Android / WebAPK / PWA</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg opacity-70 hover:opacity-100 transition-colors ${themeConfig.surfaceHover}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Main Action Banner */}
          {isInstalled ? (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold text-xs sm:text-sm">¡Aplicación ya instalada!</p>
                <p className="text-[11px] opacity-80">
                  Estás ejecutando la aplicación en modo nativo independiente en tu dispositivo.
                </p>
              </div>
            </div>
          ) : isInstallable ? (
            <div className="p-4 rounded-xl bg-blue-600 text-white shadow-md">
              <div className="flex items-start gap-3">
                <Zap className="w-6 h-6 shrink-0 mt-0.5 text-amber-300" />
                <div className="flex-1">
                  <h3 className="font-bold text-sm mb-1">Instalar APK en este dispositivo</h3>
                  <p className="text-xs text-blue-100 mb-3 leading-relaxed">
                    Android empaquetará e instalará la Santa Biblia RVR60 como un APK oficial con
                    ícono en tu pantalla de inicio y funcionamiento 100% offline.
                  </p>
                  <button
                    onClick={() => {
                      install();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-white text-blue-900 font-bold text-xs flex items-center justify-center gap-2 shadow hover:bg-blue-50 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Instalar Aplicación Ahora</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Device installation cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Android / Tablet */}
            <div className={`p-3.5 rounded-xl border border-inherit ${themeConfig.surface} flex flex-col justify-between`}>
              <div>
                <div className="flex items-center gap-2 font-bold mb-1.5 text-blue-500">
                  <Smartphone className="w-4 h-4" />
                  <span>En Teléfonos Android</span>
                </div>
                <p className="text-[11px] opacity-70 leading-relaxed">
                  Abre en Chrome o Samsung Internet, toca los 3 puntos del menú (⋮) y selecciona
                  <strong> "Instalar aplicación"</strong> o <strong>"Agregar a la pantalla principal"</strong>.
                </p>
              </div>
              <div className="mt-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>WebAPK oficial verificado</span>
              </div>
            </div>

            {/* Tablet / iPad */}
            <div className={`p-3.5 rounded-xl border border-inherit ${themeConfig.surface} flex flex-col justify-between`}>
              <div>
                <div className="flex items-center gap-2 font-bold mb-1.5 text-amber-500">
                  <Tablet className="w-4 h-4" />
                  <span>En Tablets & iPads</span>
                </div>
                <p className="text-[11px] opacity-70 leading-relaxed">
                  En iPad/Safari: toca el botón <strong>Compartir</strong> (icono de cuadrado con flecha hacia arriba) y elige <strong>"Agregar al inicio"</strong>.
                </p>
              </div>
              <div className="mt-2 text-[10px] opacity-50 font-medium">
                Soporte de rotación horizontal y vertical
              </div>
            </div>
          </div>

          {/* QR Code to open on Phone or Tablet */}
          <div className={`p-4 rounded-xl border border-inherit ${themeConfig.surface} flex flex-col sm:flex-row items-center gap-4`}>
            {qrDataUrl && (
              <div className="p-2 bg-white rounded-xl shadow-xs shrink-0">
                <img
                  src={qrDataUrl}
                  alt="Código QR de la aplicación"
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded"
                />
              </div>
            )}
            <div className="flex-1 text-center sm:text-left">
              <h4 className="font-bold text-xs sm:text-sm mb-1">
                Escanea con la cámara de tu móvil
              </h4>
              <p className="text-[11px] opacity-70 mb-3 leading-relaxed">
                Apunta la cámara de tu teléfono o tablet a este código QR para abrir e instalar la aplicación inmediatamente.
              </p>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <button
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 rounded-lg border border-inherit text-xs font-semibold flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedLink ? '¡Enlace copiado!' : 'Copiar enlace'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Download Config Package */}
          <div className="pt-2 border-t border-inherit flex items-center justify-between text-xs">
            <span className="opacity-60 text-[11px]">¿Deseas compilar tu propio .apk con Bubblewrap?</span>
            <button
              onClick={handleDownloadApkPackage}
              className="text-blue-500 hover:underline font-semibold flex items-center gap-1 text-[11px]"
            >
              <Download className="w-3 h-3" />
              <span>Descargar TWA Config</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
