import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '../styles/global.css';
import './admin.css';
import { AdminApp } from './AdminApp';

// Entrada do painel /admin/ (ver admin/index.html e vite.config.ts)
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
);
