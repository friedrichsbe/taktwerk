import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Achtung: Nach der ersten Veröffentlichung darf sich die appId nicht mehr ändern,
  // sonst erkennt Android Updates nicht als dieselbe App.
  appId: 'app.taktwerk',
  appName: 'Taktwerk',
  webDir: 'dist',
};

export default config;
