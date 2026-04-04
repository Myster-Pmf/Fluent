import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { getAppMode } from './lib/config';
import { initLocalDB } from './lib/db/local';

async function bootstrap() {
  // Initialize local DB regardless for fallback, but strictly if in local mode
  if (getAppMode() === 'local') {
    try {
      await initLocalDB();
    } catch (e) {
      console.error('Failed to initialize Local DB:', e);
    }
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrap();
