import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Font is bundled with the app (SIL Open Font License), so no request goes to a third party.
import '@fontsource-variable/nunito';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
