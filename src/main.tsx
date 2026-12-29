import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource-variable/caveat/wght.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/base.css';
import './styles/shell.css';
import './styles/pages.css';
import './styles/review.css';
import './styles/session.css';
import './styles/practice.css';
import './styles/lab.css';
import './styles/room.css';
import './styles/reference.css';
import './styles/translate.css';
import './styles/improve.css';
import './styles/redesign.css';
import './styles/modern.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

createRoot(container).render(<App />);

// The service worker makes the app installable and keeps the shell after the first visit.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
