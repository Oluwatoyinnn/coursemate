import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { unlockAlarmAudio } from './utils/alarmAudio';
import './hooks/usePWAInstall'; // starts listening for the browser's install announcement right away

// Browsers only allow sound after a tap, so unlock the alarm chime on the first one
window.addEventListener('pointerdown', () => unlockAlarmAudio(), { once: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

