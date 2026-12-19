import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Font is bundled with the app (SIL Open Font License), so no request goes to a third party.
import '@fontsource-variable/nunito';
import './styles.css';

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

// Installable and offline: the built app keeps its files on the device (see sw.js, written at build time).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* still works online */ }); });
}
