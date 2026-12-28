import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

try {
  const savedAccent = localStorage.getItem('sarathi_accent_theme_v1');
  if (savedAccent && ['indigo', 'emerald', 'ocean', 'violet', 'rose', 'amber'].includes(savedAccent)) {
    document.documentElement.setAttribute('data-accent', savedAccent);
  }
} catch {
  // Ignore storage availability errors
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
