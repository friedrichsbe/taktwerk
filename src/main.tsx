import { SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/young-serif/400.css';
import '@fontsource/karla/500.css';
import '@fontsource/karla/700.css';
import './styles.css';
import { App } from './App';

// Oben liegt Blau hinter der Statusleiste, also helle Uhrzeit und Symbole.
if (import.meta.env.MODE === 'android') {
  void SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar });
}

if (import.meta.env.PROD && import.meta.env.MODE !== 'android' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((error) => console.warn('Offline-Cache nicht verfügbar', error));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
