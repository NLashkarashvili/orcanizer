import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { showLook } from './lib/look';
import { NATIVE, listenForBack } from './lib/native';
// Font is bundled with the app (SIL Open Font License), so no request goes to a third party.
import '@fontsource-variable/nunito';
import './styles.css';

showLook();   // before anything is drawn, so the colours never change in front of you
const root = createRoot(document.getElementById('root')!);
// Dev-only test page for the 3D Orca (never part of the built app).
if (import.meta.env.DEV && new URLSearchParams(location.search).has('orca3d')) {
  import('./lab/OrcaLab').then(({ default: OrcaLab }) => root.render(<OrcaLab />));
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

if (NATIVE) void listenForBack();

// Installable and offline, on the website only (the Android app has its files inside, and updates through Google Play): the built app keeps its files on the device (see sw.js, written at build time).
if (!NATIVE && import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* still works online */ }); });
}
