import { useState, useEffect, useCallback } from 'react';
import { RotationMode } from '../types/bible';

export function useDeviceOrientation(selectedMode: RotationMode) {
  const [devicePhysicalOrientation, setDevicePhysicalOrientation] = useState<'portrait' | 'landscape'>(
    typeof window !== 'undefined' && window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
  );

  // Detect physical orientation changes
  useEffect(() => {
    const updateOrientation = () => {
      const isLandscape =
        window.matchMedia('(orientation: landscape)').matches ||
        window.innerWidth > window.innerHeight;
      setDevicePhysicalOrientation(isLandscape ? 'landscape' : 'portrait');
    };

    updateOrientation();

    const mql = window.matchMedia('(orientation: landscape)');
    mql.addEventListener('change', updateOrientation);
    window.addEventListener('resize', updateOrientation);

    return () => {
      mql.removeEventListener('change', updateOrientation);
      window.removeEventListener('resize', updateOrientation);
    };
  }, []);

  // Try to lock/unlock screen orientation when user changes rotationMode
  const applyScreenOrientation = useCallback(async (mode: RotationMode) => {
    // Screen Orientation API check
    if (typeof window === 'undefined' || !('screen' in window) || !screen.orientation) {
      return;
    }

    try {
      if (mode === 'auto') {
        if ('unlock' in screen.orientation) {
          screen.orientation.unlock();
        }
      } else if (mode === 'landscape') {
        if ('lock' in screen.orientation) {
          // May throw if not in fullscreen or unsupported
          await (screen.orientation as unknown as { lock: (orientation: string) => Promise<void> }).lock('landscape');
        }
      } else if (mode === 'portrait') {
        if ('lock' in screen.orientation) {
          await (screen.orientation as unknown as { lock: (orientation: string) => Promise<void> }).lock('portrait');
        }
      }
    } catch {
      // Ignored: browser may require full screen or user gesture
    }
  }, []);

  useEffect(() => {
    applyScreenOrientation(selectedMode);
  }, [selectedMode, applyScreenOrientation]);

  // Determine effective layout mode
  const effectiveOrientation: 'portrait' | 'landscape' =
    selectedMode === 'auto'
      ? devicePhysicalOrientation
      : selectedMode === 'landscape'
      ? 'landscape'
      : 'portrait';

  return {
    devicePhysicalOrientation,
    effectiveOrientation,
    applyScreenOrientation,
  };
}
